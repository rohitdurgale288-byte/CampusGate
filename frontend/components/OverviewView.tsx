import { useMemo } from 'react';
import { ArrowRight, FileBadge2, LogIn, LogOut, UserPlus } from 'lucide-react';
import type { AuditEvent, CampusBuilding, VisitorRecord } from '../types/visitor';
import { formatDateTimeShort, getTodayDateString } from '../utils/dateHelpers';
import { StatusIndicator } from './StatusIndicator';

interface OverviewViewProps {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  auditLog: AuditEvent[];
  onSelectVisitor: (v: VisitorRecord) => void;
  onCheckIn: (id: string) => void;
  onCheckOut: (id: string) => void;
  onOpenPass: (v: VisitorRecord) => void;
  onNavigate: (tab: 'overview' | 'visitors' | 'register' | 'approvals' | 'facilities') => void;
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
  const today = getTodayDateString();

  const metrics = useMemo(() => {
    const onCampus = visitors.filter((v) => v.status === 'checked_in').length;
    const expectedToday = visitors.filter(
      (v) => v.status === 'expected' && v.scheduledDate === today
    ).length;
    const pendingApproval = visitors.filter((v) => v.status === 'pending_approval').length;
    const activeBuildings = buildings.filter((b) => b.active).length;
    return { onCampus, expectedToday, pendingApproval, activeBuildings };
  }, [visitors, buildings, today]);

  const activeRoster = useMemo(
    () =>
      visitors.filter(
        (v) => v.status === 'checked_in' || v.status === 'expected'
      ),
    [visitors]
  );

  const buildingMap = useMemo(
    () => new Map(buildings.map((b) => [b.id, b])),
    [buildings]
  );

  return (
    <div className="space-y-6">
      {/* 4-column summary strip (real database counts only) */}
      <section aria-label="Campus status counts" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6EC] rounded-lg p-5">
          <div className="text-xs font-medium text-[#6B7280]">Currently On Campus</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#111827]">
            {metrics.onCampus}
          </div>
          <div className="mt-1 text-xs text-[#6B7280]">Active checked-in passes</div>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-lg p-5">
          <div className="text-xs font-medium text-[#6B7280]">Expected Today</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#111827]">
            {metrics.expectedToday}
          </div>
          <div className="mt-1 text-xs text-[#6B7280]">Approved arrivals for {today}</div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('approvals')}
          className="text-left bg-white border border-[#E2E6EC] rounded-lg p-5 hover:border-[#CBD5E1] transition-colors"
        >
          <div className="text-xs font-medium text-[#6B7280]">Pending Approvals</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#111827]">
            {metrics.pendingApproval}
          </div>
          <div className="mt-1 text-xs text-[#13294B] inline-flex items-center gap-1">
            <span>Review queue</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('facilities')}
          className="text-left bg-white border border-[#E2E6EC] rounded-lg p-5 hover:border-[#CBD5E1] transition-colors"
        >
          <div className="text-xs font-medium text-[#6B7280]">Active Facilities</div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#111827]">
            {metrics.activeBuildings}
          </div>
          <div className="mt-1 text-xs text-[#13294B] inline-flex items-center gap-1">
            <span>Manage access policy</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </div>
        </button>
      </section>

      {/* Active & Expected Arrivals Table */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              Active & Expected Visitors
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Real-time check-in queue and visitors currently holding active passes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('visitors')}
              className="px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] whitespace-nowrap"
            >
              View Full Log
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Register Visitor</span>
            </button>
          </div>
        </div>

        {activeRoster.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#111827]">No active or expected visitors</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Register a walk-in visitor, approve a pending request, or pre-register an expected arrival.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B]"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Register First Visitor</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#FAFAFA] text-[11px] font-medium text-[#6B7280]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Pass ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Visitor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Destination</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Host</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Time</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC] text-xs">
                {activeRoster.map((v) => {
                  const bldg = buildingMap.get(v.buildingId);
                  return (
                    <tr
                      key={v.id}
                      onClick={() => onSelectVisitor(v)}
                      className="hover:bg-[#F9FAFB] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#111827] whitespace-nowrap">
                        {v.passCode}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#111827]">{v.fullName}</div>
                        <div className="text-[11px] text-[#6B7280]">
                          {v.organization || v.purpose}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#374151]">
                        {bldg ? `${bldg.code} · ${bldg.name}` : v.buildingNameFallback || v.buildingId}
                      </td>
                      <td className="py-2.5 px-4 text-[#374151]">
                        <div>{v.hostName}</div>
                        <div className="text-[11px] text-[#6B7280]">{v.hostDepartment}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#4B5563] whitespace-nowrap">
                        {v.scheduledStartTime}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <StatusIndicator status={v.status} />
                      </td>
                      <td
                        className="py-2.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenPass(v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded hover:bg-[#F3F4F6]"
                            title="View PDF Pass"
                          >
                            <FileBadge2 className="w-3 h-3" aria-hidden="true" />
                            <span>Pass</span>
                          </button>
                          {v.status === 'expected' ? (
                            <button
                              type="button"
                              onClick={() => onCheckIn(v.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-[#13294B] rounded hover:bg-[#1B3A6B]"
                            >
                              <LogIn className="w-3 h-3" aria-hidden="true" />
                              <span>Check In</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onCheckOut(v.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded hover:bg-[#F3F4F6]"
                            >
                              <LogOut className="w-3 h-3" aria-hidden="true" />
                              <span>Check Out</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Audit Activity */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E6EC]">
          <h2 className="text-sm font-semibold text-[#111827]">Recent Security & Reception Log</h2>
        </div>

        {auditLog.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#6B7280]">
            No activity recorded yet. Visitor check-ins, approvals, and facility updates will appear here.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6EC]">
            {auditLog.slice(0, 8).map((ev) => (
              <div
                key={ev.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[#111827]">{ev.action}</span>
                  <span className="text-[#9CA3AF] mx-1.5" aria-hidden="true">·</span>
                  <span className="text-[#111827]">{ev.visitorName}</span>
                  <span className="text-[#9CA3AF] mx-1.5" aria-hidden="true">—</span>
                  <span className="text-[#6B7280]">{ev.details}</span>
                </div>
                <div className="text-[11px] text-[#6B7280] font-mono tabular-nums whitespace-nowrap shrink-0">
                  {ev.actor} · {formatDateTimeShort(ev.timestamp)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
