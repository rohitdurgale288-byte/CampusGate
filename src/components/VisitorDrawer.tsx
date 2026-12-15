import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  FileBadge2,
  LogIn,
  LogOut,
  Mail,
  Phone,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { AuditEvent, CampusBuilding, VisitorRecord, WatchlistEntry } from '../types/visitor';
import { formatDateShort, formatTimeFromIso, StatusIndicator } from './StatusIndicator';

interface VisitorDrawerProps {
  visitor: VisitorRecord | null;
  building?: CampusBuilding;
  watchlistMatch?: WatchlistEntry;
  auditEvents: AuditEvent[];
  onClose: () => void;
  onCheckIn: (visitorId: string) => void;
  onCheckOut: (visitorId: string) => void;
  onApprove: (visitorId: string, note: string) => void;
  onDecline: (visitorId: string, note: string) => void;
  onOpenPass: (visitor: VisitorRecord) => void;
}

export function VisitorDrawer({
  visitor,
  building,
  watchlistMatch,
  auditEvents,
  onClose,
  onCheckIn,
  onCheckOut,
  onApprove,
  onDecline,
  onOpenPass,
}: VisitorDrawerProps) {
  const [decisionNote, setDecisionNote] = useState('');

  if (!visitor) return null;

  const visitorHistory = auditEvents.filter((e) => e.visitorId === visitor.id);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/30"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-visitor-name"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-[480px] bg-white border-l border-[#E2E6EC] h-full flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2E6EC] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 text-xs text-[#6B7280]">
              <span className="font-mono tabular-nums font-medium text-[#111827]">
                {visitor.passCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>{visitor.purpose}</span>
            </div>
            <h2
              id="drawer-visitor-name"
              className="text-lg font-semibold text-[#111827] mt-1 truncate"
            >
              {visitor.fullName}
            </h2>
            <p className="text-sm text-[#4B5563] truncate">
              {visitor.organization || 'Independent Visitor'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-md hover:bg-slate-100 transition-colors"
            aria-label="Close visitor details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Status Strip */}
          <div className="flex items-center justify-between py-2.5 px-3.5 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md">
            <StatusIndicator status={visitor.status} />
            <div className="text-xs text-[#6B7280] font-mono tabular-nums">
              {visitor.checkInAt
                ? `In ${formatTimeFromIso(visitor.checkInAt)}`
                : `Sched ${visitor.scheduledStartTime}`}
              {visitor.checkOutAt ? ` · Out ${formatTimeFromIso(visitor.checkOutAt)}` : ''}
            </div>
          </div>

          {watchlistMatch && (
            <div className="p-3.5 border border-[#FCA5A5] bg-[#FEF2F2] rounded-md text-xs text-[#991B1B] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Watchlist Screening Alert</span>
              </div>
              <p>
                Matches restricted entry: <span className="font-medium">{watchlistMatch.fullName}</span> ({watchlistMatch.organization}). {watchlistMatch.reason}
              </p>
            </div>
          )}

          {/* Contact & Identification */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
              Visitor Identity & Contact
            </h3>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-[#6B7280] flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Email</span>
                </dt>
                <dd className="text-[#111827] mt-0.5 break-all">{visitor.email || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Phone</span>
                </dt>
                <dd className="text-[#111827] font-mono tabular-nums text-[13px] mt-0.5">
                  {visitor.phone || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280]">Verified ID</dt>
                <dd className="text-[#111827] mt-0.5 font-mono tabular-nums text-[13px]">
                  {visitor.idType} · •••• {visitor.idLast4 || '0000'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280]">Vehicle Plate</dt>
                <dd className="text-[#111827] mt-0.5 font-mono text-[13px]">
                  {visitor.vehiclePlate || 'None'}
                </dd>
              </div>
            </dl>
          </section>

          <hr className="border-[#E2E6EC]" />

          {/* Destination & Host */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
              Destination & Host Assignment
            </h3>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="col-span-2">
                <dt className="text-xs text-[#6B7280] flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Building & Room</span>
                </dt>
                <dd className="text-[#111827] mt-0.5 font-medium">
                  {building ? `${building.code} · ${building.name}` : visitor.buildingId}
                  {visitor.roomOrArea ? ` — ${visitor.roomOrArea}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280]">Entry Checkpoint</dt>
                <dd className="text-[#111827] mt-0.5">{visitor.gateName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280]">Schedule</dt>
                <dd className="text-[#111827] mt-0.5 font-mono tabular-nums text-[13px]">
                  {formatDateShort(visitor.scheduledDate)} · {visitor.scheduledStartTime}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280] flex items-center gap-1">
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Campus Host</span>
                </dt>
                <dd className="text-[#111827] mt-0.5 font-medium">{visitor.hostName}</dd>
                <dd className="text-xs text-[#6B7280]">{visitor.hostDepartment}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6B7280]">Escort Policy</dt>
                <dd className="mt-0.5">
                  {visitor.escortRequired ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
                      <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                      Host Escort Required
                    </span>
                  ) : (
                    <span className="text-xs text-[#4B5563]">Unescorted Access Permitted</span>
                  )}
                </dd>
              </div>
            </dl>

            {visitor.notes && (
              <div className="pt-1">
                <div className="text-xs text-[#6B7280]">Visit Notes</div>
                <p className="text-sm text-[#374151] mt-1 leading-relaxed">{visitor.notes}</p>
              </div>
            )}

            {visitor.approvalNotes && (
              <div className="pt-1">
                <div className="text-xs text-[#6B7280]">Decision / Clearance Note</div>
                <p className="text-sm text-[#374151] mt-1">{visitor.approvalNotes}</p>
              </div>
            )}
          </section>

          {visitor.status === 'pending_approval' && (
            <>
              <hr className="border-[#E2E6EC]" />
              <section className="space-y-2.5">
                <label
                  htmlFor="drawer-decision-note"
                  className="block text-xs font-medium text-[#374151]"
                >
                  Approval or Decline Note (optional)
                </label>
                <input
                  id="drawer-decision-note"
                  type="text"
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="e.g., Escort confirmed by lab manager"
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                />
              </section>
            </>
          )}

          {/* Audit Timeline */}
          <hr className="border-[#E2E6EC]" />
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
              Gate Activity Log
            </h3>
            {visitorHistory.length === 0 ? (
              <p className="text-xs text-[#6B7280]">No gate events recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {visitorHistory.map((ev) => (
                  <li key={ev.id} className="text-xs flex items-start justify-between gap-3">
                    <div>
                      <span className="font-medium text-[#111827]">{ev.action}</span>
                      <span className="text-[#6B7280]"> · {ev.actorName}</span>
                      <p className="text-[#4B5563] mt-0.5">{ev.detail}</p>
                    </div>
                    <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                      {formatTimeFromIso(ev.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-[#E2E6EC] bg-[#F8FAFC] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpenPass(visitor)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors whitespace-nowrap shrink-0"
          >
            <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pass & PDF</span>
          </button>

          <div className="flex items-center gap-2">
            {visitor.status === 'pending_approval' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onDecline(visitor.id, decisionNote.trim() || 'Declined by security review');
                    setDecisionNote('');
                  }}
                  className="px-3 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-[#FCA5A5] rounded-md hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApprove(visitor.id, decisionNote.trim() || 'Approved for campus entry');
                    setDecisionNote('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve Visit</span>
                </button>
              </>
            )}

            {visitor.status === 'expected' && (
              <button
                type="button"
                onClick={() => onCheckIn(visitor.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Check In Now</span>
              </button>
            )}

            {visitor.status === 'checked_in' && (
              <button
                type="button"
                onClick={() => onCheckOut(visitor.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#111827] rounded-md hover:bg-[#1F2937] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Check Out</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
