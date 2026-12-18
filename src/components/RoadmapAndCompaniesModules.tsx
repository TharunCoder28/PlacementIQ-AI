import { useState } from 'react';
import { Building2, CheckSquare, Compass, Plus, Sparkles, Square } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { CompanyProfile, LearningRoadmap } from '../types/app';

interface LearningRoadmapViewProps {
  roadmaps: LearningRoadmap[];
  companies: CompanyProfile[];
  onToggleTask: (taskId: string, completed: boolean) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function LearningRoadmapView({
  roadmaps,
  companies,
  onToggleTask,
  onRefresh,
}: LearningRoadmapViewProps) {
  const [targetCompany, setTargetCompany] = useState(companies[0]?.name || 'Amazon');
  const [targetRole, setTargetRole] = useState('Backend Python & AI Engineer');
  const [prepDays, setPrepDays] = useState(28);
  const [hoursPerDay, setHoursPerDay] = useState(2.5);
  const [prepLevel, setPrepLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const activeRoadmap = roadmaps[0] || null;

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      await apiRequest('/api/roadmap/generate', {
        method: 'POST',
        body: { targetCompany, targetRole, prepDays, hoursPerDay, prepLevel },
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate learning roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const totalTasks = activeRoadmap?.tasks.length || 0;
  const completedTasks = activeRoadmap?.tasks.filter((t) => t.completed).length || 0;
  const progressPct = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const filteredTasks = (activeRoadmap?.tasks || []).filter(
    (t) => categoryFilter === 'All' || t.category === categoryFilter
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">Personalized AI Learning Roadmap</h2>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="rm-company" className="block text-xs font-medium text-slate-700 mb-1">
              Target Company
            </label>
            <input
              id="rm-company"
              type="text"
              value={targetCompany}
              onChange={(e) => setTargetCompany(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label htmlFor="rm-role" className="block text-xs font-medium text-slate-700 mb-1">
              Target Role
            </label>
            <input
              id="rm-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label htmlFor="rm-days" className="block text-xs font-medium text-slate-700 mb-1">
              Prep Days
            </label>
            <input
              id="rm-days"
              type="number"
              min={7}
              max={90}
              value={prepDays}
              onChange={(e) => setPrepDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="rm-hours" className="block text-xs font-medium text-slate-700 mb-1">
              Hours / Day
            </label>
            <input
              id="rm-hours"
              type="number"
              step={0.5}
              min={0.5}
              max={12}
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="rm-level" className="block text-xs font-medium text-slate-700 mb-1">
              Level
            </label>
            <select
              id="rm-level"
              value={prepLevel}
              onChange={(e) =>
                setPrepLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={generating}
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {generating ? 'Building Personalized Schedule...' : 'Generate / Regenerate Roadmap'}
        </button>
      </section>

      {activeRoadmap ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {activeRoadmap.targetCompany} · {activeRoadmap.prepDays} days ·{' '}
                  {activeRoadmap.hoursPerDay} hrs/day · {activeRoadmap.prepLevel}
                  {activeRoadmap.isDemoSeed ? ' · Sample Demo Roadmap' : ''}
                </p>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {activeRoadmap.targetRole} Study Plan
                </h3>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold font-mono tabular-nums text-blue-600">
                  {progressPct}%
                </p>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {completedTasks} / {totalTasks} tasks completed
                </p>
              </div>
            </div>
            <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeRoadmap.weeklyMilestones.map((w) => (
                <div key={w.week} className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs font-mono font-semibold text-blue-700">Week {w.week}</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{w.theme}</p>
                  <p className="mt-1 text-xs text-slate-600">{w.outcome}</p>
                </div>
              ))}
            </div>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h4 className="text-sm font-bold text-slate-900">Daily & Weekly Tasks</h4>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {['All', 'DSA', 'Core CS', 'Tech Skill', 'Project', 'Interview Prep', 'Revision'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="mt-2 divide-y divide-slate-100">
              {filteredTasks.map((task) => (
                <div key={task.id} className="py-3.5 flex items-start gap-3">
                  <button
                    type="button"
                    aria-label={`Toggle task "${task.title}"`}
                    onClick={() => onToggleTask(task.id, !task.completed)}
                    className="mt-0.5 text-blue-600 cursor-pointer shrink-0"
                  >
                    {task.completed ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p
                        className={`text-sm font-semibold ${
                          task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </p>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        Week {task.week} · {task.dayLabel} · {task.estimatedMinutes} min
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{task.description}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Category: {task.category}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Configure your target company and time budget above to generate your learning roadmap.
        </div>
      )}
    </div>
  );
}

interface CompanyPrepViewProps {
  companies: CompanyProfile[];
  onRefresh: () => Promise<void>;
}

export function CompanyPrepView({ companies, onRefresh }: CompanyPrepViewProps) {
  const [selectedId, setSelectedId] = useState(companies[0]?.id || '');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSector, setNewSector] = useState('');
  const [newOverview, setNewOverview] = useState('');
  const [newRoles, setNewRoles] = useState('Software Engineer');
  const [newSkills, setNewSkills] = useState('Python, SQL, Data Structures, REST APIs');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.sector.toLowerCase().includes(search.toLowerCase())
  );

  const active =
    companies.find((c) => c.id === selectedId) || filtered[0] || companies[0] || null;

  const handleAddCompany = async () => {
    setError(null);
    if (!newName.trim() || !newSector.trim() || newOverview.trim().length < 10) {
      setError('Provide company name, sector, and a brief overview.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ company: CompanyProfile }>('/api/companies', {
        method: 'POST',
        body: {
          name: newName.trim(),
          sector: newSector.trim(),
          overview: newOverview.trim(),
          commonRoles: newRoles.split(',').map((s) => s.trim()).filter(Boolean),
          requiredTechnicalSkills: newSkills.split(',').map((s) => s.trim()).filter(Boolean),
        },
      });
      setSelectedId(res.company.id);
      setShowAdd(false);
      setNewName('');
      setNewSector('');
      setNewOverview('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add company.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-[220px] max-w-sm">
          <label htmlFor="comp-search" className="sr-only">
            Filter companies
          </label>
          <input
            id="comp-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter companies by name or sector..."
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Target Company
        </button>
      </div>

      {showAdd && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Add Configurable Target Company</h3>
          {error && <p className="text-xs text-red-700">{error}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Company Name (e.g. Atlassian)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <input
              type="text"
              placeholder="Sector (e.g. Enterprise Collaboration SaaS)"
              value={newSector}
              onChange={(e) => setNewSector(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <input
              type="text"
              placeholder="Common Roles (comma separated)"
              value={newRoles}
              onChange={(e) => setNewRoles(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
            <input
              type="text"
              placeholder="Required Skills (comma separated)"
              value={newSkills}
              onChange={(e) => setNewSkills(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Company overview & interview focus..."
            value={newOverview}
            onChange={(e) => setNewOverview(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
          />
          <button
            type="button"
            disabled={saving}
            onClick={handleAddCompany}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Company Profile'}
          </button>
        </section>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-xs font-bold text-slate-500 px-2 mb-2">
            Companies ({filtered.length})
          </h3>
          <div className="space-y-1">
            {filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3 transition-colors cursor-pointer ${
                  active?.id === c.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{c.name}</p>
                  <p
                    className={`text-[11px] truncate ${
                      active?.id === c.id ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {c.sector}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          {active ? (
            <>
              <div className="pb-4 border-b border-slate-100">
                <p className="text-xs text-slate-500">{active.sector}</p>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">{active.name}</h2>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">{active.overview}</p>
                <p className="mt-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5 inline-block">
                  {active.criteriaNote}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-5 text-xs">
                <div>
                  <p className="font-bold text-slate-900">Commonly Relevant Roles</p>
                  <ul className="mt-1.5 space-y-1 text-slate-600 list-disc pl-4">
                    {active.commonRoles.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-bold text-slate-900">Required Technical Skills</p>
                  <p className="mt-1.5 text-slate-600 leading-relaxed">
                    {active.requiredTechnicalSkills.join(' · ')}
                  </p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">CS Fundamentals</p>
                  <p className="mt-1.5 text-slate-600">{active.csFundamentals.join(' · ')}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">DSA Preparation Topics</p>
                  <p className="mt-1.5 text-slate-600">{active.dsaTopics.join(' · ')}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">Aptitude & Assessment Focus</p>
                  <p className="mt-1.5 text-slate-600">{active.aptitudeTopics.join(' · ')}</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900">Behavioral Themes</p>
                  <p className="mt-1.5 text-slate-600">{active.behavioralFocus.join(' · ')}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">Preparation Roadmap</h3>
                <ol className="mt-2 space-y-1 text-xs text-slate-700 list-decimal pl-4">
                  {active.preparationRoadmap.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  Sample Practice Technical Questions
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Labeled by origin to separate AI practice prompts from verified historical interview archives.
                </p>
                <div className="mt-3 space-y-3">
                  {active.practiceQuestions.length ? (
                    active.practiceQuestions.map((q, i) => (
                      <div key={i} className="rounded-lg border border-slate-200 p-4 text-xs">
                        <p className="text-slate-500">
                          {q.sourceLabel} · {q.topic} · {q.difficulty}
                        </p>
                        <p className="mt-1.5 text-sm font-medium text-slate-900">{q.question}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">
                      Use the AI Interview Question Generator to generate tailored practice questions for {active.name}.
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
