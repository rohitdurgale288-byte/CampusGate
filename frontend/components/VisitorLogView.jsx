import { useMemo, useState } from 'react';
import { Download, FileBadge2, LogIn, LogOut, Search, UserPlus } from 'lucide-react';
import { formatDateShort, formatTimeShort } from '../utils/dateHelpers.js';
import { exportVisitorsCsv } from '../utils/passGenerator.js';
import { StatusIndicator } from './StatusIndicator.jsx';

const STATUS_FILTERS = [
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
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [buildingFilter, setBuildingFilter] = useState('all');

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
      <div className="framer-surface rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search visitor name, pass ID, host, or organization..."
              className="w-full pl-9 pr-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              aria-label="Search visitor records"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {buildings.length > 0 && (
              <select
                value={buildingFilter}
                onChange={(e) => setBuildingFilter(e.target.value)}
                aria-label="Filter by building"
                className="px-3 py-2 text-xs text-white border border-white/15 rounded-lg bg-[#111218]"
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
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08] disabled:opacity-40 whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#111218] border border-white/[0.06] rounded-lg overflow-x-auto">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0099FF]/20 text-white border border-[#0099FF]/35'
                    : 'text-[#71717A] border border-transparent hover:text-white'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <section className="framer-surface rounded-xl overflow-hidden">
        {filteredVisitors.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-white">
              {visitors.length === 0
                ? 'No visitor records logged yet'
                : 'No records match the current filters'}
            </p>
            <p className="text-xs text-[#71717A] mt-1">
              {visitors.length === 0
                ? 'Register a visitor or wait for incoming self-service visit requests.'
                : 'Adjust your search term or status filter to see more entries.'}
            </p>
            {visitors.length === 0 && (
              <button
                type="button"
                onClick={onNavigateRegister}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)]"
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
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-medium text-[#71717A]">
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
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filteredVisitors.map((v) => {
                  const bldg = buildingMap.get(v.buildingId);
                  return (
                    <tr
                      key={v.id}
                      onClick={() => onSelectVisitor(v)}
                      className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#38BDF8] whitespace-nowrap">
                        {v.passCode}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-white">{v.fullName}</div>
                        <div className="text-[11px] text-[#71717A]">
                          {v.organization || 'Independent'} · {v.purpose}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#D4D4D8]">
                        <div>
                          {bldg ? `${bldg.code} · ${bldg.name}` : v.buildingNameFallback || v.buildingId}
                        </div>
                        <div className="text-[11px] text-[#71717A]">{v.gateName}</div>
                      </td>
                      <td className="py-2.5 px-4 text-[#D4D4D8]">
                        <div>{v.hostName}</div>
                        <div className="text-[11px] text-[#71717A]">{v.hostDepartment}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#A1A1AA] whitespace-nowrap">
                        {formatDateShort(v.scheduledDate)} · {v.scheduledStartTime}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#A1A1AA] whitespace-nowrap">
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
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-md hover:bg-white/[0.08]"
                            >
                              <FileBadge2 className="w-3 h-3" aria-hidden="true" />
                              <span>Pass</span>
                            </button>
                          )}
                          {v.status === 'expected' && (
                            <button
                              type="button"
                              onClick={() => onCheckIn(v.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-[#0099FF] rounded-md hover:bg-[#0088EE]"
                            >
                              <LogIn className="w-3 h-3" aria-hidden="true" />
                              <span>Check In</span>
                            </button>
                          )}
                          {v.status === 'checked_in' && (
                            <button
                              type="button"
                              onClick={() => onCheckOut(v.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-[#181920] border border-white/15 rounded-md hover:bg-white/[0.08]"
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
