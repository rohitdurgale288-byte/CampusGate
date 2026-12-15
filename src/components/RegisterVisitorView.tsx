import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileBadge2 } from 'lucide-react';
import { getTodayDateString } from '../data/seedData';
import {
  CampusBuilding,
  IdDocumentType,
  VisitorRecord,
  VisitPurpose,
  WatchlistEntry,
} from '../types/visitor';

interface RegisterVisitorViewProps {
  buildings: CampusBuilding[];
  watchlist: WatchlistEntry[];
  onCreateVisitor: (
    payload: Omit<
      VisitorRecord,
      'id' | 'passCode' | 'status' | 'checkInAt' | 'checkOutAt' | 'createdAt' | 'updatedAt' | 'approvalNotes'
    >,
    mode: 'check_in_now' | 'pre_register' | 'request_approval',
    customBuildingName?: string
  ) => void;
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

export function RegisterVisitorView({
  buildings,
  watchlist,
  onCreateVisitor,
}: RegisterVisitorViewProps) {
  const activeBuildings = useMemo(() => buildings.filter((b) => b.active), [buildings]);
  const defaultBuilding = activeBuildings[0];

  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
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
  const [gateName, setGateName] = useState(defaultBuilding?.gateName ?? 'Main Entrance');
  const [scheduledDate, setScheduledDate] = useState(getTodayDateString());
  const [scheduledStartTime, setScheduledStartTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [expectedDurationHours, setExpectedDurationHours] = useState('2');
  const [escortRequired, setEscortRequired] = useState(
    defaultBuilding ? defaultBuilding.accessTier !== 'Public Reception' : false
  );
  const [notes, setNotes] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [overrideWatchlist, setOverrideWatchlist] = useState(false);

  const selectedBuilding = useMemo(
    () => activeBuildings.find((b) => b.id === buildingId),
    [activeBuildings, buildingId]
  );

  const watchlistMatch = useMemo(() => {
    const nameLower = fullName.trim().toLowerCase();
    const orgLower = organization.trim().toLowerCase();
    if (nameLower.length < 3 && orgLower.length < 3) return undefined;
    return watchlist.find(
      (entry) =>
        (nameLower.length >= 3 && entry.fullName.toLowerCase().includes(nameLower)) ||
        (nameLower.length >= 3 && nameLower.includes(entry.fullName.toLowerCase())) ||
        (orgLower.length >= 4 && entry.organization.toLowerCase() === orgLower)
    );
  }, [fullName, organization, watchlist]);

  const handleBuildingChange = (newId: string) => {
    setBuildingId(newId);
    const bldg = activeBuildings.find((b) => b.id === newId);
    if (bldg) {
      setGateName(bldg.gateName);
      setEscortRequired(bldg.accessTier !== 'Public Reception');
    }
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = 'Visitor full name is required.';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid visitor email address.';
    }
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
    if (!scheduledStartTime) nextErrors.scheduledStartTime = 'Select an arrival time.';

    if (watchlistMatch && !overrideWatchlist) {
      nextErrors.watchlist =
        'Confirm supervisor clearance before registering a watchlisted visitor.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (mode: 'check_in_now' | 'pre_register' | 'request_approval') => {
    if (!validate()) return;

    onCreateVisitor(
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
        gateName: gateName.trim() || 'Main Entrance',
        scheduledDate,
        scheduledStartTime,
        expectedDurationHours: Number(expectedDurationHours) || 2,
        escortRequired,
        vehiclePlate: vehiclePlate.trim().toUpperCase(),
        notes: notes.trim(),
      },
      mode,
      activeBuildings.length === 0 ? customBuildingName.trim() : undefined
    );
  };

  return (
    <div className="max-w-4xl bg-white border border-[#E2E6EC] rounded-lg">
      <div className="px-6 py-4 border-b border-[#E2E6EC]">
        <h2 className="text-base font-semibold text-[#111827]">
          Register or Check In Visitor
        </h2>
        <p className="text-xs text-[#6B7280] mt-0.5">
          Verify identification, assign a campus host, and issue a QR-verified PDF visitor pass.
        </p>
      </div>

      <form
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          handleSubmit('check_in_now');
        }}
        className="p-6 space-y-7"
        noValidate
      >
        {watchlistMatch && (
          <div className="p-4 border border-[#FCA5A5] bg-[#FEF2F2] rounded-md space-y-2.5">
            <div className="flex items-start gap-2.5 text-xs text-[#991B1B]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Screening Match: {watchlistMatch.fullName} ({watchlistMatch.organization})
                </p>
                <p className="mt-0.5">{watchlistMatch.reason}</p>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#7F1D1D] cursor-pointer">
              <input
                type="checkbox"
                checked={overrideWatchlist}
                onChange={(e) => setOverrideWatchlist(e.target.checked)}
                className="rounded border-[#FCA5A5] text-[#B91C1C] focus:ring-[#B91C1C]"
              />
              <span>Supervisor clearance verified for this visit</span>
            </label>
            {errors.watchlist && (
              <p className="text-xs text-[#B91C1C] font-medium">{errors.watchlist}</p>
            )}
          </div>
        )}

        {/* Section 1: Visitor Identity */}
        <section className="space-y-4">
          <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
            1. Visitor Identity & Identification
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vis-name" className="block text-xs font-medium text-[#374151] mb-1">
                Full Name <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="vis-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full legal name"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
              {errors.fullName && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="vis-org" className="block text-xs font-medium text-[#374151] mb-1">
                Organization or Affiliation
              </label>
              <input
                id="vis-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Company or institution"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
            </div>

            <div>
              <label htmlFor="vis-email" className="block text-xs font-medium text-[#374151] mb-1">
                Email Address
              </label>
              <input
                id="vis-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
              {errors.email && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="vis-phone" className="block text-xs font-medium text-[#374151] mb-1">
                Mobile Phone
              </label>
              <input
                id="vis-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(000) 000-0000"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="vis-id-type" className="block text-xs font-medium text-[#374151] mb-1">
                  Photo ID Type
                </label>
                <select
                  id="vis-id-type"
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as IdDocumentType)}
                  className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                >
                  {ID_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="vis-id-last4" className="block text-xs font-medium text-[#374151] mb-1">
                  ID Last 4 Digits
                </label>
                <input
                  id="vis-id-last4"
                  type="text"
                  maxLength={4}
                  value={idLast4}
                  onChange={(e) => setIdLast4(e.target.value)}
                  placeholder="0000"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                />
                {errors.idLast4 && (
                  <p className="text-xs text-[#B91C1C] mt-1">{errors.idLast4}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="vis-plate" className="block text-xs font-medium text-[#374151] mb-1">
                Vehicle License Plate (optional)
              </label>
              <input
                id="vis-plate"
                type="text"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                placeholder="License plate"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
            </div>
          </div>
        </section>

        <hr className="border-[#E2E6EC]" />

        {/* Section 2: Host & Purpose */}
        <section className="space-y-4">
          <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
            2. Visit Classification & Campus Host
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vis-purpose" className="block text-xs font-medium text-[#374151] mb-1">
                Visit Purpose
              </label>
              <select
                id="vis-purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as VisitPurpose)}
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
              >
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="vis-host-name" className="block text-xs font-medium text-[#374151] mb-1">
                Host Name <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="vis-host-name"
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Host full name"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
              {errors.hostName && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.hostName}</p>
              )}
            </div>

            <div>
              <label htmlFor="vis-host-dept" className="block text-xs font-medium text-[#374151] mb-1">
                Host Department <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="vis-host-dept"
                type="text"
                value={hostDepartment}
                onChange={(e) => setHostDepartment(e.target.value)}
                placeholder="Department or office"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
              {errors.hostDepartment && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.hostDepartment}</p>
              )}
            </div>

            <div>
              <label htmlFor="vis-host-email" className="block text-xs font-medium text-[#374151] mb-1">
                Host Campus Email
              </label>
              <input
                id="vis-host-email"
                type="email"
                value={hostEmail}
                onChange={(e) => setHostEmail(e.target.value)}
                placeholder="host@institution.edu"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
            </div>
          </div>
        </section>

        <hr className="border-[#E2E6EC]" />

        {/* Section 3: Destination & Schedule */}
        <section className="space-y-4">
          <h3 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
            3. Building Access & Schedule
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              {activeBuildings.length > 0 ? (
                <>
                  <label htmlFor="vis-building" className="block text-xs font-medium text-[#374151] mb-1">
                    Destination Building <span className="text-[#B91C1C]">*</span>
                  </label>
                  <select
                    id="vis-building"
                    value={buildingId}
                    onChange={(e) => handleBuildingChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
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
                  <label htmlFor="vis-custom-building" className="block text-xs font-medium text-[#374151] mb-1">
                    Destination Building <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="vis-custom-building"
                    type="text"
                    value={customBuildingName}
                    onChange={(e) => setCustomBuildingName(e.target.value)}
                    placeholder="Enter building name (saved to Facilities)"
                    className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
                  />
                </>
              )}
              {errors.buildingId && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.buildingId}</p>
              )}
            </div>

            <div>
              <label htmlFor="vis-room" className="block text-xs font-medium text-[#374151] mb-1">
                Room or Destination Area
              </label>
              <input
                id="vis-room"
                type="text"
                value={roomOrArea}
                onChange={(e) => setRoomOrArea(e.target.value)}
                placeholder="Room number or reception desk"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
            </div>

            <div>
              <label htmlFor="vis-gate" className="block text-xs font-medium text-[#374151] mb-1">
                Assigned Entry Checkpoint
              </label>
              <input
                id="vis-gate"
                type="text"
                value={gateName}
                onChange={(e) => setGateName(e.target.value)}
                placeholder="Entry gate or desk"
                className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="vis-date" className="block text-xs font-medium text-[#374151] mb-1">
                  Date <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="vis-date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                />
              </div>

              <div>
                <label htmlFor="vis-time" className="block text-xs font-medium text-[#374151] mb-1">
                  Time <span className="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="vis-time"
                  type="time"
                  value={scheduledStartTime}
                  onChange={(e) => setScheduledStartTime(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                />
              </div>

              <div>
                <label htmlFor="vis-duration" className="block text-xs font-medium text-[#374151] mb-1">
                  Hours
                </label>
                <select
                  id="vis-duration"
                  value={expectedDurationHours}
                  onChange={(e) => setExpectedDurationHours(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono tabular-nums border border-[#D1D5DB] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#13294B]/20"
                >
                  <option value="1">1h</option>
                  <option value="2">2h</option>
                  <option value="4">4h</option>
                  <option value="8">8h</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-[#111827] cursor-pointer">
              <input
                type="checkbox"
                checked={escortRequired}
                onChange={(e) => setEscortRequired(e.target.checked)}
                className="rounded border-[#D1D5DB] text-[#13294B] focus:ring-[#13294B]"
              />
              <span>
                Require campus host escort
                {selectedBuilding && selectedBuilding.accessTier !== 'Public Reception'
                  ? ` (${selectedBuilding.accessTier} policy)`
                  : ''}
              </span>
            </label>
          </div>

          <div>
            <label htmlFor="vis-notes" className="block text-xs font-medium text-[#374151] mb-1">
              Access Instructions or Notes
            </label>
            <textarea
              id="vis-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Parking validation, equipment check, or special entry notes..."
              className="w-full px-3 py-2 text-sm border border-[#D1D5DB] rounded-md focus:outline-none focus:ring-2 focus:ring-[#13294B]/20 focus:border-[#13294B]"
            />
          </div>
        </section>

        {/* Actions */}
        <div className="pt-4 border-t border-[#E2E6EC] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => handleSubmit('request_approval')}
            className="px-4 py-2 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors whitespace-nowrap shrink-0"
          >
            Submit for Host Approval
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('pre_register')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F9FAFB] transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pre-Register Visit</span>
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#13294B] rounded-md hover:bg-[#1B3A6B] transition-colors whitespace-nowrap shrink-0"
          >
            <FileBadge2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Check In & Issue Pass</span>
          </button>
        </div>
      </form>
    </div>
  );
}
