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
import { formatDateShort, formatDateTimeShort } from '../utils/dateHelpers.js';
import { StatusIndicator } from './StatusIndicator.jsx';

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
}) {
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
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#0A0A0D] border-l border-white/[0.1] h-full flex flex-col shadow-2xl text-[#F4F4F5]"
            aria-label="Visitor Record Details"
          >
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono tabular-nums text-xs text-[#38BDF8]">
                  {visitor.passCode}
                </div>
                <h2 className="text-base font-semibold text-white truncate">
                  {visitor.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-[#71717A] hover:text-white rounded-md transition-colors"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08]"
                  >
                    <FileBadge2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                    <span>View PDF Pass</span>
                  </button>
                )}
              </div>

              {watchlistMatch && (
                <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-[#FCA5A5] space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Security Screening Watchlist Match</span>
                  </div>
                  <p>{watchlistMatch.reason}</p>
                </div>
              )}

              <section className="space-y-3 text-xs">
                <h3 className="font-semibold text-white">Visitor &amp; Credential</h3>
                <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 border border-white/[0.08] rounded-lg p-3.5 bg-[#111218]">
                  <div>
                    <dt className="text-[#71717A]">Organization</dt>
                    <dd className="text-white font-medium mt-0.5">
                      {visitor.organization || 'Independent'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Purpose</dt>
                    <dd className="text-white font-medium mt-0.5">{visitor.purpose}</dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Email</dt>
                    <dd className="text-[#D4D4D8] mt-0.5 break-all">{visitor.email || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Phone</dt>
                    <dd className="text-[#D4D4D8] font-mono tabular-nums mt-0.5">
                      {visitor.phone || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Photo ID</dt>
                    <dd className="text-[#D4D4D8] mt-0.5">
                      {visitor.idType}
                      {visitor.idLast4 ? ` · ••${visitor.idLast4}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Vehicle Plate</dt>
                    <dd className="text-[#D4D4D8] font-mono mt-0.5">
                      {visitor.vehiclePlate || 'None'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="space-y-3 text-xs">
                <h3 className="font-semibold text-white">Campus Destination &amp; Schedule</h3>
                <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 border border-white/[0.08] rounded-lg p-3.5 bg-[#111218]">
                  <div>
                    <dt className="text-[#71717A]">Building</dt>
                    <dd className="text-white font-medium mt-0.5">
                      {building
                        ? `${building.code} · ${building.name}`
                        : visitor.buildingNameFallback || visitor.buildingId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Room / Area</dt>
                    <dd className="text-[#D4D4D8] mt-0.5">{visitor.roomOrArea || 'Lobby'}</dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Campus Host</dt>
                    <dd className="text-white font-medium mt-0.5">
                      {visitor.hostName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Department</dt>
                    <dd className="text-[#D4D4D8] mt-0.5">{visitor.hostDepartment}</dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Scheduled Arrival</dt>
                    <dd className="text-[#D4D4D8] font-mono tabular-nums mt-0.5">
                      {formatDateShort(visitor.scheduledDate)} · {visitor.scheduledStartTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Escort Policy</dt>
                    <dd className="text-[#D4D4D8] mt-0.5">
                      {visitor.escortRequired ? 'Escort Required' : 'Standard Access'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Checked In</dt>
                    <dd className="text-[#D4D4D8] font-mono tabular-nums mt-0.5">
                      {formatDateTimeShort(visitor.checkInAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#71717A]">Checked Out</dt>
                    <dd className="text-[#D4D4D8] font-mono tabular-nums mt-0.5">
                      {formatDateTimeShort(visitor.checkOutAt)}
                    </dd>
                  </div>
                </dl>
              </section>

              {(visitor.notes || visitor.approvalNotes) && (
                <section className="space-y-1.5 text-xs">
                  <h3 className="font-semibold text-white">Notes &amp; Clearance Log</h3>
                  {visitor.notes && <p className="text-[#D4D4D8]">{visitor.notes}</p>}
                  {visitor.approvalNotes && (
                    <p className="text-[#A1A1AA]">{visitor.approvalNotes}</p>
                  )}
                </section>
              )}

              {visitor.status === 'pending_approval' && (
                <section className="space-y-2.5 pt-2 border-t border-white/[0.08]">
                  <label htmlFor="drawer-note" className="block text-xs font-medium text-[#D4D4D8]">
                    Approval or Decline Note (optional)
                  </label>
                  <input
                    id="drawer-note"
                    type="text"
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Add clearance instructions or reason..."
                    className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onApprove(visitor.id, decisionNote);
                        setDecisionNote('');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE]"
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
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-lg hover:bg-rose-500/20"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Decline</span>
                    </button>
                  </div>
                </section>
              )}

              {relatedAudit.length > 0 && (
                <section className="space-y-2 pt-2 border-t border-white/[0.08] text-xs">
                  <h3 className="font-semibold text-white">Activity History</h3>
                  <ul className="space-y-2">
                    {relatedAudit.map((ev) => (
                      <li key={ev.id} className="text-[#A1A1AA] space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-white">{ev.action}</span>
                          <span className="font-mono tabular-nums text-[11px] text-[#71717A]">
                            {formatDateTimeShort(ev.timestamp)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#71717A]">
                          {ev.actor} — {ev.details}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {(visitor.status === 'expected' || visitor.status === 'checked_in') && (
              <div className="p-4 border-t border-white/[0.08] bg-[#070709] flex items-center gap-2.5">
                {visitor.status === 'expected' && (
                  <button
                    type="button"
                    onClick={() => onCheckIn(visitor.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)]"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Check In &amp; Issue Pass</span>
                  </button>
                )}
                {visitor.status === 'checked_in' && (
                  <button
                    type="button"
                    onClick={() => onCheckOut(visitor.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#181920] border border-white/15 rounded-lg hover:bg-white/[0.08]"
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
