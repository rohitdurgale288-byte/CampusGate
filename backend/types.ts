export type VisitStatus =
  | 'checked_in'
  | 'expected'
  | 'pending_approval'
  | 'checked_out'
  | 'declined';

export type VisitPurpose =
  | 'Academic Guest'
  | 'Vendor & Contractor'
  | 'Prospective Student'
  | 'Facilities Maintenance'
  | 'Administrative Meeting'
  | 'Campus Event';

export type IdDocumentType =
  | 'Driver License'
  | 'Passport'
  | 'State ID'
  | 'Institutional ID';

export type StaffRole =
  | 'Front Desk Reception'
  | 'Campus Security'
  | 'Facilities Manager'
  | 'System Administrator';

export type BuildingAccessTier =
  | 'Public Reception'
  | 'Escort Required'
  | 'Restricted Laboratory';

export interface VisitorRecord {
  id: string;
  passCode: string;
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  idType: IdDocumentType;
  idLast4: string;
  purpose: VisitPurpose;
  hostName: string;
  hostDepartment: string;
  hostEmail: string;
  buildingId: string;
  buildingNameFallback?: string;
  roomOrArea: string;
  gateName: string;
  scheduledDate: string;
  scheduledStartTime: string;
  expectedDurationHours: number;
  escortRequired: boolean;
  vehiclePlate: string;
  notes: string;
  status: VisitStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
  createdAt: string;
  updatedAt: string;
  approvalNotes: string;
  submittedByEmail?: string;
}

export interface CampusBuilding {
  id: string;
  code: string;
  name: string;
  gateName: string;
  accessTier: BuildingAccessTier;
  active: boolean;
}

export interface WatchlistEntry {
  id: string;
  fullName: string;
  organization: string;
  reason: string;
  addedAt: string;
  addedBy: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action:
    | 'Check In'
    | 'Check Out'
    | 'Pre-Registered'
    | 'Approved'
    | 'Declined'
    | 'Watchlist Flag'
    | 'Policy Updated';
  visitorId?: string;
  visitorName: string;
  details: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  gateAssignment: string;
  passwordSalt: string | null;
  passwordHash: string | null;
  googleEnabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PublicAdminSummary {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  gateAssignment: string;
  googleEnabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthSession {
  type: 'admin' | 'visitor';
  name: string;
  email: string;
  authProvider: 'google' | 'credentials' | 'visitor_form';
  role: StaffRole | 'Registered Visitor';
  gateAssignment: string;
  adminId?: string;
}

export interface PersistedCampusData {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  watchlist: WatchlistEntry[];
  auditLog: AuditEvent[];
  admins: AdminAccount[];
  adminInviteCode: string;
}
