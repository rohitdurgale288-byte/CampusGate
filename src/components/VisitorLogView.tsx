import { useMemo, useState } from 'react';
import { Download, FileBadge2, LogIn, LogOut, Search } from 'lucide-react';
import { CampusBuilding, VisitorRecord, VisitStatus } from '../types/visitor';
import { exportVisitorsCsv } from '../utils/passGenerator';
import { formatDateShort, formatTimeFromIso, StatusIndicator } from './StatusIndicator';

interface VisitorLogViewProps {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  onSelectVisitor: (visitor: VisitorRecord) => void;
  onCheckIn: (visitorId: string) => void;
  onCheckOut: (visitorId: string) => void;
  onOpenPass: (visitor: VisitorRecord) => void;
  onNavigateRegister: () => void;
}

const STATUS_TABS: { key: 'all' | VisitStatus; label: string }[] = [
  { key: 'all', label: 'All Records' },
  { key: 'checked_in', label: 'On Campus' },
  { key: 'expected', label: 'Expected' },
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
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VisitStatus>('all');
  const [buildingFilter, setBuildingFilter] = useState<string>('all');

  const buildingMap = useMemo(() => new Map(buildings.map((b) => [b.id, b])), [buildings]);

  const filteredVisitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visitors.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (buildingFilter !== 'all' && v.buildingId !== buildingFilter) return false;
      if (!q) return true;
      return (
        v.fullName.toLowerCase().includes(q) ||
        v.organization.toLowerCase().includes(q) ||
        v.passCode.toLowerCase().includes(q) ||
        v.hostName.toLowerCase().includes(q) ||
        v.hostDepartment.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q)
      );
    });
  }, [visitors, searchQuery, statusFilter, buildingFilter]);

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search
              className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search visitor, pass ID, organization, or host..."
              aria-label="Search visitor log"
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              aria-label="Filter by campus building"
              className="px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
            >
              <option value="all">All Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => exportVisitorsCsv(filteredVisitors, buildings)}
              disabled={filteredVisitors.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Status Segmented Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E2E6EC]">
          <div className="inline-flex flex-wrap items-center gap-1 p-0.5 bg-[#F1F5F9] rounded-md border border-[#E2E6EC]">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.key
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-[#6B7280] tabular-nums">
            {filteredVisitors.length} {filteredVisitors.length === 1 ? 'record' : 'records'}
          </span>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        {visitors.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#111827]">No visitor records yet</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Register or check in a visitor to begin building the campus directory.
            </p>
            <button
              type="button"
              onClick={onNavigateRegister}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors"
            >
              Register First Visitor
            </button>
          </div>
        ) : filteredVisitors.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#111827]">No matching visitor records</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Adjust your search terms or reset status and building filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setBuildingFilter('all');
              }}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-medium text-[#6B7280] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Pass ID</th>
                  <th className="py-2.5 px-4">Visitor & Organization</th>
                  <th className="py-2.5 px-4">Purpose</th>
                  <th className="py-2.5 px-4">Host & Department</th>
                  <th className="py-2.5 px-4">Building & Gate</th>
                  <th className="py-2.5 px-4">Schedule / Gate Time</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC] text-sm">
                {filteredVisitors.map((visitor) => {
                  const bldg = buildingMap.get(visitor.buildingId);
                  return (
                    <tr
                      key={visitor.id}
                      onClick={() => onSelectVisitor(visitor)}
                      className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 align-middle font-mono tabular-nums text-xs font-medium text-[#111827] whitespace-nowrap">
                        {visitor.passCode}
                      </td>
                      <td className="py-2.5 px-4 align-middle">
                        <div className="font-medium text-[#111827]">{visitor.fullName}</div>
                        <div className="text-xs text-[#6B7280] truncate max-w-[220px]">
                          {visitor.organization || 'Independent Visitor'}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 align-middle text-[13px] text-[#374151] whitespace-nowrap">
                        {visitor.purpose}
                        {visitor.escortRequired && (
                          <span className="block text-[11px] text-[#B45309]">Escort required</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 align-middle">
                        <div className="text-[13px] text-[#111827]">{visitor.hostName}</div>
                        <div className="text-xs text-[#6B7280] truncate max-w-[180px]">
                          {visitor.hostDepartment}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 align-middle">
                        <div className="text-[13px] text-[#111827]">
                          {bldg ? `${bldg.code} · ${bldg.name}` : visitor.buildingId}
                        </div>
                        <div className="text-xs text-[#6B7280]">{visitor.gateName}</div>
                      </td>
                      <td className="py-2.5 px-4 align-middle font-mono tabular-nums text-xs text-[#374151] whitespace-nowrap">
                        <div>{formatDateShort(visitor.scheduledDate)}</div>
                        <div className="text-[#6B7280]">
                          {visitor.checkInAt
                            ? `In ${formatTimeFromIso(visitor.checkInAt)}${
                                visitor.checkOutAt ? ` · Out ${formatTimeFromIso(visitor.checkOutAt)}` : ''
                              }`
                            : `At ${visitor.scheduledStartTime}`}
                        </div>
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
                            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#374151] hover:text-[#111827] border border-[#E2E6EC] rounded hover:bg-[#F8FAFC] transition-colors"
                            title="View or download PDF pass"
                          >
                            <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pass</span>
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
      </div>
    </div>
  );
}
