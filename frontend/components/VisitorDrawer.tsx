import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  FileBadge2,
  LogIn,
  LogOut,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AuditEvent,
  CampusBuilding,
  VisitorRecord,
  WatchlistEntry,
} from '../types/visitor';
import { formatDateShort, formatDateTimeShort } from '../utils/dateHelpers';
import { StatusIndicator } from './StatusIndicator';

interface VisitorDrawerProps {
  visitor: VisitorRecord | null;
  building?: CampusBuilding;
  watchlistMatch?: WatchlistEntry;
  auditEvents: AuditEvent[];
  onClose: () => void;
  onCheckIn: (id: string) => void;
  onCheckOut: (id: string) => void;
  onApprove: (id: string, note: string) => void;
  onDecline: (id: string, note: string) => void;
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

  const relatedAudit = visitor
    ? auditEvents.filter((ev) => ev.visitorId === visitor.id).slice(0, 6)
    : [];

  return (
    <AnimatePresence>
      {visitor && (
        <div className="no-print fixed inset-0 z-40 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-white border-l border-[#E2E6EC] h-full flex flex-col shadow-xl"
            aria-label="Visitor Record Details"
          >
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono tabular-nums text-xs text-[#6B7280]">
                  {visitor.passCode}
                </div>
                <h2 className="text-base font-semibold text-[#111827] truncate">
                  {visitor.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-md"
                aria-label="Close visitor drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="flex items-center justify-between">
                <StatusIndicator status={visitor.status} />
                {(visitor.status === 'expected' || visitor.status === 'checked_in') && (
                  <button
                    type="button"
                    onClick={() => onOpenPass(visitor)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#13294B] bg-[#F8FAFC] border border-[#D1D5DB] rounded-md hover:bg-[#F1F5F9]"
                  >
                    <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View PDF Pass</span>
                  </button>
                )}
              </div>

              {watchlistMatch && (
                <div className="p-3.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#991B1B] space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Security Screening Watchlist Match</span>
                  </div>
                  <p>{watchlistMatch.reason}</p>
                </div>
              )}

              <section className="space-y-3 text-xs">
                <h3 className="font-semibold text-[#111827]">Visitor & Credential</h3>
                <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 border border-[#E2E6EC] rounded-md p-3.5 bg-[#FAFAFA]">
                  <div>
                    <dt className="text-[#6B7280]">Organization</dt>
                    <dd className="text-[#111827] font-medium mt-0.5">
                      {visitor.organization || 'Independent'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Purpose</dt>
                    <dd className="text-[#111827] font-medium mt-0.5">{visitor.purpose}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Email</dt>
                    <dd className="text-[#111827] mt-0.5 break-all">{visitor.email || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Phone</dt>
                    <dd className="text-[#111827] font-mono tabular-nums mt-0.5">
                      {visitor.phone || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Photo ID</dt>
                    <dd className="text-[#111827] mt-0.5">
                      {visitor.idType}
                      {visitor.idLast4 ? ` · ••${visitor.idLast4}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Vehicle Plate</dt>
                    <dd className="text-[#111827] font-mono mt-0.5">
                      {visitor.vehiclePlate || 'None'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3 text-xs">
                <h3 className="font-semibold text-[#111827]">Campus Destination & Schedule</h3>
                <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 border border-[#E2E6EC] rounded-md p-3.5">
                  <div>
                    <dt className="text-[#6B7280]">Building</dt>
                    <dd className="text-[#111827] font-medium mt-0.5">
                      {building
                        ? `${building.code} · ${building.name}`
                        : visitor.buildingNameFallback || visitor.buildingId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Room / Area</dt>
                    <dd className="text-[#111827] mt-0.5">{visitor.roomOrArea || 'Lobby'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Campus Host</dt>
                    <dd className="text-[#111827] font-medium mt-0.5">
                      {visitor.hostName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Department</dt>
                    <dd className="text-[#111827] mt-0.5">{visitor.hostDepartment}</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Scheduled Arrival</dt>
                    <dd className="text-[#111827] font-mono tabular-nums mt-0.5">
                      {formatDateShort(visitor.scheduledDate)} · {visitor.scheduledStartTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Escort Policy</dt>
                    <dd className="text-[#111827] mt-0.5">
                      {visitor.escortRequired ? 'Escort Required' : 'Standard Access'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Checked In</dt>
                    <dd className="text-[#111827] font-mono tabular-nums mt-0.5">
                      {formatDateTimeShort(visitor.checkInAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280]">Checked Out</dt>
                    <dd className="text-[#111827] font-mono tabular-nums mt-0.5">
                      {formatDateTimeShort(visitor.checkOutAt)}
                    </dd>
                  </div>
                </dl>
              </section>

              {(visitor.notes || visitor.approvalNotes) && (
                <section className="space-y-1.5 text-xs">
                  <h3 className="font-semibold text-[#111827]">Notes & Clearance Log</h3>
                  {visitor.notes && <p className="text-[#4B5563]">{visitor.notes}</p>}
                  {visitor.approvalNotes && (
                    <p className="text-[#6B7280]">{visitor.approvalNotes}</p>
                  )}
                </section>
              )}

              {visitor.status === 'pending_approval' && (
                <section className="space-y-2.5 pt-2 border-t border-[#E2E6EC]">
                  <label htmlFor="drawer-note" className="block text-xs font-medium text-[#374151]">
                    Approval or Decline Note (optional)
                  </label>
                  <input
                    id="drawer-note"
                    type="text"
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Add clearance instructions or reason..."
                    className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onApprove(visitor.id, decisionNote);
                        setDecisionNote('');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B]"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Approve Visit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDecline(visitor.id, decisionNote);
                        setDecisionNote('');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEF2F2]"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Decline</span>
                    </button>
                  </div>
                </section>
              )}

              {relatedAudit.length > 0 && (
                <section className="space-y-2 pt-2 border-t border-[#E2E6EC] text-xs">
                  <h3 className="font-semibold text-[#111827]">Activity History</h3>
                  <ul className="space-y-2">
                    {relatedAudit.map((ev) => (
                      <li key={ev.id} className="text-[#4B5563] space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#111827]">{ev.action}</span>
                          <span className="font-mono tabular-nums text-[11px] text-[#6B7280]">
                            {formatDateTimeShort(ev.timestamp)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6B7280]">
                          {ev.actor} — {ev.details}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {(visitor.status === 'expected' || visitor.status === 'checked_in') && (
              <div className="p-4 border-t border-[#E2E6EC] bg-[#F9FAFB] flex items-center gap-2.5">
                {visitor.status === 'expected' && (
                  <button
                    type="button"
                    onClick={() => onCheckIn(visitor.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B]"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Check In & Issue Pass</span>
                  </button>
                )}
                {visitor.status === 'checked_in' && (
                  <button
                    type="button"
                    onClick={() => onCheckOut(visitor.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6]"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Check Out Visitor</span>
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
