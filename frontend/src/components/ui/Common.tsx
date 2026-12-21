import React from 'react';
import { X } from 'lucide-react';

export function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  let cls = 'bg-slate-100 text-slate-700';
  let dot = 'bg-slate-400';

  if (['ACTIVE', 'APPROVED', 'ACHIEVED', 'COMPLETED', 'RECORDED'].includes(s)) {
    cls = 'bg-emerald-50 text-emerald-700';
    dot = 'bg-emerald-500';
  } else if (['SUBMITTED', 'MANAGER_EVALUATION', 'HR_REVIEW', 'IN_PROGRESS', 'APPROVED_PENDING_PAYOUT'].includes(s)) {
    cls = 'bg-indigo-50 text-indigo-700';
    dot = 'bg-indigo-500';
  } else if (['REJECTED', 'MISSED', 'TERMINATED', 'CANCELLED', 'BLOCKED'].includes(s)) {
    cls = 'bg-rose-50 text-rose-700';
    dot = 'bg-rose-500';
  } else if (['ON_HOLD', 'REVISION_REQUESTED', 'PROBATION', 'ON_LEAVE'].includes(s)) {
    cls = 'bg-amber-50 text-amber-700';
    dot = 'bg-amber-500';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
