import { useMemo, useState } from 'react';
import { Download, FileBadge2, LogIn, LogOut, Search, UserPlus } from 'lucide-react';
import type { CampusBuilding, VisitorRecord, VisitStatus } from '../types/visitor';
import { formatDateShort, formatTimeShort } from '../utils/dateHelpers';
import { exportVisitorsCsv } from '../utils/passGenerator';
import { StatusIndicator } from './StatusIndicator';

interface VisitorLogViewProps {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  onSelectVisitor: (v: VisitorRecord) => void;
  onCheckIn: (id: string) => void;
  onCheckOut: (id: string) => void;
  onOpenPass: (v: VisitorRecord) => void;
  onNavigateRegister: () => void;
}

const STATUS_FILTERS: { key: 'all' | VisitStatus; label: string }[] = [
  { key: 'all', label: 'All Records' },
  { key: 'checked_in', label: 'On Campus' },
  { key: 'expected', label: 'Approved' },
  { key: 'pending_approval', label: 'Pending' },
  { key: 'checked_out', label: 'Checked Out' },
  { key: 'declined', label: 'Declined' },
];

export function VisitorLogView({
  visitors,
  buildings,
  onSelectVisitor,
  onCheckIn,
  onCheckOut,
  onOpenPass,
  onNavigateRegister,
}: VisitorLogViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VisitStatus>('all');
  const [buildingFilter, setBuildingFilter] = useState<string>('all');

  const buildingMap = useMemo(
    () => new Map(buildings.map((b) => [b.id, b])),
    [buildings]
  );

  const filteredVisitors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visitors.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (buildingFilter !== 'all' && v.buildingId !== buildingFilter) return false;
      if (!q) return true;
      return (
        v.fullName.toLowerCase().includes(q) ||
        v.passCode.toLowerCase().includes(q) ||
        v.organization.toLowerCase().includes(q) ||
        v.hostName.toLowerCase().includes(q) ||
        v.hostDepartment.toLowerCase().includes(q)
      );
    });
  }, [visitors, query, statusFilter, buildingFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search visitor name, pass ID, host, or organization..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              aria-label="Search visitor records"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {buildings.length > 0 && (
              <select
                value={buildingFilter}
                onChange={(e) => setBuildingFilter(e.target.value)}
                aria-label="Filter by building"
                className="px-3 py-2 text-xs border border-[#D1D5DB] rounded-md bg-white"
              >
                <option value="all">All Buildings</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {b.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              disabled={filteredVisitors.length === 0}
              onClick={() => exportVisitorsCsv(filteredVisitors, buildings)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F3F4F6] rounded-md overflow-x-auto">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        {filteredVisitors.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#111827]">
              {visitors.length === 0
                ? 'No visitor records logged yet'
                : 'No records match the current filters'}
            </p>
            <p className="text-xs text-[#6B7280] mt-1">
              {visitors.length === 0
                ? 'Register a visitor or wait for incoming self-service visit requests.'
                : 'Adjust your search term or status filter to see more entries.'}
            </p>
            {visitors.length === 0 && (
              <button
                type="button"
                onClick={onNavigateRegister}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B]"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Register Visitor</span>
              </button>
            )}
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
                  <th className="py-2.5 px-4 whitespace-nowrap">Schedule</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Check-In / Out</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC] text-xs">
                {filteredVisitors.map((v) => {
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
                          {v.organization || 'Independent'} · {v.purpose}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#374151]">
                        <div>
                          {bldg ? `${bldg.code} · ${bldg.name}` : v.buildingNameFallback || v.buildingId}
                        </div>
                        <div className="text-[11px] text-[#6B7280]">{v.gateName}</div>
                      </td>
                      <td className="py-2.5 px-4 text-[#374151]">
                        <div>{v.hostName}</div>
                        <div className="text-[11px] text-[#6B7280]">{v.hostDepartment}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#4B5563] whitespace-nowrap">
                        {formatDateShort(v.scheduledDate)} · {v.scheduledStartTime}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#4B5563] whitespace-nowrap">
                        {formatTimeShort(v.checkInAt)} / {formatTimeShort(v.checkOutAt)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <StatusIndicator status={v.status} />
                      </td>
                      <td
                        className="py-2.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {(v.status === 'expected' || v.status === 'checked_in') && (
                            <button
                              type="button"
                              onClick={() => onOpenPass(v)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded hover:bg-[#F3F4F6]"
                            >
                              <FileBadge2 className="w-3 h-3" aria-hidden="true" />
                              <span>Pass</span>
                            </button>
                          )}
                          {v.status === 'expected' && (
                            <button
                              type="button"
                              onClick={() => onCheckIn(v.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-[#13294B] rounded hover:bg-[#1B3A6B]"
                            >
                              <LogIn className="w-3 h-3" aria-hidden="true" />
                              <span>Check In</span>
                            </button>
                          )}
                          {v.status === 'checked_in' && (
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
    </div>
  );
}
