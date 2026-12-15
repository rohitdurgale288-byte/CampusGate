import { useMemo, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { FileBadge2, Loader2, LogOut, Plus, ShieldCheck } from 'lucide-react';
import { formatDateShort, getTodayDateString } from '../utils/dateHelpers.js';
import { StatusIndicator } from './StatusIndicator.jsx';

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

export function VisitorSelfServicePortal({
  session,
  visitors,
  buildings,
  onSubmitVisitRequest,
  onOpenPass,
  onSignOut,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const isRequestTab = location.pathname.endsWith('/request');

  const activeBuildings = useMemo(() => buildings.filter((b) => b.active), [buildings]);
  const defaultBuilding = activeBuildings[0];

  const myVisits = useMemo(() => {
    const emailLower = session.email.toLowerCase();
    return visitors.filter(
      (v) =>
        v.submittedByEmail?.toLowerCase() === emailLower ||
        v.email.toLowerCase() === emailLower
    );
  }, [visitors, session.email]);

  const [fullName, setFullName] = useState(session.name);
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');
  const [idType, setIdType] = useState('Driver License');
  const [idLast4, setIdLast4] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [purpose, setPurpose] = useState('Academic Guest');
  const [hostName, setHostName] = useState('');
  const [hostDepartment, setHostDepartment] = useState('');
  const [hostEmail, setHostEmail] = useState('');
  const [buildingId, setBuildingId] = useState(defaultBuilding?.id ?? '');
  const [customBuildingName, setCustomBuildingName] = useState('');
  const [roomOrArea, setRoomOrArea] = useState('');
  const [scheduledDate, setScheduledDate] = useState(getTodayDateString());
  const [scheduledStartTime, setScheduledStartTime] = useState('10:00');
  const [expectedDurationHours, setExpectedDurationHours] = useState('2');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const selectedBuilding = useMemo(
    () => activeBuildings.find((b) => b.id === buildingId),
    [activeBuildings, buildingId]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (idLast4.trim() && !/^[A-Za-z0-9]{4}$/.test(idLast4.trim())) {
      nextErrors.idLast4 = 'Enter exactly 4 alphanumeric characters.';
    }
    if (!hostName.trim()) nextErrors.hostName = 'Campus host name is required.';
    if (!hostDepartment.trim()) nextErrors.hostDepartment = 'Host department is required.';
    if (activeBuildings.length > 0 && !buildingId) {
      nextErrors.buildingId = 'Select a destination building.';
    }
    if (activeBuildings.length === 0 && !customBuildingName.trim()) {
      nextErrors.buildingId = 'Enter a destination building name.';
    }
    if (!scheduledDate) nextErrors.scheduledDate = 'Select a visit date.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmitVisitRequest(
        {
          fullName: fullName.trim(),
          organization: organization.trim(),
          email: session.email,
          phone: phone.trim(),
          idType,
          idLast4: idLast4.trim().toUpperCase(),
          purpose,
          hostName: hostName.trim(),
          hostDepartment: hostDepartment.trim(),
          hostEmail: hostEmail.trim(),
          buildingId: activeBuildings.length > 0 ? buildingId : '',
          roomOrArea: roomOrArea.trim(),
          gateName: selectedBuilding?.gateName ?? 'Main Entrance',
          scheduledDate,
          scheduledStartTime,
          expectedDurationHours: Number(expectedDurationHours) || 2,
          escortRequired: selectedBuilding
            ? selectedBuilding.accessTier !== 'Public Reception'
            : false,
          vehiclePlate: vehiclePlate.trim().toUpperCase(),
          notes: notes.trim(),
          submittedByEmail: session.email,
        },
        activeBuildings.length === 0 ? customBuildingName.trim() : undefined
      );

      setOrganization('');
      setRoomOrArea('');
      setNotes('');
      navigate('/portal');
    } finally {
      setSubmitting(false);
    }
  };

  const myVisitsSection = (
    <section className="framer-surface rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-white/[0.08]">
        <h1 className="text-sm font-semibold text-white">
          Submitted Campus Visits
        </h1>
        <p className="text-xs text-[#71717A] mt-0.5">
          Track approval status and download your QR-verified PDF pass once cleared.
        </p>
      </div>

      {myVisits.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-white">No visits registered under {session.email}</p>
          <p className="text-xs text-[#71717A] mt-1">
            Submit a campus visit request to receive host clearance and a printable PDF pass.
          </p>
          <button
            type="button"
            onClick={() => navigate('/portal/request')}
            className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] transition-all"
          >
            Register First Visit
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {myVisits.map((v) => {
            const bldg = buildings.find((b) => b.id === v.buildingId);
            const passReady = v.status === 'expected' || v.status === 'checked_in';
            return (
              <div
                key={v.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717A]">
                    <span className="font-mono tabular-nums font-medium text-[#38BDF8]">
                      {v.passCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#A1A1AA]">{v.purpose}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDateShort(v.scheduledDate)} at {v.scheduledStartTime}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-white">
                    {bldg ? `${bldg.code} · ${bldg.name}` : v.buildingNameFallback || v.buildingId}
                    {v.roomOrArea ? ` — ${v.roomOrArea}` : ''}
                  </div>
                  <div className="text-xs text-[#A1A1AA]">
                    Host: {v.hostName} ({v.hostDepartment}) · Gate: {v.gateName}
                  </div>
                  {v.approvalNotes && (
                    <p className="text-xs text-[#71717A]">{v.approvalNotes}</p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusIndicator status={v.status} />
                  {passReady ? (
                    <button
                      type="button"
                      onClick={() => onOpenPass(v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] transition-colors whitespace-nowrap"
                    >
                      <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>View PDF Pass</span>
                    </button>
                  ) : (
                    <span className="text-xs text-[#71717A] whitespace-nowrap">
                      {v.status === 'pending_approval' ? 'Pass unlocks upon approval' : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  const requestFormSection = (
    <section className="framer-surface rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/[0.08]">
        <h1 className="text-base font-semibold text-white">
          Campus Visit Registration
        </h1>
        <p className="text-xs text-[#71717A] mt-0.5">
          Your visit request will be routed for host &amp; security approval.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-6" noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="self-name" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Full Name <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="self-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              readOnly={session.authProvider === 'google'}
              className={`w-full px-3 py-2 text-sm border border-white/15 rounded-lg ${
                session.authProvider === 'google' ? 'bg-[#090A0E] text-[#A1A1AA]' : 'bg-[#111218] text-white'
              }`}
            />
            {errors.fullName && (
              <p className="text-xs text-[#F87171] mt-1">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label htmlFor="self-email" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Verified Email
            </label>
            <input
              id="self-email"
              type="email"
              value={session.email}
              readOnly
              className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#090A0E] text-[#A1A1AA]"
            />
          </div>

          <div>
            <label htmlFor="self-org" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Organization or Affiliation
            </label>
            <input
              id="self-org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Company or institution"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>

          <div>
            <label htmlFor="self-phone" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Mobile Phone
            </label>
            <input
              id="self-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(000) 000-0000"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="self-id-type" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Photo ID Type
              </label>
              <select
                id="self-id-type"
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
              <label htmlFor="self-id-last4" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                ID Last 4 Digits
              </label>
              <input
                id="self-id-last4"
                type="text"
                maxLength={4}
                value={idLast4}
                onChange={(e) => setIdLast4(e.target.value)}
                placeholder="0000"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
              />
              {errors.idLast4 && (
                <p className="text-xs text-[#F87171] mt-1">{errors.idLast4}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="self-plate" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Vehicle License Plate (optional)
            </label>
            <input
              id="self-plate"
              type="text"
              value={vehiclePlate}
              onChange={(e) => setVehiclePlate(e.target.value)}
              placeholder="License plate"
              className="w-full px-3 py-2 text-sm font-mono uppercase text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>
        </div>

        <hr className="border-white/[0.08]" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="self-purpose" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Visit Purpose
            </label>
            <select
              id="self-purpose"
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
            <label htmlFor="self-host" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Host Name <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="self-host"
              type="text"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              placeholder="Campus host full name"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
            {errors.hostName && (
              <p className="text-xs text-[#F87171] mt-1">{errors.hostName}</p>
            )}
          </div>

          <div>
            <label htmlFor="self-dept" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Host Department <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="self-dept"
              type="text"
              value={hostDepartment}
              onChange={(e) => setHostDepartment(e.target.value)}
              placeholder="Department or office"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
            {errors.hostDepartment && (
              <p className="text-xs text-[#F87171] mt-1">{errors.hostDepartment}</p>
            )}
          </div>

          <div>
            <label htmlFor="self-host-email" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Host Email (optional)
            </label>
            <input
              id="self-host-email"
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
                <label htmlFor="self-bldg" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                  Destination Building <span className="text-[#F87171]">*</span>
                </label>
                <select
                  id="self-bldg"
                  value={buildingId}
                  onChange={(e) => setBuildingId(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-white border border-white/15 rounded-lg bg-[#111218]"
                >
                  {activeBuildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} · {b.name}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label htmlFor="self-custom-bldg" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                  Destination Building <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id="self-custom-bldg"
                  type="text"
                  value={customBuildingName}
                  onChange={(e) => setCustomBuildingName(e.target.value)}
                  placeholder="Building or facility name"
                  className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
                />
              </>
            )}
            {errors.buildingId && (
              <p className="text-xs text-[#F87171] mt-1">{errors.buildingId}</p>
            )}
          </div>

          <div>
            <label htmlFor="self-room" className="block text-xs font-medium text-[#D4D4D8] mb-1">
              Room or Area
            </label>
            <input
              id="self-room"
              type="text"
              value={roomOrArea}
              onChange={(e) => setRoomOrArea(e.target.value)}
              placeholder="Room number or lobby"
              className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5 md:col-span-2">
            <div>
              <label htmlFor="self-date" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Visit Date <span className="text-[#F87171]">*</span>
              </label>
              <input
                id="self-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-white bg-[#111218] border border-white/15 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="self-time" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Arrival Time
              </label>
              <input
                id="self-time"
                type="time"
                value={scheduledStartTime}
                onChange={(e) => setScheduledStartTime(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-white bg-[#111218] border border-white/15 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="self-dur" className="block text-xs font-medium text-[#D4D4D8] mb-1">
                Duration
              </label>
              <select
                id="self-dur"
                value={expectedDurationHours}
                onChange={(e) => setExpectedDurationHours(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-white border border-white/15 rounded-lg bg-[#111218]"
              >
                <option value="1">1 hour</option>
                <option value="2">2 hours</option>
                <option value="4">4 hours</option>
                <option value="8">8 hours</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="self-notes" className="block text-xs font-medium text-[#D4D4D8] mb-1">
            Visit Details or Notes
          </label>
          <textarea
            id="self-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Purpose details or parking information..."
            className="w-full px-3 py-2 text-sm text-white bg-[#111218] border border-white/15 rounded-lg placeholder:text-[#71717A]"
          />
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/portal')}
            className="px-4 py-2 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{submitting ? 'Submitting...' : 'Submit Visit Request'}</span>
          </button>
        </div>
      </form>
    </section>
  );

  return (
    <div className="min-h-screen framer-canvas flex flex-col text-[#F4F4F5]">
      <header className="no-print h-14 bg-[#070709]/80 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#0099FF] text-white flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(0,153,255,0.45)]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-semibold text-sm text-white tracking-tight truncate">
            CampusGate Portal
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:block text-right text-xs">
            <div className="font-medium text-white">{session.name}</div>
            <div className="text-[#71717A]">{session.email} · Google Verified</div>
          </div>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E4E4E7] bg-[#111218] border border-white/15 rounded-lg hover:bg-white/[0.08] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="no-print flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-[#111218] rounded-lg border border-white/[0.08]">
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                !isRequestTab
                  ? 'bg-[#0099FF]/20 text-white border border-[#0099FF]/35'
                  : 'text-[#71717A] border border-transparent hover:text-white'
              }`}
            >
              My Visits &amp; Passes ({myVisits.length})
            </button>
            <button
              type="button"
              onClick={() => navigate('/portal/request')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                isRequestTab
                  ? 'bg-[#0099FF]/20 text-white border border-[#0099FF]/35'
                  : 'text-[#71717A] border border-transparent hover:text-white'
              }`}
            >
              Register a Visit
            </button>
          </div>

          {!isRequestTab && (
            <button
              type="button"
              onClick={() => navigate('/portal/request')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0099FF] rounded-lg hover:bg-[#0088EE] shadow-[0_0_20px_rgba(0,153,255,0.28)] transition-all whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Visit Request</span>
            </button>
          )}
        </div>

        <motion.div
          key={isRequestTab ? 'request' : 'my_visits'}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          <Routes>
            <Route path="/portal/request" element={requestFormSection} />
            <Route path="*" element={myVisitsSection} />
          </Routes>
        </motion.div>
      </main>
    </div>
  );
}
