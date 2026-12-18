from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    id = Column(String(64), primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(120), nullable=False)
    role = Column(String(20), nullable=False, default="student", index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    profile = relationship("StudentProfile", back_populates="user", uselist=False)


class StudentProfile(Base):
    __tablename__ = "student_profiles"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    college = Column(String(180), default="")
    department = Column(String(120), default="", index=True)
    graduation_year = Column(Integer, default=2026)
    cgpa = Column(Float, default=0.0)
    preferred_roles = Column(JSON, default=list)
    target_companies = Column(JSON, default=list)
    projects = Column(JSON, default=list)
    internships = Column(JSON, default=list)
    certifications = Column(JSON, default=list)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="profile")


class Resume(Base):
    __tablename__ = "resumes"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    version = Column(Integer, default=1)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(20), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    raw_text = Column(Text, nullable=False)
    extracted_summary = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class ResumeAnalysis(Base):
    __tablename__ = "resume_analysis"
    id = Column(String(64), primary_key=True)
    resume_id = Column(String(64), ForeignKey("resumes.id", ondelete="CASCADE"), index=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    target_role = Column(String(120), nullable=False)
    estimated_ats_score = Column(Integer, nullable=False)
    overall_assessment = Column(Text, nullable=False)
    section_scores = Column(JSON, default=list)
    missing_keywords = Column(JSON, default=list)
    weak_bullets = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Company(Base):
    __tablename__ = "companies"
    id = Column(String(64), primary_key=True)
    name = Column(String(120), unique=True, nullable=False, index=True)
    sector = Column(String(160), default="")
    overview = Column(Text, nullable=False)
    common_roles = Column(JSON, default=list)
    required_technical_skills = Column(JSON, default=list)
    cs_fundamentals = Column(JSON, default=list)
    dsa_topics = Column(JSON, default=list)
    aptitude_topics = Column(JSON, default=list)
    behavioral_focus = Column(JSON, default=list)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class JobDescription(Base):
    __tablename__ = "job_descriptions"
    id = Column(String(64), primary_key=True)
    created_by_user_id = Column(String(64), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    company_id = Column(String(64), ForeignKey("companies.id", ondelete="SET NULL"), nullable=True)
    company_name = Column(String(120), nullable=False, index=True)
    role_title = Column(String(160), nullable=False, index=True)
    experience_required = Column(String(80), default="")
    raw_text = Column(Text, nullable=False)
    structured_data = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class JobMatch(Base):
    __tablename__ = "job_matches"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    resume_id = Column(String(64), ForeignKey("resumes.id", ondelete="CASCADE"))
    job_id = Column(String(64), ForeignKey("job_descriptions.id", ondelete="CASCADE"), index=True)
    overall_match_score = Column(Integer, nullable=False)
    semantic_similarity_pct = Column(Integer, nullable=False)
    technical_skill_match_pct = Column(Integer, nullable=False)
    matched_skills = Column(JSON, default=list)
    missing_skills = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class StudentSkill(Base):
    __tablename__ = "student_skills"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_name = Column(String(100), nullable=False, index=True)
    category = Column(String(50), default="technical")
    proficiency_level = Column(String(40), default="intermediate")
    created_at = Column(DateTime(timezone=True), default=utcnow)


class SkillGap(Base):
    __tablename__ = "skill_gaps"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id = Column(String(64), ForeignKey("job_descriptions.id", ondelete="CASCADE"))
    strongly_matched = Column(JSON, default=list)
    partially_matched = Column(JSON, default=list)
    missing_skills = Column(JSON, default=list)
    additional_skills = Column(JSON, default=list)
    gap_plan = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class LearningRoadmap(Base):
    __tablename__ = "learning_roadmaps"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    target_company = Column(String(120), nullable=False)
    target_role = Column(String(160), nullable=False)
    prep_days = Column(Integer, default=28)
    hours_per_day = Column(Float, default=2.5)
    prep_level = Column(String(40), default="Intermediate")
    weekly_milestones = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class RoadmapTask(Base):
    __tablename__ = "roadmap_tasks"
    id = Column(String(64), primary_key=True)
    roadmap_id = Column(String(64), ForeignKey("learning_roadmaps.id", ondelete="CASCADE"), index=True)
    week = Column(Integer, nullable=False)
    day_label = Column(String(40), nullable=False)
    category = Column(String(50), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, default="")
    estimated_minutes = Column(Integer, default=90)
    completed = Column(Boolean, default=False)


class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False, index=True)
    file_name = Column(String(255), nullable=False)
    is_shared = Column(Boolean, default=False)
    chunk_count = Column(Integer, default=0)
    faiss_synced = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class InterviewSession(Base):
    __tablename__ = "interview_sessions"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    company = Column(String(120), nullable=False)
    role = Column(String(160), nullable=False)
    interview_type = Column(String(50), nullable=False)
    difficulty = Column(String(30), nullable=False)
    duration_minutes = Column(Integer, default=30)
    status = Column(String(30), default="in_progress")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    completed_at = Column(DateTime(timezone=True), nullable=True)


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"
    id = Column(String(64), primary_key=True)
    session_id = Column(String(64), ForeignKey("interview_sessions.id", ondelete="CASCADE"), index=True)
    question_number = Column(Integer, nullable=False)
    topic = Column(String(120), nullable=False)
    difficulty = Column(String(30), nullable=False)
    question_text = Column(Text, nullable=False)


class InterviewAnswer(Base):
    __tablename__ = "interview_answers"
    id = Column(String(64), primary_key=True)
    question_id = Column(String(64), ForeignKey("interview_questions.id", ondelete="CASCADE"), index=True)
    session_id = Column(String(64), ForeignKey("interview_sessions.id", ondelete="CASCADE"), index=True)
    answer_text = Column(Text, nullable=False)
    score = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class InterviewFeedback(Base):
    __tablename__ = "interview_feedback"
    id = Column(String(64), primary_key=True)
    session_id = Column(String(64), ForeignKey("interview_sessions.id", ondelete="CASCADE"), unique=True)
    overall_score = Column(Integer, nullable=False)
    rubric_scores = Column(JSON, default=dict)
    summary = Column(Text, nullable=False)
    strengths = Column(JSON, default=list)
    improvements = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class PlacementAnalytics(Base):
    __tablename__ = "placement_analytics"
    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    readiness_score = Column(Integer, default=0)
    resume_score = Column(Integer, default=0)
    job_match_score = Column(Integer, default=0)
    roadmap_progress_pct = Column(Integer, default=0)
    recorded_at = Column(DateTime(timezone=True), default=utcnow)


Index("ix_job_matches_user_job", JobMatch.user_id, JobMatch.job_id)
