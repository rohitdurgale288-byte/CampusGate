import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { FileBadge2, Loader2, LogOut, Plus, ShieldCheck } from 'lucide-react';
import type {
  AuthSession,
  CampusBuilding,
  IdDocumentType,
  VisitorRecord,
  VisitPurpose,
} from '../types/visitor';
import { getTodayDateString } from '../utils/dateHelpers';
import { formatDateShort, StatusIndicator } from './StatusIndicator';

interface VisitorSelfServicePortalProps {
  session: AuthSession;
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  onSubmitVisitRequest: (
    payload: Omit<
      VisitorRecord,
      'id' | 'passCode' | 'status' | 'checkInAt' | 'checkOutAt' | 'createdAt' | 'updatedAt' | 'approvalNotes'
    >,
    customBuildingName?: string
  ) => Promise<void>;
  onOpenPass: (visitor: VisitorRecord) => void;
  onSignOut: () => Promise<void>;
}

const PURPOSES: VisitPurpose[] = [
  'Academic Guest',
  'Vendor & Contractor',
  'Prospective Student',
  'Facilities Maintenance',
  'Administrative Meeting',
  'Campus Event',
];

const ID_TYPES: IdDocumentType[] = [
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
}: VisitorSelfServicePortalProps) {
  const [activeTab, setActiveTab] = useState<'my_visits' | 'request'>('my_visits');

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
  const [idType, setIdType] = useState<IdDocumentType>('Driver License');
  const [idLast4, setIdLast4] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [purpose, setPurpose] = useState<VisitPurpose>('Academic Guest');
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const selectedBuilding = useMemo(
    () => activeBuildings.find((b) => b.id === buildingId),
    [activeBuildings, buildingId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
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
      setActiveTab('my_visits');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      <header className="no-print h-14 bg-white border-b border-[#E2E6EC] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded bg-[#13294B] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-semibold text-sm text-[#111827] tracking-tight truncate">
            Campus Visitor Portal
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:block text-right text-xs">
            <div className="font-medium text-[#111827]">{session.name}</div>
            <div className="text-[#6B7280]">
              {session.email}
              {session.authProvider === 'google' ? ' · Google Verified' : ''}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="no-print flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-0.5 bg-[#E2E6EC]/60 rounded-md border border-[#E2E6EC]">
            <button
              type="button"
              onClick={() => setActiveTab('my_visits')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                activeTab === 'my_visits'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              My Visits & Passes ({myVisits.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('request')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                activeTab === 'request'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              Register a Visit
            </button>
          </div>

          {activeTab === 'my_visits' && (
            <button
              type="button"
              onClick={() => setActiveTab('request')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Visit Request</span>
            </button>
          )}
        </div>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeTab === 'my_visits' ? (
            <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E6EC]">
                <h1 className="text-sm font-semibold text-[#111827]">
                  Submitted Campus Visits
                </h1>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Track approval status and download your QR-verified PDF pass once cleared.
                </p>
              </div>

              {myVisits.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm font-medium text-[#111827]">No visits registered under {session.email}</p>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Submit a campus visit request to receive host clearance and a printable PDF pass.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('request')}
                    className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors"
                  >
                    Register First Visit
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#E2E6EC]">
                  {myVisits.map((v) => {
                    const bldg = buildings.find((b) => b.id === v.buildingId);
                    const passReady = v.status === 'expected' || v.status === 'checked_in';
                    return (
                      <div
                        key={v.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                            <span className="font-mono tabular-nums font-medium text-[#111827]">
                              {v.passCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{v.purpose}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatDateShort(v.scheduledDate)} at {v.scheduledStartTime}
                            </span>
                          </div>
                          <div className="text-sm font-medium text-[#111827]">
                            {bldg ? `${bldg.code} · ${bldg.name}` : v.buildingNameFallback || v.buildingId}
                            {v.roomOrArea ? ` — ${v.roomOrArea}` : ''}
                          </div>
                          <div className="text-xs text-[#4B5563]">
                            Host: {v.hostName} ({v.hostDepartment}) · Gate: {v.gateName}
                          </div>
                          {v.approvalNotes && (
                            <p className="text-xs text-[#6B7280]">{v.approvalNotes}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <StatusIndicator status={v.status} />
                          {passReady ? (
                            <button
                              type="button"
                              onClick={() => onOpenPass(v)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors whitespace-nowrap"
                            >
                              <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>View PDF Pass</span>
                            </button>
                          ) : (
                            <span className="text-xs text-[#6B7280] whitespace-nowrap">
                              {v.status === 'pending_approval'
                                ? 'Pass unlocks upon approval'
                                : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2E6EC]">
                <h1 className="text-base font-semibold text-[#111827]">
                  Campus Visit Registration
                </h1>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Your visit request will be routed for host & security approval.
                </p>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-6" noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="self-name" className="block text-xs font-medium text-[#374151] mb-1">
                      Full Name <span className="text-[#B91C1C]">*</span>
                    </label>
                    <input
                      id="self-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      readOnly={session.authProvider === 'google'}
                      className={`w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md ${
                        session.authProvider === 'google' ? 'bg-[#F8FAFC] text-[#4B5563]' : 'bg-white'
                      }`}
                    />
                    {errors.fullName && (
                      <p className="text-xs text-[#B91C1C] mt-1">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="self-email" className="block text-xs font-medium text-[#374151] mb-1">
                      Verified Email
                    </label>
                    <input
                      id="self-email"
                      type="email"
                      value={session.email}
                      readOnly
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-[#F8FAFC] text-[#4B5563]"
                    />
                  </div>

                  <div>
                    <label htmlFor="self-org" className="block text-xs font-medium text-[#374151] mb-1">
                      Organization or Affiliation
                    </label>
                    <input
                      id="self-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Company or institution"
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                    />
                  </div>

                  <div>
                    <label htmlFor="self-phone" className="block text-xs font-medium text-[#374151] mb-1">
                      Mobile Phone
                    </label>
                    <input
                      id="self-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(000) 000-0000"
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="self-id-type" className="block text-xs font-medium text-[#374151] mb-1">
                        Photo ID Type
                      </label>
                      <select
                        id="self-id-type"
                        value={idType}
                        onChange={(e) => setIdType(e.target.value as IdDocumentType)}
                        className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white"
                      >
                        {ID_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="self-id-last4" className="block text-xs font-medium text-[#374151] mb-1">
                        ID Last 4 Digits
                      </label>
                      <input
                        id="self-id-last4"
                        type="text"
                        maxLength={4}
                        value={idLast4}
                        onChange={(e) => setIdLast4(e.target.value)}
                        placeholder="0000"
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D1D5DB] rounded-md"
                      />
                      {errors.idLast4 && (
                        <p className="text-xs text-[#B91C1C] mt-1">{errors.idLast4}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="self-plate" className="block text-xs font-medium text-[#374151] mb-1">
                      Vehicle License Plate (optional)
                    </label>
                    <input
                      id="self-plate"
                      type="text"
                      value={vehiclePlate}
                      onChange={(e) => setVehiclePlate(e.target.value)}
                      placeholder="License plate"
                      className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#D1D5DB] rounded-md"
                    />
                  </div>
                </div>

                <hr className="border-[#E2E6EC]" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="self-purpose" className="block text-xs font-medium text-[#374151] mb-1">
                      Visit Purpose
                    </label>
                    <select
                      id="self-purpose"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value as VisitPurpose)}
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white"
                    >
                      {PURPOSES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="self-host" className="block text-xs font-medium text-[#374151] mb-1">
                      Host Name <span className="text-[#B91C1C]">*</span>
                    </label>
                    <input
                      id="self-host"
                      type="text"
                      value={hostName}
                      onChange={(e) => setHostName(e.target.value)}
                      placeholder="Campus host full name"
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                    />
                    {errors.hostName && (
                      <p className="text-xs text-[#B91C1C] mt-1">{errors.hostName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="self-dept" className="block text-xs font-medium text-[#374151] mb-1">
                      Host Department <span className="text-[#B91C1C]">*</span>
                    </label>
                    <input
                      id="self-dept"
                      type="text"
                      value={hostDepartment}
                      onChange={(e) => setHostDepartment(e.target.value)}
                      placeholder="Department or office"
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                    />
                    {errors.hostDepartment && (
                      <p className="text-xs text-[#B91C1C] mt-1">{errors.hostDepartment}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="self-host-email" className="block text-xs font-medium text-[#374151] mb-1">
                      Host Email (optional)
                    </label>
                    <input
                      id="self-host-email"
                      type="email"
                      value={hostEmail}
                      onChange={(e) => setHostEmail(e.target.value)}
                      placeholder="host@institution.edu"
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                    />
                  </div>

                  <div>
                    {activeBuildings.length > 0 ? (
                      <>
                        <label htmlFor="self-bldg" className="block text-xs font-medium text-[#374151] mb-1">
                          Destination Building <span className="text-[#B91C1C]">*</span>
                        </label>
                        <select
                          id="self-bldg"
                          value={buildingId}
                          onChange={(e) => setBuildingId(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white"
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
                        <label htmlFor="self-custom-bldg" className="block text-xs font-medium text-[#374151] mb-1">
                          Destination Building <span className="text-[#B91C1C]">*</span>
                        </label>
                        <input
                          id="self-custom-bldg"
                          type="text"
                          value={customBuildingName}
                          onChange={(e) => setCustomBuildingName(e.target.value)}
                          placeholder="Building or facility name"
                          className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                        />
                      </>
                    )}
                    {errors.buildingId && (
                      <p className="text-xs text-[#B91C1C] mt-1">{errors.buildingId}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="self-room" className="block text-xs font-medium text-[#374151] mb-1">
                      Room or Area
                    </label>
                    <input
                      id="self-room"
                      type="text"
                      value={roomOrArea}
                      onChange={(e) => setRoomOrArea(e.target.value)}
                      placeholder="Room number or lobby"
                      className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 md:col-span-2">
                    <div>
                      <label htmlFor="self-date" className="block text-xs font-medium text-[#374151] mb-1">
                        Visit Date <span className="text-[#B91C1C]">*</span>
                      </label>
                      <input
                        id="self-date"
                        type="date"
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#D1D5DB] rounded-md"
                      />
                    </div>
                    <div>
                      <label htmlFor="self-time" className="block text-xs font-medium text-[#374151] mb-1">
                        Arrival Time
                      </label>
                      <input
                        id="self-time"
                        type="time"
                        value={scheduledStartTime}
                        onChange={(e) => setScheduledStartTime(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#D1D5DB] rounded-md"
                      />
                    </div>
                    <div>
                      <label htmlFor="self-dur" className="block text-xs font-medium text-[#374151] mb-1">
                        Duration
                      </label>
                      <select
                        id="self-dur"
                        value={expectedDurationHours}
                        onChange={(e) => setExpectedDurationHours(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#D1D5DB] rounded-md bg-white"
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
                  <label htmlFor="self-notes" className="block text-xs font-medium text-[#374151] mb-1">
                    Visit Details or Notes
                  </label>
                  <textarea
                    id="self-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Purpose details or parking information..."
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md"
                  />
                </div>

                <div className="pt-4 border-t border-[#E2E6EC] flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('my_visits')}
                    className="px-4 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>{submitting ? 'Submitting...' : 'Submit Visit Request'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}
        </motion.div>
      </main>
    </div>
  );
}
