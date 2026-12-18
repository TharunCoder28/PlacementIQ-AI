import { useState, type DragEvent, type ChangeEvent } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { FileText, Trash2, Upload, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { PageRoute, ResumeAnalysis, ResumeRecord, StudentProfile } from '../types/app';

interface ResumeUploadViewProps {
  resumes: ResumeRecord[];
  profile: StudentProfile | null;
  onRefresh: () => Promise<void>;
  onNavigate: (route: PageRoute) => void;
}

export function ResumeUploadView({
  resumes,
  profile,
  onRefresh,
  onNavigate,
}: ResumeUploadViewProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [pastedName, setPastedName] = useState('My_Updated_Resume.txt');
  const [selectedResumeId, setSelectedResumeId] = useState<string>(resumes[0]?.id || '');

  // Editable extracted profile fields
  const [editSkills, setEditSkills] = useState((profile?.technicalSkills || []).join(', '));
  const [editLangs, setEditLangs] = useState((profile?.programmingLanguages || []).join(', '));
  const [editFrameworks, setEditFrameworks] = useState((profile?.frameworks || []).join(', '));
  const [savingProfile, setSavingProfile] = useState(false);

  const activeResume =
    resumes.find((r) => r.id === selectedResumeId) || resumes[0] || null;

  const handleFileUpload = async (file: File) => {
    setError(null);
    setSuccessMsg(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      setError('Unsupported file type. Only PDF and DOCX resumes are accepted.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds the 10 MB maximum upload limit.');
      return;
    }

    setUploading(true);
    setProgress(35);
    try {
      const formData = new FormData();
      formData.append('file', file);
      setProgress(65);
      const res = await apiRequest<{ resume: ResumeRecord; usedAiExtraction: boolean }>(
        '/api/resume/upload',
        { method: 'POST', body: formData, isFormData: true }
      );
      setProgress(100);
      setSelectedResumeId(res.resume.id);
      setEditSkills(res.resume.extractedSummary.technicalSkills.join(', '));
      setEditLangs(res.resume.extractedSummary.programmingLanguages.join(', '));
      setEditFrameworks(res.resume.extractedSummary.frameworks.join(', '));
      setSuccessMsg(
        `Uploaded ${res.resume.fileName} (v${res.resume.version}). ${
          res.usedAiExtraction
            ? 'Structured fields extracted using Gemini AI + deterministic parser.'
            : 'Structured fields extracted via deterministic parser.'
        }`
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload resume.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await handleFileUpload(file);
  };

  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await handleFileUpload(file);
  };

  const handlePasteSubmit = async () => {
    setError(null);
    setSuccessMsg(null);
    if (pastedText.trim().length < 40) {
      setError('Please paste at least 40 characters of resume text.');
      return;
    }
    setUploading(true);
    try {
      const res = await apiRequest<{ resume: ResumeRecord; usedAiExtraction: boolean }>(
        '/api/resume/upload',
        {
          method: 'POST',
          body: { rawText: pastedText.trim(), fileName: pastedName.trim() || 'Pasted_Resume.txt' },
        }
      );
      setSelectedResumeId(res.resume.id);
      setEditSkills(res.resume.extractedSummary.technicalSkills.join(', '));
      setEditLangs(res.resume.extractedSummary.programmingLanguages.join(', '));
      setEditFrameworks(res.resume.extractedSummary.frameworks.join(', '));
      setSuccessMsg(`Saved ${res.resume.fileName} (v${res.resume.version}).`);
      setPasteMode(false);
      setPastedText('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save resume text.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResume = async (id: string, fileName: string) => {
    setError(null);
    try {
      await apiRequest(`/api/resume/${id}`, { method: 'DELETE' });
      setSuccessMsg(`Deleted "${fileName}" and associated analyses.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete resume.');
    }
  };

  const handleSaveExtractedSkills = async () => {
    setSavingProfile(true);
    setError(null);
    try {
      await apiRequest('/api/profile', {
        method: 'PUT',
        body: {
          technicalSkills: editSkills.split(',').map((s) => s.trim()).filter(Boolean),
          programmingLanguages: editLangs.split(',').map((s) => s.trim()).filter(Boolean),
          frameworks: editFrameworks.split(',').map((s) => s.trim()).filter(Boolean),
        },
      });
      setSuccessMsg('Updated structured profile skills.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Resume Upload & Version Manager</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Upload PDF or DOCX files (max 10 MB). Only verifiable facts present in your file are extracted.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPasteMode((v) => !v)}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            {pasteMode ? 'Switch to File Upload' : 'Paste Resume Text'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('resume-analysis')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer"
          >
            Go to Resume Analysis
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Upload Dropzone or Paste Panel */}
      {!pasteMode ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors bg-white ${
            dragging ? 'border-blue-500 bg-blue-50/40' : 'border-slate-300'
          }`}
        >
          <Upload className="w-8 h-8 text-blue-600 mx-auto" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Drag and drop your resume PDF or DOCX here
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Validated by extension and binary signature · Maximum size 10 MB
          </p>
          <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer">
            <span>Select PDF or DOCX File</span>
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileInput}
              className="sr-only"
            />
          </label>
          {uploading && (
            <div className="mt-4 max-w-xs mx-auto">
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-slate-500 mt-1">Extracting text & structured profile...</p>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <label htmlFor="paste-name" className="block text-xs font-medium text-slate-700 mb-1">
              Version Name
            </label>
            <input
              id="paste-name"
              type="text"
              value={pastedName}
              onChange={(e) => setPastedName(e.target.value)}
              className="w-full max-w-sm px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label htmlFor="paste-text" className="block text-xs font-medium text-slate-700 mb-1">
              Resume Text Content
            </label>
            <textarea
              id="paste-text"
              rows={8}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste your full resume text (Education, Technical Skills, Projects, Experience)..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono"
            />
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={handlePasteSubmit}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {uploading ? 'Extracting...' : 'Extract & Save Resume Version'}
          </button>
        </div>
      )}

      {/* Version History & Extracted Preview */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">Resume Versions ({resumes.length})</h3>
          {resumes.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No resumes uploaded yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {resumes.map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedResumeId(r.id)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <p
                      className={`text-sm font-semibold truncate ${
                        activeResume?.id === r.id ? 'text-blue-600' : 'text-slate-900'
                      }`}
                    >
                      v{r.version} · {r.fileName}
                    </p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {r.fileType.toUpperCase()} · {Math.max(1, Math.round(r.fileSizeBytes / 1024))} KB
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${r.fileName}`}
                    onClick={() => handleDeleteResume(r.id, r.fileName)}
                    className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              {activeResume ? `Extracted Preview — ${activeResume.fileName}` : 'Extracted Profile Preview'}
            </h3>
          </div>

          {activeResume ? (
            <>
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-700">Contact Extracted</p>
                  <p className="mt-1 text-slate-600">
                    {activeResume.extractedSummary.email || 'No email detected'} ·{' '}
                    {activeResume.extractedSummary.phone || 'No phone detected'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Education</p>
                  <p className="mt-1 text-slate-600">
                    {activeResume.extractedSummary.education[0] || 'Not listed in text'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-800">
                  Editable Extracted Skills (Synced to Your Profile)
                </p>
                <div>
                  <label htmlFor="edit-langs" className="block text-[11px] text-slate-500 mb-1">
                    Programming Languages
                  </label>
                  <input
                    id="edit-langs"
                    type="text"
                    value={editLangs}
                    onChange={(e) => setEditLangs(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label htmlFor="edit-frameworks" className="block text-[11px] text-slate-500 mb-1">
                    Frameworks & Libraries
                  </label>
                  <input
                    id="edit-frameworks"
                    type="text"
                    value={editFrameworks}
                    onChange={(e) => setEditFrameworks(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label htmlFor="edit-skills" className="block text-[11px] text-slate-500 mb-1">
                    Technical Skills & Tools
                  </label>
                  <input
                    id="edit-skills"
                    type="text"
                    value={editSkills}
                    onChange={(e) => setEditSkills(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={handleSaveExtractedSkills}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Structured Skills'}
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Extracted Raw Text</p>
                <pre className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 font-mono whitespace-pre-wrap max-h-56 overflow-y-auto">
                  {activeResume.rawText}
                </pre>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500">Upload or paste a resume to inspect extracted fields.</p>
          )}
        </section>
      </div>
    </div>
  );
}

interface ResumeAnalysisViewProps {
  resumes: ResumeRecord[];
  analyses: ResumeAnalysis[];
  onRefresh: () => Promise<void>;
}

export function ResumeAnalysisView({
  resumes,
  analyses,
  onRefresh,
}: ResumeAnalysisViewProps) {
  const [selectedResumeId, setSelectedResumeId] = useState(resumes[0]?.id || '');
  const [targetRole, setTargetRole] = useState('Python Backend Engineer');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latest = analyses[0] || null;

  const handleAnalyze = async () => {
    setError(null);
    setRunning(true);
    try {
      await apiRequest('/api/resume/analyze', {
        method: 'POST',
        body: {
          resumeId: selectedResumeId || resumes[0]?.id,
          targetRole,
        },
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="grid sm:grid-cols-2 gap-4 flex-1">
          <div>
            <label htmlFor="ra-resume" className="block text-xs font-medium text-slate-700 mb-1">
              Resume Version
            </label>
            <select
              id="ra-resume"
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  v{r.version} · {r.fileName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ra-role" className="block text-xs font-medium text-slate-700 mb-1">
              Target Role
            </label>
            <input
              id="ra-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={running || resumes.length === 0}
          onClick={handleAnalyze}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          {running ? 'Analyzing with Gemini...' : 'Run AI Resume Analysis'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {latest ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">
                  Estimated ATS Compatibility Assessment · {latest.targetRole}
                  {latest.isDemoSeed ? ' · Sample Demo Analysis' : ' · Gemini AI Report'}
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-1">Overall Resume Quality</h3>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold font-mono tabular-nums text-blue-600">
                  {latest.estimatedAtsScore}/100
                </p>
                <p className="text-[11px] text-slate-500">Estimated ATS index</p>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">{latest.overallAssessment}</p>
            <p className="mt-3 text-xs text-slate-500">{latest.methodologyDisclaimer}</p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6">
              <h4 className="text-sm font-bold text-slate-900">Section-Wise Evaluation</h4>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={latest.sectionScores}
                    layout="vertical"
                    margin={{ left: 20, right: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis dataKey="section" type="category" width={150} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#2563eb" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 space-y-2.5">
                {latest.sectionScores.map((s) => (
                  <div key={s.section} className="text-xs">
                    <span className="font-semibold text-slate-800">{s.section}:</span>{' '}
                    <span className="text-slate-600">{s.feedback}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Missing Keywords</h4>
                <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                  {latest.missingKeywords.join(' · ') || 'No major missing keywords flagged.'}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-sm font-bold text-slate-900">Recommended Action Verbs</h4>
                <p className="mt-1.5 text-xs text-slate-700">
                  {latest.actionVerbSuggestions.join(' · ')}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-sm font-bold text-slate-900">Project & Resume Recommendations</h4>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                  {[...latest.projectImprovements, ...latest.recommendations].map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Weak Bullet Point Rewrites */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h4 className="text-sm font-bold text-slate-900">Weak Bullet-Point Identification & Rewrites</h4>
            <div className="mt-4 space-y-4">
              {latest.weakBullets.map((b, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 p-4 space-y-2 text-xs">
                  <p className="text-slate-500">
                    <span className="font-semibold text-red-700">Original:</span> {b.original}
                  </p>
                  <p className="text-slate-600">
                    <span className="font-semibold text-amber-700">Critique:</span> {b.issue}
                  </p>
                  <p className="text-slate-900">
                    <span className="font-semibold text-emerald-700">Suggested Rewrite:</span>{' '}
                    {b.improved}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Upload a resume and click "Run AI Resume Analysis" to generate your detailed ATS compatibility and bullet critique report.
        </div>
      )}
    </div>
  );
}
