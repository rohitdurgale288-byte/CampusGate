import React, { useState } from 'react';
import { Check, Copy, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type {
  AuthSession,
  BuildingAccessTier,
  CampusBuilding,
  PublicAdminSummary,
  StaffRole,
  WatchlistEntry,
} from '../types/visitor';
import { formatDateTimeShort } from '../utils/dateHelpers';

interface FacilitiesPolicyViewProps {
  buildings: CampusBuilding[];
  watchlist: WatchlistEntry[];
  admins: PublicAdminSummary[];
  adminInviteCode: string;
  session: AuthSession;
  onAddBuilding: (b: Omit<CampusBuilding, 'id' | 'active'>) => Promise<void>;
  onToggleBuilding: (id: string) => Promise<void>;
  onAddWatchlist: (entry: { fullName: string; organization: string; reason: string }) => Promise<void>;
  onRemoveWatchlist: (id: string) => Promise<void>;
  onAuthorizeGoogleAdmin: (
    name: string,
    email: string,
    role: StaffRole,
    gate: string
  ) => Promise<void>;
  onToggleAdminGoogle: (adminId: string) => Promise<void>;
  onRotateInviteCode: () => Promise<void>;
  onUpdateSessionMeta: (name: string, role: StaffRole, gateAssignment: string) => Promise<void>;
  onClearAllData: () => Promise<void>;
}

const ACCESS_TIERS: BuildingAccessTier[] = [
  'Public Reception',
  'Escort Required',
  'Restricted Laboratory',
];

const STAFF_ROLES: StaffRole[] = [
  'Front Desk Reception',
  'Campus Security',
  'Facilities Manager',
  'System Administrator',
];

export function FacilitiesPolicyView({
  buildings,
  watchlist,
  admins,
  adminInviteCode,
  session,
  onAddBuilding,
  onToggleBuilding,
  onAddWatchlist,
  onRemoveWatchlist,
  onAuthorizeGoogleAdmin,
  onToggleAdminGoogle,
  onRotateInviteCode,
  onUpdateSessionMeta,
  onClearAllData,
}: FacilitiesPolicyViewProps) {
  // Building form state
  const [bCode, setBCode] = useState('');
  const [bName, setBName] = useState('');
  const [bGate, setBGate] = useState('Main Entrance');
  const [bTier, setBTier] = useState<BuildingAccessTier>('Public Reception');

  // Watchlist form state
  const [wName, setWName] = useState('');
  const [wOrg, setWOrg] = useState('');
  const [wReason, setWReason] = useState('');

  // Authorize Google admin state
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authRole, setAuthRole] = useState<StaffRole>('Campus Security');
  const [authGate, setAuthGate] = useState('Main Campus Gate');

  // Operator meta state
  const [opName, setOpName] = useState(session.name);
  const [opRole, setOpRole] = useState<StaffRole>(
    session.role === 'Registered Visitor' ? 'Front Desk Reception' : session.role
  );
  const [opGate, setOpGate] = useState(session.gateAssignment);

  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [policyError, setPolicyError] = useState<string | null>(null);

  const handleCopyInvite = async () => {
    if (!adminInviteCode) return;
    await navigator.clipboard.writeText(adminInviteCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCreateBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    setPolicyError(null);
    if (!bCode.trim() || !bName.trim()) {
      setPolicyError('Building code and name are required.');
      return;
    }
    try {
      await onAddBuilding({
        code: bCode.trim().toUpperCase(),
        name: bName.trim(),
        gateName: bGate.trim() || 'Main Entrance',
        accessTier: bTier,
      });
      setBCode('');
      setBName('');
    } catch (err) {
      setPolicyError(err instanceof Error ? err.message : 'Unable to add building.');
    }
  };

  const handleCreateWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    setPolicyError(null);
    if (!wName.trim() || !wReason.trim()) {
      setPolicyError('Full name and screening reason are required.');
      return;
    }
    try {
      await onAddWatchlist({
        fullName: wName.trim(),
        organization: wOrg.trim(),
        reason: wReason.trim(),
      });
      setWName('');
      setWOrg('');
      setWReason('');
    } catch (err) {
      setPolicyError(err instanceof Error ? err.message : 'Unable to add watchlist entry.');
    }
  };

  const handleAuthorizeAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPolicyError(null);
    if (!authName.trim() || !authEmail.trim()) {
      setPolicyError('Administrator name and email are required.');
      return;
    }
    try {
      await onAuthorizeGoogleAdmin(authName.trim(), authEmail.trim(), authRole, authGate.trim());
      setAuthName('');
      setAuthEmail('');
    } catch (err) {
      setPolicyError(err instanceof Error ? err.message : 'Unable to authorize administrator.');
    }
  };

  return (
    <div className="space-y-6">
      {policyError && (
        <div
          role="alert"
          className="p-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#991B1B]"
        >
          {policyError}
        </div>
      )}

      {/* Campus Facilities */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC]">
          <h2 className="text-sm font-semibold text-[#111827]">Campus Buildings & Access Tiers</h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Define authorized campus destinations, entry gates, and escort requirements.
          </p>
        </div>

        <div className="p-5 space-y-5">
          <form
            onSubmit={(e) => void handleCreateBuilding(e)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label htmlFor="b-code" className="block text-xs font-medium text-[#374151] mb-1">
                Code
              </label>
              <input
                id="b-code"
                type="text"
                value={bCode}
                onChange={(e) => setBCode(e.target.value)}
                placeholder="SCI-1"
                className="w-full px-3 py-2 text-xs font-mono uppercase border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="b-name" className="block text-xs font-medium text-[#374151] mb-1">
                Building Name
              </label>
              <input
                id="b-name"
                type="text"
                value={bName}
                onChange={(e) => setBName(e.target.value)}
                placeholder="Science Hall"
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="b-gate" className="block text-xs font-medium text-[#374151] mb-1">
                Entry Gate
              </label>
              <input
                id="b-gate"
                type="text"
                value={bGate}
                onChange={(e) => setBGate(e.target.value)}
                placeholder="North Gate"
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="b-tier" className="block text-xs font-medium text-[#374151] mb-1">
                Access Tier
              </label>
              <select
                id="b-tier"
                value={bTier}
                onChange={(e) => setBTier(e.target.value as BuildingAccessTier)}
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md bg-white"
              >
                {ACCESS_TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Building</span>
            </button>
          </form>

          {buildings.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#6B7280] border-t border-[#E2E6EC]">
              No campus buildings configured yet. Add your first building above.
            </div>
          ) : (
            <div className="border-t border-[#E2E6EC] divide-y divide-[#E2E6EC]">
              {buildings.map((b) => (
                <div
                  key={b.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#111827]">{b.code}</span>
                    <span className="text-[#9CA3AF] mx-1.5" aria-hidden="true">·</span>
                    <span className="font-medium text-[#111827]">{b.name}</span>
                    <span className="text-[#9CA3AF] mx-1.5" aria-hidden="true">·</span>
                    <span className="text-[#6B7280]">
                      {b.gateName} · {b.accessTier}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onToggleBuilding(b.id)}
                    className={`px-3 py-1 text-[11px] font-medium rounded border ${
                      b.active
                        ? 'text-[#15803D] border-[#BBF7D0] bg-[#F0FDF4]'
                        : 'text-[#6B7280] border-[#D1D5DB] bg-[#F9FAFB]'
                    }`}
                  >
                    {b.active ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Screening Watchlist */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC]">
          <h2 className="text-sm font-semibold text-[#111827]">Security Screening Watchlist</h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Visitors matching these names or organizations trigger an immediate desk warning during registration.
          </p>
        </div>

        <div className="p-5 space-y-5">
          <form
            onSubmit={(e) => void handleCreateWatchlist(e)}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label htmlFor="wl-name" className="block text-xs font-medium text-[#374151] mb-1">
                Person Name
              </label>
              <input
                id="wl-name"
                type="text"
                value={wName}
                onChange={(e) => setWName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="wl-org" className="block text-xs font-medium text-[#374151] mb-1">
                Organization
              </label>
              <input
                id="wl-org"
                type="text"
                value={wOrg}
                onChange={(e) => setWOrg(e.target.value)}
                placeholder="Optional organization"
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="wl-reason" className="block text-xs font-medium text-[#374151] mb-1">
                Screening Reason
              </label>
              <input
                id="wl-reason"
                type="text"
                value={wReason}
                onChange={(e) => setWReason(e.target.value)}
                placeholder="Escort or verification note"
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Watchlist Entry</span>
            </button>
          </form>

          {watchlist.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#6B7280] border-t border-[#E2E6EC]">
              No watchlist screening alerts configured.
            </div>
          ) : (
            <div className="border-t border-[#E2E6EC] divide-y divide-[#E2E6EC]">
              {watchlist.map((w) => (
                <div
                  key={w.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-[#111827]">
                      {w.fullName}
                      {w.organization ? ` (${w.organization})` : ''}
                    </div>
                    <div className="text-[#6B7280]">
                      {w.reason} · Added by {w.addedBy}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRemoveWatchlist(w.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] border border-[#FECACA] rounded hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Admin Accounts & Invite Code */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              Administrator Accounts & Google Access
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Share the Admin Invite Code only with staff authorized to register administrator accounts.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums text-xs px-2.5 py-1 bg-[#F3F4F6] border border-[#E2E6EC] rounded">
              {adminInviteCode}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB]"
            >
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedCode ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => void onRotateInviteCode()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rotate</span>
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <form
            onSubmit={(e) => void handleAuthorizeAdmin(e)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label htmlFor="auth-adm-name" className="block text-xs font-medium text-[#374151] mb-1">
                Staff Name
              </label>
              <input
                id="auth-adm-name"
                type="text"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                placeholder="Staff member"
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="auth-adm-email" className="block text-xs font-medium text-[#374151] mb-1">
                Google Account Email
              </label>
              <input
                id="auth-adm-email"
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="staff@institution.edu"
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="auth-adm-role" className="block text-xs font-medium text-[#374151] mb-1">
                Role
              </label>
              <select
                id="auth-adm-role"
                value={authRole}
                onChange={(e) => setAuthRole(e.target.value as StaffRole)}
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md bg-white"
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="auth-adm-gate" className="block text-xs font-medium text-[#374151] mb-1">
                Gate
              </label>
              <input
                id="auth-adm-gate"
                type="text"
                value={authGate}
                onChange={(e) => setAuthGate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Authorize Google Admin</span>
            </button>
          </form>

          <div className="border-t border-[#E2E6EC] divide-y divide-[#E2E6EC]">
            {admins.map((adm) => (
              <div
                key={adm.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-medium text-[#111827]">
                    {adm.name} <span className="text-[#6B7280] font-normal">({adm.email})</span>
                  </div>
                  <div className="text-[#6B7280]">
                    {adm.role} · {adm.gateAssignment} · Last login:{' '}
                    {formatDateTimeShort(adm.lastLoginAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onToggleAdminGoogle(adm.id)}
                  className={`px-3 py-1 text-[11px] font-medium rounded border ${
                    adm.googleEnabled
                      ? 'text-[#15803D] border-[#BBF7D0] bg-[#F0FDF4]'
                      : 'text-[#6B7280] border-[#D1D5DB] bg-[#F9FAFB]'
                  }`}
                >
                  {adm.googleEnabled ? 'Google Sign-In Enabled' : 'Google Sign-In Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Current Operator Profile & Reset */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#111827]">Current Desk Assignment</h2>
          <div className="space-y-3">
            <div>
              <label htmlFor="op-name" className="block text-xs font-medium text-[#374151] mb-1">
                Operator Name
              </label>
              <input
                id="op-name"
                type="text"
                value={opName}
                onChange={(e) => setOpName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="op-role" className="block text-xs font-medium text-[#374151] mb-1">
                  Role
                </label>
                <select
                  id="op-role"
                  value={opRole}
                  onChange={(e) => setOpRole(e.target.value as StaffRole)}
                  className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md bg-white"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="op-gate" className="block text-xs font-medium text-[#374151] mb-1">
                  Gate Assignment
                </label>
                <input
                  id="op-gate"
                  type="text"
                  value={opGate}
                  onChange={(e) => setOpGate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#D1D5DB] rounded-md"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onUpdateSessionMeta(opName, opRole, opGate)}
              className="px-4 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B]"
            >
              Update Operator Profile
            </button>
          </div>
        </section>

        <section className="bg-white border border-[#E2E6EC] rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-[#111827]">Clear Stored Campus Records</h2>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Permanently remove all visitor records, campus buildings, watchlist entries, and audit
              logs while keeping registered administrator accounts intact.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-4 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEF2F2]"
              >
                Clear All Campus Records
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    void onClearAllData();
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B]"
                >
                  Confirm Permanent Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3.5 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB]"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
