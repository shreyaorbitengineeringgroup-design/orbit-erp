import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import api from '../lib/api';

export function ReportsPage() {
  const [tab, setTab] = useState<'pbvp' | 'timesheets'>('pbvp');
  const [empFilter, setEmpFilter] = useState('');
  const [projFilter, setProjFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { data: pbvp } = useQuery({ queryKey: ['rep-pbvp'], queryFn: async () => (await api.get('/reports/pbvp/')).data });
  const { data: ts } = useQuery({ queryKey: ['rep-ts'], queryFn: async () => (await api.get('/reports/timesheets/')).data });
  const { data: empData } = useQuery({ queryKey: ['employees'], queryFn: async () => (await api.get('/employees/')).data });
  const { data: projData } = useQuery({ queryKey: ['projects'], queryFn: async () => (await api.get('/projects/')).data });

  const employees = empData?.results || empData || [];
  const projects = projData?.results || projData || [];

  const downloadTimesheetExport = async (type: 'excel' | 'pdf') => {
    const res = await api.get(`/timesheets/entries/export-${type}/`, {
      params: {
        employee: empFilter || undefined,
        project: projFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report.${type === 'excel' ? 'xlsx' : 'pdf'}`;
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Reports</h1>
          <p className="text-xs text-slate-500">Separated PBVP Performance and Timesheet Analytics</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-purple-200/80 bg-white p-1 text-xs font-medium">
            <button onClick={() => setTab('pbvp')} className={`rounded-lg px-3 py-1.5 ${tab === 'pbvp' ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'text-slate-600'}`}>PBVP Reports</button>
            <button onClick={() => setTab('timesheets')} className={`rounded-lg px-3 py-1.5 ${tab === 'timesheets' ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'text-slate-600'}`}>Timesheet Reports</button>
          </div>
          <button onClick={() => downloadTimesheetExport('excel')} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-purple-50">
            <Download className="h-3.5 w-3.5" /> Excel
          </button>
          <button onClick={() => downloadTimesheetExport('pdf')} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-purple-50">
            <Download className="h-3.5 w-3.5" /> PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-purple-100 bg-white p-3 shadow-2xs">
        <select value={empFilter} onChange={(e) => setEmpFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none">
          <option value="">All Employees</option>
          {employees.map((e: any) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
        </select>
        <select value={projFilter} onChange={(e) => setProjFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none">
          <option value="">All Projects</option>
          {projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none" />
      </div>

      {tab === 'pbvp' ? (
        <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-purple-100 bg-[#FAF8FF] font-semibold text-slate-500">
              <tr><th className="px-5 py-3">Employee</th><th className="px-5 py-3">Department</th><th className="px-5 py-3">Evaluations</th><th className="px-5 py-3">Avg Score</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(pbvp?.employee_performance || []).map((r: any, i: number) => (
                <tr key={i}><td className="px-5 py-3 font-medium text-slate-900">{r.employee__full_name}</td><td className="px-5 py-3">{r.employee__department__name || '-'}</td><td className="px-5 py-3">{r.evaluations}</td><td className="px-5 py-3 font-semibold text-[#6D28D9]">{Number(r.avg_score).toFixed(2)}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-purple-100 bg-[#FAF8FF] font-semibold text-slate-500">
              <tr><th className="px-5 py-3">Employee</th><th className="px-5 py-3">Department</th><th className="px-5 py-3">Entries</th><th className="px-5 py-3">Total Hours</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(ts?.employee_hours || []).map((r: any, i: number) => (
                <tr key={i}><td className="px-5 py-3 font-medium text-slate-900">{r.employee__full_name}</td><td className="px-5 py-3">{r.employee__department__name || '-'}</td><td className="px-5 py-3">{r.entries_count}</td><td className="px-5 py-3 font-semibold text-[#6D28D9]">{r.total_hours}h</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
