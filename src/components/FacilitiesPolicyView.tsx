import React, { useEffect, useRef, useState } from 'react';
import { Plus, RotateCcw, Shield, Trash2, UserCheck } from 'lucide-react';
import {
  CampusBuilding,
  StaffOperator,
  StaffRole,
  WatchlistEntry,
} from '../types/visitor';
import {
  decodeGoogleJwtPayload,
  getConfiguredGoogleClientId,
  loadGoogleIdentityScript,
} from '../utils/googleAuth';

interface FacilitiesPolicyViewProps {
  buildings: CampusBuilding[];
  watchlist: WatchlistEntry[];
  operator: StaffOperator;
  onAddBuilding: (b: Omit<CampusBuilding, 'id' | 'active'>) => void;
  onToggleBuilding: (id: string) => void;
  onAddWatchlist: (entry: Omit<WatchlistEntry, 'id' | 'addedAt'>) => void;
  onRemoveWatchlist: (id: string) => void;
  onUpdateOperator: (op: StaffOperator) => void;
  onClearAllData: () => void;
}

const ROLES: StaffRole[] = [
  'Security Desk',
  'Department Host',
  'Campus Administrator',
];

export function FacilitiesPolicyView({
  buildings,
  watchlist,
  operator,
  onAddBuilding,
  onToggleBuilding,
  onAddWatchlist,
  onRemoveWatchlist,
  onUpdateOperator,
  onClearAllData,
}: FacilitiesPolicyViewProps) {
  // Building form state
  const [bCode, setBCode] = useState('');
  const [bName, setBName] = useState('');
  const [bGate, setBGate] = useState('');
  const [bTier, setBTier] = useState<CampusBuilding['accessTier']>('Public Reception');
  const [bError, setBError] = useState('');

  // Watchlist form state
  const [wName, setWName] = useState('');
  const [wOrg, setWOrg] = useState('');
  const [wReason, setWReason] = useState('');
  const [wError, setWError] = useState('');

  const [confirmClear, setConfirmClear] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = getConfiguredGoogleClientId();

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;
    let mounted = true;
    loadGoogleIdentityScript().then((loaded) => {
      if (!mounted || !loaded || !googleBtnRef.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => {
          if (!response.credential) return;
          const user = decodeGoogleJwtPayload(response.credential);
          if (user) {
            onUpdateOperator({
              ...operator,
              name: user.name,
              email: user.email,
              authSource: 'google',
            });
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'medium',
        text: 'signin_with',
      });
    });
    return () => {
      mounted = false;
    };
  }, [googleClientId, operator, onUpdateOperator]);

  const handleCreateBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bCode.trim() || !bName.trim() || !bGate.trim()) {
      setBError('Building code, name, and entry checkpoint are required.');
      return;
    }
    setBError('');
    onAddBuilding({
      code: bCode.trim().toUpperCase(),
      name: bName.trim(),
      gateName: bGate.trim(),
      accessTier: bTier,
    });
    setBCode('');
    setBName('');
    setBGate('');
  };

  const handleCreateWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim() || !wReason.trim()) {
      setWError('Full name and screening reason are required.');
      return;
    }
    setWError('');
    onAddWatchlist({
      fullName: wName.trim(),
      organization: wOrg.trim() || 'Unspecified',
      reason: wReason.trim(),
      addedBy: operator.name,
    });
    setWName('');
    setWOrg('');
    setWReason('');
  };

  return (
    <div className="space-y-6">
      {/* Staff Session & Google Auth */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#13294B]" aria-hidden="true" />
              <span>Operator Session & Authentication</span>
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Active desk operator recorded on check-ins, pass issuances, and approval decisions.
            </p>
          </div>

          <div className="text-right text-xs">
            <div className="font-medium text-[#111827]">{operator.name}</div>
            <div className="text-[#6B7280]">
              {operator.email ? `${operator.email} · ` : ''}
              {operator.authSource === 'google' ? 'Google Auth' : 'Local Session'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E2E6EC]">
          <div>
            <label htmlFor="op-name" className="block text-xs font-medium text-[#374151] mb-1">
              Operator Display Name
            </label>
            <input
              id="op-name"
              type="text"
              value={operator.name}
              onChange={(e) => onUpdateOperator({ ...operator, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
            />
          </div>

          <div>
            <label htmlFor="op-role" className="block text-xs font-medium text-[#374151] mb-1">
              Active Staff Role
            </label>
            <select
              id="op-role"
              value={operator.role}
              onChange={(e) =>
                onUpdateOperator({ ...operator, role: e.target.value as StaffRole })
              }
              className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="op-gate" className="block text-xs font-medium text-[#374151] mb-1">
              Assigned Gate / Desk
            </label>
            <input
              id="op-gate"
              type="text"
              value={operator.gateAssignment}
              onChange={(e) =>
                onUpdateOperator({ ...operator, gateAssignment: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
            />
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E6EC]">
          {googleClientId ? (
            <div className="flex items-center gap-3">
              <div ref={googleBtnRef} />
              <span className="text-xs text-[#6B7280]">
                Google Identity Services enabled for staff sign-in.
              </span>
            </div>
          ) : (
            <p className="text-xs text-[#6B7280]">
              Google Sign-In activates automatically when <code className="font-mono text-[#111827]">VITE_GOOGLE_CLIENT_ID</code> is configured in your environment.
            </p>
          )}

          <div>
            {confirmClear ? (
              <div className="inline-flex items-center gap-2">
                <span className="text-xs text-[#B91C1C]">Delete all stored records?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B]"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 text-xs font-medium text-[#374151] border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear All Data</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Buildings & Gates */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC]">
          <h2 className="text-sm font-semibold text-[#111827]">
            Campus Buildings & Entry Checkpoints
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Configure destination buildings, default checkpoints, and escort policy defaults.
          </p>
        </div>

        {buildings.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-[#6B7280]">
            No buildings configured yet. Add a building and entry checkpoint below.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-[11px] font-medium text-[#6B7280] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Code</th>
                  <th className="py-2.5 px-4">Building Name</th>
                  <th className="py-2.5 px-4">Primary Checkpoint</th>
                  <th className="py-2.5 px-4">Access Tier</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6EC] text-sm">
                {buildings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs font-medium text-[#111827]">
                      {b.code}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#111827]">{b.name}</td>
                    <td className="py-2.5 px-4 text-xs text-[#4B5563]">{b.gateName}</td>
                    <td className="py-2.5 px-4 text-xs text-[#374151]">{b.accessTier}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleBuilding(b.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                          b.active
                            ? 'text-[#15803D] border-[#BBF7D0] bg-[#F0FDF4] hover:bg-[#DCFCE7]'
                            : 'text-[#6B7280] border-[#D1D5DB] bg-[#F9FAFB] hover:bg-[#F3F4F6]'
                        }`}
                      >
                        {b.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form
          onSubmit={handleCreateBuilding}
          className="p-4 bg-[#F8FAFC] border-t border-[#E2E6EC] grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label htmlFor="b-code" className="block text-[11px] font-medium text-[#4B5563] mb-1">
              Code
            </label>
            <input
              id="b-code"
              type="text"
              value={bCode}
              onChange={(e) => setBCode(e.target.value)}
              placeholder="BLDG-01"
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#D1D5DB] rounded bg-white"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="b-name" className="block text-[11px] font-medium text-[#4B5563] mb-1">
              Building Name
            </label>
            <input
              id="b-name"
              type="text"
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="Building name"
              className="w-full px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded bg-white"
            />
          </div>
          <div>
            <label htmlFor="b-gate" className="block text-[11px] font-medium text-[#4B5563] mb-1">
              Checkpoint
            </label>
            <input
              id="b-gate"
              type="text"
              value={bGate}
              onChange={(e) => setBGate(e.target.value)}
              placeholder="Gate or desk name"
              className="w-full px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={bTier}
              onChange={(e) => setBTier(e.target.value as CampusBuilding['accessTier'])}
              aria-label="Building access tier"
              className="flex-1 px-2 py-1.5 text-xs border border-[#D1D5DB] rounded bg-white"
            >
              <option value="Public Reception">Public</option>
              <option value="Escort Required">Escort</option>
              <option value="Restricted Lab">Restricted</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded hover:bg-[#1B3A6B] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
          {bError && <p className="md:col-span-5 text-xs text-[#B91C1C]">{bError}</p>}
        </form>
      </section>

      {/* Screening Watchlist */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E6EC] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#111827] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#13294B]" aria-hidden="true" />
              <span>Restricted Screening Watchlist</span>
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Entries here trigger mandatory supervisor clearance alerts during registration.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#6B7280]">
            {watchlist.length} active
          </span>
        </div>

        {watchlist.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-[#6B7280]">
            No watchlist entries configured.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6EC]">
            {watchlist.map((entry) => (
              <div
                key={entry.id}
                className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <div className="font-medium text-[#111827]">
                    {entry.fullName}{' '}
                    <span className="font-normal text-xs text-[#6B7280]">
                      · {entry.organization}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B5563] mt-0.5">{entry.reason}</p>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    Added by {entry.addedBy} · <span className="font-mono">{entry.addedAt}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveWatchlist(entry.id)}
                  className="p-1.5 text-[#6B7280] hover:text-[#B91C1C] rounded hover:bg-[#FEF2F2] transition-colors"
                  aria-label={`Remove ${entry.fullName} from watchlist`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleCreateWatchlist}
          className="p-4 bg-[#F8FAFC] border-t border-[#E2E6EC] grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label htmlFor="w-name" className="block text-[11px] font-medium text-[#4B5563] mb-1">
              Full Name
            </label>
            <input
              id="w-name"
              type="text"
              value={wName}
              onChange={(e) => setWName(e.target.value)}
              placeholder="Individual name"
              className="w-full px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded bg-white"
            />
          </div>
          <div>
            <label htmlFor="w-org" className="block text-[11px] font-medium text-[#4B5563] mb-1">
              Organization
            </label>
            <input
              id="w-org"
              type="text"
              value={wOrg}
              onChange={(e) => setWOrg(e.target.value)}
              placeholder="Affiliation (optional)"
              className="w-full px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded bg-white"
            />
          </div>
          <div className="md:col-span-2 flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="w-reason" className="block text-[11px] font-medium text-[#4B5563] mb-1">
                Restriction Reason
              </label>
              <input
                id="w-reason"
                type="text"
                value={wReason}
                onChange={(e) => setWReason(e.target.value)}
                placeholder="Reason for secondary security review"
                className="w-full px-2.5 py-1.5 text-xs border border-[#D1D5DB] rounded bg-white"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded hover:bg-[#1B3A6B] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Flag Entry</span>
            </button>
          </div>
          {wError && <p className="md:col-span-4 text-xs text-[#B91C1C]">{wError}</p>}
        </form>
      </section>
    </div>
  );
}
