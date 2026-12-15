import { useMemo, useState } from 'react';
import { ArrowRight, FileBadge2, LogIn, LogOut, UserPlus } from 'lucide-react';
import { getTodayDateString } from '../data/seedData';
import { AuditEvent, CampusBuilding, VisitorRecord } from '../types/visitor';
import { formatTimeFromIso, StatusIndicator } from './StatusIndicator';

interface OverviewViewProps {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  auditLog: AuditEvent[];
  onSelectVisitor: (visitor: VisitorRecord) => void;
  onCheckIn: (visitorId: string) => void;
  onCheckOut: (visitorId: string) => void;
  onOpenPass: (visitor: VisitorRecord) => void;
  onNavigate: (tab: 'register' | 'visitors' | 'approvals' | 'facilities') => void;
}

export function OverviewView({
  visitors,
  buildings,
  auditLog,
  onSelectVisitor,
  onCheckIn,
  onCheckOut,
  onOpenPass,
  onNavigate,
}: OverviewViewProps) {
  const [queueFilter, setQueueFilter] = useState<'all' | 'checked_in' | 'expected'>('all');
  const today = getTodayDateString();
  const buildingMap = useMemo(() => new Map(buildings.map((b) => [b.id, b])), [buildings]);

  const stats = useMemo(() => {
    const onCampus = visitors.filter((v) => v.status === 'checked_in').length;
    const expectedToday = visitors.filter(
      (v) => v.status === 'expected' && v.scheduledDate === today
    ).length;
    const pendingReview = visitors.filter((v) => v.status === 'pending_approval').length;
    const checkedOutToday = visitors.filter(
      (v) => v.status === 'checked_out' && v.scheduledDate === today
    ).length;

    return { onCampus, expectedToday, pendingReview, checkedOutToday };
  }, [visitors, today]);

  const todaysQueue = useMemo(() => {
    return visitors
      .filter((v) => v.scheduledDate === today || v.status === 'checked_in')
      .filter((v) => {
        if (queueFilter === 'checked_in') return v.status === 'checked_in';
        if (queueFilter === 'expected') return v.status === 'expected';
        return v.status !== 'declined';
      })
      .sort((a, b) => a.scheduledStartTime.localeCompare(b.scheduledStartTime));
  }, [visitors, today, queueFilter]);

  const buildingOccupancy = useMemo(() => {
    const counts = new Map<string, number>();
    visitors
      .filter((v) => v.status === 'checked_in')
      .forEach((v) => {
        counts.set(v.buildingId, (counts.get(v.buildingId) ?? 0) + 1);
      });
    const maxCount = Math.max(1, ...Array.from(counts.values()));
    return buildings
      .filter((b) => b.active)
      .map((b) => ({
        building: b,
        count: counts.get(b.id) ?? 0,
        ratio: ((counts.get(b.id) ?? 0) / maxCount) * 100,
      }));
  }, [visitors, buildings]);

  return (
    <div className="space-y-6">
      {/* Live Summary Strip */}
      <section aria-label="Campus visitor counts">
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E6EC] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6EC]">
          <div className="p-5">
            <div className="text-xs font-medium text-[#6B7280]">On Campus Now</div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-[#111827] tabular-nums">
                {stats.onCampus}
              </span>
              <span className="text-xs text-[#15803D]">Active passes</span>
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-[#6B7280]">Expected Today</div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-[#111827] tabular-nums">
                {stats.expectedToday}
              </span>
              <span className="text-xs text-[#6B7280]">Pre-registered</span>
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-[#6B7280]">Pending Approval</div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-[#111827] tabular-nums">
                {stats.pendingReview}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('approvals')}
                className="text-xs font-medium text-[#13294B] hover:underline whitespace-nowrap"
              >
                Review queue
              </button>
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-[#6B7280]">Checked Out Today</div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-[#111827] tabular-nums">
                {stats.checkedOutToday}
              </span>
              <span className="text-xs text-[#6B7280]">Completed visits</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Operational Split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left 2 cols: Today's Gate Queue */}
        <section className="xl:col-span-2 bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Today’s Reception Queue</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Scheduled arrivals and active passes for {today}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-[#F1F5F9] rounded-md border border-[#E2E6EC]">
                {(
                  [
                    { key: 'all', label: 'All Today' },
                    { key: 'checked_in', label: 'On Campus' },
                    { key: 'expected', label: 'Arriving' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setQueueFilter(item.key)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      queueFilter === item.key
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {todaysQueue.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#111827]">No visitors match this queue view</p>
              <p className="text-xs text-[#6B7280] mt-1">
                Register a walk-in guest or switch filters to view scheduled visits.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Register Visitor</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-medium text-[#6B7280] uppercase tracking-wider">
                    <th className="py-2.5 px-4">Visitor</th>
                    <th className="py-2.5 px-4">Destination & Host</th>
                    <th className="py-2.5 px-4">Time</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Gate Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC] text-sm">
                  {todaysQueue.map((visitor) => {
                    const bldg = buildingMap.get(visitor.buildingId);
                    return (
                      <tr
                        key={visitor.id}
                        onClick={() => onSelectVisitor(visitor)}
                        className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 align-middle">
                          <div className="font-medium text-[#111827]">{visitor.fullName}</div>
                          <div className="text-xs text-[#6B7280] flex items-center gap-1.5">
                            <span className="font-mono tabular-nums">{visitor.passCode}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px]">
                              {visitor.organization || visitor.purpose}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 align-middle">
                          <div className="text-[13px] text-[#111827]">
                            {bldg ? bldg.name : visitor.buildingId}
                          </div>
                          <div className="text-xs text-[#6B7280]">
                            Host: {visitor.hostName}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 align-middle font-mono tabular-nums text-xs text-[#374151] whitespace-nowrap">
                          {visitor.checkInAt
                            ? `In ${formatTimeFromIso(visitor.checkInAt)}`
                            : visitor.scheduledStartTime}
                        </td>
                        <td className="py-2.5 px-4 align-middle">
                          <StatusIndicator status={visitor.status} />
                        </td>
                        <td
                          className="py-2.5 px-4 align-middle text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            {visitor.status === 'expected' && (
                              <button
                                type="button"
                                onClick={() => onCheckIn(visitor.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded hover:bg-[#1B3A6B] transition-colors"
                              >
                                <LogIn className="w-3 h-3" aria-hidden="true" />
                                <span>Check In</span>
                              </button>
                            )}
                            {visitor.status === 'checked_in' && (
                              <button
                                type="button"
                                onClick={() => onCheckOut(visitor.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded hover:bg-[#F3F4F6] transition-colors"
                              >
                                <LogOut className="w-3 h-3" aria-hidden="true" />
                                <span>Check Out</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenPass(visitor)}
                              className="p-1.5 text-[#4B5563] hover:text-[#111827] border border-transparent hover:border-[#D1D5DB] rounded transition-colors"
                              title="View or download PDF pass"
                              aria-label={`View PDF pass for ${visitor.fullName}`}
                            >
                              <FileBadge2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="px-5 py-3 border-t border-[#E2E6EC] bg-[#F8FAFC] flex items-center justify-between text-xs">
            <span className="text-[#6B7280] tabular-nums">
              Showing {todaysQueue.length} today’s records
            </span>
            <button
              type="button"
              onClick={() => onNavigate('visitors')}
              className="inline-flex items-center gap-1 font-medium text-[#13294B] hover:underline"
            >
              <span>Open Full Directory</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Right 1 col: Occupancy & Gate Activity */}
        <div className="space-y-6">
          <section className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827]">On-Campus Occupancy</h2>
              <span className="text-xs text-[#6B7280] font-mono tabular-nums">
                {stats.onCampus} total
              </span>
            </div>

            {buildingOccupancy.length === 0 ? (
              <div className="py-3 space-y-2.5">
                <p className="text-xs text-[#6B7280]">
                  No campus buildings configured yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('facilities')}
                  className="text-xs font-medium text-[#13294B] hover:underline"
                >
                  Configure buildings & gates
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {buildingOccupancy.map(({ building, count, ratio }) => (
                  <div key={building.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#111827] font-medium truncate pr-2">
                        {building.code} · {building.name}
                      </span>
                      <span className="font-mono tabular-nums text-[#4B5563] shrink-0">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#13294B] rounded-full transition-all duration-200"
                        style={{ width: count > 0 ? `${Math.max(8, ratio)}%` : '0%' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-[#111827]">Recent Gate Activity</h2>
            {auditLog.length === 0 ? (
              <p className="text-xs text-[#6B7280]">No recent gate transitions recorded.</p>
            ) : (
              <ul className="divide-y divide-[#E2E6EC]">
                {auditLog.slice(0, 5).map((ev) => (
                  <li key={ev.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#111827] truncate">
                        {ev.visitorName}
                      </span>
                      <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                        {formatTimeFromIso(ev.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {ev.action} · <span className="font-mono">{ev.passCode}</span> · {ev.actorName}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
