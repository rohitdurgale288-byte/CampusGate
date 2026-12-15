import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatDateTimeShort } from '../utils/dateHelpers.js';

const ACCESS_TIERS = [
  'Public Reception',
  'Escort Required',
  'Restricted Laboratory',
];

const STAFF_ROLES = [
  'Front Desk Reception',
  'Campus Security',
  'Facilities Manager',
  'System Administrator',
];

export function FacilitiesPolicyView({
  buildings,
  watchlist,
  admins,
  session,
  onAddBuilding,
  onToggleBuilding,
  onAddWatchlist,
  onRemoveWatchlist,
  onUpdateSessionMeta,
  onClearAllData,
}) {
  const [bCode, setBCode] = useState('');
  const [bName, setBName] = useState('');
  const [bGate, setBGate] = useState('Main Entrance');
  const [bTier, setBTier] = useState('Public Reception');

  const [wName, setWName] = useState('');
  const [wOrg, setWOrg] = useState('');
  const [wReason, setWReason] = useState('');

  const [opName, setOpName] = useState(session.name);
  const [opRole, setOpRole] = useState(
    session.role === 'Registered Visitor' ? 'Front Desk Reception' : session.role
  );
  const [opGate, setOpGate] = useState(session.gateAssignment);

  const [confirmReset, setConfirmReset] = useState(false);
  const [policyError, setPolicyError] = useState(null);

  const handleCreateBuilding = async (e) => {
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

  const handleCreateWatchlist = async (e) => {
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

  return (
    <div className="space-y-6">
      {policyError && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-[#FCA5A5]"
        >
          {policyError}
        </div>
      )}

      <section className="framer-surface rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08]">
          <h2 className="text-sm font-semibold text-white">Campus Buildings &amp; Access Tiers</h2>
          <p className="text-xs text-[#71717A] mt-0.5">
            Define authorized campus destinations, entry gates, and escort requirements.
          </p>
        </div>

        <div className="p-5 space-y-5">
          <form
            onSubmit={(e) => void handleCreateBuilding(e)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label htmlFor="b-code" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Code
              </label>
              <input
                id="b-code"
                type="text"
                value={bCode}
                onChange={(e) => setBCode(e.target.value)}
                placeholder="SCI-1"
                className="w-full px-3 py-2 text-xs font-mono uppercase text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
            </div>
            <div>
              <label htmlFor="b-name" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Building Name
              </label>
              <input
                id="b-name"
                type="text"
                value={bName}
                onChange={(e) => setBName(e.target.value)}
                placeholder="Science Hall"
                className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
            </div>
            <div>
              <label htmlFor="b-gate" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Entry Gate
              </label>
              <input
                id="b-gate"
                type="text"
                value={bGate}
                onChange={(e) => setBGate(e.target.value)}
                placeholder="North Gate"
                className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
            </div>
            <div>
              <label htmlFor="b-tier" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Access Tier
              </label>
              <select
                id="b-tier"
                value={bTier}
                onChange={(e) => setBTier(e.target.value)}
                className="w-full px-3 py-2 text-xs text-white border border-white/15 rounded-lg bg-[#111218]"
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
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Building</span>
            </button>
          </form>

          {buildings.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#71717A] border-t border-white/[0.08]">
              No campus buildings configured yet. Add your first building above.
            </div>
          ) : (
            <div className="border-t border-white/[0.08] divide-y divide-white/[0.06]">
              {buildings.map((b) => (
                <div
                  key={b.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#38BDF8]">{b.code}</span>
                    <span className="text-[#52525B] mx-1.5" aria-hidden="true">·</span>
                    <span className="font-medium text-white">{b.name}</span>
                    <span className="text-[#52525B] mx-1.5" aria-hidden="true">·</span>
                    <span className="text-[#A1A1AA]">
                      {b.gateName} · {b.accessTier}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onToggleBuilding(b.id)}
                    className={`px-3 py-1 text-[11px] font-medium rounded-full border transition-colors ${
                      b.active
                        ? 'text-[#4ADE80] border-emerald-500/30 bg-emerald-500/10'
                        : 'text-[#A1A1AA] border-white/15 bg-white/[0.04]'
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

      <section className="framer-surface rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08]">
          <h2 className="text-sm font-semibold text-white">Security Screening Watchlist</h2>
          <p className="text-xs text-[#71717A] mt-0.5">
            Visitors matching these names or organizations trigger an immediate desk warning during registration.
          </p>
        </div>

        <div className="p-5 space-y-5">
          <form
            onSubmit={(e) => void handleCreateWatchlist(e)}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label htmlFor="wl-name" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Person Name
              </label>
              <input
                id="wl-name"
                type="text"
                value={wName}
                onChange={(e) => setWName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
            </div>
            <div>
              <label htmlFor="wl-org" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Organization
              </label>
              <input
                id="wl-org"
                type="text"
                value={wOrg}
                onChange={(e) => setWOrg(e.target.value)}
                placeholder="Optional organization"
                className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
            </div>
            <div>
              <label htmlFor="wl-reason" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Screening Reason
              </label>
              <input
                id="wl-reason"
                type="text"
                value={wReason}
                onChange={(e) => setWReason(e.target.value)}
                placeholder="Escort or verification note"
                className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Watchlist Entry</span>
            </button>
          </form>

          {watchlist.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#71717A] border-t border-white/[0.08]">
              No watchlist screening alerts configured.
            </div>
          ) : (
            <div className="border-t border-white/[0.08] divide-y divide-white/[0.06]">
              {watchlist.map((w) => (
                <div
                  key={w.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-white">
                      {w.fullName}
                      {w.organization ? ` (${w.organization})` : ''}
                    </div>
                    <div className="text-[#71717A]">
                      {w.reason} · Added by {w.addedBy}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRemoveWatchlist(w.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-md hover:bg-rose-500/20"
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

      <section className="framer-surface rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Administrator Access Policy
            </h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              Console administration is restricted exclusively to{' '}
              <span className="font-mono text-white">rohitdurgale288@gmail.com</span>. All other
              Google accounts are scoped to the Visitor Self-Service Portal.
            </p>
          </div>
        </div>

        <div className="p-5">
          {admins.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">
              Primary administrator <span className="font-mono text-white">rohitdurgale288@gmail.com</span> is active.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {admins
                .filter((adm) => adm.email.toLowerCase() === 'rohitdurgale288@gmail.com')
                .map((adm) => (
                  <div
                    key={adm.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">
                        {adm.name} <span className="text-[#71717A] font-normal">({adm.email})</span>
                      </div>
                      <div className="text-[#71717A]">
                        {adm.role} · {adm.gateAssignment} · Last login:{' '}
                        {formatDateTimeShort(adm.lastLoginAt)}
                      </div>
                    </div>
                    <span className="px-3 py-1 text-[11px] font-medium rounded-full border text-[#4ADE80] border-emerald-500/30 bg-emerald-500/10">
                      Exclusive Admin Active
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="framer-surface rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">Current Desk Assignment</h2>
          <div className="space-y-3">
            <div>
              <label htmlFor="op-name" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Operator Name
              </label>
              <input
                id="op-name"
                type="text"
                value={opName}
                onChange={(e) => setOpName(e.target.value)}
                className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="op-role" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                  Role
                </label>
                <select
                  id="op-role"
                  value={opRole}
                  onChange={(e) => setOpRole(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-white border border-white/15 rounded-lg bg-[#111218]"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="op-gate" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                  Gate Assignment
                </label>
                <input
                  id="op-gate"
                  type="text"
                  value={opGate}
                  onChange={(e) => setOpGate(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-white bg-[#111218] border border-white/15 rounded-lg"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onUpdateSessionMeta(opName, opRole, opGate)}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] transition-colors"
            >
              Update Operator Profile
            </button>
          </div>
        </section>

        <section className="framer-surface rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-white">Clear Stored Campus Records</h2>
            <p className="text-xs text-[#71717A] leading-relaxed">
              Permanently remove all visitor records, campus buildings, watchlist entries, and audit
              logs while keeping registered administrator accounts intact.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-4 py-2 text-xs font-medium text-[#FCA5A5] bg-rose-500/10 border border-rose-500/30 rounded-lg hover:bg-rose-500/20"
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
                  className="px-4 py-2 text-xs font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700"
                >
                  Confirm Permanent Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3.5 py-2 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08]"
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
