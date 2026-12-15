import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';

export function WorkspaceLoadingScreen() {
  return (
    <div
      className="min-h-screen bg-[#F6F7F9] flex flex-col"
      role="status"
      aria-live="polite"
      aria-label="Loading Campus Visitor Management System"
    >
      {/* Animated top progress track */}
      <div className="h-[2px] w-full bg-[#E2E6EC] overflow-hidden">
        <div className="h-full w-1/2 bg-[#13294B] loading-track-bar" />
      </div>

      {/* Header skeleton matching Top Bar Contract */}
      <header className="h-14 bg-white border-b border-[#E2E6EC] px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-2.5">
          <motion.div
            initial={{ opacity: 0.7, scale: 0.94 }}
            animate={{ opacity: [0.7, 1, 0.7], scale: [0.96, 1, 0.96] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="w-7 h-7 rounded bg-[#13294B] text-white flex items-center justify-center shrink-0"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </motion.div>
          <span className="font-semibold text-sm text-[#111827] tracking-tight whitespace-nowrap">
            Campus Visitor Portal
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="h-4 w-28 rounded skeleton-shimmer hidden sm:block" />
          <div className="h-8 w-24 rounded-md skeleton-shimmer" />
        </div>
      </header>

      {/* Main layout skeleton */}
      <div className="flex-1 flex">
        <aside className="hidden lg:flex w-[248px] shrink-0 bg-white border-r border-[#E2E6EC] flex-col p-4 space-y-2.5">
          {[0, 1, 2, 3, 4].map((idx) => (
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
            <p className="text-sm font-medium text-[#111827]">
              Loading campus security workspace
            </p>
            <p className="text-xs text-[#6B7280]">
              Verifying session credentials and synchronizing visitor registry...
            </p>
          </motion.div>

          {/* 4-column metric strip skeleton matching OverviewView */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-3"
              >
                <div className="h-3.5 w-24 rounded skeleton-shimmer" />
                <div className="h-7 w-14 rounded skeleton-shimmer" />
                <div className="h-3 w-32 rounded skeleton-shimmer" />
              </motion.div>
            ))}
          </div>

          {/* Table skeleton matching 40px density rows */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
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

export function TableRowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-[#E2E6EC]">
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
