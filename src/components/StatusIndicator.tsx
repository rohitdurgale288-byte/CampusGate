import { AlertCircle, CheckCircle2, Clock, LogOut, XCircle } from 'lucide-react';
import { VisitStatus } from '../types/visitor';

const STATUS_CONFIG: Record<
  VisitStatus,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  checked_in: {
    label: 'On Campus',
    colorClass: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
  expected: {
    label: 'Expected',
    colorClass: 'text-[#1D4ED8]',
    Icon: Clock,
  },
  pending_approval: {
    label: 'Pending Review',
    colorClass: 'text-[#B45309]',
    Icon: AlertCircle,
  },
  checked_out: {
    label: 'Checked Out',
    colorClass: 'text-[#4B5563]',
    Icon: LogOut,
  },
  declined: {
    label: 'Declined',
    colorClass: 'text-[#B91C1C]',
    Icon: XCircle,
  },
};

export function StatusIndicator({ status }: { status: VisitStatus }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap ${cfg.colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function formatTimeFromIso(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}
