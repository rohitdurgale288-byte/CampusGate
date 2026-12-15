import { useMemo, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { getTodayDateString } from '../utils/dateHelpers.js';

const PURPOSES = [
  'Academic Guest',
  'Vendor & Contractor',
  'Prospective Student',
  'Facilities Maintenance',
  'Administrative Meeting',
  'Campus Event',
];

const ID_TYPES = [
  'Driver License',
  'Passport',
  'State ID',
  'Institutional ID',
];

export function RegisterVisitorView({ buildings, watchlist, onCreateVisitor }) {
  const activeBuildings = useMemo(() => buildings.filter((b) => b.active), [buildings]);

  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [idType, setIdType] = useState('Driver License');
  const [idLast4, setIdLast4] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [purpose, setPurpose] = useState('Academic Guest');
  const [hostName, setHostName] = useState('');
  const [hostDepartment, setHostDepartment] = useState('');
  const [hostEmail, setHostEmail] = useState('');
  const [buildingId, setBuildingId] = useState(activeBuildings[0]?.id ?? '');
  const [customBuildingName, setCustomBuildingName] = useState('');
  const [gateName, setGateName] = useState(activeBuildings[0]?.gateName ?? 'Main Entrance');
  const [roomOrArea, setRoomOrArea] = useState('');
  const [scheduledDate, setScheduledDate] = useState(getTodayDateString());
  const [scheduledStartTime, setScheduledStartTime] = useState('09:00');
  const [expectedDurationHours, setExpectedDurationHours] = useState('2');
  const [escortRequired, setEscortRequired] = useState(false);
  const [notes, setNotes] = useState('');
  const [mode, setMode] = useState('check_in_now');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedBuilding = useMemo(
    () => activeBuildings.find((b) => b.id === buildingId),
    [activeBuildings, buildingId]
  );

  const watchlistMatch = useMemo(() => {
    const n = fullName.trim().toLowerCase();
    const o = organization.trim().toLowerCase();
    if (!n && !o) return undefined;
    return watchlist.find(
      (w) =>
        (n.length > 2 &&
          (w.fullName.toLowerCase().includes(n) || n.includes(w.fullName.toLowerCase()))) ||
        (o.length > 3 && w.organization.toLowerCase() === o)
    );
  }, [fullName, organization, watchlist]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors = {};

    if (!fullName.trim()) nextErrors.fullName = 'Visitor full name is required.';
    if (idLast4.trim() && !/^[A-Za-z0-9]{4}$/.test(idLast4.trim())) {
      nextErrors.idLast4 = 'Enter exactly 4 alphanumeric characters.';
    }
    if (!hostName.trim()) nextErrors.hostName = 'Host name is required.';
    if (!hostDepartment.trim()) nextErrors.hostDepartment = 'Host department is required.';
    if (activeBuildings.length > 0 && !buildingId) {
      nextErrors.buildingId = 'Select a destination building.';
    }
    if (activeBuildings.length === 0 && !customBuildingName.trim()) {
      nextErrors.buildingId = 'Enter a destination building name.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onCreateVisitor(
        {
          fullName: fullName.trim(),
          organization: organization.trim(),
          email: email.trim(),
          phone: phone.trim(),
          idType,
          idLast4: idLast4.trim().toUpperCase(),
          purpose,
          hostName: hostName.trim(),
          hostDepartment: hostDepartment.trim(),
          hostEmail: hostEmail.trim(),
          buildingId: activeBuildings.length > 0 ? buildingId : '',
          roomOrArea: roomOrArea.trim(),
          gateName: selectedBuilding?.gateName ?? (gateName.trim() || 'Main Entrance'),
          scheduledDate,
          scheduledStartTime,
          expectedDurationHours: Number(expectedDurationHours) || 2,
          escortRequired:
            escortRequired ||
            (selectedBuilding ? selectedBuilding.accessTier !== 'Public Reception' : false),
          vehiclePlate: vehiclePlate.trim().toUpperCase(),
          notes: notes.trim(),
        },
        mode,
        activeBuildings.length === 0 ? customBuildingName.trim() : undefined
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save visitor record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="framer-surface rounded-xl overflow-hidden max-w-4xl">
      <div className="px-6 py-4 border-b border-white/[0.08]">
        <h2 className="text-base font-semibold text-white">
          Register or Check In Visitor
        </h2>
        <p className="text-xs text-[#71717A] mt-0.5">
          Issue an immediate campus badge, pre-register an expected arrival, or route to host approval.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-6" noValidate>
        {watchlistMatch && (
          <div
            role="alert"
            className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-[#FCA5A5] space-y-1"
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Watchlist Screening Alert: {watchlistMatch.fullName}</span>
            </div>
            <p>{watchlistMatch.reason}</p>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-[#FCA5A5]"
          >
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Visitor Full Name <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full legal name"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
            {errors.fullName && <p className="text-xs text-[#F87171] mt-1">{errors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="reg-org" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Organization or Company
            </label>
            <input
              id="reg-org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Company, agency, or university"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="visitor@organization.com"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Mobile Phone
            </label>
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(000) 000-0000"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-id-type" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Photo ID Type
              </label>
              <select
                id="reg-id-type"
                value={idType}
                onChange={(e) => setIdType(e.target.value)}
                className="w-full px-3 py-2 text-sm text-white border border-white/15 rounded-lg bg-[#111218]"
              >
                {ID_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="reg-id-last4" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                ID Last 4 Digits
              </label>
              <input
                id="reg-id-last4"
                type="text"
                maxLength={4}
                value={idLast4}
                onChange={(e) => setIdLast4(e.target.value)}
                placeholder="0000"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
              {errors.idLast4 && <p className="text-xs text-[#F87171] mt-1">{errors.idLast4}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="reg-plate" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Vehicle License Plate
            </label>
            <input
              id="reg-plate"
              type="text"
              value={vehiclePlate}
              onChange={(e) => setVehiclePlate(e.target.value)}
              placeholder="Optional plate number"
              className="w-full px-3 py-2 text-sm font-mono uppercase text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>
        </div>

        <hr className="border-white/[0.08]" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-purpose" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Visit Purpose
            </label>
            <select
              id="reg-purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2 text-sm text-white border border-white/15 rounded-lg bg-[#111218]"
            >
              {PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reg-host" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Campus Host <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="reg-host"
              type="text"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              placeholder="Faculty or staff host name"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
            {errors.hostName && <p className="text-xs text-[#F87171] mt-1">{errors.hostName}</p>}
          </div>

          <div>
            <label htmlFor="reg-dept" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Host Department <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="reg-dept"
              type="text"
              value={hostDepartment}
              onChange={(e) => setHostDepartment(e.target.value)}
              placeholder="Department or administrative unit"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
            {errors.hostDepartment && (
              <p className="text-xs text-[#F87171] mt-1">{errors.hostDepartment}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-host-email" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Host Email
            </label>
            <input
              id="reg-host-email"
              type="email"
              value={hostEmail}
              onChange={(e) => setHostEmail(e.target.value)}
              placeholder="host@institution.edu"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>

          <div>
            {activeBuildings.length > 0 ? (
              <>
                <label htmlFor="reg-bldg" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                  Destination Building <span className="text-[#F87171]">*</span>
                </label>
                <select
                  id="reg-bldg"
                  value={buildingId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setBuildingId(nextId);
                    const b = activeBuildings.find((item) => item.id === nextId);
                    if (b) setGateName(b.gateName);
                  }}
                  className="w-full px-3 py-2 text-sm text-white border border-white/15 rounded-lg bg-[#111218]"
                >
                  {activeBuildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} · {b.name} ({b.accessTier})
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label
                  htmlFor="reg-custom-bldg"
                  className="block text-xs font-medium text-[#D4D4D8] mb-1"
                >
                  Destination Building <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id="reg-custom-bldg"
                  type="text"
                  value={customBuildingName}
                  onChange={(e) => setCustomBuildingName(e.target.value)}
                  placeholder="Enter building name (auto-saved to directory)"
                  className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
                />
              </>
            )}
            {errors.buildingId && (
              <p className="text-xs text-[#F87171] mt-1">{errors.buildingId}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-room" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Room or Area
              </label>
              <input
                id="reg-room"
                type="text"
                value={roomOrArea}
                onChange={(e) => setRoomOrArea(e.target.value)}
                placeholder="Room or floor"
                className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
            </div>
            <div>
              <label htmlFor="reg-gate" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Entry Gate
              </label>
              <input
                id="reg-gate"
                type="text"
                value={selectedBuilding?.gateName ?? gateName}
                onChange={(e) => setGateName(e.target.value)}
                readOnly={Boolean(selectedBuilding)}
                className={`w-full px-3 py-2 text-sm border border-white/15 rounded-lg ${
                  selectedBuilding ? 'bg-[#090A0E] text-[#A1A1AA]' : 'bg-[#111218] text-white'
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 md:col-span-2">
            <div>
              <label htmlFor="reg-date" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Scheduled Date
              </label>
              <input
                id="reg-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-white bg-[#111218] border border-white/15 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="reg-time" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Arrival Time
              </label>
              <input
                id="reg-time"
                type="time"
                value={scheduledStartTime}
                onChange={(e) => setScheduledStartTime(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-white bg-[#111218] border border-white/15 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="reg-dur" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Duration
              </label>
              <select
                id="reg-dur"
                value={expectedDurationHours}
                onChange={(e) => setExpectedDurationHours(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums text-white border border-white/15 rounded-lg bg-[#111218]"
              >
                <option value="1">1 hour</option>
                <option value="2">2 hours</option>
                <option value="4">4 hours</option>
                <option value="8">8 hours</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="reg-escort"
            type="checkbox"
            checked={
              escortRequired ||
              (selectedBuilding ? selectedBuilding.accessTier !== 'Public Reception' : false)
            }
            onChange={(e) => setEscortRequired(e.target.checked)}
            className="rounded border-white/25 bg-[#111218] accent-[#0099FF]"
          />
          <label htmlFor="reg-escort" className="text-xs text-[#D4D4D8]">
            Escort required while inside destination building
          </label>
        </div>

        <div>
          <label htmlFor="reg-notes" className="block text-xs font-medium text-[#D4D4D8] mb-1">
            Security or Reception Notes
          </label>
          <textarea
            id="reg-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Special access instructions, parking stall, or equipment list..."
            className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
          />
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#111218] border border-white/[0.06] rounded-lg">
            {[
              { key: 'check_in_now', label: 'Check In Now' },
              { key: 'pre_register', label: 'Pre-Register' },
              { key: 'request_approval', label: 'Host Approval' },
            ].map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setMode(opt.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === opt.key
                    ? 'bg-[#0099FF]/20 text-white border border-[#0099FF]/35'
                    : 'text-[#71717A] border border-transparent hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] disabled:opacity-60 whitespace-nowrap transition-all"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>
              {submitting
                ? 'Saving Record...'
                : mode === 'check_in_now'
                ? 'Check In & Issue Pass'
                : mode === 'pre_register'
                ? 'Save Pre-Registration'
                : 'Submit for Host Approval'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
