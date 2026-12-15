import { useMemo, useState } from 'react';
import { Check, FileBadge2, X } from 'lucide-react';
import { CampusBuilding, VisitorRecord } from '../types/visitor';
import { formatDateShort, StatusIndicator } from './StatusIndicator';

interface ApprovalsViewProps {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  onApprove: (visitorId: string, note: string) => void;
  onDecline: (visitorId: string, note: string) => void;
  onSelectVisitor: (visitor: VisitorRecord) => void;
  onOpenPass: (visitor: VisitorRecord) => void;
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
  const [notesByVisitor, setNotesByVisitor] = useState<Record<string, string>>({});
  const buildingMap = useMemo(() => new Map(buildings.map((b) => [b.id, b])), [buildings]);

  const pendingVisitors = useMemo(
    () => visitors.filter((v) => v.status === 'pending_approval'),
    [visitors]
  );

  const recentDecisions = useMemo(
    () =>
      visitors
        .filter((v) => v.approvalNotes && v.status !== 'pending_approval')
        .slice(0, 6),
    [visitors]
  );

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              Pending Host & Security Approvals
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Verify host sponsorship and escort requirements before issuing gate entry clearance.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#6B7280]">
            {pendingVisitors.length} awaiting review
          </span>
        </div>

        {pendingVisitors.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#111827]">No visits awaiting approval</p>
            <p className="text-xs text-[#6B7280] mt-1">
              All pre-registration and restricted facility requests have been reviewed.
            </p>
            <button
              type="button"
              onClick={onNavigateRegister}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors"
            >
              Submit New Request
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6EC]">
            {pendingVisitors.map((visitor) => {
              const bldg = buildingMap.get(visitor.buildingId);
              const noteVal = notesByVisitor[visitor.id] ?? '';
              return (
                <div
                  key={visitor.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div
                    className="space-y-1.5 min-w-0 cursor-pointer"
                    onClick={() => onSelectVisitor(visitor)}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                      <span className="font-mono tabular-nums font-medium text-[#111827]">
                        {visitor.passCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{visitor.purpose}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateShort(visitor.scheduledDate)} at {visitor.scheduledStartTime}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-[#111827]">
                      {visitor.fullName}{' '}
                      <span className="font-normal text-[#4B5563]">
                        {visitor.organization ? `— ${visitor.organization}` : ''}
                      </span>
                    </div>

                    <div className="text-xs text-[#4B5563]">
                      Host: <span className="font-medium text-[#111827]">{visitor.hostName}</span> ({visitor.hostDepartment})
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      Destination: {bldg ? `${bldg.code} · ${bldg.name}` : visitor.buildingId}
                      {visitor.roomOrArea ? ` (${visitor.roomOrArea})` : ''}
                    </div>

                    {visitor.notes && (
                      <p className="text-xs text-[#6B7280] pt-0.5">{visitor.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNotesByVisitor((prev) => ({
                          ...prev,
                          [visitor.id]: e.target.value,
                        }))
                      }
                      placeholder="Clearance note (optional)"
                      aria-label={`Clearance note for ${visitor.fullName}`}
                      className="px-3 py-1.5 text-xs border border-[#D1D5DB] rounded-md bg-white w-52 focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onDecline(visitor.id, noteVal.trim() || 'Declined during host review')
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FCA5A5] rounded-md hover:bg-[#FEF2F2] transition-colors whitespace-nowrap"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Decline</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onApprove(visitor.id, noteVal.trim() || 'Cleared for campus entry')
                      }
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Approve</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Cleared / Decided */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E6EC]">
          <h2 className="text-sm font-semibold text-[#111827]">Recent Clearance Decisions</h2>
        </div>
        {recentDecisions.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-xs text-[#6B7280]">No clearance decisions recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-medium text-[#6B7280] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Pass ID</th>
                  <th className="py-2.5 px-4">Visitor</th>
                  <th className="py-2.5 px-4">Host</th>
                  <th className="py-2.5 px-4">Decision Note</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC] text-sm">
                {recentDecisions.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => onSelectVisitor(v)}
                    className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-[#111827]">
                      {v.passCode}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#111827]">{v.fullName}</div>
                      <div className="text-xs text-[#6B7280]">{v.organization}</div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#374151]">{v.hostName}</td>
                    <td className="py-2.5 px-4 text-xs text-[#4B5563]">{v.approvalNotes}</td>
                    <td className="py-2.5 px-4">
                      <StatusIndicator status={v.status} />
                    </td>
                    <td
                      className="py-2.5 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenPass(v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#374151] border border-[#E2E6EC] rounded hover:bg-[#F8FAFC]"
                      >
                        <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pass</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
