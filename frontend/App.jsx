import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Building2,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { apiClient } from './api/client.js';
import { ApprovalsView } from './components/ApprovalsView.jsx';
import { AuthPortalView } from './components/AuthPortalView.jsx';
import { FacilitiesPolicyView } from './components/FacilitiesPolicyView.jsx';
import { WorkspaceLoadingScreen } from './components/LoadingSkeleton.jsx';
import { OverviewView } from './components/OverviewView.jsx';
import { PassModal } from './components/PassModal.jsx';
import { QrScannerView } from './components/QrScannerView.jsx';
import { RegisterVisitorView } from './components/RegisterVisitorView.jsx';
import { VisitorDrawer } from './components/VisitorDrawer.jsx';
import { VisitorLogView } from './components/VisitorLogView.jsx';
import { VisitorSelfServicePortal } from './components/VisitorSelfServicePortal.jsx';
import { configureAuthProvider, subscribeToAuth } from './lib/firebase.js';

const NAV_ITEMS = [
  { path: '/', label: 'Reception Desk', Icon: LayoutDashboard },
  { path: '/visitors', label: 'Visitor Log', Icon: ClipboardList },
  { path: '/register', label: 'Register & Check In', Icon: UserPlus },
  { path: '/approvals', label: 'Host Approvals', Icon: ClipboardCheck },
  { path: '/scanner', label: 'QR Gate Scanner', Icon: QrCode },
  { path: '/facilities', label: 'Facilities & Policy', Icon: Building2 },
];

const ROUTE_TITLES = {
  '/': 'Reception Desk',
  '/visitors': 'Visitor Directory & Log',
  '/register': 'Visitor Registration',
  '/approvals': 'Host & Security Approvals',
  '/scanner': 'QR Gate Scanner & Verification',
  '/facilities': 'Facilities, Watchlist & Access Policy',
};

function CampusGateWorkspace() {
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedVisitorId, setSelectedVisitorId] = useState(null);
  const [passVisitorId, setPassVisitorId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await apiClient.bootstrap();
      configureAuthProvider({
        authMode: res?.authMode,
        googleClientId: res?.googleClientId,
      });
      setData(res);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach campus server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = subscribeToAuth(() => {
      if (mounted) {
        void refreshBootstrap();
      }
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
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
    (visitor) => {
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

  const handleAuthComplete = async (nextSession) => {
    setLoading(true);
    await refreshBootstrap();
    navigate(nextSession.type === 'visitor' ? '/portal' : '/');
    setToastMessage(`Signed in as ${nextSession.name}`);
  };

  const handleSignOut = async () => {
    await apiClient.logout();
    setSelectedVisitorId(null);
    setPassVisitorId(null);
    navigate('/');
    await refreshBootstrap();
  };

  const handleCheckIn = async (visitorId) => {
    const { visitor } = await apiClient.checkInVisitor(visitorId);
    await refreshBootstrap();
    setPassVisitorId(visitor.id);
    setToastMessage(`${visitor.fullName} checked in · Pass ${visitor.passCode}`);
  };

  const handleCheckOut = async (visitorId) => {
    const { visitor } = await apiClient.checkOutVisitor(visitorId);
    await refreshBootstrap();
    setToastMessage(`${visitor.fullName} checked out`);
  };

  const handleApprove = async (visitorId, note) => {
    const { visitor } = await apiClient.approveVisitor(visitorId, note);
    await refreshBootstrap();
    setToastMessage(`Approved visit for ${visitor.fullName}`);
  };

  const handleDecline = async (visitorId, note) => {
    const { visitor } = await apiClient.declineVisitor(visitorId, note);
    await refreshBootstrap();
    setToastMessage(`Declined visit for ${visitor.fullName}`);
  };

  const handleCreateVisitor = async (payload, mode, customBuildingName) => {
    const { visitor } = await apiClient.createVisitor(payload, mode, customBuildingName);
    await refreshBootstrap();

    if (session?.type === 'visitor') {
      setToastMessage(`Visit request submitted · Reference ${visitor.passCode}`);
      return;
    }

    if (mode === 'check_in_now') {
      setPassVisitorId(visitor.id);
      navigate('/');
      setToastMessage(`${visitor.fullName} checked in · Pass ${visitor.passCode}`);
    } else if (mode === 'pre_register') {
      navigate('/visitors');
      setToastMessage(`Pre-registered ${visitor.fullName} · ${visitor.passCode}`);
    } else {
      navigate('/approvals');
      setToastMessage(`Approval request created for ${visitor.fullName}`);
    }
  };

  const handleAddBuilding = async (building) => {
    const { building: created } = await apiClient.addBuilding(building);
    await refreshBootstrap();
    setToastMessage(`Added building ${created.code} · ${created.name}`);
  };

  const handleToggleBuilding = async (id) => {
    await apiClient.toggleBuilding(id);
    await refreshBootstrap();
  };

  const handleAddWatchlist = async (entry) => {
    await apiClient.addWatchlist(entry);
    await refreshBootstrap();
    setToastMessage(`Added ${entry.fullName} to screening watchlist`);
  };

  const handleRemoveWatchlist = async (id) => {
    await apiClient.removeWatchlist(id);
    await refreshBootstrap();
    setToastMessage('Removed entry from watchlist');
  };

  const handleAuthorizeGoogleAdmin = async (name, email, role, gate) => {
    await apiClient.authorizeAdmin(name, email, role, gate);
    await refreshBootstrap();
    setToastMessage(`Authorized Google admin access for ${email}`);
  };

  const handleToggleAdminGoogle = async (adminId) => {
    await apiClient.toggleAdminGoogle(adminId);
    await refreshBootstrap();
  };

  const handleRotateInviteCode = async () => {
    await apiClient.rotateInviteCode();
    await refreshBootstrap();
    setToastMessage('Generated new Admin Invite Code');
  };

  const handleUpdateSessionMeta = async (name, role, gateAssignment) => {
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

  const currentPageTitle = ROUTE_TITLES[location.pathname] || 'Reception Desk';

  return (
    <MotionConfig reducedMotion="user">
      {loading ? (
        <WorkspaceLoadingScreen />
      ) : loadError ? (
        <div className="min-h-screen framer-canvas flex items-center justify-center p-6">
          <div className="max-w-md w-full framer-surface rounded-xl p-6 space-y-3 text-center">
            <h1 className="text-base font-semibold text-white">
              Unable to connect to campus server
            </h1>
            <p className="text-xs text-[#A1A1AA]">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void refreshBootstrap();
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] transition-all"
            >
              Retry Connection
            </button>
          </div>
        </div>
      ) : !session ? (
        <>
          <AuthPortalView
            hasAdmins={Boolean(data?.hasAdmins)}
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
        <div className="min-h-screen flex framer-canvas text-[#F4F4F5]">
          <aside className="no-print hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
            <SidebarContent
              pendingCount={pendingCount}
              session={session}
              onNavigateClose={() => setMobileNavOpen(false)}
              onSignOut={() => void handleSignOut()}
            />
          </aside>

          {mobileNavOpen && (
            <div className="no-print fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-black/75 backdrop-blur-xs"
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
              />
              <div className="relative z-10 w-[260px] h-full bg-[#070709]">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="absolute top-3.5 right-3 p-1.5 text-[#71717A] hover:text-white rounded-md"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
                <SidebarContent
                  pendingCount={pendingCount}
                  session={session}
                  onNavigateClose={() => setMobileNavOpen(false)}
                  onSignOut={() => void handleSignOut()}
                />
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="no-print h-14 bg-[#070709]/80 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="lg:hidden p-1.5 text-[#D4D4D8] hover:text-white border border-white/15 rounded-md"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 text-sm min-w-0">
                  <span className="text-[#71717A] hidden sm:inline whitespace-nowrap">
                    Admin Console
                  </span>
                  <span className="text-[#52525B] hidden sm:inline" aria-hidden="true">
                    /
                  </span>
                  <h1 className="font-semibold text-white truncate">
                    {currentPageTitle}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {location.pathname !== '/scanner' && (
                  <button
                    type="button"
                    onClick={() => navigate('/scanner')}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                    <span>Scan Pass</span>
                  </button>
                )}
                {location.pathname !== '/register' && (
                  <button
                    type="button"
                    onClick={() => navigate('/register')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] transition-all whitespace-nowrap shrink-0"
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
                  key={location.pathname}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Routes location={location}>
                    <Route
                      path="/"
                      element={
                        <OverviewView
                          visitors={visitors}
                          buildings={buildings}
                          auditLog={auditLog}
                          onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
                          onCheckIn={(id) => void handleCheckIn(id)}
                          onCheckOut={(id) => void handleCheckOut(id)}
                          onOpenPass={(v) => setPassVisitorId(v.id)}
                          onNavigate={(path) => navigate(path)}
                        />
                      }
                    />
                    <Route
                      path="/visitors"
                      element={
                        <VisitorLogView
                          visitors={visitors}
                          buildings={buildings}
                          onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
                          onCheckIn={(id) => void handleCheckIn(id)}
                          onCheckOut={(id) => void handleCheckOut(id)}
                          onOpenPass={(v) => setPassVisitorId(v.id)}
                          onNavigateRegister={() => navigate('/register')}
                        />
                      }
                    />
                    <Route
                      path="/register"
                      element={
                        <RegisterVisitorView
                          buildings={buildings}
                          watchlist={watchlist}
                          onCreateVisitor={handleCreateVisitor}
                        />
                      }
                    />
                    <Route
                      path="/approvals"
                      element={
                        <ApprovalsView
                          visitors={visitors}
                          buildings={buildings}
                          onApprove={(id, note) => void handleApprove(id, note)}
                          onDecline={(id, note) => void handleDecline(id, note)}
                          onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
                          onOpenPass={(v) => setPassVisitorId(v.id)}
                          onNavigateRegister={() => navigate('/register')}
                        />
                      }
                    />
                    <Route
                      path="/scanner"
                      element={
                        <QrScannerView
                          onCheckIn={handleCheckIn}
                          onCheckOut={handleCheckOut}
                          onApprove={handleApprove}
                          onOpenPass={(v) => setPassVisitorId(v.id)}
                          onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
                        />
                      }
                    />
                    <Route
                      path="/facilities"
                      element={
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
                      }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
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

export default function App() {
  return (
    <BrowserRouter>
      <CampusGateWorkspace />
    </BrowserRouter>
  );
}

function SidebarContent({ pendingCount, session, onNavigateClose, onSignOut }) {
  return (
    <div className="flex flex-col h-full bg-[#070709]/90 backdrop-blur-xl border-r border-white/[0.08]">
      <div className="h-14 px-5 border-b border-white/[0.08] flex items-center gap-2.5 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-[#0099FF] text-white flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(0,153,255,0.45)]">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        </div>
        <span className="font-semibold text-sm text-white tracking-tight whitespace-nowrap">
          CampusGate
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ path, label, Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            onClick={onNavigateClose}
            className={({ isActive }) =>
              `w-full flex items-center justify-between gap-2.5 px-3 py-2 text-[13px] font-medium rounded-lg transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-[#0099FF]/15 text-white border border-[#0099FF]/35 shadow-[0_0_16px_rgba(0,153,255,0.12)]'
                  : 'text-[#A1A1AA] border border-transparent hover:bg-white/[0.05] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#38BDF8]' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </span>
                {path === '/approvals' && pendingCount > 0 && (
                  <span
                    className={`font-mono tabular-nums text-xs px-1.5 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-[#0099FF]/25 text-[#38BDF8]'
                        : 'bg-amber-500/15 text-[#FBBF24]'
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/[0.08] text-xs space-y-2.5">
        <div className="space-y-0.5">
          <div className="font-medium text-white truncate">{session.name}</div>
          <div className="text-[#71717A] truncate">
            {session.role} · {session.gateAssignment}
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}

function ToastBanner({ message }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111218]/95 backdrop-blur-md text-white text-xs font-medium rounded-lg border border-[#0099FF]/35 shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
