import { useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, FileBadge2, LogIn, LogOut, QrCode, UserPlus } from 'lucide-react';
import { formatDateTimeShort, getTodayDateString } from '../utils/dateHelpers.js';
import { StatusIndicator } from './StatusIndicator.jsx';

export function OverviewView({
  visitors,
  buildings,
  auditLog,
  onSelectVisitor,
  onCheckIn,
  onCheckOut,
  onOpenPass,
  onNavigate,
}) {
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
    () => visitors.filter((v) => v.status === 'checked_in' || v.status === 'expected'),
    [visitors]
  );

  const buildingMap = useMemo(
    () => new Map(buildings.map((b) => [b.id, b])),
    [buildings]
  );

  return (
    <div className="space-y-6">
      <section aria-label="Campus status counts" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0 }}
          whileHover={{ y: -2 }}
          className="framer-surface rounded-xl p-5 hover:border-white/[0.16] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">Currently On Campus</span>
            <span className="w-2 h-2 rounded-full bg-[#4ADE80] shadow-[0_0_8px_rgba(74,222,128,0.6)]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-white">
            {metrics.onCampus}
          </div>
          <div className="mt-1 text-xs text-[#71717A]">Active checked-in passes</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.05 }}
          whileHover={{ y: -2 }}
          className="framer-surface rounded-xl p-5 hover:border-white/[0.16] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">Expected Today</span>
            <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-white">
            {metrics.expectedToday}
          </div>
          <div className="mt-1 text-xs text-[#71717A]">Approved arrivals for {today}</div>
        </motion.div>

        <motion.button
          type="button"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.1 }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onNavigate('/approvals')}
          className="text-left framer-surface rounded-xl p-5 hover:border-[#0099FF]/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">Pending Approvals</span>
            <span className="w-2 h-2 rounded-full bg-[#FBBF24]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-white">
            {metrics.pendingApproval}
          </div>
          <div className="mt-1 text-xs text-[#38BDF8] inline-flex items-center gap-1">
            <span>Review queue</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </div>
        </motion.button>

        <motion.button
          type="button"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.15 }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => onNavigate('/facilities')}
          className="text-left framer-surface rounded-xl p-5 hover:border-[#0099FF]/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">Active Facilities</span>
            <span className="w-2 h-2 rounded-full bg-[#A78BFA]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-white">
            {metrics.activeBuildings}
          </div>
          <div className="mt-1 text-xs text-[#38BDF8] inline-flex items-center gap-1">
            <span>Manage access policy</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </div>
        </motion.button>
      </section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.12 }}
        className="framer-surface rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Active &amp; Expected Visitors
            </h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Real-time check-in queue and visitors currently holding active passes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/scanner')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.07] whitespace-nowrap transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>Scan Pass</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/visitors')}
              className="px-3 py-1.5 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.07] whitespace-nowrap transition-colors"
            >
              View Full Log
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] whitespace-nowrap transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Register Visitor</span>
            </button>
          </div>
        </div>

        {activeRoster.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-white">No active or expected visitors</p>
            <p className="text-xs text-[#71717A] mt-1">
              Register a walk-in visitor, approve a pending request, or pre-register an expected arrival.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Register First Visitor</span>
            </button>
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
                  <th className="py-2.5 px-4 whitespace-nowrap">Time</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {activeRoster.map((v) => {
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
                          {v.organization || v.purpose}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[#D4D4D8]">
                        {bldg ? `${bldg.code} · ${bldg.name}` : v.buildingNameFallback || v.buildingId}
                      </td>
                      <td className="py-2.5 px-4 text-[#D4D4D8]">
                        <div>{v.hostName}</div>
                        <div className="text-[11px] text-[#71717A]">{v.hostDepartment}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#A1A1AA] whitespace-nowrap">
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
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-md hover:bg-white/[0.08]"
                            title="View PDF Pass"
                          >
                            <FileBadge2 className="w-3 h-3" aria-hidden="true" />
                            <span>Pass</span>
                          </button>
                          {v.status === 'expected' ? (
                            <button
                              type="button"
                              onClick={() => onCheckIn(v.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-[#0099FF] rounded-md hover:bg-[#0088EE]"
                            >
                              <LogIn className="w-3 h-3" aria-hidden="true" />
                              <span>Check In</span>
                            </button>
                          ) : (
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
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.18 }}
        className="framer-surface rounded-xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-white/[0.08]">
          <h2 className="text-sm font-semibold text-white">Recent Security &amp; Reception Log</h2>
        </div>

        {auditLog.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#71717A]">
            No activity recorded yet. Visitor check-ins, approvals, and facility updates will appear here.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {auditLog.slice(0, 8).map((ev) => (
              <div
                key={ev.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-white/[0.02] transition-colors"
              >
                <div className="min-w-0">
                  <span className="font-medium text-white">{ev.action}</span>
                  <span className="text-[#52525B] mx-1.5" aria-hidden="true">·</span>
                  <span className="text-[#E4E4E7]">{ev.visitorName}</span>
                  <span className="text-[#52525B] mx-1.5" aria-hidden="true">—</span>
                  <span className="text-[#A1A1AA]">{ev.details}</span>
                </div>
                <div className="text-[11px] text-[#71717A] font-mono tabular-nums whitespace-nowrap shrink-0">
                  {ev.actor} · {formatDateTimeShort(ev.timestamp)}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
}
