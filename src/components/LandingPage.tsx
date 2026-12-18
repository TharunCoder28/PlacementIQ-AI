import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  FileSearch,
  Layers,
  MessageSquareCode,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type { PageRoute } from '../types/app';

interface LandingPageProps {
  onNavigate: (route: PageRoute) => void;
  onDemoLogin: (role: 'student' | 'admin') => Promise<void>;
  demoLoading: boolean;
}

type PreviewTab = 'resume' | 'matching' | 'interview';

export function LandingPage({ onNavigate, onDemoLogin, demoLoading }: LandingPageProps) {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('resume');

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: Brand wordmark — 4 concise links — 1 primary CTA */}
      <header className="sticky top-0 z-30 bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            PlacementIQ AI
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#workflow" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#companies" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Companies
            </a>
            <a href="#architecture" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Architecture
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Preparing
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-[#0B1120] text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(124,58,237,0.16),_transparent_50%)]"
        />

        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-blue-300 mb-4">
              Campus Career Platform · From Resume to Recruitment
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-white text-balance">
              Your Placement Journey. Powered by AI.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Analyze your resume, discover skill gaps, prepare for company-specific interviews, and build a smarter path to your dream job.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Preparing
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-200 border border-slate-700 hover:border-slate-500 hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <button
                type="button"
                disabled={demoLoading}
                onClick={() => onDemoLogin('student')}
                className="text-blue-300 hover:text-blue-200 underline underline-offset-4 cursor-pointer disabled:opacity-60"
              >
                {demoLoading ? 'Signing in...' : 'Launch Demo Student Workspace'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                disabled={demoLoading}
                onClick={() => onDemoLogin('admin')}
                className="text-violet-300 hover:text-violet-200 underline underline-offset-4 cursor-pointer disabled:opacity-60"
              >
                Open Placement Admin Demo
              </button>
            </div>
          </div>

          {/* Interactive Product Preview */}
          <div className="lg:col-span-6 flex flex-col">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="flex-1 rounded-2xl border border-slate-800 bg-slate-900/85 backdrop-blur-md p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                  <div>
                    <p className="text-sm font-semibold text-white">Interactive Product Preview</p>
                    <p className="text-xs text-slate-400">Sample seeded data · Aarav Sharma (B.Tech CSE)</p>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPreviewTab('resume')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewTab === 'resume' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Resume AI
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('matching')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewTab === 'matching' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Vector Match
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('interview')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewTab === 'interview' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Mock Interview
                    </button>
                  </div>
                </div>

                {previewTab === 'resume' && (
                  <div className="mt-5 space-y-4">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-xs text-slate-400">Estimated ATS Compatibility</p>
                        <p className="text-3xl font-bold font-mono tabular-nums text-white mt-1">81 / 100</p>
                      </div>
                      <p className="text-xs text-slate-400">Target · Python Backend Engineer</p>
                    </div>
                    <div className="space-y-2.5">
                      {[
                        { label: 'Structure & Readability', val: 88 },
                        { label: 'Technical Skill Coverage', val: 82 },
                        { label: 'Internship Impact Quantification', val: 84 },
                        { label: 'Project Metric Depth', val: 74 },
                      ].map((row) => (
                        <div key={row.label}>
                          <div className="flex justify-between text-xs text-slate-300 mb-1">
                            <span>{row.label}</span>
                            <span className="font-mono tabular-nums">{row.val}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${row.val}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="pt-3 border-t border-slate-800 text-xs text-slate-300">
                      <span className="text-slate-400">Missing keywords detected:</span> Docker · CI/CD · Pytest · System Design
                    </div>
                  </div>
                )}

                {previewTab === 'matching' && (
                  <div className="mt-5 space-y-4">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-xs text-slate-400">Semantic + Skill Alignment · Amazon SDE I</p>
                        <p className="text-3xl font-bold font-mono tabular-nums text-white mt-1">76%</p>
                      </div>
                      <p className="text-xs text-slate-400 font-mono tabular-nums">Vector Sim 79% · Req Cov 86%</p>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 pt-2">
                      <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800">
                        <p className="text-xs font-semibold text-emerald-400 mb-2">Matched Skills</p>
                        <ul className="space-y-1 text-xs text-slate-300">
                          <li>Python · SQL · FastAPI</li>
                          <li>REST APIs · Redis · Git</li>
                          <li>Data Structures</li>
                        </ul>
                      </div>
                      <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800">
                        <p className="text-xs font-semibold text-amber-400 mb-2">Missing / Priority Gaps</p>
                        <ul className="space-y-1 text-xs text-slate-300">
                          <li>Docker Containerization</li>
                          <li>Pytest Integration Suite</li>
                          <li>GitHub Actions CI/CD</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {previewTab === 'interview' && (
                  <div className="mt-5 space-y-4">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-xs text-slate-400">Adaptive Mixed Interview · Technical + System Design</p>
                        <p className="text-3xl font-bold font-mono tabular-nums text-white mt-1">80 / 100</p>
                      </div>
                      <p className="text-xs text-slate-400">2 Turns Evaluated</p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
                      <p className="text-xs font-semibold text-blue-300">Interviewer Feedback Snapshot</p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Strong composite index ordering and keyset pagination explanation. Strengthen answers by explicitly naming EXPLAIN ANALYZE verification and Redis fail-open degradation modes.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 relative h-32 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                <img
                  src="/src/assets/images/hero_campus_career_1797582807188.jpg"
                  alt="University technology career center with students preparing on laptops"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/40 to-transparent flex items-end p-3.5">
                  <p className="text-xs text-slate-200">
                    Built for University Placement Cells & Final-Year Engineering Cohorts
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Key Metrics Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { value: '10+', label: 'Target Company Hubs', detail: 'Google, Microsoft, Amazon, TCS, Infosys & more' },
            { value: '8', label: 'Readiness Dimensions', detail: 'Transparent weighted preparation index' },
            { value: 'PDF / DOCX', label: 'Real Document Parsing', detail: 'Automated non-fabricated profile extraction' },
            { value: 'RAG + Vector', label: 'Grounded Study Assistant', detail: 'Semantic retrieval with source citations' },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">{stat.value}</p>
              <p className="text-sm font-semibold text-slate-800 mt-1">{stat.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{stat.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities Bento Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Every stage of campus placement preparation in one unified workspace
          </h2>
          <p className="mt-3 text-slate-600">
            Designed around verifiable skills, grounded study materials, and measurable technical readiness rather than generic chat prompts.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {[
            {
              num: '01. Resume Intelligence',
              icon: FileSearch,
              title: 'Document Parsing & Estimated ATS Review',
              desc: 'Upload PDF or DOCX resumes, extract structured education, skills, and internships without fabrication, and inspect weak bullet rewrites.',
              span: 'md:col-span-2',
            },
            {
              num: '02. Semantic Job Matching',
              icon: Target,
              title: 'Embedding Vector + Skill Matrix',
              desc: 'Compare your resume against pasted or uploaded JDs using Gemini semantic embeddings and explicit required-skill coverage.',
              span: 'md:col-span-1',
            },
            {
              num: '03. Skill Gap & Roadmap',
              icon: Compass,
              title: 'Time-Budgeted Study Planner',
              desc: 'Classify strongly matched, partial, and missing skills, then generate a multi-week DSA, Core CS, and mini-project schedule.',
              span: 'md:col-span-1',
            },
            {
              num: '04. RAG Knowledge Assistant',
              icon: BookOpen,
              title: 'Source-Cited Interview Notes',
              desc: 'Upload DSA, DBMS, OS, CN, OOP, or company notes and ask questions strictly grounded in your retrieved study passages.',
              span: 'md:col-span-1',
            },
            {
              num: '05. Adaptive Mock Interviews',
              icon: MessageSquareCode,
              title: 'Rubric-Evaluated Practice Rounds',
              desc: 'Run Technical, DSA, HR, Project, or Mixed interviews one question at a time with structured feedback and revision topics.',
              span: 'md:col-span-1',
            },
            {
              num: '06. Placement Cell Console',
              icon: ShieldCheck,
              title: 'Cohort Analytics & Role-Based Privacy',
              desc: 'Placement administrators monitor department readiness, common skill gaps, and company drives while student resumes remain private.',
              span: 'md:col-span-3',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.num}
                className={`${item.span} rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between hover:border-blue-300 transition-colors`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-blue-700">{item.num}</span>
                    <Icon className="w-5 h-5 text-slate-400" />
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* End-to-End Student Journey */}
      <section id="workflow" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-2xl font-bold text-slate-900">Guided Preparation Workflow</h2>
          <p className="mt-2 text-sm text-slate-600">
            Progress systematically from first upload to interview readiness evaluation.
          </p>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { step: 'Step 1', title: 'Profile & Resume', detail: 'Parse PDF/DOCX and review extracted skills' },
              { step: 'Step 2', title: 'JD & Vector Match', detail: 'Measure semantic alignment & gaps' },
              { step: 'Step 3', title: 'Learning Roadmap', detail: 'Track weekly DSA, CS & project tasks' },
              { step: 'Step 4', title: 'Company & RAG Prep', detail: 'Query cited CS notes & practice prompts' },
              { step: 'Step 5', title: 'Mock & Readiness', detail: 'Complete adaptive rounds & inspect score' },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-mono font-semibold text-blue-600">{item.step}</p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">{item.title}</p>
                <p className="mt-1 text-xs text-slate-600">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Companies */}
      <section id="companies" className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Company Preparation Hubs</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Configurable study blueprints for major campus recruiters and custom target companies.
            </p>
          </div>
          <p className="text-xs text-slate-500">
            Practice guidance clearly distinguished from verified historical criteria
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-4">
          {['Google', 'Microsoft', 'Amazon', 'Accenture', 'TCS', 'Infosys', 'Wipro', 'Cognizant', 'Capgemini', 'Deloitte'].map(
            (company) => (
              <div
                key={company}
                className="rounded-xl border border-slate-200 bg-white px-4 py-4 flex items-center gap-3"
              >
                <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-sm font-semibold text-slate-800">{company}</span>
              </div>
            )
          )}
        </div>
      </section>

      {/* Architecture Overview */}
      <section id="architecture" className="bg-[#0B1120] text-white py-16">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-xs font-medium text-blue-300">Modular Full-Stack Architecture</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              Server-Side Gemini AI, Vector Search & Role-Based Persistence
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              API keys never leave the server. Document parsing, Gemini Interactions API orchestration, semantic embedding generation, and RBAC enforcement run server-side, paired with a separately deployable Python FastAPI + PostgreSQL + FAISS backend.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Layers, title: 'React + TypeScript', desc: 'Tailwind CSS, Recharts, Framer Motion' },
              { icon: Briefcase, title: 'FastAPI + Express', desc: 'REST APIs, JWT Auth, Rate Limiting' },
              { icon: CheckCircle2, title: 'Gemini + RAG', desc: 'Interactions API & Gemini Embedding 2' },
              { icon: ShieldCheck, title: 'PostgreSQL + FAISS', desc: '17-table relational & vector index design' },
            ].map((block) => {
              const Icon = block.icon;
              return (
                <div key={block.title} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <Icon className="w-5 h-5 text-blue-400" />
                  <p className="mt-2.5 text-sm font-semibold text-white">{block.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{block.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-semibold text-slate-800">PlacementIQ AI — From Resume to Recruitment.</p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => onNavigate('login')} className="hover:text-slate-900 cursor-pointer">
              Sign In
            </button>
            <button type="button" onClick={() => onNavigate('register')} className="hover:text-slate-900 cursor-pointer">
              Student Registration
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
