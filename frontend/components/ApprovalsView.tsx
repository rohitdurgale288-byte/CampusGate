import { useMemo, useState } from 'react';
import { Check, FileBadge2, UserPlus, XCircle } from 'lucide-react';
import type { CampusBuilding, VisitorRecord } from '../types/visitor';
import { formatDateShort } from '../utils/dateHelpers';
import { StatusIndicator } from './StatusIndicator';

interface ApprovalsViewProps {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  onApprove: (id: string, note: string) => void;
  onDecline: (id: string, note: string) => void;
  onSelectVisitor: (v: VisitorRecord) => void;
  onOpenPass: (v: VisitorRecord) => void;
  onNavigateRegister: () => void;
}

export function ApprovalsView({
  visitors,
  buildings,
  onApprove,
  onDecline,
  onSelectVisitor,
  onOpenPass,
  onNavigateRegister,
}: ApprovalsViewProps) {
  const [notesById, setNotesById] = useState<Record<string, string>>({});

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
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              Pending Host & Security Approvals ({pendingQueue.length})
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Review self-service visitor requests and restricted-building entries before issuing passes.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateRegister}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Request</span>
          </button>
        </div>

        {pendingQueue.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#111827]">Approval queue is clear</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Incoming visitor self-service requests will appear here for review.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6EC]">
            {pendingQueue.map((v) => {
              const bldg = buildingMap.get(v.buildingId);
              const noteVal = notesById[v.id] ?? '';
              return (
                <div key={v.id} className="p-5 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                        <span className="font-mono tabular-nums font-medium text-[#111827]">
                          {v.passCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{v.purpose}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDateShort(v.scheduledDate)} at {v.scheduledStartTime}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectVisitor(v)}
                        className="text-sm font-semibold text-[#111827] hover:text-[#13294B] text-left"
                      >
                        {v.fullName}
                        {v.organization ? ` — ${v.organization}` : ''}
                      </button>

                      <div className="text-xs text-[#4B5563]">
                        Destination:{' '}
                        {bldg
                          ? `${bldg.code} · ${bldg.name}`
                          : v.buildingNameFallback || v.buildingId}
                        {v.roomOrArea ? ` (${v.roomOrArea})` : ''} · Host: {v.hostName} (
                        {v.hostDepartment})
                      </div>

                      {v.notes && <p className="text-xs text-[#6B7280]">{v.notes}</p>}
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
                      className="flex-1 px-3 py-1.5 text-xs border border-[#D1D5DB] rounded-md"
                      aria-label={`Approval note for ${v.fullName}`}
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onApprove(v.id, noteVal);
                          setNotesById((prev) => ({ ...prev, [v.id]: '' }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] whitespace-nowrap"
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
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {reviewedList.length > 0 && (
        <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E6EC]">
            <h3 className="text-sm font-semibold text-[#111827]">Recently Cleared & Declined</h3>
          </div>
          <div className="divide-y divide-[#E2E6EC]">
            {reviewedList.map((v) => (
              <div
                key={v.id}
                onClick={() => onSelectVisitor(v)}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#F9FAFB] cursor-pointer text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#111827]">
                    {v.fullName}{' '}
                    <span className="font-mono tabular-nums text-[#6B7280] font-normal">
                      ({v.passCode})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6B7280] truncate">{v.approvalNotes}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <StatusIndicator status={v.status} />
                  {v.status === 'expected' && (
                    <button
                      type="button"
                      onClick={() => onOpenPass(v)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded hover:bg-[#F3F4F6]"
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
