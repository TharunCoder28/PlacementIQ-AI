import { useState, type ChangeEvent } from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
} from 'recharts';
import {
  BookOpen,
  CheckCircle2,
  MessageSquareCode,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  CompanyProfile,
  GeneratedQuestion,
  InterviewSession,
  KnowledgeDocSummary,
  PageRoute,
  RagSource,
} from '../types/app';

interface RagAssistantViewProps {
  documents: KnowledgeDocSummary[];
  onRefresh: () => Promise<void>;
}

export function RagAssistantView({ documents, onRefresh }: RagAssistantViewProps) {
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('All');
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<RagSource[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Upload note state
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('DBMS');
  const [docText, setDocText] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const categories = ['All', ...Array.from(new Set(documents.map((d) => d.category)))];

  const handleQuery = async () => {
    setError(null);
    if (question.trim().length < 3) {
      setError('Enter a question for the RAG assistant.');
      return;
    }
    setAsking(true);
    try {
      const res = await apiRequest<{ answer: string; sources: RagSource[] }>('/api/rag/query', {
        method: 'POST',
        body: { question: question.trim(), category },
      });
      setAnswer(res.answer);
      setSources(res.sources);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'RAG query failed.');
    } finally {
      setAsking(false);
    }
  };

  const handleUploadDoc = async () => {
    setError(null);
    if (!docTitle.trim() || (!docFile && docText.trim().length < 30)) {
      setError('Provide a document title and attach a file or paste at least 30 characters.');
      return;
    }
    setUploading(true);
    try {
      if (docFile) {
        const fd = new FormData();
        fd.append('title', docTitle.trim());
        fd.append('category', docCategory);
        fd.append('file', docFile);
        await apiRequest('/api/rag/upload', { method: 'POST', body: fd, isFormData: true });
      } else {
        await apiRequest('/api/rag/upload', {
          method: 'POST',
          body: { title: docTitle.trim(), category: docCategory, rawText: docText.trim() },
        });
      }
      setDocTitle('');
      setDocText('');
      setDocFile(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Knowledge upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    try {
      await apiRequest(`/api/rag/documents/${docId}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete document.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* RAG Query Panel */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">RAG Interview Knowledge Assistant</h2>
              <p className="text-xs text-slate-500">
                Retrieves indexed study chunks first and cites sources. Refuses to fabricate if notes lack coverage.
              </p>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              aria-label="Filter knowledge base category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white sm:w-36 shrink-0"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask e.g. How do B+ Trees support range queries and what is 3NF?"
              className="flex-1 min-w-0 px-3.5 py-2 text-sm rounded-lg border border-slate-300"
            />
            <button
              type="button"
              disabled={asking}
              onClick={handleQuery}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {asking ? 'Retrieving...' : 'Ask Assistant'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              'Explain Coffman deadlock conditions',
              'Compare TCP and UDP for interviews',
              'How does the Sliding Window pattern work?',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQuestion(sample)}
                className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {answer && (
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
              <div>
                <h3 className="text-xs font-bold text-blue-700">Grounded Answer</h3>
                <div className="mt-1.5 text-sm text-slate-800 space-y-2 leading-relaxed">
                  {answer.split(/\n+/).map((line, lineIdx) => (
                    <p key={lineIdx}>
                      {line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((seg, segIdx) => {
                        if (seg.startsWith('**') && seg.endsWith('**')) {
                          return <strong key={segIdx}>{seg.slice(2, -2)}</strong>;
                        }
                        if (seg.startsWith('*') && seg.endsWith('*')) {
                          return <em key={segIdx} className="text-slate-600">{seg.slice(1, -1)}</em>;
                        }
                        return <span key={segIdx}>{seg}</span>;
                      })}
                    </p>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-700">
                  Retrieved Source Chunks ({sources.length})
                </h4>
                <div className="mt-2 space-y-2.5">
                  {sources.map((s, idx) => (
                    <div key={s.chunkId} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <p className="font-semibold text-slate-800">
                        Source {idx + 1}: {s.documentTitle} · {s.category} · Relevance{' '}
                        <span className="font-mono tabular-nums">{Math.round(s.score * 100)}%</span>
                      </p>
                      <p className="mt-1 text-slate-600 leading-relaxed">{s.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Knowledge Base Documents & Upload */}
        <section className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Upload Study Material to Vector Index</h3>
            <input
              type="text"
              placeholder="Document Title (e.g. System Design Caching Notes)"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <select
              aria-label="Study material category"
              value={docCategory}
              onChange={(e) => setDocCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              {['DSA', 'DBMS', 'Operating Systems', 'Computer Networks', 'OOP & System Design', 'HR & Behavioral', 'Company Notes'].map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
            <textarea
              rows={3}
              placeholder="Paste study notes or attach a PDF/DOCX/TXT/MD file below..."
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{docFile ? docFile.name : 'Attach File'}</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setDocFile(e.target.files?.[0] || null)
                  }
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                disabled={uploading}
                onClick={handleUploadDoc}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                {uploading ? 'Indexing...' : 'Index Document'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold text-slate-900">
              Indexed Knowledge Base ({documents.length})
            </h3>
            <div className="mt-3 divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {documents.map((doc) => (
                <div key={doc.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{doc.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {doc.category} · {doc.chunkCount} chunks · {doc.isShared ? 'Shared' : 'Private'}
                    </p>
                  </div>
                  {doc.owner && (
                    <button
                      type="button"
                      aria-label={`Delete ${doc.title}`}
                      onClick={() => handleDeleteDoc(doc.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

interface MockInterviewViewProps {
  companies: CompanyProfile[];
  sessions: InterviewSession[];
  onRefresh: () => Promise<void>;
  onNavigate: (route: PageRoute) => void;
}

export function MockInterviewView({
  companies,
  sessions,
  onRefresh,
  onNavigate,
}: MockInterviewViewProps) {
  const [tab, setTab] = useState<'mock' | 'generator'>('mock');

  // Mock session config
  const [company, setCompany] = useState(companies[0]?.name || 'Amazon');
  const [role, setRole] = useState('Backend Python Engineer');
  const [interviewType, setInterviewType] = useState<
    'Technical' | 'HR' | 'DSA' | 'Project Discussion' | 'Mixed'
  >('Mixed');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState(30);

  const [activeSession, setActiveSession] = useState<InterviewSession | null>(
    sessions.find((s) => s.status === 'in_progress') || null
  );
  const [greeting, setGreeting] = useState<string>('');
  const [answerText, setAnswerText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Question generator state
  const [qCategory, setQCategory] = useState('Technical');
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>([]);
  const [revealedRefs, setRevealedRefs] = useState<Record<string, boolean>>({});

  const handleStartInterview = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ session: InterviewSession; greeting: string }>(
        '/api/interview/start',
        {
          method: 'POST',
          body: { company, role, interviewType, difficulty, durationMinutes },
        }
      );
      setActiveSession(res.session);
      setGreeting(res.greeting);
      setAnswerText('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start mock interview.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!activeSession || answerText.trim().length < 5) {
      setError('Please enter an answer (at least 5 characters) before submitting.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ session: InterviewSession }>('/api/interview/answer', {
        method: 'POST',
        body: { sessionId: activeSession.id, answer: answerText.trim() },
      });
      setActiveSession(res.session);
      setAnswerText('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteInterview = async () => {
    if (!activeSession) return;
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ session: InterviewSession }>('/api/interview/complete', {
        method: 'POST',
        body: { sessionId: activeSession.id },
      });
      setActiveSession(res.session);
      await onRefresh();
      onNavigate('interview-report');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete interview.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateQuestions = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ questions: GeneratedQuestion[] }>(
        '/api/interview/generate-questions',
        {
          method: 'POST',
          body: { company, role, category: qCategory, difficulty, count: 4 },
        }
      );
      setGeneratedQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate questions.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('mock')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'mock' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Interactive Mock Interview
          </button>
          <button
            type="button"
            onClick={() => setTab('generator')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'generator' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            AI Question Generator
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('interview-report')}
          className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          View Past Interview Reports
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {tab === 'mock' ? (
        <div className="space-y-6">
          {(!activeSession || activeSession.status === 'completed') && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquareCode className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">Configure Mock Interview Round</h2>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label htmlFor="mi-company" className="block text-xs font-medium text-slate-700 mb-1">
                    Company
                  </label>
                  <select
                    id="mi-company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="mi-role" className="block text-xs font-medium text-slate-700 mb-1">
                    Job Role
                  </label>
                  <input
                    id="mi-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label htmlFor="mi-type" className="block text-xs font-medium text-slate-700 mb-1">
                    Interview Type
                  </label>
                  <select
                    id="mi-type"
                    value={interviewType}
                    onChange={(e) =>
                      setInterviewType(e.target.value as InterviewSession['interviewType'])
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Technical">Technical Interview</option>
                    <option value="HR">HR Interview</option>
                    <option value="DSA">DSA Interview</option>
                    <option value="Project Discussion">Project Discussion</option>
                    <option value="Mixed">Mixed Interview</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="mi-diff" className="block text-xs font-medium text-slate-700 mb-1">
                    Difficulty
                  </label>
                  <select
                    id="mi-diff"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="mi-dur" className="block text-xs font-medium text-slate-700 mb-1">
                    Duration
                  </label>
                  <select
                    id="mi-dur"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value={15}>15 mins (3 Qs)</option>
                    <option value={30}>30 mins (4 Qs)</option>
                    <option value={45}>45 mins (5 Qs)</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleStartInterview}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Starting Interview...' : 'Start AI Mock Interview'}
              </button>
            </section>
          )}

          {activeSession && activeSession.status === 'in_progress' && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">
                    {activeSession.company} · {activeSession.role} · {activeSession.interviewType}
                  </p>
                  <h3 className="text-base font-bold text-slate-900">Live Interview Session</h3>
                </div>
                {activeSession.turns.length > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCompleteInterview}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                  >
                    Finish & Generate Report
                  </button>
                )}
              </div>

              {greeting && activeSession.turns.length === 0 && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-700">
                  {greeting}
                </div>
              )}

              {/* Prior evaluated turns */}
              {activeSession.turns.map((t) => (
                <div key={t.questionNumber} className="rounded-lg border border-slate-200 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      Q{t.questionNumber} · {t.topic} ({t.difficulty})
                    </span>
                    <span className="font-mono tabular-nums font-bold text-blue-700">
                      Score: {t.score}/100
                    </span>
                  </div>
                  <p className="text-slate-700 font-medium">{t.question}</p>
                  <p className="text-slate-500">Your answer: {t.studentAnswer}</p>
                  <div className="pt-2 border-t border-slate-100 grid sm:grid-cols-2 gap-3">
                    <div>
                      <p className="font-semibold text-emerald-700">Strengths</p>
                      <p className="text-slate-600">{t.strengths.join(' · ')}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-amber-700">Areas to Improve</p>
                      <p className="text-slate-600">{t.weakAreas.join(' · ')}</p>
                    </div>
                  </div>
                </div>
              ))}

              {/* Active Question */}
              {activeSession.currentQuestion ? (
                <div className="rounded-xl bg-[#0B1120] text-white p-5 space-y-4">
                  <p className="text-xs text-blue-300">
                    Question {activeSession.currentQuestion.questionNumber} ·{' '}
                    {activeSession.currentQuestion.topic} ·{' '}
                    {activeSession.currentQuestion.difficulty}
                  </p>
                  <p className="text-base font-semibold leading-relaxed">
                    {activeSession.currentQuestion.question}
                  </p>
                  <textarea
                    rows={4}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Write your technical or structured STAR answer here..."
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white rounded-lg border border-slate-300"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSubmitAnswer}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      {busy ? 'Evaluating Answer...' : 'Submit Answer'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between gap-4">
                  <p className="text-xs font-semibold text-emerald-900">
                    All questions answered! Click "Finish & Generate Report" to view your complete evaluation.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCompleteInterview}
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg cursor-pointer"
                  >
                    Generate Report
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Personalized AI Interview Question Generator</h2>
            <div className="grid sm:grid-cols-4 gap-3">
              <select
                aria-label="Company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Target Role"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
              <select
                aria-label="Question category"
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                {['Technical', 'DSA', 'Project-based', 'DBMS', 'Operating Systems', 'Computer Networks', 'OOP', 'HR', 'Behavioral'].map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  )
                )}
              </select>
              <select
                aria-label="Question difficulty"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                }
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleGenerateQuestions}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {busy ? 'Generating Questions...' : 'Generate Tailored Practice Questions'}
            </button>
          </section>

          {generatedQuestions.length > 0 && (
            <div className="space-y-4">
              {generatedQuestions.map((q) => (
                <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                  <p className="text-xs text-slate-500">
                    {q.category} · {q.topic} · {q.difficulty} · AI Practice Question
                  </p>
                  <p className="text-base font-bold text-slate-900">{q.question}</p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Interviewer Expects:</span>{' '}
                    {q.interviewerExpects}
                  </p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Hint:</span> {q.hint}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedRefs((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    {revealedRefs[q.id] ? 'Hide Reference Answer' : 'Show Reference Answer'}
                  </button>
                  {revealedRefs[q.id] && (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed">
                      {q.referenceAnswer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface InterviewReportViewProps {
  sessions: InterviewSession[];
  onNavigate: (route: PageRoute) => void;
}

export function InterviewReportView({ sessions, onNavigate }: InterviewReportViewProps) {
  const completed = sessions.filter((s) => s.status === 'completed' && s.finalReport);
  const [selectedId, setSelectedId] = useState(completed[0]?.id || '');

  const active = completed.find((s) => s.id === selectedId) || completed[0] || null;

  if (!active || !active.finalReport) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
        <p className="text-sm text-slate-700 font-semibold">No completed mock interview reports yet.</p>
        <button
          type="button"
          onClick={() => onNavigate('mock-interview')}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg cursor-pointer"
        >
          Start First Mock Interview
        </button>
      </div>
    );
  }

  const r = active.finalReport;
  const rubricData = [
    { criterion: 'Technical', score: r.technicalCorrectness },
    { criterion: 'Relevance', score: r.relevance },
    { criterion: 'Concepts', score: r.conceptualUnderstanding },
    { criterion: 'Communication', score: r.communicationClarity },
    { criterion: 'Completeness', score: r.completeness },
    { criterion: 'Problem Solving', score: r.problemSolving },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <label htmlFor="ir-select" className="block text-xs font-medium text-slate-600 mb-1">
            Select Completed Session
          </label>
          <select
            id="ir-select"
            value={active.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
          >
            {completed.map((s) => (
              <option key={s.id} value={s.id}>
                {s.company} — {s.role} ({s.finalReport?.overallScore}/100)
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('mock-interview')}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg cursor-pointer"
        >
          Run New Mock Interview
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-xs text-slate-500">
                {active.company} · {active.interviewType} · {active.difficulty}
              </p>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">Performance Rubric</h3>
            </div>
            <span className="text-3xl font-bold font-mono tabular-nums text-blue-600">
              {r.overallScore}/100
            </span>
          </div>

          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={rubricData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="criterion" tick={{ fontSize: 11 }} />
                <Radar dataKey="score" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.22} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Evaluated strictly on technical correctness, relevance, conceptual clarity, completeness, and problem-solving.
          </p>
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">Executive Summary</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{r.summary}</p>
          <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
            <div>
              <p className="font-bold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Top Strengths
              </p>
              <ul className="mt-1.5 space-y-1 text-slate-700 list-disc pl-4">
                {r.topStrengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-bold text-amber-700">Priority Improvements</p>
              <ul className="mt-1.5 space-y-1 text-slate-700 list-disc pl-4">
                {r.priorityImprovements.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 text-xs">
            <p className="font-bold text-slate-900">Recommended Revision Topics</p>
            <p className="mt-1 text-slate-600">{r.recommendedRevisionTopics.join(' · ')}</p>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">Turn-by-Turn Answer Review</h3>
        {active.turns.map((t) => (
          <div key={t.questionNumber} className="rounded-lg border border-slate-200 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-900">
                Q{t.questionNumber}. {t.question}
              </p>
              <span className="font-mono tabular-nums font-bold text-blue-600 shrink-0 ml-2">
                {t.score}/100
              </span>
            </div>
            <p className="text-slate-600">
              <span className="font-semibold text-slate-800">Your Answer:</span> {t.studentAnswer}
            </p>
            <p className="text-slate-600">
              <span className="font-semibold text-amber-700">Missing Concepts:</span>{' '}
              {t.missingConcepts.join(' · ') || 'None'}
            </p>
            <div className="rounded-md bg-slate-50 border border-slate-200 p-3">
              <p className="font-semibold text-slate-800">Example of a Stronger Answer</p>
              <p className="mt-1 text-slate-700 leading-relaxed">{t.strongerAnswerExample}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
