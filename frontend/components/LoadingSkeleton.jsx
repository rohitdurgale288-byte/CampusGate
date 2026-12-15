import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';

export function WorkspaceLoadingScreen() {
  return (
    <div
      className="min-h-screen framer-canvas flex flex-col"
      role="status"
      aria-live="polite"
      aria-label="Loading CampusGate"
    >
      <div className="h-[2px] w-full bg-white/[0.06] overflow-hidden">
        <div className="h-full w-1/2 bg-[#0099FF] loading-track-bar" />
      </div>

      <header className="h-14 bg-[#070709]/85 backdrop-blur-xl border-b border-white/[0.08] px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5">
          <motion.div
            initial={{ opacity: 0.7, scale: 0.94 }}
            animate={{ opacity: [0.7, 1, 0.7], scale: [0.96, 1, 0.96] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-7 h-7 rounded-lg bg-[#0099FF] text-white flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(0,153,255,0.4)]"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </motion.div>
          <span className="font-semibold text-sm text-white tracking-tight whitespace-nowrap">
            CampusGate
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="h-4 w-28 rounded skeleton-shimmer hidden sm:block" />
          <div className="h-8 w-24 rounded-md skeleton-shimmer" />
        </div>
      </header>

      <div className="flex-1 flex">
        <aside className="hidden lg:flex w-[248px] shrink-0 bg-[#070709]/85 border-r border-white/[0.08] flex-col p-4 space-y-2.5">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              className="h-9 rounded-md skeleton-shimmer"
            />
          ))}
        </aside>

        <main className="flex-1 p-6 max-w-[1320px] w-full mx-auto space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1.5"
          >
            <p className="text-sm font-medium text-white">
              Loading campus security workspace
            </p>
            <p className="text-xs text-[#71717A]">
              Verifying Google credentials and synchronizing visitor registry...
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="framer-surface rounded-xl p-5 space-y-3"
              >
                <div className="h-3.5 w-24 rounded skeleton-shimmer" />
                <div className="h-7 w-14 rounded skeleton-shimmer" />
                <div className="h-3 w-32 rounded skeleton-shimmer" />
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="framer-surface rounded-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div className="h-4 w-44 rounded skeleton-shimmer" />
              <div className="h-7 w-28 rounded skeleton-shimmer" />
            </div>
            <TableRowsSkeleton rows={5} />
          </motion.div>
        </main>
      </div>
    </div>
  );
}

export function TableRowsSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-white/[0.06]">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="h-3.5 w-20 rounded skeleton-shimmer shrink-0" />
            <div className="h-3.5 w-40 rounded skeleton-shimmer" />
            <div className="h-3.5 w-32 rounded skeleton-shimmer hidden sm:block" />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="h-3.5 w-20 rounded skeleton-shimmer" />
            <div className="h-7 w-20 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
