import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, FileBadge2, UserPlus, XCircle } from 'lucide-react';
import { formatDateShort } from '../utils/dateHelpers.js';
import { StatusIndicator } from './StatusIndicator.jsx';

export function ApprovalsView({
  visitors,
  buildings,
  onApprove,
  onDecline,
  onSelectVisitor,
  onOpenPass,
  onNavigateRegister,
}) {
  const [notesById, setNotesById] = useState({});

  const buildingMap = useMemo(
    () => new Map(buildings.map((b) => [b.id, b])),
    [buildings]
  );

  const pendingQueue = useMemo(
    () => visitors.filter((v) => v.status === 'pending_approval'),
    [visitors]
  );

  const reviewedList = useMemo(
    () =>
      visitors
        .filter((v) => v.status === 'expected' || v.status === 'declined')
        .slice(0, 12),
    [visitors]
  );

  return (
    <div className="space-y-6">
      <section className="framer-surface rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Pending Host &amp; Security Approvals ({pendingQueue.length})
            </h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Review self-service visitor requests and restricted-building entries before issuing passes.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateRegister}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08] whitespace-nowrap transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>New Request</span>
          </button>
        </div>

        {pendingQueue.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-white">Approval queue is clear</p>
            <p className="text-xs text-[#71717A] mt-1">
              Incoming visitor self-service requests will appear here for review.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {pendingQueue.map((v, idx) => {
              const bldg = buildingMap.get(v.buildingId);
              const noteVal = notesById[v.id] ?? '';
              return (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.04 }}
                  className="p-5 space-y-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717A]">
                        <span className="font-mono tabular-nums font-medium text-[#38BDF8]">
                          {v.passCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#A1A1AA]">{v.purpose}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDateShort(v.scheduledDate)} at {v.scheduledStartTime}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectVisitor(v)}
                        className="text-sm font-semibold text-white hover:text-[#38BDF8] text-left transition-colors"
                      >
                        {v.fullName}
                        {v.organization ? ` — ${v.organization}` : ''}
                      </button>

                      <div className="text-xs text-[#A1A1AA]">
                        Destination:{' '}
                        {bldg
                          ? `${bldg.code} · ${bldg.name}`
                          : v.buildingNameFallback || v.buildingId}
                        {v.roomOrArea ? ` (${v.roomOrArea})` : ''} · Host: {v.hostName} (
                        {v.hostDepartment})
                      </div>

                      {v.notes && <p className="text-xs text-[#71717A]">{v.notes}</p>}
                    </div>

                    <StatusIndicator status={v.status} />
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [v.id]: e.target.value }))
                      }
                      placeholder="Optional clearance note or decline reason..."
                      className="flex-1 px-3 py-1.5 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
                      aria-label={`Approval note for ${v.fullName}`}
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onApprove(v.id, noteVal);
                          setNotesById((prev) => ({ ...prev, [v.id]: '' }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] whitespace-nowrap transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDecline(v.id, noteVal);
                          setNotesById((prev) => ({ ...prev, [v.id]: '' }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-lg hover:bg-rose-500/20 whitespace-nowrap transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {reviewedList.length > 0 && (
        <section className="framer-surface rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08]">
            <h3 className="text-sm font-semibold text-white">Recently Cleared &amp; Declined</h3>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {reviewedList.map((v) => (
              <div
                key={v.id}
                onClick={() => onSelectVisitor(v)}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-white/[0.03] cursor-pointer text-xs transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-medium text-white">
                    {v.fullName}{' '}
                    <span className="font-mono tabular-nums text-[#71717A] font-normal">
                      ({v.passCode})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#71717A] truncate">{v.approvalNotes}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <StatusIndicator status={v.status} />
                  {v.status === 'expected' && (
                    <button
                      type="button"
                      onClick={() => onOpenPass(v)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-md hover:bg-white/[0.08]"
                    >
                      <FileBadge2 className="w-3 h-3" aria-hidden="true" />
                      <span>Pass</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
