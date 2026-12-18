import { useState, type FormEvent } from 'react';
import { ArrowLeft, Lock, Mail, User, GraduationCap, Building } from 'lucide-react';
import type { PageRoute } from '../types/app';

interface AuthViewsProps {
  mode: 'login' | 'register';
  onNavigate: (route: PageRoute) => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (payload: {
    fullName: string;
    email: string;
    password: string;
    college: string;
    department: string;
    graduationYear: number;
  }) => Promise<void>;
  onDemoLogin: (role: 'student' | 'admin') => Promise<void>;
  loading: boolean;
  error: string | null;
}

export function AuthViews({
  mode,
  onNavigate,
  onLogin,
  onRegister,
  onDemoLogin,
  loading,
  error,
}: AuthViewsProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [college, setCollege] = useState('National Institute of Technology');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [graduationYear, setGraduationYear] = useState(2026);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!email.trim() || !password.trim()) {
      setLocalError('Please enter both email and password.');
      return;
    }
    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setLocalError('Please enter your full name.');
        return;
      }
      if (password.length < 8) {
        setLocalError('Password must be at least 8 characters long.');
        return;
      }
      await onRegister({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        college: college.trim(),
        department: department.trim(),
        graduationYear,
      });
    } else {
      await onLogin(email.trim(), password);
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to PlacementIQ AI
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <div>
            <p className="text-xs font-semibold text-blue-600">PlacementIQ AI</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Sign in to your workspace' : 'Create student account'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {mode === 'login'
                ? 'Access your resume intelligence, roadmaps, and mock interviews.'
                : 'Start tracking skills, job compatibility, and placement readiness.'}
            </p>
          </div>

          {displayError && (
            <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {displayError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-fullname" className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Riya Verma"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-college" className="block text-xs font-medium text-slate-700 mb-1">
                      College
                    </label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        id="auth-college"
                        type="text"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-gradyear" className="block text-xs font-medium text-slate-700 mb-1">
                      Graduation Year
                    </label>
                    <div className="relative">
                      <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        id="auth-gradyear"
                        type="number"
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(Number(e.target.value))}
                        min={2024}
                        max={2032}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-dept" className="block text-xs font-medium text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    id="auth-dept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                University or Personal Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Student Account'}
            </button>
          </form>

          {/* Clearly Labeled Demo Mode Accounts */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-700">
              Demo Mode Accounts (Seeded Sample Data)
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect the full student journey or placement administrator analytics immediately.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => onDemoLogin('student')}
                className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                Demo Student
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => onDemoLogin('admin')}
                className="px-3 py-2 text-xs font-semibold text-violet-900 bg-violet-100 hover:bg-violet-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                Demo Admin Cell
              </button>
            </div>
          </div>

          <div className="mt-5 text-center text-xs text-slate-600">
            {mode === 'login' ? (
              <>
                New to PlacementIQ AI?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Create student account
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
