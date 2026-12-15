import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { AuthPortalView } from './components/AuthPortalView';
import { PassModal } from './components/PassModal';
import { OverviewView } from './components/OverviewView';
import { VisitorLogView } from './components/VisitorLogView';
import { RegisterVisitorView } from './components/RegisterVisitorView';
import { ApprovalsView } from './components/ApprovalsView';
import { FacilitiesPolicyView } from './components/FacilitiesPolicyView';
import { VisitorDrawer } from './components/VisitorDrawer';
import { VisitorSelfServicePortal } from './components/VisitorSelfServicePortal';
import {
  clearCampusStore,
  generateNextPassCode,
  loadCampusStore,
  saveCampusStore,
} from './data/seedData';
import {
  AdminAccount,
  AuditEvent,
  AuthSession,
  CampusBuilding,
  CampusStoreState,
  StaffRole,
  VisitorRecord,
  WatchlistEntry,
} from './types/visitor';
import { generateAdminInviteCode } from './utils/authCrypto';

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
  const [store, setStore] = useState<CampusStoreState>(() => loadCampusStore());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedVisitorId, setSelectedVisitorId] = useState<string | null>(null);
  const [passVisitorId, setPassVisitorId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveCampusStore(store);
  }, [store]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const pendingCount = useMemo(
    () => store.visitors.filter((v) => v.status === 'pending_approval').length,
    [store.visitors]
  );

  const buildingMap = useMemo(
    () => new Map(store.buildings.map((b) => [b.id, b])),
    [store.buildings]
  );

  const selectedVisitor = useMemo(
    () => store.visitors.find((v) => v.id === selectedVisitorId) ?? null,
    [store.visitors, selectedVisitorId]
  );

  const passVisitor = useMemo(
    () => store.visitors.find((v) => v.id === passVisitorId) ?? null,
    [store.visitors, passVisitorId]
  );

  const findWatchlistMatch = useCallback(
    (visitor: VisitorRecord | null): WatchlistEntry | undefined => {
      if (!visitor) return undefined;
      const nameLower = visitor.fullName.toLowerCase();
      const orgLower = visitor.organization.toLowerCase();
      return store.watchlist.find(
        (w) =>
          nameLower.includes(w.fullName.toLowerCase()) ||
          w.fullName.toLowerCase().includes(nameLower) ||
          (orgLower.length > 3 && w.organization.toLowerCase() === orgLower)
      );
    },
    [store.watchlist]
  );

  const actorName = store.session?.name || 'System';

  const appendAudit = (
    currentLog: AuditEvent[],
    visitor: VisitorRecord,
    action: AuditEvent['action'],
    detail: string,
    overrideActor?: string
  ): AuditEvent[] => [
    {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      visitorId: visitor.id,
      visitorName: visitor.fullName,
      passCode: visitor.passCode,
      action,
      actorName: overrideActor ?? actorName,
      timestamp: new Date().toISOString(),
      detail,
    },
    ...currentLog,
  ];

  const handleLoginSuccess = useCallback((session: AuthSession) => {
    setStore((prev) => ({ ...prev, session }));
    setActiveTab('overview');
    setToastMessage(`Signed in as ${session.name}`);
  }, []);

  const handleRegisterAdmin = useCallback(
    (admin: AdminAccount, generatedInviteCode?: string) => {
      setStore((prev) => ({
        ...prev,
        admins: [...prev.admins, admin],
        adminInviteCode: generatedInviteCode || prev.adminInviteCode,
      }));
    },
    []
  );

  const handleSignOut = () => {
    setStore((prev) => ({ ...prev, session: null }));
    setSelectedVisitorId(null);
    setPassVisitorId(null);
  };

  const handleCheckIn = (visitorId: string) => {
    const now = new Date().toISOString();
    let checkedInVisitor: VisitorRecord | undefined;
    setStore((prev) => {
      const updated = prev.visitors.map((v) => {
        if (v.id !== visitorId) return v;
        checkedInVisitor = {
          ...v,
          status: 'checked_in',
          checkInAt: now,
          updatedAt: now,
        };
        return checkedInVisitor;
      });
      if (!checkedInVisitor) return prev;
      return {
        ...prev,
        visitors: updated,
        auditLog: appendAudit(
          prev.auditLog,
          checkedInVisitor,
          'Checked In',
          `Issued campus pass at ${checkedInVisitor.gateName}.`
        ),
      };
    });
    if (checkedInVisitor) {
      setPassVisitorId(checkedInVisitor.id);
      setToastMessage(`${checkedInVisitor.fullName} checked in · Pass ${checkedInVisitor.passCode}`);
    }
  };

  const handleCheckOut = (visitorId: string) => {
    const now = new Date().toISOString();
    let checkedOutVisitor: VisitorRecord | undefined;
    setStore((prev) => {
      const updated = prev.visitors.map((v) => {
        if (v.id !== visitorId) return v;
        checkedOutVisitor = {
          ...v,
          status: 'checked_out',
          checkOutAt: now,
          updatedAt: now,
        };
        return checkedOutVisitor;
      });
      if (!checkedOutVisitor) return prev;
      return {
        ...prev,
        visitors: updated,
        auditLog: appendAudit(
          prev.auditLog,
          checkedOutVisitor,
          'Checked Out',
          'Departure recorded and pass closed.'
        ),
      };
    });
    if (checkedOutVisitor) {
      setToastMessage(`${checkedOutVisitor.fullName} checked out`);
    }
  };

  const handleApprove = (visitorId: string, note: string) => {
    const now = new Date().toISOString();
    let approvedVisitor: VisitorRecord | undefined;
    setStore((prev) => {
      const updated = prev.visitors.map((v) => {
        if (v.id !== visitorId) return v;
        approvedVisitor = {
          ...v,
          status: 'expected',
          approvalNotes: note,
          updatedAt: now,
        };
        return approvedVisitor;
      });
      if (!approvedVisitor) return prev;
      return {
        ...prev,
        visitors: updated,
        auditLog: appendAudit(prev.auditLog, approvedVisitor, 'Approved', note),
      };
    });
    if (approvedVisitor) {
      setToastMessage(`Approved visit for ${approvedVisitor.fullName}`);
    }
  };

  const handleDecline = (visitorId: string, note: string) => {
    const now = new Date().toISOString();
    let declinedVisitor: VisitorRecord | undefined;
    setStore((prev) => {
      const updated = prev.visitors.map((v) => {
        if (v.id !== visitorId) return v;
        declinedVisitor = {
          ...v,
          status: 'declined',
          approvalNotes: note,
          updatedAt: now,
        };
        return declinedVisitor;
      });
      if (!declinedVisitor) return prev;
      return {
        ...prev,
        visitors: updated,
        auditLog: appendAudit(prev.auditLog, declinedVisitor, 'Declined', note),
      };
    });
    if (declinedVisitor) {
      setToastMessage(`Declined visit for ${declinedVisitor.fullName}`);
    }
  };

  const handleCreateVisitor = (
    payload: Omit<
      VisitorRecord,
      'id' | 'passCode' | 'status' | 'checkInAt' | 'checkOutAt' | 'createdAt' | 'updatedAt' | 'approvalNotes'
    >,
    mode: 'check_in_now' | 'pre_register' | 'request_approval',
    customBuildingName?: string
  ) => {
    const now = new Date().toISOString();
    const status =
      mode === 'check_in_now'
        ? 'checked_in'
        : mode === 'pre_register'
          ? 'expected'
          : 'pending_approval';

    let createdRecord: VisitorRecord | null = null;
    setStore((prev) => {
      let nextBuildings = prev.buildings;
      let resolvedBuildingId = payload.buildingId;

      if (!resolvedBuildingId && customBuildingName) {
        const existing = prev.buildings.find(
          (b) => b.name.toLowerCase() === customBuildingName.toLowerCase()
        );
        if (existing) {
          resolvedBuildingId = existing.id;
        } else {
          const newBldgId = `bldg-${Date.now()}`;
          const codePrefix =
            customBuildingName
              .replace(/[^A-Za-z]/g, '')
              .slice(0, 2)
              .toUpperCase() || 'CB';
          const newBuilding: CampusBuilding = {
            id: newBldgId,
            code: `${codePrefix}-${String(prev.buildings.length + 1).padStart(2, '0')}`,
            name: customBuildingName,
            gateName: payload.gateName,
            accessTier: payload.escortRequired ? 'Escort Required' : 'Public Reception',
            active: true,
          };
          nextBuildings = [...prev.buildings, newBuilding];
          resolvedBuildingId = newBldgId;
        }
      }

      const passCode = generateNextPassCode(prev.visitors);
      const operatorLabel = prev.session?.name || 'System';
      const record: VisitorRecord = {
        ...payload,
        buildingId: resolvedBuildingId,
        id: `vis-${Date.now()}`,
        passCode,
        status,
        checkInAt: mode === 'check_in_now' ? now : null,
        checkOutAt: null,
        approvalNotes:
          mode === 'pre_register'
            ? `Pre-registered by ${operatorLabel}`
            : mode === 'check_in_now'
              ? `Verified at ${payload.gateName}`
              : '',
        createdAt: now,
        updatedAt: now,
      };
      createdRecord = record;
      return {
        ...prev,
        buildings: nextBuildings,
        visitors: [record, ...prev.visitors],
        auditLog: appendAudit(
          prev.auditLog,
          record,
          mode === 'check_in_now' ? 'Checked In' : 'Registered',
          mode === 'check_in_now'
            ? `Walk-in registered and pass issued at ${record.gateName}.`
            : mode === 'pre_register'
              ? `Pre-registered for ${record.scheduledDate} at ${record.scheduledStartTime}.`
              : 'Submitted for host & security approval.',
          operatorLabel
        ),
      };
    });

    if (createdRecord) {
      const rec = createdRecord as VisitorRecord;
      if (store.session?.type === 'visitor') {
        setToastMessage(`Visit request submitted · Reference ${rec.passCode}`);
        return;
      }
      if (mode === 'check_in_now') {
        setPassVisitorId(rec.id);
        setActiveTab('overview');
        setToastMessage(`${rec.fullName} checked in · Pass ${rec.passCode}`);
      } else if (mode === 'pre_register') {
        setActiveTab('visitors');
        setToastMessage(`Pre-registered ${rec.fullName} · ${rec.passCode}`);
      } else {
        setActiveTab('approvals');
        setToastMessage(`Approval request created for ${rec.fullName}`);
      }
    }
  };

  const handleAddBuilding = (b: Omit<CampusBuilding, 'id' | 'active'>) => {
    setStore((prev) => ({
      ...prev,
      buildings: [
        ...prev.buildings,
        {
          ...b,
          id: `bldg-${Date.now()}`,
          active: true,
        },
      ],
    }));
    setToastMessage(`Added building ${b.code} · ${b.name}`);
  };

  const handleToggleBuilding = (id: string) => {
    setStore((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) =>
        b.id === id ? { ...b, active: !b.active } : b
      ),
    }));
  };

  const handleAddWatchlist = (entry: Omit<WatchlistEntry, 'id' | 'addedAt'>) => {
    setStore((prev) => ({
      ...prev,
      watchlist: [
        {
          ...entry,
          id: `wl-${Date.now()}`,
          addedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev.watchlist,
      ],
    }));
    setToastMessage(`Added ${entry.fullName} to screening watchlist`);
  };

  const handleRemoveWatchlist = (id: string) => {
    setStore((prev) => ({
      ...prev,
      watchlist: prev.watchlist.filter((w) => w.id !== id),
    }));
    setToastMessage('Removed entry from watchlist');
  };

  const handleAuthorizeGoogleAdmin = (
    name: string,
    email: string,
    role: StaffRole,
    gate: string
  ) => {
    const newAdm: AdminAccount = {
      id: `adm-${Date.now()}`,
      name,
      email,
      role,
      gateAssignment: gate,
      passwordHash: '',
      passwordSalt: '',
      allowGoogleSignIn: true,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      admins: [...prev.admins, newAdm],
    }));
    setToastMessage(`Authorized Google admin access for ${email}`);
  };

  const handleToggleAdminGoogle = (adminId: string) => {
    setStore((prev) => ({
      ...prev,
      admins: prev.admins.map((a) =>
        a.id === adminId ? { ...a, allowGoogleSignIn: !a.allowGoogleSignIn } : a
      ),
    }));
  };

  const handleRotateInviteCode = () => {
    const nextCode = generateAdminInviteCode();
    setStore((prev) => ({ ...prev, adminInviteCode: nextCode }));
    setToastMessage('Generated new Admin Invite Code');
  };

  const handleUpdateSessionMeta = (
    name: string,
    role: StaffRole,
    gateAssignment: string
  ) => {
    setStore((prev) => {
      if (!prev.session) return prev;
      return {
        ...prev,
        session: {
          ...prev.session,
          name,
          role,
          gateAssignment,
        },
      };
    });
  };

  const handleClearAllData = () => {
    const fresh = clearCampusStore();
    setStore(fresh);
    setSelectedVisitorId(null);
    setPassVisitorId(null);
    setToastMessage('All stored campus records cleared');
  };

  // Unauthenticated -> Auth Portal (Google Auth for visitors, Admin Registration/Sign-In for admins)
  if (!store.session) {
    return (
      <>
        <AuthPortalView
          admins={store.admins}
          adminInviteCode={store.adminInviteCode}
          onLoginSuccess={handleLoginSuccess}
          onRegisterAdmin={handleRegisterAdmin}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111827] text-white text-xs font-medium rounded-md border border-slate-700 shadow-sm"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  // Normal Visitor -> Scoped Visitor Self-Service Portal
  if (store.session.type === 'visitor') {
    return (
      <>
        <VisitorSelfServicePortal
          session={store.session}
          visitors={store.visitors}
          buildings={store.buildings}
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
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111827] text-white text-xs font-medium rounded-md border border-slate-700 shadow-sm"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  // Admin Session -> Full Campus Reception & Security Operations Console
  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E6EC]">
      {/* Brand Lockup */}
      <div className="h-14 px-5 border-b border-[#E2E6EC] flex items-center gap-2.5 shrink-0">
        <div className="w-7 h-7 rounded bg-[#13294B] text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
        </div>
        <span className="font-semibold text-sm text-[#111827] tracking-tight whitespace-nowrap">
          Campus Visitor Portal
        </span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveTab(key);
                setMobileNavOpen(false);
              }}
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

      {/* Operator Footer */}
      <div className="p-4 border-t border-[#E2E6EC] text-xs space-y-2.5">
        <div className="space-y-0.5">
          <div className="font-medium text-[#111827] truncate">{store.session.name}</div>
          <div className="text-[#6B7280] truncate">
            {store.session.role} · {store.session.gateAssignment}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] text-[#111827]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Navigation Drawer */}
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
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract */}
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

        {/* Viewport Content */}
        <main className="no-print flex-1 p-4 sm:p-6 max-w-[1320px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              visitors={store.visitors}
              buildings={store.buildings}
              auditLog={store.auditLog}
              onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onOpenPass={(v) => setPassVisitorId(v.id)}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'visitors' && (
            <VisitorLogView
              visitors={store.visitors}
              buildings={store.buildings}
              onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onOpenPass={(v) => setPassVisitorId(v.id)}
              onNavigateRegister={() => setActiveTab('register')}
            />
          )}

          {activeTab === 'register' && (
            <RegisterVisitorView
              buildings={store.buildings}
              watchlist={store.watchlist}
              onCreateVisitor={handleCreateVisitor}
            />
          )}

          {activeTab === 'approvals' && (
            <ApprovalsView
              visitors={store.visitors}
              buildings={store.buildings}
              onApprove={handleApprove}
              onDecline={handleDecline}
              onSelectVisitor={(v) => setSelectedVisitorId(v.id)}
              onOpenPass={(v) => setPassVisitorId(v.id)}
              onNavigateRegister={() => setActiveTab('register')}
            />
          )}

          {activeTab === 'facilities' && (
            <FacilitiesPolicyView
              buildings={store.buildings}
              watchlist={store.watchlist}
              admins={store.admins}
              adminInviteCode={store.adminInviteCode}
              session={store.session}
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
        </main>
      </div>

      {/* Visitor Record Detail Drawer */}
      <VisitorDrawer
        visitor={selectedVisitor}
        building={selectedVisitor ? buildingMap.get(selectedVisitor.buildingId) : undefined}
        watchlistMatch={findWatchlistMatch(selectedVisitor)}
        auditEvents={store.auditLog}
        onClose={() => setSelectedVisitorId(null)}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onApprove={handleApprove}
        onDecline={handleDecline}
        onOpenPass={(v) => setPassVisitorId(v.id)}
      />

      {/* Printable & Downloadable PDF Pass Modal */}
      <PassModal
        visitor={passVisitor}
        building={passVisitor ? buildingMap.get(passVisitor.buildingId) : undefined}
        onClose={() => setPassVisitorId(null)}
      />

      {/* Non-intrusive Action Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#111827] text-white text-xs font-medium rounded-md border border-slate-700 shadow-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
