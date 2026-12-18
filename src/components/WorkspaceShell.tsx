import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  ClipboardCheck,
  Compass,
  FileSearch,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareCode,
  ShieldCheck,
  Target,
  Upload,
  UserCog,
  X,
} from 'lucide-react';
import type { AuthUser, HealthStatus, PageRoute } from '../types/app';

interface WorkspaceShellProps {
  user: AuthUser;
  health: HealthStatus | null;
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onLogout: () => void;
  children: ReactNode;
}

interface NavItem {
  route: PageRoute;
  label: string;
  icon: typeof LayoutDashboard;
  group: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { route: 'dashboard', label: 'Student Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { route: 'readiness', label: 'Placement Readiness', icon: Award, group: 'Overview' },
  { route: 'resume-upload', label: 'Resume Upload', icon: Upload, group: 'Resume & Jobs' },
  { route: 'resume-analysis', label: 'Resume Analysis', icon: FileSearch, group: 'Resume & Jobs' },
  { route: 'jd-analyzer', label: 'JD Analyzer', icon: FileText, group: 'Resume & Jobs' },
  { route: 'job-matching', label: 'Job Matching', icon: Target, group: 'Resume & Jobs' },
  { route: 'skill-gap', label: 'Skill Gap Analysis', icon: BarChart3, group: 'Resume & Jobs' },
  { route: 'roadmap', label: 'Learning Roadmap', icon: Compass, group: 'Preparation & AI' },
  { route: 'companies', label: 'Company Prep Hub', icon: Building2, group: 'Preparation & AI' },
  { route: 'rag-assistant', label: 'RAG Assistant', icon: BookOpen, group: 'Preparation & AI' },
  { route: 'mock-interview', label: 'AI Mock Interview', icon: MessageSquareCode, group: 'Preparation & AI' },
  { route: 'interview-report', label: 'Interview Reports', icon: ClipboardCheck, group: 'Preparation & AI' },
  { route: 'admin', label: 'Admin Console', icon: ShieldCheck, group: 'Administration', adminOnly: true },
  { route: 'profile', label: 'Profile & Settings', icon: UserCog, group: 'Account' },
];

export function WorkspaceShell({
  user,
  health,
  activeRoute,
  onNavigate,
  onLogout,
  children,
}: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'admin');
  const groups = Array.from(new Set(visibleItems.map((i) => i.group)));
  const currentItem = visibleItems.find((i) => i.route === activeRoute);

  const avatarSrc =
    user.role === 'admin'
      ? '/src/assets/images/avatar_admin_demo_1797582807691.jpg'
      : '/src/assets/images/avatar_student_demo_1797582807710.jpg';

  const handleNav = (route: PageRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1120] text-slate-300">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          PlacementIQ AI
        </button>
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group}>
            <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-500">{group}</p>
            <div className="space-y-0.5">
              {visibleItems
                .filter((item) => item.group === group)
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNav(item.route)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800/80">
        <div className="flex items-center gap-3">
          <img
            src={avatarSrc}
            alt={user.fullName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{user.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {user.role === 'admin' ? 'Placement Admin' : 'Student'} · {user.isDemo ? 'Demo Mode' : 'Live Account'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                Workspace / {currentItem?.group || 'PlacementIQ AI'}
              </p>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {currentItem?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-500">
              {health?.aiConfigured ? 'Live Gemini AI Connected' : 'Demo & Deterministic Mode'}
            </span>
            {user.role === 'admin' && activeRoute !== 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Admin Console
              </button>
            )}
          </div>
        </header>

        {health && !health.aiConfigured && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>AI Setup Notice:</strong> Server-side <code className="font-mono">GEMINI_API_KEY</code> is not currently configured in Settings &gt; Secrets. Seeded Demo Mode data, PDF/DOCX extraction, and skill matching remain available, while live Gemini AI generation will prompt for configuration.
            </span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
