# PlacementIQ AI — Your Personal AI-Powered Career & Placement Assistant

**Tagline:** *"From Resume to Recruitment. Your AI Career Partner."*

PlacementIQ AI is a full-stack intelligent campus placement preparation platform designed for university students and placement cells. It combines PDF/DOCX resume parsing, estimated ATS compatibility critiques, semantic resume-to-job matching, skill-gap detection, personalized study roadmaps, company preparation hubs, RAG-grounded technical Q&A, adaptive AI mock interviews, and role-based cohort analytics.

---

## Problem Statement

Final-year students preparing for campus placements often rely on fragmented tools: static resume templates, uncalibrated skill checklists, generic chat prompts that fabricate company criteria, and ungrounded interview prep. Placement cells simultaneously lack privacy-conscious visibility into cohort skill gaps and preparation progress without exposing private student resumes. PlacementIQ AI unifies the entire preparation lifecycle inside one verified, role-based workspace.

---

## Key Features

- **Role-Based Authentication & Security**: Student and Placement Administrator roles with scrypt/bcrypt password hashing, JWT Bearer authentication, route-level RBAC, rate limiting, and owner-scoped resume privacy/deletion.
- **Resume Upload & Non-Fabricated Extraction**: Drag-and-drop PDF & DOCX parsing (`PyMuPDF` / `python-docx` in FastAPI, `unpdf` / `mammoth` in Node hosting) with magic-byte verification, version management, and editable structured profile extraction.
- **AI Resume Intelligence**: Section-wise quality assessment, weak bullet-point rewrites, missing keyword suggestions, action verb recommendations, and an explicitly labeled *estimated ATS compatibility assessment*.
- **Job Description Analyzer & Semantic Matching**: Structured extraction of required/preferred skills paired with semantic embedding similarity (`gemini-embedding-2` / FAISS) and explicit skill classification—clearly separating cosine similarity from hiring probability.
- **Skill Gap Engine & Personalized Learning Roadmap**: Classifies Strongly Matched, Partially Matched, Missing, and Additional skills with mini-projects, and generates multi-week DSA, Core CS, and technical study plans with persistent task tracking.
- **Company Preparation Hub**: Pre-configured blueprints for Google, Microsoft, Amazon, Accenture, TCS, Infosys, Wipro, Cognizant, Capgemini, and Deloitte, plus custom company additions and clearly labeled practice prompts.
- **RAG Interview Knowledge Base**: Chunked vector retrieval across DSA, DBMS, Operating Systems, Computer Networks, OOP, HR STAR notes, and student-uploaded PDF/DOCX/MD files with inline source citations.
- **AI Mock Interview & Performance Reports**: Turn-by-turn adaptive interviews (Technical, HR, DSA, Project Discussion, Mixed) with rubric scoring, strengths, missing concepts, stronger answer examples, and revision topics.
- **Placement Readiness & Admin Console**: Documented 8-dimension preparation indicator and privacy-safe placement cell analytics (top targeted companies, common skill gaps, department breakdown, and announcements).

---

## Architecture & Service Communication

```
┌───────────────────────────────────────────┐
│  React + TypeScript + Tailwind + Recharts │  (Browser SPA)
└─────────────────────┬─────────────────────┘
                      │ HTTPS / REST + Bearer JWT
┌─────────────────────▼─────────────────────┐
│   Node.js Express Layer (Port 3000)       │  Serves Vite/SPA + /api/*
│   - Direct TypeScript Runtime OR          │
│   - Proxy via PYTHON_BACKEND_URL          │
└─────────────────────┬─────────────────────┘
                      │ Optional Proxy / REST
┌─────────────────────▼─────────────────────┐
│   Python FastAPI Backend (backend/)       │  Separately Deployable
│   - FastAPI + Pydantic + SQLAlchemy ORM   │
│   - PyMuPDF + python-docx + LangChain     │
│   - FAISS Vector Store + Gemini API       │
│   - PostgreSQL (17 relational tables)     │
└───────────────────────────────────────────┘
```

- When `PYTHON_BACKEND_URL` is set (e.g. `http://localhost:8000`), the Express hosting layer forwards `/api/*` requests to the Python FastAPI service.
- When running standalone in AI Studio or single-container deployments, the Express TypeScript backend runs the identical REST API contract, Gemini Interactions API orchestration, embedding similarity, and persistent storage locally while keeping `GEMINI_API_KEY` strictly on the server.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React, Recharts
- **Python AI Backend (`backend/`):** Python 3.11+, FastAPI, Pydantic, SQLAlchemy, PostgreSQL, FAISS (`faiss-cpu`), LangChain (`langchain-text-splitters`), PyMuPDF (`fitz`), `python-docx`, `google-genai`, `slowapi`, `pytest`
- **Node Hosting / Integration Layer (`server.ts`):** Express, TypeScript, `@google/genai`, `jsonwebtoken`, `multer`, `unpdf`, `mammoth`, `zod`

---

## Installation & Environment Setup

### 1. Environment Variables
Copy `.env.example` to `.env` and configure:
- `GEMINI_API_KEY`: Server-side Google Gemini API key (configured via Secrets in AI Studio).
- `JWT_SECRET`: Secret key for signing JWT authentication tokens.
- `DATABASE_URL`: PostgreSQL connection string for the Python FastAPI backend.
- `PYTHON_BACKEND_URL`: Optional URL of the deployed FastAPI service (e.g. `http://localhost:8000`).

### 2. Run the Full-Stack Preview (Express + Vite on Port 3000)
```bash
npm install
npm run dev
```

### 3. Run the Standalone Python FastAPI + PostgreSQL Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
API documentation is automatically served at `http://localhost:8000/docs`.

---

## Database Schema (17 PostgreSQL Tables in `backend/app/db/models.py`)

`users`, `student_profiles`, `resumes`, `resume_analysis`, `companies`, `job_descriptions`, `job_matches`, `student_skills`, `skill_gaps`, `learning_roadmaps`, `roadmap_tasks`, `knowledge_documents`, `interview_sessions`, `interview_questions`, `interview_answers`, `interview_feedback`, `placement_analytics`.

---

## REST API Endpoints

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/profile`
- **Resume:** `POST /api/resume/upload`, `GET /api/resume/history`, `GET /api/resume/{resume_id}`, `DELETE /api/resume/{resume_id}`, `POST /api/resume/analyze`
- **Jobs & Matching:** `POST /api/jobs/analyze`, `GET /api/jobs`, `GET /api/jobs/matches`, `POST /api/jobs/match`
- **Skills & Roadmap:** `POST /api/skills/gap-analysis`, `GET /api/skills/recommendations`, `POST /api/roadmap/generate`, `GET /api/roadmap`, `PUT /api/roadmap/tasks/{task_id}`
- **Companies & RAG:** `GET /api/companies`, `POST /api/companies`, `PUT /api/companies/{company_id}`, `POST /api/rag/upload`, `GET /api/rag/documents`, `DELETE /api/rag/documents/{doc_id}`, `POST /api/rag/query`
- **Interviews & Analytics:** `POST /api/interview/generate-questions`, `POST /api/interview/start`, `POST /api/interview/answer`, `POST /api/interview/complete`, `GET /api/interview/history`, `GET /api/student/dashboard`, `GET /api/admin/analytics`, `POST /api/admin/announcements`

---

## RAG & Embedding Methodology

1. **Chunking:** Uploaded study notes and CS documents are split using overlapping recursive character boundaries (`chunkSize=600`, `overlap=100`) to preserve topic continuity.
2. **Vector Indexing:** Chunks are embedded with `gemini-embedding-2` and normalized for cosine similarity search (FAISS `IndexFlatIP` in Python, normalized dot-product index in Express).
3. **Hybrid Grounded Synthesis:** Top-k retrieved chunks are passed with source identifiers to `gemini-4-hydrogen` via the Interactions API with strict instructions to cite retrieved sources and decline fabricating missing information.
4. **Honest AI Mode Handling:** Demo Mode seeded data is clearly marked; if `GEMINI_API_KEY` is absent, live AI routes return HTTP `503` with an actionable setup message instead of simulating AI outputs.

---

## Testing

### Pure Logic & Unit Tests (Node)
```bash
npm test
```

### Python FastAPI Pytest Suite
```bash
cd backend && pytest tests/test_api.py
```

---

## Deployment

- **Frontend + Express Layer:** `npm run build && npm start` (serves built `dist/` static assets and `/api/*` on port `3000`).
- **Python FastAPI Container:** Build and deploy `backend/Dockerfile` connected to managed PostgreSQL and configure `PYTHON_BACKEND_URL` on the hosting layer.
