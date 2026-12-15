import { CheckCircle2, Clock, LogOut, ShieldAlert, XCircle } from 'lucide-react';
export { formatDateShort, formatTimeShort, formatDateTimeShort } from '../utils/dateHelpers.js';

const STATUS_META = {
  checked_in: {
    label: 'On Campus',
    textClass: 'text-[#4ADE80]',
    pillClass: 'bg-emerald-500/10 border-emerald-500/25',
    Icon: CheckCircle2,
  },
  expected: {
    label: 'Approved / Expected',
    textClass: 'text-[#38BDF8]',
    pillClass: 'bg-sky-500/10 border-sky-500/25',
    Icon: Clock,
  },
  pending_approval: {
    label: 'Pending Approval',
    textClass: 'text-[#FBBF24]',
    pillClass: 'bg-amber-500/10 border-amber-500/25',
    Icon: ShieldAlert,
  },
  checked_out: {
    label: 'Checked Out',
    textClass: 'text-[#A1A1AA]',
    pillClass: 'bg-zinc-500/10 border-zinc-500/25',
    Icon: LogOut,
  },
  declined: {
    label: 'Declined',
    textClass: 'text-[#F87171]',
    pillClass: 'bg-rose-500/10 border-rose-500/25',
    Icon: XCircle,
  },
};

export function StatusIndicator({ status, lightSurface = false }) {
  const meta = STATUS_META[status] || STATUS_META.pending_approval;
  const Icon = meta.Icon;
  if (lightSurface) {
    const lightColors = {
      checked_in: 'text-[#15803D]',
      expected: 'text-[#1D4ED8]',
      pending_approval: 'text-[#B45309]',
      checked_out: 'text-[#4B5563]',
      declined: 'text-[#B91C1C]',
    };
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${lightColors[status] || 'text-[#B45309]'}`}>
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{meta.label}</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${meta.textClass} ${meta.pillClass}`}>
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
