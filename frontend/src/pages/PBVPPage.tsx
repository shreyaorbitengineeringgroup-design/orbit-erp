import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Calculator, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../lib/api';
import { Modal, StatusBadge } from '../components/ui/Common';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';

type PBVPTab = 'evaluations' | 'targets' | 'approvals' | 'payouts' | 'policies';

export default function PBVPPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<PBVPTab>('evaluations');
  const [selectedEval, setSelectedEval] = useState<any>(null);
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetForm, setTargetForm] = useState({
    project: '',
    employee: '',
    target_name: '',
    weightage: '25',
    deadline: new Date().toISOString().slice(0, 10),
  });

  const canManage = user?.role !== 'EMPLOYEE';
  const isHR = user?.role === 'HR' || user?.role === 'SUPER_ADMIN';

  const { data: evalsData } = useQuery({ queryKey: ['pbvp-evals'], queryFn: async () => (await api.get('/pbvp/evaluations/')).data });
  const { data: targetsData } = useQuery({ queryKey: ['pbvp-targets'], queryFn: async () => (await api.get('/pbvp/targets/')).data });
  const { data: approvalsData } = useQuery({ queryKey: ['pbvp-approvals'], queryFn: async () => (await api.get('/approvals/pbvp/')).data });
  const { data: calcsData } = useQuery({ queryKey: ['pbvp-calcs'], queryFn: async () => (await api.get('/pbvp/calculations/')).data });
  const { data: payoutsData } = useQuery({ queryKey: ['pbvp-payouts'], queryFn: async () => (await api.get('/pbvp/payouts/')).data });
  const { data: kpiPoliciesData } = useQuery({ queryKey: ['kpi-policies'], queryFn: async () => (await api.get('/pbvp/kpi-policies/')).data });
  const { data: incPoliciesData } = useQuery({ queryKey: ['inc-policies'], queryFn: async () => (await api.get('/pbvp/incentive-policies/')).data });
  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: async () => (await api.get('/projects/')).data });
  const { data: employeesData } = useQuery({ queryKey: ['employees'], queryFn: async () => (await api.get('/employees/')).data });

  const calcMut = useMutation({
    mutationFn: (id: number) => api.post(`/pbvp/evaluations/${id}/calculate-incentive/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pbvp-calcs'] });
      showToast('Variable incentive calculated');
    },
  });

  const createTargetMut = useMutation({
    mutationFn: (p: any) => api.post('/pbvp/targets/', p),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pbvp-targets'] });
      setTargetOpen(false);
      showToast('Performance target assigned');
    },
  });

  const transitionMut = useMutation({
    mutationFn: ({ id, action, comments }: { id: number; action: string; comments: string }) =>
      api.post(`/approvals/pbvp/${id}/transition/`, { action, comments }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pbvp-approvals'] });
      qc.invalidateQueries({ queryKey: ['pbvp-payouts'] });
      showToast('Approval workflow updated');
    },
    onError: () => showToast('Action not permitted or failed', 'error'),
  });

  const evals = evalsData?.results || evalsData || [];
  const targets = targetsData?.results || targetsData || [];
  const approvals = approvalsData?.results || approvalsData || [];
  const calcs = calcsData?.results || calcsData || [];
  const payouts = payoutsData?.results || payoutsData || [];
  const kpiPolicies = kpiPoliciesData?.results || kpiPoliciesData || [];
  const incPolicies = incPoliciesData?.results || incPoliciesData || [];

  const radarData = (selectedEval?.kpi_scores || []).map((s: any) => ({
    kpi: s.kpi_name,
    score: Number(s.score),
  }));

  const tabs: { id: PBVPTab; label: string; hidden?: boolean }[] = [
    { id: 'evaluations', label: 'Evaluations' },
    { id: 'targets', label: 'Targets' },
    { id: 'approvals', label: 'Approvals', hidden: !canManage },
    { id: 'payouts', label: 'Calculations & Payouts' },
    { id: 'policies', label: 'KPI & Policies', hidden: !canManage },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">PBVP Management</h1>
          <p className="text-xs text-slate-500">
            Performance targets, KPI evaluations, variable incentive calculation, and approvals (independent of timesheets)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
            {tabs
              .filter((t) => !t.hidden)
              .map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`rounded-md px-3 py-1.5 transition-colors ${
                    tab === t.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
          </div>

          {tab === 'targets' && canManage && (
            <button
              onClick={() => setTargetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" /> Assign Target
            </button>
          )}
        </div>
      </div>

      {tab === 'evaluations' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-4 py-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {evals.map((ev: any) => (
                  <tr
                    key={ev.id}
                    onClick={() => setSelectedEval(ev)}
                    className={`cursor-pointer transition-colors ${selectedEval?.id === ev.id ? 'bg-indigo-50/40' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">{ev.employee_name}</td>
                    <td className="px-4 py-3">{ev.project_name}</td>
                    <td className="px-4 py-3">{ev.evaluation_period}</td>
                    <td className="px-4 py-3 font-semibold text-indigo-600">{ev.overall_score}%</td>
                    <td className="px-4 py-3"><StatusBadge status={ev.status} /></td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            calcMut.mutate(ev.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                        >
                          <Calculator className="h-3 w-3" /> Calculate
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              {selectedEval ? `${selectedEval.employee_name} · KPI Breakdown` : 'KPI Radar Breakdown'}
            </h2>
            {selectedEval ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="kpi" tick={{ fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 100]} />
                    <Tooltip />
                    <Radar dataKey="score" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.25} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-12 text-center text-xs text-slate-400">Select any evaluation row to inspect its KPI radar.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'targets' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/70 font-semibold text-slate-500">
              <tr>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Weightage</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {targets.map((t: any) => (
                <tr key={t.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-medium text-slate-900">{t.target_name}</td>
                  <td className="px-4 py-3">{t.employee_name}</td>
                  <td className="px-4 py-3">{t.project_name}</td>
                  <td className="px-4 py-3">{t.weightage}%</td>
                  <td className="px-4 py-3">{t.deadline}</td>
                  <td className="px-4 py-3"><StatusBadge status={t.completion_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'approvals' && (
        <div className="space-y-3">
          {approvals.map((req: any) => (
            <div key={req.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{req.employee_name} · {req.project_name}</div>
                  <div className="text-xs text-slate-500">
                    Period: {req.evaluation_period} · Score: {req.overall_score}% · Incentive: ${Number(req.calculated_incentive).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={req.current_stage} />
                  {req.current_stage !== 'APPROVED' && (
                    <>
                      <button
                        onClick={() => transitionMut.mutate({ id: req.id, action: isHR ? 'FINAL_APPROVE' : 'MANAGER_APPROVE', comments: 'Approved' })}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {isHR ? 'Final Approve' : 'Manager Approve'}
                      </button>
                      <button
                        onClick={() => transitionMut.mutate({ id: req.id, action: 'REQUEST_REVISION', comments: 'Please revise' })}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Revise
                      </button>
                      <button
                        onClick={() => transitionMut.mutate({ id: req.id, action: 'REJECT', comments: 'Rejected' })}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'payouts' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
            <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-900">Variable Calculations</div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 font-semibold text-slate-500">
                <tr><th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Score</th><th className="px-4 py-2.5">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calcs.map((c: any) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{c.employee_name}<div className="text-[11px] text-slate-500">{c.project_name}</div></td>
                    <td className="px-4 py-2.5">{c.performance_score}%</td>
                    <td className="px-4 py-2.5 font-semibold text-emerald-700">${Number(c.calculated_incentive).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
            <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-900">Approved Payout Records</div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 font-semibold text-slate-500">
                <tr><th className="px-4 py-2.5">Employee</th><th className="px-4 py-2.5">Amount</th><th className="px-4 py-2.5">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payouts.map((p: any) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{p.employee_name}<div className="text-[11px] text-slate-500">{p.project_name}</div></td>
                    <td className="px-4 py-2.5 font-semibold text-emerald-700">${Number(p.approved_amount).toLocaleString()}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'policies' && (
        <div className="space-y-5">
          {kpiPolicies.map((pol: any) => (
            <div key={pol.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{pol.name}</h2>
                  <p className="text-xs text-slate-500">{pol.description}</p>
                </div>
                <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${Number(pol.total_active_weightage) === 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  Total: {pol.total_active_weightage}%
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {(pol.kpis || []).map((k: any) => (
                  <div key={k.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <div className="text-xs font-semibold text-slate-900">{k.name}</div>
                    <div className="mt-1 text-lg font-bold text-indigo-600">{k.weightage}%</div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Configurable Incentive Policies</h2>
            <div className="space-y-2.5">
              {incPolicies.map((ip: any) => (
                <div key={ip.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2 font-semibold text-slate-900">
                      {ip.name}
                      {ip.is_demo_policy && (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                          Demonstration Policy
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-slate-500">
                      Mode: {ip.calculation_mode} · Min Score: {ip.min_eligibility_score}% · Cap: ${Number(ip.incentive_cap).toLocaleString()}
                    </div>
                  </div>
                  <StatusBadge status={ip.is_active ? 'ACTIVE' : 'INACTIVE'} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Modal open={targetOpen} onClose={() => setTargetOpen(false)} title="Assign Performance Target">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTargetMut.mutate({ ...targetForm, project: Number(targetForm.project), employee: Number(targetForm.employee) });
          }}
          className="space-y-3 text-sm"
        >
          <select required value={targetForm.project} onChange={(e) => setTargetForm({ ...targetForm, project: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="">Select Project</option>
            {(projectsData?.results || projectsData || []).map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select required value={targetForm.employee} onChange={(e) => setTargetForm({ ...targetForm, employee: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="">Select Employee</option>
            {(employeesData?.results || employeesData || []).map((emp: any) => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
          </select>
          <input required placeholder="Target Name" value={targetForm.target_name} onChange={(e) => setTargetForm({ ...targetForm, target_name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Weightage %" value={targetForm.weightage} onChange={(e) => setTargetForm({ ...targetForm, weightage: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="date" value={targetForm.deadline} onChange={(e) => setTargetForm({ ...targetForm, deadline: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTargetOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white">Save Target</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
