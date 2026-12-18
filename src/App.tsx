import { useCallback, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from './lib/api';
import type {
  AdminAnalyticsPayload,
  AuthUser,
  CompanyProfile,
  DashboardPayload,
  HealthStatus,
  InterviewSession,
  JobDescription,
  JobMatch,
  KnowledgeDocSummary,
  LearningRoadmap,
  PageRoute,
  ResumeAnalysis,
  ResumeRecord,
  SkillGapPlan,
} from './types/app';
import { LandingPage } from './components/LandingPage';
import { AuthViews } from './components/AuthViews';
import { WorkspaceShell } from './components/WorkspaceShell';
import { DashboardView } from './components/DashboardView';
import { ResumeAnalysisView, ResumeUploadView } from './components/ResumeModules';
import {
  JobAnalyzerView,
  JobMatchingView,
  SkillGapView,
} from './components/JobsAndSkillsModules';
import {
  CompanyPrepView,
  LearningRoadmapView,
} from './components/RoadmapAndCompaniesModules';
import {
  InterviewReportView,
  MockInterviewView,
  RagAssistantView,
} from './components/RagAndInterviewModules';
import {
  AdminDashboardView,
  PlacementReadinessView,
  ProfileSettingsView,
} from './components/ReadinessAdminProfileModules';

export default function App() {
  const [route, setRoute] = useState<PageRoute>('landing');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [analyses, setAnalyses] = useState<ResumeAnalysis[]>([]);
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [skillGapPlans, setSkillGapPlans] = useState<SkillGapPlan[]>([]);
  const [roadmaps, setRoadmaps] = useState<LearningRoadmap[]>([]);
  const [companies, setCompanies] = useState<CompanyProfile[]>([]);
  const [ragDocs, setRagDocs] = useState<KnowledgeDocSummary[]>([]);
  const [interviews, setInterviews] = useState<InterviewSession[]>([]);
  const [adminAnalytics, setAdminAnalytics] = useState<AdminAnalyticsPayload | null>(null);

  useEffect(() => {
    apiRequest<HealthStatus>('/api/health')
      .then(setHealth)
      .catch(() => setHealth({ ok: false, aiConfigured: false, pythonBackendConfigured: false, mode: 'unknown' }));
  }, []);

  const refreshWorkspace = useCallback(async (currentUser: AuthUser) => {
    setWorkspaceLoading(true);
    try {
      const [
        dashRes,
        resumeRes,
        jobsRes,
        matchesRes,
        gapsRes,
        roadmapRes,
        compRes,
        ragRes,
        intRes,
      ] = await Promise.all([
        apiRequest<DashboardPayload>('/api/student/dashboard'),
        apiRequest<{ resumes: ResumeRecord[]; analyses: ResumeAnalysis[] }>('/api/resume/history'),
        apiRequest<{ jobs: JobDescription[] }>('/api/jobs'),
        apiRequest<{ matches: JobMatch[] }>('/api/jobs/matches'),
        apiRequest<{ plans: SkillGapPlan[] }>('/api/skills/recommendations'),
        apiRequest<{ roadmaps: LearningRoadmap[] }>('/api/roadmap'),
        apiRequest<{ companies: CompanyProfile[] }>('/api/companies'),
        apiRequest<{ documents: KnowledgeDocSummary[] }>('/api/rag/documents'),
        apiRequest<{ sessions: InterviewSession[] }>('/api/interview/history'),
      ]);

      setDashboard(dashRes);
      setResumes(resumeRes.resumes);
      setAnalyses(resumeRes.analyses);
      setJobs(jobsRes.jobs);
      setMatches(matchesRes.matches);
      setSkillGapPlans(gapsRes.plans);
      setRoadmaps(roadmapRes.roadmaps);
      setCompanies(compRes.companies);
      setRagDocs(ragRes.documents);
      setInterviews(intRes.sessions);

      if (currentUser.role === 'admin') {
        const adminRes = await apiRequest<AdminAnalyticsPayload>('/api/admin/analytics');
        setAdminAnalytics(adminRes);
      } else {
        setAdminAnalytics(null);
      }
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  const completeSignIn = useCallback(
    async (token: string, loggedInUser: AuthUser, nextRoute?: PageRoute) => {
      setAuthToken(token);
      setUser(loggedInUser);
      setAuthError(null);
      await refreshWorkspace(loggedInUser);
      setRoute(nextRoute || (loggedInUser.role === 'admin' ? 'admin' : 'dashboard'));
    },
    [refreshWorkspace]
  );

  const handleLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      await completeSignIn(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (payload: {
    fullName: string;
    email: string;
    password: string;
    college: string;
    department: string;
    graduationYear: number;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: payload,
      });
      await completeSignIn(res.token, res.user, 'dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = useCallback(
    async (role: 'student' | 'admin') => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const creds =
          role === 'admin'
            ? { email: 'admin.cell@demo.edu', password: 'DemoAdmin@2026' }
            : { email: 'aarav.sharma@demo.edu', password: 'DemoStudent@2026' };
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: creds,
        });
        await completeSignIn(res.token, res.user, role === 'admin' ? 'admin' : 'dashboard');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Demo login failed.');
      } finally {
        setAuthLoading(false);
      }
    },
    [completeSignIn]
  );

  const [autostartDone, setAutostartDone] = useState(false);

  // Support ?autostart=1 for automated test navigation into demo workspace (once on mount)
  useEffect(() => {
    if (autostartDone) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !user) {
      setAutostartDone(true);
      handleDemoLogin('student');
    } else {
      setAutostartDone(true);
    }
  }, [autostartDone, handleDemoLogin, user]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setDashboard(null);
    setAdminAnalytics(null);
    setRoute('landing');
  };

  const handleNavigate = (next: PageRoute) => {
    if (!user && !['landing', 'login', 'register'].includes(next)) {
      setRoute('login');
      return;
    }
    if (next === 'admin' && user?.role !== 'admin') {
      setRoute('dashboard');
      return;
    }
    setAuthError(null);
    setRoute(next);
  };

  const handleToggleRoadmapTask = async (taskId: string, completed: boolean) => {
    if (!user) return;
    await apiRequest(`/api/roadmap/tasks/${taskId}`, {
      method: 'PUT',
      body: { completed },
    });
    await refreshWorkspace(user);
  };

  if (!user || route === 'landing' || route === 'login' || route === 'register') {
    if (route === 'login' || route === 'register') {
      return (
        <AuthViews
          mode={route}
          onNavigate={handleNavigate}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onDemoLogin={handleDemoLogin}
          loading={authLoading}
          error={authError}
        />
      );
    }
    return (
      <LandingPage
        onNavigate={handleNavigate}
        onDemoLogin={handleDemoLogin}
        demoLoading={authLoading}
      />
    );
  }

  return (
    <WorkspaceShell
      user={user}
      health={health}
      activeRoute={route}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      {route === 'dashboard' && (
        <DashboardView
          user={user}
          data={dashboard}
          loading={workspaceLoading}
          onNavigate={handleNavigate}
          onToggleTask={handleToggleRoadmapTask}
        />
      )}

      {route === 'resume-upload' && (
        <ResumeUploadView
          resumes={resumes}
          profile={dashboard?.profile || null}
          onRefresh={() => refreshWorkspace(user)}
          onNavigate={handleNavigate}
        />
      )}

      {route === 'resume-analysis' && (
        <ResumeAnalysisView
          resumes={resumes}
          analyses={analyses}
          onRefresh={() => refreshWorkspace(user)}
        />
      )}

      {route === 'jd-analyzer' && (
        <JobAnalyzerView jobs={jobs} onRefresh={() => refreshWorkspace(user)} />
      )}

      {route === 'job-matching' && (
        <JobMatchingView
          resumes={resumes}
          jobs={jobs}
          matches={matches}
          onRefresh={() => refreshWorkspace(user)}
        />
      )}

      {route === 'skill-gap' && (
        <SkillGapView
          jobs={jobs}
          plans={skillGapPlans}
          onRefresh={() => refreshWorkspace(user)}
        />
      )}

      {route === 'roadmap' && (
        <LearningRoadmapView
          roadmaps={roadmaps}
          companies={companies}
          onToggleTask={handleToggleRoadmapTask}
          onRefresh={() => refreshWorkspace(user)}
        />
      )}

      {route === 'companies' && (
        <CompanyPrepView companies={companies} onRefresh={() => refreshWorkspace(user)} />
      )}

      {route === 'rag-assistant' && (
        <RagAssistantView documents={ragDocs} onRefresh={() => refreshWorkspace(user)} />
      )}

      {route === 'mock-interview' && (
        <MockInterviewView
          companies={companies}
          sessions={interviews}
          onRefresh={() => refreshWorkspace(user)}
          onNavigate={handleNavigate}
        />
      )}

      {route === 'interview-report' && (
        <InterviewReportView sessions={interviews} onNavigate={handleNavigate} />
      )}

      {route === 'readiness' && (
        <PlacementReadinessView dashboard={dashboard} onNavigate={handleNavigate} />
      )}

      {route === 'admin' && user.role === 'admin' && (
        <AdminDashboardView
          analytics={adminAnalytics}
          onRefresh={() => refreshWorkspace(user)}
        />
      )}

      {route === 'profile' && (
        <ProfileSettingsView
          profile={dashboard?.profile || null}
          onRefresh={() => refreshWorkspace(user)}
        />
      )}
    </WorkspaceShell>
  );
}
