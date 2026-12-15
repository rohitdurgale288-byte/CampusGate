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
  | 'Security Desk'
  | 'Department Host'
  | 'Campus Administrator';

export interface CampusBuilding {
  id: string;
  code: string;
  name: string;
  gateName: string;
  accessTier: 'Public Reception' | 'Escort Required' | 'Restricted Lab';
  active: boolean;
}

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
  scheduledDate: string; // YYYY-MM-DD
  scheduledStartTime: string; // HH:mm
  expectedDurationHours: number;
  status: VisitStatus;
  checkInAt: string | null; // ISO string
  checkOutAt: string | null; // ISO string
  escortRequired: boolean;
  vehiclePlate: string;
  notes: string;
  approvalNotes: string;
  submittedByEmail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WatchlistEntry {
  id: string;
  fullName: string;
  organization: string;
  reason: string;
  addedBy: string;
  addedAt: string;
}

export interface AuditEvent {
  id: string;
  visitorId: string;
  visitorName: string;
  passCode: string;
  action: 'Registered' | 'Approved' | 'Declined' | 'Checked In' | 'Checked Out' | 'Pass Issued';
  actorName: string;
  timestamp: string;
  detail: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  gateAssignment: string;
  passwordHash: string;
  passwordSalt: string;
  allowGoogleSignIn: boolean;
  createdAt: string;
}

export interface AuthSession {
  type: 'admin' | 'visitor';
  name: string;
  email: string;
  authProvider: 'google' | 'credentials' | 'visitor_form';
  role?: StaffRole;
  gateAssignment?: string;
  adminId?: string;
}

export interface StaffOperator {
  name: string;
  email: string;
  role: StaffRole;
  gateAssignment: string;
  authSource: 'session' | 'google';
}

export interface CampusStoreState {
  visitors: VisitorRecord[];
  buildings: CampusBuilding[];
  watchlist: WatchlistEntry[];
  auditLog: AuditEvent[];
  admins: AdminAccount[];
  adminInviteCode: string;
  session: AuthSession | null;
}
