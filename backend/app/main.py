import uuid
from fastapi import FastAPI, Depends, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from .core.config import settings
from .core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
    verify_password,
)
from .db.database import Base, engine, get_db
from .db.models import (
    Company,
    InterviewSession,
    JobDescription,
    LearningRoadmap,
    Resume,
    RoadmapTask,
    StudentProfile,
    User,
)
from .services.document_parser import extract_text_from_upload
from .services.faiss_rag import FaissRagService
from .services.matching_engine import classify_skills

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="PlacementIQ AI FastAPI + PostgreSQL + FAISS + Gemini Orchestration Backend",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rag_service = FaissRagService()


class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    college: str = "University Campus"
    department: str = "Computer Science"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class JobCreateRequest(BaseModel):
    company_name: str
    role_title: str
    experience_required: str = "0-1 years"
    raw_text: str
    required_skills: list[str] = []
    preferred_skills: list[str] = []


class RagQueryRequest(BaseModel):
    question: str


@app.get("/api/health")
def health():
    return {
        "ok": True,
        "service": "placementiq-fastapi",
        "ai_configured": bool(settings.GEMINI_API_KEY),
    }


@app.post("/api/auth/register", status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=409, detail="Email already registered")
    user_id = f"user-{uuid.uuid4().hex[:12]}"
    user = User(
        id=user_id,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role="student",
    )
    profile = StudentProfile(
        id=f"prof-{uuid.uuid4().hex[:12]}",
        user_id=user_id,
        college=payload.college,
        department=payload.department,
    )
    db.add(user)
    db.add(profile)
    db.commit()
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    return {"token": token, "user": {"id": user.id, "email": user.email, "role": user.role}}


@app.post("/api/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": user.id, "email": user.email, "role": user.role})
    return {"token": token, "user": {"id": user.id, "email": user.email, "role": user.role}}


@app.get("/api/auth/me")
def me(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == current_user["sub"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": user.id, "email": user.email, "full_name": user.full_name, "role": user.role}


@app.post("/api/resume/upload", status_code=201)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw_bytes = await file.read()
    try:
        text, ftype = extract_text_from_upload(file.filename or "resume.pdf", raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    existing_count = db.query(Resume).filter(Resume.user_id == current_user["sub"]).count()
    resume = Resume(
        id=f"res-{uuid.uuid4().hex[:12]}",
        user_id=current_user["sub"],
        version=existing_count + 1,
        file_name=file.filename or "resume",
        file_type=ftype,
        file_size_bytes=len(raw_bytes),
        raw_text=text,
        is_active=True,
    )
    db.add(resume)
    db.commit()
    return {"id": resume.id, "version": resume.version, "file_name": resume.file_name}


@app.get("/api/resume/history")
def resume_history(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Resume).filter(Resume.user_id == current_user["sub"]).all()
    return {"resumes": [{"id": r.id, "version": r.version, "file_name": r.file_name} for r in rows]}


@app.post("/api/jobs/analyze", status_code=201)
def analyze_job(
    payload: JobCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jd = JobDescription(
        id=f"job-{uuid.uuid4().hex[:12]}",
        created_by_user_id=current_user["sub"],
        company_name=payload.company_name,
        role_title=payload.role_title,
        experience_required=payload.experience_required,
        raw_text=payload.raw_text,
        structured_data={
            "requiredTechnicalSkills": payload.required_skills,
            "preferredTechnicalSkills": payload.preferred_skills,
        },
    )
    db.add(jd)
    db.commit()
    return {"job_id": jd.id, "company_name": jd.company_name, "role_title": jd.role_title}


@app.get("/api/jobs")
def list_jobs(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(JobDescription).all()
    return {"jobs": [{"id": j.id, "company_name": j.company_name, "role_title": j.role_title} for j in rows]}


@app.post("/api/skills/gap-analysis")
def skill_gap(
    student_skills: list[str],
    required_skills: list[str],
    preferred_skills: list[str] = [],
    current_user: dict = Depends(get_current_user),
):
    return classify_skills(student_skills, required_skills, preferred_skills)


@app.post("/api/rag/upload", status_code=201)
async def upload_rag_doc(
    title: str = Form(...),
    category: str = Form("Technical Notes"),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    raw_bytes = await file.read()
    text, _ = extract_text_from_upload(file.filename or "notes.txt", raw_bytes)
    doc_id = f"kdoc-{uuid.uuid4().hex[:12]}"
    count = rag_service.add_document(doc_id, title, category, text)
    return {"doc_id": doc_id, "chunks_indexed": count}


@app.post("/api/rag/query")
def query_rag(payload: RagQueryRequest, current_user: dict = Depends(get_current_user)):
    try:
        matches = rag_service.query(payload.question)
        return {"sources": matches}
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.get("/api/admin/analytics")
def admin_analytics(
    admin_user: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    total_students = db.query(User).filter(User.role == "student").count()
    total_resumes = db.query(Resume).count()
    total_interviews = db.query(InterviewSession).count()
    total_roadmaps = db.query(LearningRoadmap).count()
    total_tasks = db.query(RoadmapTask).count()
    total_companies = db.query(Company).count()
    return {
        "total_students": total_students,
        "total_resumes": total_resumes,
        "total_interviews": total_interviews,
        "total_roadmaps": total_roadmaps,
        "total_tasks": total_tasks,
        "total_companies": total_companies,
    }
