import { useState, type ChangeEvent } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { CheckCircle2, FileText, Sparkles, Target, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { JobDescription, JobMatch, ResumeRecord, SkillGapPlan } from '../types/app';

interface JobAnalyzerViewProps {
  jobs: JobDescription[];
  onRefresh: () => Promise<void>;
}

export function JobAnalyzerView({ jobs, onRefresh }: JobAnalyzerViewProps) {
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [experienceRequired, setExperienceRequired] = useState('0–1 years / New Grad');
  const [rawText, setRawText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '');

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
  };

  const handleAnalyze = async () => {
    setError(null);
    if (!companyName.trim() || !roleTitle.trim()) {
      setError('Enter both company name and job role.');
      return;
    }
    if (!file && rawText.trim().length < 30) {
      setError('Paste at least 30 characters of a job description or attach a JD file.');
      return;
    }

    setAnalyzing(true);
    try {
      let result: { job: JobDescription };
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('companyName', companyName.trim());
        fd.append('roleTitle', roleTitle.trim());
        fd.append('experienceRequired', experienceRequired.trim());
        result = await apiRequest('/api/jobs/analyze', {
          method: 'POST',
          body: fd,
          isFormData: true,
        });
      } else {
        result = await apiRequest('/api/jobs/analyze', {
          method: 'POST',
          body: {
            companyName: companyName.trim(),
            roleTitle: roleTitle.trim(),
            experienceRequired: experienceRequired.trim(),
            rawText: rawText.trim(),
          },
        });
      }
      setSelectedJobId(result.job.id);
      setCompanyName('');
      setRoleTitle('');
      setRawText('');
      setFile(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze job description.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Job Description Analyzer</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Paste a job posting or upload a PDF/DOCX/TXT document to extract structured requirements and embed it for matching.
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="jd-company" className="block text-xs font-medium text-slate-700 mb-1">
              Company
            </label>
            <input
              id="jd-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Google"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label htmlFor="jd-role" className="block text-xs font-medium text-slate-700 mb-1">
              Job Role
            </label>
            <input
              id="jd-role"
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Backend Software Engineer"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label htmlFor="jd-exp" className="block text-xs font-medium text-slate-700 mb-1">
              Experience Requirement
            </label>
            <input
              id="jd-exp"
              type="text"
              value={experienceRequired}
              onChange={(e) => setExperienceRequired(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
        </div>

        <div>
          <label htmlFor="jd-text" className="block text-xs font-medium text-slate-700 mb-1">
            Paste Job Description
          </label>
          <textarea
            id="jd-text"
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste required skills, preferred skills, responsibilities, and qualifications..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="text-xs text-slate-600 cursor-pointer">
            <span className="font-semibold text-blue-600 hover:underline">
              Or attach JD document (.pdf, .docx, .txt)
            </span>
            <input type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFile} className="sr-only" />
            {file && <span className="ml-2 font-mono text-slate-800">{file.name}</span>}
          </label>

          <button
            type="button"
            disabled={analyzing}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {analyzing ? 'Extracting Requirements...' : 'Extract & Save Job Description'}
          </button>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">Saved Job Descriptions ({jobs.length})</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {jobs.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => setSelectedJobId(job.id)}
                className={`w-full text-left py-3 px-2 rounded-lg transition-colors cursor-pointer ${
                  selectedJob?.id === job.id ? 'bg-blue-50' : 'hover:bg-slate-50'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">{job.roleTitle}</p>
                <p className="text-xs text-slate-500">
                  {job.companyName} · {job.experienceRequired}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
          {selectedJob ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">
                    {selectedJob.companyName} · {selectedJob.experienceRequired}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900">{selectedJob.roleTitle}</h3>
                </div>
                <FileText className="w-5 h-5 text-blue-600 shrink-0" />
              </div>

              <div className="grid sm:grid-cols-2 gap-5 text-xs">
                <div>
                  <p className="font-semibold text-slate-800">Required Technical Skills</p>
                  <p className="mt-1 text-slate-600">
                    {selectedJob.structured.requiredTechnicalSkills.join(' · ') || 'None specified'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Preferred Skills</p>
                  <p className="mt-1 text-slate-600">
                    {selectedJob.structured.preferredTechnicalSkills.join(' · ') || 'None specified'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Languages & Frameworks</p>
                  <p className="mt-1 text-slate-600">
                    {[
                      ...selectedJob.structured.programmingLanguages,
                      ...selectedJob.structured.frameworks,
                    ].join(' · ') || 'None specified'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Tools & Education</p>
                  <p className="mt-1 text-slate-600">
                    {[
                      ...selectedJob.structured.toolsAndTech,
                      ...selectedJob.structured.educationQualifications,
                    ].join(' · ')}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-800">Key Responsibilities</p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {selectedJob.structured.responsibilities.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Select a job description to view extracted fields.</p>
          )}
        </section>
      </div>
    </div>
  );
}

interface JobMatchingViewProps {
  resumes: ResumeRecord[];
  jobs: JobDescription[];
  matches: JobMatch[];
  onRefresh: () => Promise<void>;
}

export function JobMatchingView({
  resumes,
  jobs,
  matches,
  onRefresh,
}: JobMatchingViewProps) {
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id || '');
  const [selectedResumeId, setSelectedResumeId] = useState(resumes[0]?.id || '');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeMatch =
    matches.find((m) => m.jobId === selectedJobId) || matches[0] || null;

  const handleRunMatch = async () => {
    setError(null);
    if (!selectedJobId || !selectedResumeId) {
      setError('Select both a resume and a job description.');
      return;
    }
    setRunning(true);
    try {
      await apiRequest('/api/jobs/match', {
        method: 'POST',
        body: { jobId: selectedJobId, resumeId: selectedResumeId },
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Semantic matching failed.');
    } finally {
      setRunning(false);
    }
  };

  const chartData = activeMatch
    ? [
        { metric: 'Overall', value: activeMatch.overallMatchScore },
        { metric: 'Vector Sim', value: activeMatch.semanticSimilarityPct },
        { metric: 'Tech Skills', value: activeMatch.technicalSkillMatchPct },
        { metric: 'Req Coverage', value: activeMatch.requiredSkillCoveragePct },
        { metric: 'Experience', value: activeMatch.experienceMatchPct },
        { metric: 'Projects', value: activeMatch.projectRelevancePct },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid sm:grid-cols-2 gap-4 flex-1">
          <div>
            <label htmlFor="jm-resume" className="block text-xs font-medium text-slate-700 mb-1">
              Candidate Resume
            </label>
            <select
              id="jm-resume"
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
            <label htmlFor="jm-job" className="block text-xs font-medium text-slate-700 mb-1">
              Target Job Description
            </label>
            <select
              id="jm-job"
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.companyName} — {j.roleTitle}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={running || resumes.length === 0 || jobs.length === 0}
          onClick={handleRunMatch}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <Target className="w-4 h-4" />
          {running ? 'Running Vector Match...' : 'Run Semantic Job Match'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {activeMatch ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">
                  {activeMatch.companyName} · {activeMatch.roleTitle}
                  {activeMatch.isDemoSeed ? ' · Sample Demo Match' : ' · Live Semantic Match'}
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  Resume-to-Job Compatibility Report
                </h3>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold font-mono tabular-nums text-blue-600">
                  {activeMatch.overallMatchScore}%
                </p>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                  Vector Sim {activeMatch.semanticSimilarityPct}% · Req Skills {activeMatch.requiredSkillCoveragePct}%
                </p>
              </div>
            </div>

            <div className="h-60 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="mt-4 text-xs text-slate-500">{activeMatch.methodologyNote}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                Matched Skills ({activeMatch.matchedSkills.length})
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
                {activeMatch.matchedSkills.map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
              {activeMatch.partiallyMatchedSkills.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-700">Partially Matched</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {activeMatch.partiallyMatchedSkills.join(' · ')}
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-amber-700 font-bold text-sm">
                <AlertTriangle className="w-4 h-4" />
                Missing or Weak Skills ({activeMatch.missingSkills.length})
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
                {activeMatch.missingSkills.map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-800">Actionable Recommendations</p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-600 list-disc pl-4">
                  {activeMatch.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Run a semantic match above to compare your resume embeddings against the selected job description.
        </div>
      )}
    </div>
  );
}

interface SkillGapViewProps {
  jobs: JobDescription[];
  plans: SkillGapPlan[];
  onRefresh: () => Promise<void>;
}

export function SkillGapView({ jobs, plans, onRefresh }: SkillGapViewProps) {
  const [jobId, setJobId] = useState(jobs[0]?.id || '');
  const [prepDays, setPrepDays] = useState(28);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePlan = plans.find((p) => p.jobId === jobId) || plans[0] || null;

  const handleAnalyze = async () => {
    setError(null);
    setRunning(true);
    try {
      await apiRequest('/api/skills/gap-analysis', {
        method: 'POST',
        body: { jobId, prepDays },
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Skill gap analysis failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="grid sm:grid-cols-2 gap-4 flex-1">
          <div>
            <label htmlFor="sg-job" className="block text-xs font-medium text-slate-700 mb-1">
              Target Job Description
            </label>
            <select
              id="sg-job"
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.companyName} — {j.roleTitle}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sg-days" className="block text-xs font-medium text-slate-700 mb-1">
              Available Preparation Days
            </label>
            <input
              id="sg-days"
              type="number"
              min={3}
              max={180}
              value={prepDays}
              onChange={(e) => setPrepDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums"
            />
          </div>
        </div>
        <button
          type="button"
          disabled={running || !jobId}
          onClick={handleAnalyze}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {running ? 'Generating Gap Plan...' : 'Detect Skill Gaps'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {activePlan ? (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Strongly Matched', items: activePlan.stronglyMatched, tone: 'text-emerald-700' },
              { title: 'Partially Matched', items: activePlan.partiallyMatched, tone: 'text-blue-700' },
              { title: 'Missing Skills', items: activePlan.missingSkills, tone: 'text-amber-700' },
              { title: 'Additional Skills', items: activePlan.additionalSkills, tone: 'text-slate-700' },
            ].map((bucket) => (
              <div key={bucket.title} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className={`text-xs font-bold ${bucket.tone}`}>
                  {bucket.title} ({bucket.items.length})
                </p>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {bucket.items.join(' · ') || 'None'}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Prioritized Skill Development Plan · {activePlan.roleTitle}
            </h3>
            {activePlan.gapItems.map((item) => (
              <div key={item.skill} className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-bold text-slate-900">{item.skill}</h4>
                    <p className="text-xs text-slate-500">
                      Priority: {item.priority} · Proficiency: {item.requiredProficiency}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-blue-700">
                    Est. {item.estimatedHours} hrs
                  </span>
                </div>
                <p className="text-sm text-slate-700">{item.whyItMatters}</p>
                <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">Learning Topics</p>
                    <ul className="mt-1 space-y-1 text-slate-600 list-disc pl-4">
                      {item.learningTopics.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">Recommended Resources</p>
                    <ul className="mt-1 space-y-1 text-slate-600 list-disc pl-4">
                      {item.recommendedResources.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">Practical Mini-Project</p>
                    <p className="mt-1 text-slate-600">{item.miniProject}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Select a job description and click "Detect Skill Gaps" to generate your prioritized development plan.
        </div>
      )}
    </div>
  );
}
