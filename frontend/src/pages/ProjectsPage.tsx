import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  LayoutGrid,
  Table as TableIcon,
  UserPlus,
  Folder,
  Search,
  Home,
  ChevronRight,
  Code2,
  Layers,
} from 'lucide-react';
import api from '../lib/api';
import { Modal, StatusBadge } from '../components/ui/Common';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';

const KANBAN_STATUSES = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED'];

export default function ProjectsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'projects' | 'assignments'>('projects');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [projOpen, setProjOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  const [projForm, setProjForm] = useState({
    project_id: '',
    name: '',
    description: '',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    priority: 'MEDIUM',
    status: 'PLANNING',
    budget: '50000',
    max_variable_incentive: '5000',
    review_period: 'QUARTERLY',
  });

  const [assignForm, setAssignForm] = useState({
    project: '',
    employee: '',
    role_in_project: 'Contributor',
  });

  const canManage = user?.role !== 'EMPLOYEE';

  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: async () => (await api.get('/projects/')).data });
  const { data: assignmentsData } = useQuery({ queryKey: ['assignments'], queryFn: async () => (await api.get('/projects/assignments/')).data });
  const { data: employeesData } = useQuery({ queryKey: ['employees'], queryFn: async () => (await api.get('/employees/')).data });

  const createProjMut = useMutation({
    mutationFn: (payload: any) => api.post('/projects/', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      setProjOpen(false);
      showToast('Project created');
    },
    onError: () => showToast('Failed to create project', 'error'),
  });

  const createAssignMut = useMutation({
    mutationFn: (payload: any) => api.post('/projects/assignments/', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['assignments'] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      setAssignOpen(false);
      showToast('Employee assigned to project');
    },
    onError: () => showToast('Assignment failed (may already exist)', 'error'),
  });

  const projects = (projectsData?.results || projectsData || []).filter((p: any) => {
    const matchesSearch = !search || `${p.project_id} ${p.name}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const assignments = (assignmentsData?.results || assignmentsData || []).filter((a: any) => {
    return !search || `${a.project_name} ${a.employee_name} ${a.role_in_project}`.toLowerCase().includes(search.toLowerCase());
  });

  const employees = employeesData?.results || employeesData || [];

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <Home className="h-3.5 w-3.5" />
        <span>Projects</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-slate-600">
          {tab === 'projects' ? 'All Projects' : 'Project Assignments'}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Folder className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {tab === 'projects' ? 'Projects' : 'Project Assignments'}
            </h1>
            <p className="text-xs text-slate-500">
              {tab === 'projects'
                ? 'Manage project timelines, budgets, and variable incentive caps.'
                : 'Assign employees to projects and manage their roles.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-xl border border-slate-200/80 bg-white p-1 text-xs font-medium shadow-2xs">
            <button
              onClick={() => setTab('projects')}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                tab === 'projects' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Projects ({projects.length})
            </button>
            <button
              onClick={() => setTab('assignments')}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                tab === 'assignments' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Assignments ({assignments.length})
            </button>
          </div>

          {tab === 'projects' && canManage && (
            <button
              onClick={() => setProjOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> New Project
            </button>
          )}
          {tab === 'assignments' && canManage && (
            <button
              onClick={() => setAssignOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <UserPlus className="h-4 w-4" /> Assign Project
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === 'projects' ? 'Search project...' : 'Search project, employee...'}
              className="w-full rounded-xl border border-slate-200/80 bg-slate-50/50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>
          {tab === 'projects' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs text-slate-700 outline-none"
            >
              <option value="">All Status</option>
              {KANBAN_STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          )}
        </div>

        {tab === 'projects' && (
          <div className="flex rounded-xl border border-slate-200/80 bg-slate-50 p-0.5">
            <button
              onClick={() => setViewMode('table')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${viewMode === 'table' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-500'}`}
            >
              <TableIcon className="inline h-3.5 w-3.5 mr-1" /> Table
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${viewMode === 'kanban' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-500'}`}
            >
              <LayoutGrid className="inline h-3.5 w-3.5 mr-1" /> Kanban
            </button>
          </div>
        )}
      </div>

      {tab === 'projects' ? (
        viewMode === 'table' ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/50 font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Project</th>
                  <th className="px-5 py-3.5">Priority</th>
                  <th className="px-5 py-3.5">Max Incentive</th>
                  <th className="px-5 py-3.5">Timeline</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p: any, idx: number) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          {idx % 2 === 0 ? <Code2 className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{p.project_id} – {p.name}</div>
                          <div className="text-[11px] text-slate-400">{p.department_name || 'General'} · {p.assigned_count} assigned</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={p.priority} /></td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-700">${Number(p.max_variable_incentive).toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-slate-500">{p.start_date} → {p.end_date}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {KANBAN_STATUSES.map((st) => (
              <div key={st} className="rounded-2xl border border-slate-200/80 bg-slate-100/50 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-700">{st.replace('_', ' ')}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    {projects.filter((p: any) => p.status === st).length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {projects
                    .filter((p: any) => p.status === st)
                    .map((p: any) => (
                      <div key={p.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                        <div className="text-[11px] font-semibold text-indigo-600">{p.project_id}</div>
                        <div className="mt-1 text-xs font-semibold text-slate-900">{p.name}</div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span>Max: ${Number(p.max_variable_incentive).toLocaleString()}</span>
                          <StatusBadge status={p.priority} />
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/50 font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Project</th>
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">Role in Project</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((a: any, idx: number) => {
                const initials = (a.employee_name || 'EM')
                  .split(' ')
                  .map((p: string) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          {idx % 2 === 0 ? <Code2 className="h-4 w-4" /> : <Layers className="h-4 w-4" />}
                        </div>
                        <span className="font-semibold text-slate-900">{a.project_code} – {a.project_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-semibold text-indigo-700">
                          {initials}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">{a.employee_name}</div>
                          <div className="text-[11px] text-slate-400">{a.employee_code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700">
                        {a.role_in_project}
                      </span>
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={a.is_active ? 'Active' : 'Inactive'} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={projOpen} onClose={() => setProjOpen(false)} title="Create Project">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createProjMut.mutate(projForm);
          }}
          className="space-y-3 text-sm"
        >
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Project ID (PRJ-2026-03)" value={projForm.project_id} onChange={(e) => setProjForm({ ...projForm, project_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input required placeholder="Project Name" value={projForm.name} onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <textarea placeholder="Description" value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" rows={2} />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={projForm.start_date} onChange={(e) => setProjForm({ ...projForm, start_date: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input type="date" value={projForm.end_date} onChange={(e) => setProjForm({ ...projForm, end_date: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Budget" value={projForm.budget} onChange={(e) => setProjForm({ ...projForm, budget: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            <input type="number" placeholder="Max Variable Incentive" value={projForm.max_variable_incentive} onChange={(e) => setProjForm({ ...projForm, max_variable_incentive: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProjOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white">Create Project</button>
          </div>
        </form>
      </Modal>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Employee to Project">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createAssignMut.mutate({ ...assignForm, project: Number(assignForm.project), employee: Number(assignForm.employee) });
          }}
          className="space-y-3 text-sm"
        >
          <select required value={assignForm.project} onChange={(e) => setAssignForm({ ...assignForm, project: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2">
            <option value="">Select Project</option>
            {projects.map((p: any) => <option key={p.id} value={p.id}>{p.project_id} · {p.name}</option>)}
          </select>
          <select required value={assignForm.employee} onChange={(e) => setAssignForm({ ...assignForm, employee: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2">
            <option value="">Select Employee</option>
            {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
          </select>
          <input required placeholder="Role in Project" value={assignForm.role_in_project} onChange={(e) => setAssignForm({ ...assignForm, role_in_project: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAssignOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white">Assign</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
