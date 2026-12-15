import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Building2,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { apiClient } from './api/client';
import { ApprovalsView } from './components/ApprovalsView';
import { AuthPortalView } from './components/AuthPortalView';
import { FacilitiesPolicyView } from './components/FacilitiesPolicyView';
import { WorkspaceLoadingScreen } from './components/LoadingSkeleton';
import { OverviewView } from './components/OverviewView';
import { PassModal } from './components/PassModal';
import { RegisterVisitorView } from './components/RegisterVisitorView';
import { VisitorDrawer } from './components/VisitorDrawer';
import { VisitorLogView } from './components/VisitorLogView';
import { VisitorSelfServicePortal } from './components/VisitorSelfServicePortal';
import type {
  AuthSession,
  BootstrapResponse,
  CampusBuilding,
  StaffRole,
  VisitorRecord,
  WatchlistEntry,
} from './types/visitor';

type NavTab = 'overview' | 'visitors' | 'register' | 'approvals' | 'facilities';

const NAV_ITEMS: { key: NavTab; label: string; Icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Reception Desk', Icon: LayoutDashboard },
  { key: 'visitors', label: 'Visitor Log', Icon: ClipboardList },
  { key: 'register', label: 'Register & Check In', Icon: UserPlus },
  { key: 'approvals', label: 'Host Approvals', Icon: ClipboardCheck },
  { key: 'facilities', label: 'Facilities & Policy', Icon: Building2 },
];

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Reception Desk',
  visitors: 'Visitor Directory & Log',
  register: 'Visitor Registration',
  approvals: 'Host & Security Approvals',
  facilities: 'Facilities, Watchlist & Access Policy',
};

export default function App() {
  const [data, setData] = useState<BootstrapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedVisitorId, setSelectedVisitorId] = useState<string | null>(null);
  const [passVisitorId, setPassVisitorId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await apiClient.bootstrap();
      setData(res);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach campus server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const visitors = data?.visitors ?? [];
  const buildings = data?.buildings ?? [];
  const watchlist = data?.watchlist ?? [];
  const auditLog = data?.auditLog ?? [];
  const admins = data?.admins ?? [];
  const adminInviteCode = data?.adminInviteCode ?? '';
  const session = data?.session ?? null;

  const pendingCount = useMemo(
    () => visitors.filter((v) => v.status === 'pending_approval').length,
    [visitors]
  );

  const buildingMap = useMemo(
    () => new Map(buildings.map((b) => [b.id, b])),
    [buildings]
  );

  const selectedVisitor = useMemo(
    () => visitors.find((v) => v.id === selectedVisitorId) ?? null,
    [visitors, selectedVisitorId]
  );

  const passVisitor = useMemo(
    () => visitors.find((v) => v.id === passVisitorId) ?? null,
    [visitors, passVisitorId]
  );

  const findWatchlistMatch = useCallback(
    (visitor: VisitorRecord | null): WatchlistEntry | undefined => {
      if (!visitor) return undefined;
      const nameLower = visitor.fullName.toLowerCase();
      const orgLower = visitor.organization.toLowerCase();
      return watchlist.find(
        (w) =>
          nameLower.includes(w.fullName.toLowerCase()) ||
          w.fullName.toLowerCase().includes(nameLower) ||
          (orgLower.length > 3 && w.organization.toLowerCase() === orgLower)
      );
    },
    [watchlist]
  );

  const handleAuthComplete = async (nextSession: AuthSession) => {
    setLoading(true);
    await refreshBootstrap();
    setActiveTab('overview');
    setToastMessage(`Signed in as ${nextSession.name}`);
  };

  const handleSignOut = async () => {
    await apiClient.logout();
    setSelectedVisitorId(null);
    setPassVisitorId(null);
    await refreshBootstrap();
  };

  const handleCheckIn = async (visitorId: string) => {
    const { visitor } = await apiClient.checkInVisitor(visitorId);
    await refreshBootstrap();
    setPassVisitorId(visitor.id);
    setToastMessage(`${visitor.fullName} checked in · Pass ${visitor.passCode}`);
  };

  const handleCheckOut = async (visitorId: string) => {
    const { visitor } = await apiClient.checkOutVisitor(visitorId);
    await refreshBootstrap();
    setToastMessage(`${visitor.fullName} checked out`);
  };

  const handleApprove = async (visitorId: string, note: string) => {
    const { visitor } = await apiClient.approveVisitor(visitorId, note);
    await refreshBootstrap();
    setToastMessage(`Approved visit for ${visitor.fullName}`);
  };

  const handleDecline = async (visitorId: string, note: string) => {
    const { visitor } = await apiClient.declineVisitor(visitorId, note);
    await refreshBootstrap();
    setToastMessage(`Declined visit for ${visitor.fullName}`);
  };

  const handleCreateVisitor = async (
    payload: Omit<
      VisitorRecord,
      'id' | 'passCode' | 'status' | 'checkInAt' | 'checkOutAt' | 'createdAt' | 'updatedAt' | 'approvalNotes'
    >,
    mode: 'check_in_now' | 'pre_register' | 'request_approval',
    customBuildingName?: string
  ) => {
    const { visitor } = await apiClient.createVisitor(payload, mode, customBuildingName);
    await refreshBootstrap();

    if (session?.type === 'visitor') {
      setToastMessage(`Visit request submitted · Reference ${visitor.passCode}`);
      return;
    }

    if (mode === 'check_in_now') {
      setPassVisitorId(visitor.id);
      setActiveTab('overview');
      setToastMessage(`${visitor.fullName} checked in · Pass ${visitor.passCode}`);
    } else if (mode === 'pre_register') {
      setActiveTab('visitors');
      setToastMessage(`Pre-registered ${visitor.fullName} · ${visitor.passCode}`);
    } else {
      setActiveTab('approvals');
      setToastMessage(`Approval request created for ${visitor.fullName}`);
    }
  };

  const handleAddBuilding = async (b: Omit<CampusBuilding, 'id' | 'active'>) => {
    const { building } = await apiClient.addBuilding(b);
    await refreshBootstrap();
    setToastMessage(`Added building ${building.code} · ${building.name}`);
  };

  const handleToggleBuilding = async (id: string) => {
    await apiClient.toggleBuilding(id);
    await refreshBootstrap();
  };

  const handleAddWatchlist = async (entry: {
    fullName: string;
    organization: string;
    reason: string;
  }) => {
    await apiClient.addWatchlist(entry);
    await refreshBootstrap();
    setToastMessage(`Added ${entry.fullName} to screening watchlist`);
  };

  const handleRemoveWatchlist = async (id: string) => {
    await apiClient.removeWatchlist(id);
    await refreshBootstrap();
    setToastMessage('Removed entry from watchlist');
  };

  const handleAuthorizeGoogleAdmin = async (
    name: string,
    email: string,
    role: StaffRole,
    gate: string
  ) => {
    await apiClient.authorizeAdmin(name, email, role, gate);
    await refreshBootstrap();
    setToastMessage(`Authorized Google admin access for ${email}`);
  };

  const handleToggleAdminGoogle = async (adminId: string) => {
    await apiClient.toggleAdminGoogle(adminId);
    await refreshBootstrap();
  };

  const handleRotateInviteCode = async () => {
    await apiClient.rotateInviteCode();
    await refreshBootstrap();
    setToastMessage('Generated new Admin Invite Code');
  };

  const handleUpdateSessionMeta = async (
    name: string,
    role: StaffRole,
    gateAssignment: string
  ) => {
    await apiClient.updateSessionMeta(name, role, gateAssignment);
    await refreshBootstrap();
    setToastMessage('Updated operator details');
  };

  const handleClearAllData = async () => {
    await apiClient.clearAllData();
    setSelectedVisitorId(null);
    setPassVisitorId(null);
    await refreshBootstrap();
    setToastMessage('All stored campus records cleared');
  };

  return (
    <MotionConfig reducedMotion="user">
      {loading ? (
        <WorkspaceLoadingScreen />
      ) : loadError ? (
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-3 text-center">
            <h1 className="text-base font-semibold text-[#111827]">
              Unable to connect to campus server
            </h1>
            <p className="text-xs text-[#6B7280]">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void refreshBootstrap();
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B]"
            >
              Retry Connection
            </button>
          </div>
        </div>
      ) : !session ? (
        <>
          <AuthPortalView
            hasAdmins={Boolean(data?.hasAdmins)}
            googleClientId={data?.googleClientId ?? ''}
            onAuthComplete={handleAuthComplete}
          />
          <ToastBanner message={toastMessage} />
        </>
      ) : session.type === 'visitor' ? (
        <>
          <VisitorSelfServicePortal
            session={session}
            visitors={visitors}
            buildings={buildings}
            onSubmitVisitRequest={(payload, customBldg) =>
              handleCreateVisitor(payload, 'request_approval', customBldg)
            }
            onOpenPass={(v) => setPassVisitorId(v.id)}
            onSignOut={handleSignOut}
          />
          <PassModal
            visitor={passVisitor}
            building={passVisitor ? buildingMap.get(passVisitor.buildingId) : undefined}
            onClose={() => setPassVisitorId(null)}
          />
          <ToastBanner message={toastMessage} />
        </>
      ) : (
        <div className="min-h-screen flex bg-[#F6F7F9] text-[#111827]">
          <aside className="no-print hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
            <SidebarContent
              activeTab={activeTab}
              pendingCount={pendingCount}
              session={session}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                setMobileNavOpen(false);
              }}
              onSignOut={() => void handleSignOut()}
            />
          </aside>

          {mobileNavOpen && (
            <div className="no-print fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-slate-900/40"
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
              />
              <div className="relative z-10 w-[260px] h-full bg-white">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="absolute top-3.5 right-3 p-1.5 text-[#6B7280] hover:text-[#111827] rounded-md"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
                <SidebarContent
                  activeTab={activeTab}
                  pendingCount={pendingCount}
                  session={session}
                  onSelectTab={(tab) => {
                    setActiveTab(tab);
                    setMobileNavOpen(false);
                  }}
                  onSignOut={() => void handleSignOut()}
                />
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="no-print h-14 bg-white border-b border-[#E2E6EC] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="lg:hidden p-1.5 text-[#374151] hover:text-[#111827] border border-[#E2E6EC] rounded-md"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 text-sm min-w-0">
                  <span className="text-[#6B7280] hidden sm:inline whitespace-nowrap">
                    Admin Console
                  </span>
                  <span className="text-[#9CA3AF] hidden sm:inline" aria-hidden="true">
                    /
                  </span>
                  <h1 className="font-semibold text-[#111827] truncate">
                    {TAB_TITLES[activeTab]}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {activeTab !== 'register' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('register')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Register Visitor</span>
                  </button>
                )}
              </div>
            </header>

            <main className="no-print flex-1 p-4 sm:p-6 max-w-[1320px] w-full mx-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'overview' && (
                    <OverviewView
                      visitors={visitors}
                      buildings={buildings}
                      auditLog={auditLog}
                      onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
                      onCheckIn={(id) => void handleCheckIn(id)}
                      onCheckOut={(id) => void handleCheckOut(id)}
                      onOpenPass={(v) => setPassVisitorId(v.id)}
                      onNavigate={(tab) => setActiveTab(tab)}
                    />
                  )}

                  {activeTab === 'visitors' && (
                    <VisitorLogView
                      visitors={visitors}
                      buildings={buildings}
                      onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
                      onCheckIn={(id) => void handleCheckIn(id)}
                      onCheckOut={(id) => void handleCheckOut(id)}
                      onOpenPass={(v) => setPassVisitorId(v.id)}
                      onNavigateRegister={() => setActiveTab('register')}
                    />
                  )}

                  {activeTab === 'register' && (
                    <RegisterVisitorView
                      buildings={buildings}
                      watchlist={watchlist}
                      onCreateVisitor={handleCreateVisitor}
                    />
                  )}

                  {activeTab === 'approvals' && (
                    <ApprovalsView
                      visitors={visitors}
                      buildings={buildings}
                      onApprove={(id, note) => void handleApprove(id, note)}
                      onDecline={(id, note) => void handleDecline(id, note)}
                      onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
                      onOpenPass={(v) => setPassVisitorId(v.id)}
                      onNavigateRegister={() => setActiveTab('register')}
                    />
                  )}

                  {activeTab === 'facilities' && (
                    <FacilitiesPolicyView
                      buildings={buildings}
                      watchlist={watchlist}
                      admins={admins}
                      adminInviteCode={adminInviteCode}
                      session={session}
                      onAddBuilding={handleAddBuilding}
                      onToggleBuilding={handleToggleBuilding}
                      onAddWatchlist={handleAddWatchlist}
                      onRemoveWatchlist={handleRemoveWatchlist}
                      onAuthorizeGoogleAdmin={handleAuthorizeGoogleAdmin}
                      onToggleAdminGoogle={handleToggleAdminGoogle}
                      onRotateInviteCode={handleRotateInviteCode}
                      onUpdateSessionMeta={handleUpdateSessionMeta}
                      onClearAllData={handleClearAllData}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>

          <VisitorDrawer
            visitor={selectedVisitor}
            building={selectedVisitor ? buildingMap.get(selectedVisitor.buildingId) : undefined}
            watchlistMatch={findWatchlistMatch(selectedVisitor)}
            auditEvents={auditLog}
            onClose={() => setSelectedVisitorId(null)}
            onCheckIn={(id) => void handleCheckIn(id)}
            onCheckOut={(id) => void handleCheckOut(id)}
            onApprove={(id, note) => void handleApprove(id, note)}
            onDecline={(id, note) => void handleDecline(id, note)}
            onOpenPass={(v) => setPassVisitorId(v.id)}
          />

          <PassModal
            visitor={passVisitor}
            building={passVisitor ? buildingMap.get(passVisitor.buildingId) : undefined}
            onClose={() => setPassVisitorId(null)}
          />

          <ToastBanner message={toastMessage} />
        </div>
      )}
    </MotionConfig>
  );
}

function SidebarContent({
  activeTab,
  pendingCount,
  session,
  onSelectTab,
  onSignOut,
}: {
  activeTab: NavTab;
  pendingCount: number;
  session: AuthSession;
  onSelectTab: (tab: NavTab) => void;
  onSignOut: () => void;
}) {
  return (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E6EC]">
      <div className="h-14 px-5 border-b border-[#E2E6EC] flex items-center gap-2.5 shrink-0">
        <div className="w-7 h-7 rounded bg-[#13294B] text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        </div>
        <span className="font-semibold text-sm text-[#111827] tracking-tight whitespace-nowrap">
          Campus Visitor Portal
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#13294B] text-white'
                  : 'text-[#374151] hover:bg-[#F3F4F6] hover:text-[#111827]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </span>
              {key === 'approvals' && pendingCount > 0 && (
                <span
                  className={`font-mono tabular-nums text-xs ${
                    isActive ? 'text-slate-200' : 'text-[#B45309]'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E2E6EC] text-xs space-y-2.5">
        <div className="space-y-0.5">
          <div className="font-medium text-[#111827] truncate">{session.name}</div>
          <div className="text-[#6B7280] truncate">
            {session.role} · {session.gateAssignment}
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}

function ToastBanner({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111827] text-white text-xs font-medium rounded-md border border-slate-700 shadow-sm"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
