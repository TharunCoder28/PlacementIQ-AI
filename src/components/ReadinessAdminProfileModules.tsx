import { useState, type FormEvent } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Award, CheckCircle2, Megaphone, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  AdminAnalyticsPayload,
  DashboardPayload,
  PageRoute,
  StudentProfile,
} from '../types/app';

interface PlacementReadinessViewProps {
  dashboard: DashboardPayload | null;
  onNavigate: (route: PageRoute) => void;
}

export function PlacementReadinessView({ dashboard, onNavigate }: PlacementReadinessViewProps) {
  if (!dashboard) {
    return <p className="text-sm text-slate-500">Loading placement readiness metrics...</p>;
  }

  const { readiness, metrics } = dashboard;
  const allDims = [
    ...readiness.strongestAreas,
    ...readiness.weakestAreas.filter(
      (w) => !readiness.strongestAreas.some((s) => s.key === w.key)
    ),
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <Award className="w-6 h-6 text-blue-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Documented Weighted Preparation Benchmark</p>
              <h2 className="text-2xl font-bold text-slate-900">
                {readiness.level} · {readiness.overallScore} / 100
              </h2>
            </div>
          </div>
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 max-w-md">
            {readiness.methodologyNote}
          </p>
        </div>

        <div className="h-64 mt-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={allDims}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="score" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-emerald-700">Strongest Areas</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {readiness.strongestAreas.map((a) => (
              <div key={a.key} className="py-2.5 flex items-center justify-between text-sm">
                <span className="text-slate-800 font-medium">{a.label}</span>
                <span className="font-mono tabular-nums font-bold text-emerald-700">
                  {a.score}/100
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-amber-700">Weakest Areas & Next Actions</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {readiness.weakestAreas.map((a) => (
              <div key={a.key} className="py-2.5 flex items-center justify-between text-sm">
                <span className="text-slate-800 font-medium">{a.label}</span>
                <span className="font-mono tabular-nums font-bold text-amber-700">
                  {a.score}/100
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg cursor-pointer"
            >
              Advance Roadmap ({metrics.learningProgressPct}%)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mock-interview')}
              className="px-3 py-1.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg cursor-pointer"
            >
              Practice Mock Interview
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

interface AdminDashboardViewProps {
  analytics: AdminAnalyticsPayload | null;
  onRefresh: () => Promise<void>;
}

export function AdminDashboardView({ analytics, onRefresh }: AdminDashboardViewProps) {
  const [annTitle, setAnnTitle] = useState('');
  const [annCompany, setAnnCompany] = useState('');
  const [annDeadline, setAnnDeadline] = useState('2026-12-30');
  const [annBody, setAnnBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  if (!analytics) {
    return <p className="text-sm text-slate-500">Loading Placement Cell Analytics...</p>;
  }

  const handlePostAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!annTitle.trim() || !annCompany.trim() || !annBody.trim()) {
      setError('Fill in announcement title, company, and details.');
      return;
    }
    setPosting(true);
    try {
      await apiRequest('/api/admin/announcements', {
        method: 'POST',
        body: {
          title: annTitle.trim(),
          company: annCompany.trim(),
          deadline: annDeadline.trim(),
          body: annBody.trim(),
        },
      });
      setAnnTitle('');
      setAnnCompany('');
      setAnnBody('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish announcement.');
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove announcement.');
    }
  };

  const filteredStudents = analytics.students.filter(
    (s) =>
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#0B1120] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-violet-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-xl font-bold">Placement Cell Administrator Console</h2>
            <p className="text-xs text-slate-300 mt-1">
              Aggregated cohort analytics and drive management. Private student resume texts remain restricted to individual owners.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Students', val: analytics.totals.totalStudents },
          { label: 'Active Students', val: analytics.totals.activeStudents },
          { label: 'Resume Analyses', val: analytics.totals.resumeAnalyses },
          { label: 'Avg Prep Progress', val: `${analytics.totals.avgPreparationProgress}%` },
          { label: 'Mock Interviews', val: analytics.totals.mockInterviewsCompleted },
          { label: 'Job Profiles', val: analytics.totals.jobDescriptionsManaged },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">{kpi.label}</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {kpi.val}
            </p>
          </div>
        ))}
      </section>

      {/* Charts: Top Targeted Companies & Common Skill Gaps */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-bold text-slate-900">Most Targeted Companies</h3>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.topTargetedCompanies}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-bold text-slate-900">Common Cohort Skill Gaps</h3>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.commonSkillGaps}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="skill" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Student Preparation Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">
            Student Cohort Readiness ({filteredStudents.length})
          </h3>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by student or department..."
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 w-64"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Student</th>
                <th className="py-2.5 pr-4 font-semibold">Department</th>
                <th className="py-2.5 pr-4 font-semibold text-right">CGPA</th>
                <th className="py-2.5 pr-4 font-semibold text-right">Est. Resume</th>
                <th className="py-2.5 pr-4 font-semibold text-right">Mocks</th>
                <th className="py-2.5 font-semibold text-right">Roadmap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900">{s.fullName}</p>
                    <p className="text-[11px] text-slate-500">{s.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-700">{s.department}</td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">{s.cgpa.toFixed(2)}</td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">
                    {s.latestResumeScore !== null ? `${s.latestResumeScore}/100` : '—'}
                  </td>
                  <td className="py-3 pr-4 text-right font-mono tabular-nums">
                    {s.interviewsCompleted}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums font-semibold text-blue-700">
                    {s.roadmapProgressPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Announcements Manager */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Publish Placement Announcement</h3>
          </div>
          {error && <p className="text-xs text-red-700 mb-3">{error}</p>}
          <form onSubmit={handlePostAnnouncement} className="space-y-3">
            <input
              type="text"
              placeholder="Announcement Title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Company / Organizer"
                value={annCompany}
                onChange={(e) => setAnnCompany(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
              <input
                type="date"
                value={annDeadline}
                onChange={(e) => setAnnDeadline(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Eligibility criteria, instructions, or schedule..."
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <button
              type="submit"
              disabled={posting}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer"
            >
              {posting ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-bold text-slate-900">Active Announcements</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {analytics.announcements.map((a) => (
              <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{a.body}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {a.company} · Due {a.deadline}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete announcement "${a.title}"`}
                  onClick={() => handleDeleteAnnouncement(a.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

interface ProfileSettingsViewProps {
  profile: StudentProfile | null;
  onRefresh: () => Promise<void>;
}

export function ProfileSettingsView({ profile, onRefresh }: ProfileSettingsViewProps) {
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [department, setDepartment] = useState(profile?.department || '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || 2026);
  const [cgpa, setCgpa] = useState(profile?.cgpa || 8.0);
  const [technicalSkills, setTechnicalSkills] = useState(
    (profile?.technicalSkills || []).join(', ')
  );
  const [programmingLanguages, setProgrammingLanguages] = useState(
    (profile?.programmingLanguages || []).join(', ')
  );
  const [frameworks, setFrameworks] = useState((profile?.frameworks || []).join(', '));
  const [certifications, setCertifications] = useState(
    (profile?.certifications || []).join(', ')
  );
  const [preferredRoles, setPreferredRoles] = useState(
    (profile?.preferredRoles || []).join(', ')
  );
  const [targetCompanies, setTargetCompanies] = useState(
    (profile?.targetCompanies || []).join(', ')
  );
  const [dsaScore, setDsaScore] = useState(profile?.dsaScore || 65);
  const [coreCsScore, setCoreCsScore] = useState(profile?.coreCsScore || 70);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const splitList = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
      await apiRequest('/api/profile', {
        method: 'PUT',
        body: {
          fullName: fullName.trim(),
          college: college.trim(),
          department: department.trim(),
          graduationYear: Number(graduationYear),
          cgpa: Number(cgpa),
          technicalSkills: splitList(technicalSkills),
          programmingLanguages: splitList(programmingLanguages),
          frameworks: splitList(frameworks),
          certifications: splitList(certifications),
          preferredRoles: splitList(preferredRoles),
          targetCompanies: splitList(targetCompanies),
          dsaScore: Number(dsaScore),
          coreCsScore: Number(coreCsScore),
        },
      });
      setSavedMsg('Profile and career preferences saved.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
          <UserCog className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Student Career Profile & Settings</h2>
            <p className="text-xs text-slate-500">
              Keep your academic details, technical skills, and target companies up to date for personalized matching.
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label htmlFor="prof-college" className="block text-xs font-medium text-slate-700 mb-1">
                College
              </label>
              <input
                id="prof-college"
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label htmlFor="prof-dept" className="block text-xs font-medium text-slate-700 mb-1">
                Department
              </label>
              <input
                id="prof-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-year" className="block text-xs font-medium text-slate-700 mb-1">
                  Grad Year
                </label>
                <input
                  id="prof-year"
                  type="number"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="prof-cgpa" className="block text-xs font-medium text-slate-700 mb-1">
                  CGPA
                </label>
                <input
                  id="prof-cgpa"
                  type="number"
                  step={0.01}
                  min={0}
                  max={10}
                  value={cgpa}
                  onChange={(e) => setCgpa(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-langs" className="block text-xs font-medium text-slate-700 mb-1">
                Programming Languages (comma separated)
              </label>
              <input
                id="prof-langs"
                type="text"
                value={programmingLanguages}
                onChange={(e) => setProgrammingLanguages(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label htmlFor="prof-fw" className="block text-xs font-medium text-slate-700 mb-1">
                Frameworks & Libraries
              </label>
              <input
                id="prof-fw"
                type="text"
                value={frameworks}
                onChange={(e) => setFrameworks(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-skills" className="block text-xs font-medium text-slate-700 mb-1">
              Technical Skills & Tools
            </label>
            <input
              id="prof-skills"
              type="text"
              value={technicalSkills}
              onChange={(e) => setTechnicalSkills(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-roles" className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Job Roles
              </label>
              <input
                id="prof-roles"
                type="text"
                value={preferredRoles}
                onChange={(e) => setPreferredRoles(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label htmlFor="prof-companies" className="block text-xs font-medium text-slate-700 mb-1">
                Target Companies
              </label>
              <input
                id="prof-companies"
                type="text"
                value={targetCompanies}
                onChange={(e) => setTargetCompanies(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-certs" className="block text-xs font-medium text-slate-700 mb-1">
              Certifications
            </label>
            <input
              id="prof-certs"
              type="text"
              value={certifications}
              onChange={(e) => setCertifications(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label htmlFor="prof-dsa" className="block text-xs font-medium text-slate-700 mb-1">
                Self-Assessed DSA Preparation ({dsaScore}/100)
              </label>
              <input
                id="prof-dsa"
                type="range"
                min={0}
                max={100}
                value={dsaScore}
                onChange={(e) => setDsaScore(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="prof-cs" className="block text-xs font-medium text-slate-700 mb-1">
                Core CS Fundamentals ({coreCsScore}/100)
              </label>
              <input
                id="prof-cs"
                type="range"
                min={0}
                max={100}
                value={coreCsScore}
                onChange={(e) => setCoreCsScore(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving Profile...' : 'Save Career Profile'}
          </button>
        </form>
      </section>
    </div>
  );
}
