import { CheckCircle2, Clock, LogOut, ShieldAlert, XCircle } from 'lucide-react';
export { formatDateShort, formatTimeShort, formatDateTimeShort } from '../utils/dateHelpers.js';

const STATUS_META = {
  checked_in: {
    label: 'On Campus',
    textClass: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
  expected: {
    label: 'Approved / Expected',
    textClass: 'text-[#1D4ED8]',
    Icon: Clock,
  },
  pending_approval: {
    label: 'Pending Approval',
    textClass: 'text-[#B45309]',
    Icon: ShieldAlert,
  },
  checked_out: {
    label: 'Checked Out',
    textClass: 'text-[#4B5563]',
    Icon: LogOut,
  },
  declined: {
    label: 'Declined',
    textClass: 'text-[#B91C1C]',
    Icon: XCircle,
  },
};

export function StatusIndicator({ status }) {
  const meta = STATUS_META[status] || STATUS_META.pending_approval;
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.textClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
