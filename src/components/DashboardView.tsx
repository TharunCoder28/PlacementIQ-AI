import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
} from 'recharts';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckSquare,
  FileSearch,
  MessageSquareCode,
  Square,
  Target,
} from 'lucide-react';
import type { AuthUser, DashboardPayload, PageRoute } from '../types/app';

interface DashboardViewProps {
  user: AuthUser;
  data: DashboardPayload | null;
  loading: boolean;
  onNavigate: (route: PageRoute) => void;
  onToggleTask: (taskId: string, completed: boolean) => Promise<void>;
}

export function DashboardView({
  user,
  data,
  loading,
  onNavigate,
  onToggleTask,
}: DashboardViewProps) {
  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-xl bg-slate-200" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-slate-200" />
      </div>
    );
  }

  const {
    profile,
    metrics,
    readiness,
    latestAnalysis,
    latestMatch,
    latestGap,
    activeRoadmap,
    recentInterviews,
    recommendedJobs,
    announcements,
  } = data;

  const radarData = [
    ...readiness.strongestAreas,
    ...readiness.weakestAreas.filter(
      (w) => !readiness.strongestAreas.some((s) => s.key === w.key)
    ),
  ].map((area) => ({
    subject: area.label.replace(' Compatibility', '').replace(' Progress', ''),
    score: area.score,
  }));

  return (
    <div className="space-y-8">
      {/* A. Personalized Welcome */}
      <section className="rounded-2xl bg-[#0B1120] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs text-blue-300 font-medium">
            {profile?.department || 'Engineering'} · Class of {profile?.graduationYear || 2026}
            {user.isDemo ? ' · Demo Workspace' : ''}
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
            Welcome back, {user.fullName}
          </h2>
          <p className="mt-2 text-sm text-slate-300 max-w-2xl">
            Target roles: {profile?.preferredRoles.join(', ') || 'Software Engineer'} · Target companies:{' '}
            {profile?.targetCompanies.join(', ') || 'Configure in Profile'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('resume-upload')}
            className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Upload Resume
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mock-interview')}
            className="px-4 py-2.5 text-xs font-semibold text-slate-200 border border-slate-700 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Start Mock Interview
          </button>
        </div>
      </section>

      {/* Top 6 Metric Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          {
            label: 'Resume Score',
            value: metrics.resumeScore !== null ? `${metrics.resumeScore}/100` : '—',
            sub: 'Est. ATS review',
            route: 'resume-analysis' as PageRoute,
          },
          {
            label: 'Job Match Score',
            value: metrics.jobMatchScore !== null ? `${metrics.jobMatchScore}%` : '—',
            sub: latestMatch ? latestMatch.companyName : 'Run match',
            route: 'job-matching' as PageRoute,
          },
          {
            label: 'Skills Identified',
            value: String(metrics.skillsIdentified),
            sub: 'From profile & resume',
            route: 'profile' as PageRoute,
          },
          {
            label: 'Skills to Improve',
            value: String(metrics.skillsToImprove),
            sub: 'Priority gaps',
            route: 'skill-gap' as PageRoute,
          },
          {
            label: 'Mock Interviews',
            value: String(metrics.mockInterviewsCompleted),
            sub: 'Completed rounds',
            route: 'interview-report' as PageRoute,
          },
          {
            label: 'Learning Progress',
            value: `${metrics.learningProgressPct}%`,
            sub: 'Roadmap tasks',
            route: 'roadmap' as PageRoute,
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.route)}
            className="text-left rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300 transition-colors cursor-pointer"
          >
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {card.value}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 truncate">{card.sub}</p>
          </button>
        ))}
      </section>

      {/* Main 2-Column Overview: Readiness + Resume/Skill Gap */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Placement Readiness Progress */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Placement Readiness Indicator</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {readiness.level} · Weighted preparation benchmark
                </p>
              </div>
              <span className="text-2xl font-bold font-mono tabular-nums text-blue-600">
                {readiness.overallScore}/100
              </span>
            </div>

            <div className="h-60 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#475569' }} />
                  <Radar
                    dataKey="score"
                    stroke="#2563eb"
                    fill="#2563eb"
                    fillOpacity={0.2}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <p className="text-[11px] text-slate-500">
              Measures preparation depth, not hiring probability.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('readiness')}
              className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap cursor-pointer"
            >
              Full Breakdown
            </button>
          </div>
        </section>

        {/* Resume Analysis & Skill Gap Overview */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <FileSearch className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Resume Analysis Overview</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('resume-analysis')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Inspect Report <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {latestAnalysis ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-slate-500">
                  Target Role: {latestAnalysis.targetRole} · Est. ATS Score{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {latestAnalysis.estimatedAtsScore}/100
                  </span>
                  {latestAnalysis.isDemoSeed ? ' · Sample Demo Report' : ''}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {latestAnalysis.overallAssessment}
                </p>
                <p className="text-xs text-slate-500">
                  Missing keywords: {latestAnalysis.missingKeywords.join(' · ')}
                </p>
              </div>
            ) : (
              <div className="mt-4 text-sm text-slate-600">
                No resume analysis yet. Upload a PDF/DOCX resume and run AI analysis to inspect ATS compatibility and bullet improvements.
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Target className="w-4 h-4 text-violet-600" />
                <h3 className="text-base font-bold text-slate-900">Skill Gap Snapshot</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('skill-gap')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                View Plan <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {latestGap ? (
              <div className="mt-4 grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-emerald-700 mb-1.5">
                    Strongly Matched ({latestGap.stronglyMatched.length})
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    {latestGap.stronglyMatched.join(' · ') || 'None yet'}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-amber-700 mb-1.5">
                    Missing Skills ({latestGap.missingSkills.length})
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    {latestGap.missingSkills.join(' · ') || 'All matched'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                Compare your skills against a job description to generate a prioritized skill gap plan.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Weekly Roadmap Tasks + Recommended Jobs */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Upcoming Preparation Tasks */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Weekly Learning Roadmap</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeRoadmap
                  ? `${activeRoadmap.targetCompany} · ${activeRoadmap.targetRole}`
                  : 'Generate a personalized roadmap'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Open Full Roadmap
            </button>
          </div>

          {activeRoadmap ? (
            <div className="mt-4 divide-y divide-slate-100">
              {activeRoadmap.tasks.slice(0, 5).map((task) => (
                <div key={task.id} className="py-3 flex items-start gap-3">
                  <button
                    type="button"
                    aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                    onClick={() => onToggleTask(task.id, !task.completed)}
                    className="mt-0.5 text-blue-600 hover:text-blue-700 cursor-pointer shrink-0"
                  >
                    {task.completed ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Week {task.week} · {task.dayLabel} · {task.category} · {task.estimatedMinutes} min
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg cursor-pointer"
              >
                Create Learning Roadmap
              </button>
            </div>
          )}
        </section>

        {/* Recommended Job Opportunities & Mentor */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-bold text-slate-900">Recommended Job Profiles</h3>
              <button
                type="button"
                onClick={() => onNavigate('job-matching')}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Compare JD
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {recommendedJobs.map((job) => (
                <div key={job.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{job.roleTitle}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {job.companyName} · {job.experienceRequired}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('job-matching')}
                    className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    Match
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-bold text-slate-900">AI Placement Mentor & Prep Shortcuts</h3>
            <p className="mt-1 text-xs text-slate-500">
              Practice with cited CS notes or simulate a company interview round.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('rag-assistant')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 hover:border-blue-300 rounded-lg cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                RAG Notes QA
              </button>
              <button
                type="button"
                onClick={() => onNavigate('companies')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 hover:border-blue-300 rounded-lg cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-violet-600 shrink-0" />
                Company Hub
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mock-interview')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 hover:border-blue-300 rounded-lg cursor-pointer"
              >
                <MessageSquareCode className="w-4 h-4 text-blue-600 shrink-0" />
                Mock Interview
              </button>
              <button
                type="button"
                onClick={() => onNavigate('readiness')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-800 border border-slate-200 hover:border-blue-300 rounded-lg cursor-pointer"
              >
                <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                Readiness Score
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Recent Mock Interviews & Placement Announcements */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Recent Mock Interview Results</h3>
            <button
              type="button"
              onClick={() => onNavigate('interview-report')}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              All Reports
            </button>
          </div>
          {recentInterviews.length ? (
            <div className="mt-4 divide-y divide-slate-100">
              {recentInterviews.map((sess) => (
                <div key={sess.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {sess.company} · {sess.role}
                    </p>
                    <p className="text-xs text-slate-500">
                      {sess.interviewType} · {sess.difficulty} ·{' '}
                      {sess.status === 'completed' ? 'Completed' : 'In Progress'}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                    {sess.finalReport ? `${sess.finalReport.overallScore}/100` : 'Active'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">No mock interviews completed yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-slate-900">Placement Cell Announcements</h3>
          <div className="mt-4 divide-y divide-slate-100">
            {announcements.map((ann) => (
              <div key={ann.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{ann.title}</p>
                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                    Due {ann.deadline}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{ann.body}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {ann.company} · Posted by {ann.createdBy}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
