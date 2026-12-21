import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Trash2,
  Undo2,
  Redo2,
  Download,
  Send,
  CheckCircle2,
  XCircle,
  Lock,
  Calendar,
  Search,
  Check,
  Loader2,
} from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui/Common';

interface SheetRow {
  id?: number;
  localId: string;
  employee: number;
  date: string;
  project: string;
  task_name: string;
  start_time: string;
  end_time: string;
  break_duration_minutes: number;
  total_working_hours: string;
  task_status: string;
  remarks: string;
  submission_status: string;
  is_locked: boolean;
}

const COLUMNS = [
  { key: 'sno', letter: 'A', label: 'S.No', defaultWidth: 56 },
  { key: 'date', letter: 'B', label: 'Date', defaultWidth: 132 },
  { key: 'project', letter: 'C', label: 'Project Name', defaultWidth: 190 },
  { key: 'task_name', letter: 'D', label: 'Task / Work Description', defaultWidth: 240 },
  { key: 'start_time', letter: 'E', label: 'Start Time', defaultWidth: 105 },
  { key: 'end_time', letter: 'F', label: 'End Time', defaultWidth: 105 },
  { key: 'break_duration_minutes', letter: 'G', label: 'Break (m)', defaultWidth: 92 },
  { key: 'total_working_hours', letter: 'H', label: 'Total Hours', defaultWidth: 105 },
  { key: 'task_status', letter: 'I', label: 'Work Status', defaultWidth: 135 },
  { key: 'remarks', letter: 'J', label: 'Remarks', defaultWidth: 180 },
] as const;

function calcHours(start: string, end: string, brk: number): string {
  if (!start || !end) return '0.00';
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return '0.00';
  const mins = eh * 60 + em - (sh * 60 + sm) - (Number(brk) || 0);
  return Math.max(0, mins / 60).toFixed(2);
}

export default function TimesheetsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const isAdminOrMgr = user?.role === 'SUPER_ADMIN' || user?.role === 'HR' || user?.role === 'MANAGER';
  const [view, setView] = useState<'my' | 'all'>('my');

  // Filters
  const [monthFilter, setMonthFilter] = useState(new Date().toISOString().slice(0, 7));
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [empSearch, setEmpSearch] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState<number | null>(null);

  // Spreadsheet state
  const [rows, setRows] = useState<SheetRow[]>([]);
  const [undoStack, setUndoStack] = useState<SheetRow[][]>([]);
  const [redoStack, setRedoStack] = useState<SheetRow[][]>([]);
  const [activeCell, setActiveCell] = useState<{ row: number; col: number } | null>(null);
  const [copiedValue, setCopiedValue] = useState<string>('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [colWidths, setColWidths] = useState<Record<string, number>>(
    Object.fromEntries(COLUMNS.map((c) => [c.key, c.defaultWidth]))
  );

  const saveTimers = useRef<Record<string, number>>({});
  const cellRefs = useRef<Record<string, HTMLElement | null>>({});

  const targetEmployeeId = view === 'my' ? user?.employee_profile_id : selectedEmpId;

  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => (await api.get('/projects/')).data,
  });
  const projects = projectsData?.results || projectsData || [];

  const { data: deptsData } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await api.get('/departments/')).data,
    enabled: isAdminOrMgr,
  });
  const departments = deptsData?.results || deptsData || [];

  const { data: employeesData } = useQuery({
    queryKey: ['employees-ts', deptFilter, empSearch],
    queryFn: async () =>
      (await api.get('/employees/', {
        params: {
          department: deptFilter || undefined,
          search: empSearch || undefined,
        },
      })).data,
    enabled: isAdminOrMgr && view === 'all',
  });
  const employees = employeesData?.results || employeesData || [];

  useEffect(() => {
    if (view === 'all' && !selectedEmpId && employees.length > 0) {
      setSelectedEmpId(employees[0].id);
    }
  }, [view, employees, selectedEmpId]);

  const queryParams = useMemo(
    () => ({
      employee: targetEmployeeId || undefined,
      month: !dateFrom && !dateTo && monthFilter ? monthFilter : undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [targetEmployeeId, monthFilter, dateFrom, dateTo]
  );

  const { data: entriesData, isLoading } = useQuery({
    queryKey: ['timesheet-sheet', queryParams],
    queryFn: async () => (await api.get('/timesheets/entries/', { params: queryParams })).data,
    enabled: Boolean(targetEmployeeId),
  });

  useEffect(() => {
    const list = entriesData?.results || entriesData || [];
    const mapped: SheetRow[] = list.map((item: any) => ({
      id: item.id,
      localId: `row-${item.id}`,
      employee: item.employee,
      date: item.date,
      project: item.project ? String(item.project) : '',
      task_name: item.task_name || '',
      start_time: (item.start_time || '09:00').slice(0, 5),
      end_time: (item.end_time || '17:30').slice(0, 5),
      break_duration_minutes: Number(item.break_duration_minutes || 0),
      total_working_hours: String(item.total_working_hours || '0.00'),
      task_status: item.task_status || 'IN_PROGRESS',
      remarks: item.remarks || '',
      submission_status: item.submission_status || 'DRAFT',
      is_locked: Boolean(item.is_locked),
    }));
    setRows(mapped);
    setUndoStack([]);
    setRedoStack([]);
  }, [entriesData]);

  const persistRow = async (row: SheetRow) => {
    if (!row.task_name.trim() || !row.employee || row.is_locked) return;
    setSaveState('saving');
    const payload = {
      employee: row.employee,
      date: row.date,
      project: row.project ? Number(row.project) : null,
      task_name: row.task_name,
      start_time: row.start_time,
      end_time: row.end_time,
      break_duration_minutes: Number(row.break_duration_minutes) || 0,
      task_status: row.task_status,
      remarks: row.remarks,
    };
    try {
      if (row.id) {
        await api.patch(`/timesheets/entries/${row.id}/`, payload);
      } else {
        const res = await api.post('/timesheets/entries/', payload);
        setRows((prev) =>
          prev.map((r) => (r.localId === row.localId ? { ...r, id: res.data.id } : r))
        );
      }
      setSaveState('saved');
      qc.invalidateQueries({ queryKey: ['timesheet-sheet'] });
    } catch {
      setSaveState('idle');
      showToast('Check start/end time or required fields', 'error');
    }
  };

  const scheduleAutoSave = (updatedRow: SheetRow) => {
    if (saveTimers.current[updatedRow.localId]) {
      window.clearTimeout(saveTimers.current[updatedRow.localId]);
    }
    saveTimers.current[updatedRow.localId] = window.setTimeout(() => {
      persistRow(updatedRow);
    }, 550);
  };

  const updateCell = (rowIdx: number, field: keyof SheetRow, value: any) => {
    const target = rows[rowIdx];
    if (!target || target.is_locked) return;

    setUndoStack((prev) => [...prev.slice(-24), rows]);
    setRedoStack([]);

    const next = rows.map((r, idx) => {
      if (idx !== rowIdx) return r;
      const updated = { ...r, [field]: value };
      if (field === 'start_time' || field === 'end_time' || field === 'break_duration_minutes') {
        updated.total_working_hours = calcHours(
          updated.start_time,
          updated.end_time,
          updated.break_duration_minutes
        );
      }
      return updated;
    });
    setRows(next);
    scheduleAutoSave(next[rowIdx]);
  };

  const addRow = () => {
    if (!targetEmployeeId) {
      showToast('Select an employee first', 'error');
      return;
    }
    setUndoStack((prev) => [...prev.slice(-24), rows]);
    setRedoStack([]);
    const newRow: SheetRow = {
      localId: `new-${Date.now()}`,
      employee: targetEmployeeId,
      date: new Date().toISOString().slice(0, 10),
      project: projects[0]?.id ? String(projects[0].id) : '',
      task_name: '',
      start_time: '09:00',
      end_time: '17:30',
      break_duration_minutes: 30,
      total_working_hours: '8.00',
      task_status: 'IN_PROGRESS',
      remarks: '',
      submission_status: 'DRAFT',
      is_locked: false,
    };
    setRows((prev) => [...prev, newRow]);
  };

  const deleteRow = async (rowIdx: number) => {
    const row = rows[rowIdx];
    if (!row || row.is_locked) return;
    setUndoStack((prev) => [...prev.slice(-24), rows]);
    setRows((prev) => prev.filter((_, idx) => idx !== rowIdx));
    if (row.id) {
      try {
        await api.delete(`/timesheets/entries/${row.id}/`);
        showToast('Row deleted');
      } catch {
        showToast('Could not delete row', 'error');
      }
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, rows]);
    setUndoStack((u) => u.slice(0, -1));
    setRows(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, rows]);
    setRedoStack((r) => r.slice(0, -1));
    setRows(next);
  };

  const bulkSubmitMut = useMutation({
    mutationFn: () =>
      api.post('/timesheets/entries/bulk-submit/', {
        ids: rows.filter((r) => r.id && !r.is_locked).map((r) => r.id),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['timesheet-sheet'] });
      showToast(`Submitted ${res.data.submitted} timesheet entries for approval`);
    },
  });

  const reviewMut = useMutation({
    mutationFn: ({ id, act }: { id: number; act: 'approve' | 'reject' }) =>
      api.post(`/timesheets/entries/${id}/${act}/`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['timesheet-sheet'] });
      showToast('Timesheet status updated');
    },
  });

  const handleExport = async (type: 'csv' | 'excel', combined = false) => {
    const res = await api.get(`/timesheets/entries/export-${type}/`, {
      params: combined ? { month: monthFilter || undefined } : queryParams,
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheet.${type === 'excel' ? 'xlsx' : 'csv'}`;
    a.click();
  };

  const startResize = (key: string, startX: number) => {
    const initial = colWidths[key] || 120;
    const onMove = (e: MouseEvent) => {
      setColWidths((prev) => ({ ...prev, [key]: Math.max(60, initial + (e.clientX - startX)) }));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleKeyDown = (e: React.KeyboardEvent, rIdx: number, cIdx: number) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      handleRedo();
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'c' && activeCell) {
      const colKey = COLUMNS[cIdx]?.key as keyof SheetRow;
      setCopiedValue(String(rows[rIdx]?.[colKey] ?? ''));
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'v' && activeCell && copiedValue) {
      e.preventDefault();
      const colKey = COLUMNS[cIdx]?.key as keyof SheetRow;
      if (colKey !== 'sno' && colKey !== 'total_working_hours') {
        updateCell(rIdx, colKey, copiedValue);
      }
      return;
    }

    let nextR = rIdx;
    let nextC = cIdx;
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextR = Math.min(rows.length - 1, rIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nextR = Math.max(0, rIdx - 1);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      nextC = e.shiftKey ? Math.max(1, cIdx - 1) : Math.min(COLUMNS.length - 1, cIdx + 1);
    } else {
      return;
    }
    const el = cellRefs.current[`${nextR}-${nextC}`];
    el?.focus();
    setActiveCell({ row: nextR, col: nextC });
  };

  const totalHoursSum = rows.reduce((acc, r) => acc + (parseFloat(r.total_working_hours) || 0), 0);

  return (
    <div className="space-y-4">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Timesheet</h1>
          <p className="text-xs text-slate-500">
            Interactive spreadsheet for daily work tracking · Auto-saves directly to PostgreSQL
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminOrMgr && (
            <div className="flex rounded-xl border border-purple-200/80 bg-white p-1 text-xs font-medium shadow-2xs">
              <button
                onClick={() => setView('my')}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  view === 'my' ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Timesheet
              </button>
              <button
                onClick={() => setView('all')}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  view === 'all' ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Employee Timesheets
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 rounded-xl border border-purple-100 bg-white px-3 py-1.5 text-xs text-slate-500">
            {saveState === 'saving' ? (
              <><Loader2 className="h-3.5 w-3.5 animate-spin text-violet-600" /> Saving...</>
            ) : saveState === 'saved' ? (
              <><Check className="h-3.5 w-3.5 text-emerald-600" /> Saved</>
            ) : (
              <span>Auto-save active</span>
            )}
          </div>
        </div>
      </div>

      {/* Admin Employee Selector + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-100 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {view === 'all' && isAdminOrMgr && (
            <>
              <div className="relative">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder="Search employee..."
                  className="rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-violet-400"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
              >
                <option value="">All Departments</option>
                {departments.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select
                value={selectedEmpId || ''}
                onChange={(e) => setSelectedEmpId(Number(e.target.value))}
                className="rounded-xl border border-purple-200 bg-[#EDE9FE]/40 px-3 py-1.5 text-xs font-semibold text-[#6D28D9] outline-none"
              >
                <option value="">Select Employee</option>
                {employees.map((emp: any) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employee_id} · {emp.full_name}
                  </option>
                ))}
              </select>
            </>
          )}

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1 text-xs">
            <Calendar className="h-3.5 w-3.5 text-violet-600" />
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setDateFrom('');
                setDateTo('');
              }}
              className="bg-transparent text-xs outline-none"
            />
          </div>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs outline-none"
            title="From date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs outline-none"
            title="To date"
          />
        </div>

        {/* Spreadsheet Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-purple-50 disabled:opacity-40"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-purple-50 disabled:opacity-40"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={addRow}
            className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-[#EDE9FE]/60 px-2.5 py-1.5 text-xs font-medium text-[#6D28D9] hover:bg-[#EDE9FE]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Row
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            onClick={() => handleExport('excel', view === 'all')}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Excel
          </button>
          {view === 'my' && (
            <button
              onClick={() => bulkSubmitMut.mutate()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
            >
              <Send className="h-3.5 w-3.5" /> Submit
            </button>
          )}
        </div>
      </div>

      {/* Google Sheets-style Spreadsheet Grid */}
      <div className="overflow-hidden rounded-2xl border border-purple-200/80 bg-white shadow-2xs">
        <div className="max-h-[62vh] overflow-auto">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-20">
              {/* Column Letters Row (A, B, C...) */}
              <tr className="bg-[#F3F0FF] text-[10px] font-semibold text-[#6D28D9]">
                <th className="w-9 border-b border-r border-purple-200/70 bg-[#EDE9FE]/80 py-1 text-center"></th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.letter}
                    style={{ width: colWidths[col.key], minWidth: colWidths[col.key] }}
                    className="relative border-b border-r border-purple-200/70 py-1 text-center select-none"
                  >
                    {col.letter}
                    <div
                      onMouseDown={(e) => startResize(col.key, e.clientX)}
                      className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-violet-400"
                    />
                  </th>
                ))}
                <th className="border-b border-r border-purple-200/70 py-1 text-center">K</th>
                <th className="border-b border-purple-200/70 py-1 text-center">L</th>
              </tr>

              {/* Column Titles Row (Frozen) */}
              <tr className="bg-[#FAF8FF] text-[11px] font-semibold text-slate-700 shadow-2xs">
                <th className="border-b border-r border-purple-200/70 bg-[#F3F0FF] py-2 text-center text-slate-400">#</th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    style={{ width: colWidths[col.key], minWidth: colWidths[col.key] }}
                    className="border-b border-r border-purple-200/70 px-2.5 py-2 text-left"
                  >
                    {col.label}
                  </th>
                ))}
                <th className="min-w-[115px] border-b border-r border-purple-200/70 px-2.5 py-2 text-left">Approval</th>
                <th className="min-w-[95px] border-b border-purple-200/70 px-2.5 py-2 text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={13} className="py-10 text-center text-slate-400">Loading spreadsheet...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-10 text-center text-slate-400">
                    No entries for this period. Click <strong>+ Add Row</strong> to start logging.
                  </td>
                </tr>
              ) : (
                rows.map((row, rIdx) => (
                  <tr
                    key={row.localId}
                    className={`group ${row.is_locked ? 'bg-slate-50/70' : 'hover:bg-purple-50/25'}`}
                  >
                    {/* Row Number */}
                    <td className="border-b border-r border-slate-200/80 bg-[#FAF8FF] text-center text-[11px] font-medium text-slate-400">
                      {rIdx + 1}
                    </td>

                    {/* A: Serial Number */}
                    <td className="border-b border-r border-slate-200/80 px-2.5 py-1.5 text-center font-medium text-slate-500">
                      {rIdx + 1}
                    </td>

                    {/* B: Date */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <input
                        ref={(el) => { cellRefs.current[`${rIdx}-1`] = el; }}
                        type="date"
                        disabled={row.is_locked}
                        value={row.date}
                        onFocus={() => setActiveCell({ row: rIdx, col: 1 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 1)}
                        onChange={(e) => updateCell(rIdx, 'date', e.target.value)}
                        className="w-full bg-transparent px-2 py-1.5 outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      />
                    </td>

                    {/* C: Project Dropdown */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <select
                        ref={(el) => { cellRefs.current[`${rIdx}-2`] = el; }}
                        disabled={row.is_locked}
                        value={row.project}
                        onFocus={() => setActiveCell({ row: rIdx, col: 2 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 2)}
                        onChange={(e) => updateCell(rIdx, 'project', e.target.value)}
                        className="w-full bg-transparent px-2 py-1.5 outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      >
                        <option value="">Internal / General</option>
                        {projects.map((p: any) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </td>

                    {/* D: Task / Work Description */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <input
                        ref={(el) => { cellRefs.current[`${rIdx}-3`] = el; }}
                        type="text"
                        disabled={row.is_locked}
                        value={row.task_name}
                        placeholder="Describe task..."
                        onFocus={() => setActiveCell({ row: rIdx, col: 3 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 3)}
                        onChange={(e) => updateCell(rIdx, 'task_name', e.target.value)}
                        className="w-full bg-transparent px-2.5 py-1.5 outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      />
                    </td>

                    {/* E: Start Time */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <input
                        ref={(el) => { cellRefs.current[`${rIdx}-4`] = el; }}
                        type="time"
                        disabled={row.is_locked}
                        value={row.start_time}
                        onFocus={() => setActiveCell({ row: rIdx, col: 4 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 4)}
                        onChange={(e) => updateCell(rIdx, 'start_time', e.target.value)}
                        className="w-full bg-transparent px-2 py-1.5 outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      />
                    </td>

                    {/* F: End Time */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <input
                        ref={(el) => { cellRefs.current[`${rIdx}-5`] = el; }}
                        type="time"
                        disabled={row.is_locked}
                        value={row.end_time}
                        onFocus={() => setActiveCell({ row: rIdx, col: 5 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 5)}
                        onChange={(e) => updateCell(rIdx, 'end_time', e.target.value)}
                        className="w-full bg-transparent px-2 py-1.5 outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      />
                    </td>

                    {/* G: Break Duration */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <input
                        ref={(el) => { cellRefs.current[`${rIdx}-6`] = el; }}
                        type="number"
                        min={0}
                        disabled={row.is_locked}
                        value={row.break_duration_minutes}
                        onFocus={() => setActiveCell({ row: rIdx, col: 6 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 6)}
                        onChange={(e) => updateCell(rIdx, 'break_duration_minutes', Number(e.target.value))}
                        className="w-full bg-transparent px-2 py-1.5 text-right outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      />
                    </td>

                    {/* H: Total Working Hours (Auto-calculated) */}
                    <td className="border-b border-r border-slate-200/80 bg-[#FAF8FF]/60 px-2.5 py-1.5 text-right font-semibold text-[#6D28D9]">
                      {row.total_working_hours}h
                    </td>

                    {/* I: Work Status Dropdown */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <select
                        ref={(el) => { cellRefs.current[`${rIdx}-8`] = el; }}
                        disabled={row.is_locked}
                        value={row.task_status}
                        onFocus={() => setActiveCell({ row: rIdx, col: 8 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 8)}
                        onChange={(e) => updateCell(rIdx, 'task_status', e.target.value)}
                        className="w-full bg-transparent px-2 py-1.5 outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      >
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="BLOCKED">Blocked</option>
                      </select>
                    </td>

                    {/* J: Remarks */}
                    <td className="border-b border-r border-slate-200/80 p-0">
                      <input
                        ref={(el) => { cellRefs.current[`${rIdx}-9`] = el; }}
                        type="text"
                        disabled={row.is_locked}
                        value={row.remarks}
                        placeholder="Remarks..."
                        onFocus={() => setActiveCell({ row: rIdx, col: 9 })}
                        onKeyDown={(e) => handleKeyDown(e, rIdx, 9)}
                        onChange={(e) => updateCell(rIdx, 'remarks', e.target.value)}
                        className="w-full bg-transparent px-2.5 py-1.5 outline-none focus:bg-violet-50/60 focus:ring-1 focus:ring-inset focus:ring-violet-500"
                      />
                    </td>

                    {/* K: Approval Status */}
                    <td className="border-b border-r border-slate-200/80 px-2 py-1.5">
                      <div className="flex items-center gap-1">
                        <StatusBadge status={row.submission_status} />
                        {row.is_locked && <Lock className="h-3 w-3 text-slate-400" />}
                      </div>
                    </td>

                    {/* L: Actions */}
                    <td className="border-b border-slate-200/80 px-2 py-1.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {view === 'all' && isAdminOrMgr && row.id && row.submission_status === 'SUBMITTED' && (
                          <>
                            <button
                              onClick={() => reviewMut.mutate({ id: row.id!, act: 'approve' })}
                              className="rounded p-1 text-emerald-600 hover:bg-emerald-50"
                              title="Approve"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => reviewMut.mutate({ id: row.id!, act: 'reject' })}
                              className="rounded p-1 text-rose-600 hover:bg-rose-50"
                              title="Reject"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        {!row.is_locked && (
                          <button
                            onClick={() => deleteRow(rIdx)}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete Row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {/* Bottom Total Working Hours Row */}
            <tfoot className="sticky bottom-0 z-10 bg-[#F3F0FF] text-xs font-semibold text-slate-900">
              <tr>
                <td colSpan={8} className="border-t border-purple-200 px-4 py-2.5 text-right text-slate-600">
                  Total Working Hours
                </td>
                <td className="border-t border-purple-200 bg-[#DDD6FE] px-2.5 py-2.5 text-right font-bold text-[#5B21B6]">
                  {totalHoursSum.toFixed(2)}h
                </td>
                <td colSpan={4} className="border-t border-purple-200 px-3 py-2.5 text-[11px] font-normal text-slate-500">
                  {rows.length} row(s) · Use Tab / Enter / Arrows to navigate · Ctrl+C / Ctrl+V / Ctrl+Z supported
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
