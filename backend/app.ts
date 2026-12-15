import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  createEmptyStore,
  generateInviteCode,
  generatePassCode,
  hashPassword,
  loadStore,
  saveStore,
  signSessionToken,
  toPublicAdminSummary,
  verifyPassword,
  verifySessionToken,
} from './store.ts';
import type {
  AdminAccount,
  AuditEvent,
  AuthSession,
  BuildingAccessTier,
  CampusBuilding,
  IdDocumentType,
  StaffRole,
  VisitorRecord,
  VisitPurpose,
} from './types.ts';

const COOKIE_NAME = 'cvms_session';

interface AuthenticatedRequest extends Request {
  session?: AuthSession | null;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function setSessionCookie(req: Request, res: Response, session: AuthSession): void {
  const token = signSessionToken(session);
  const isHttps =
    req.secure || req.headers['x-forwarded-proto']?.toString().includes('https');
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7,
    sameSite: isHttps ? 'none' : 'lax',
    secure: Boolean(isHttps),
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto']?.toString().includes('https');
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    path: '/',
    sameSite: isHttps ? 'none' : 'lax',
    secure: Boolean(isHttps),
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const VALID_ROLES: StaffRole[] = [
  'Front Desk Reception',
  'Campus Security',
  'Facilities Manager',
  'System Administrator',
];

const VALID_PURPOSES: VisitPurpose[] = [
  'Academic Guest',
  'Vendor & Contractor',
  'Prospective Student',
  'Facilities Maintenance',
  'Administrative Meeting',
  'Campus Event',
];

const VALID_ID_TYPES: IdDocumentType[] = [
  'Driver License',
  'Passport',
  'State ID',
  'Institutional ID',
];

const VALID_TIERS: BuildingAccessTier[] = [
  'Public Reception',
  'Escort Required',
  'Restricted Laboratory',
];

interface GoogleTokenInfoResponse {
  aud?: string;
  azp?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  sub?: string;
}

interface GoogleUserInfoResponse {
  email?: string;
  email_verified?: boolean;
  name?: string;
  sub?: string;
}

function getConfiguredGoogleClientId(): string {
  return (
    process.env.VITE_GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_CLIENT_ID ||
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    ''
  ).trim();
}

async function verifyGoogleCredential(credential: string): Promise<{
  email: string;
  name: string;
}> {
  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error('Invalid or expired Google Sign-In credential.');
  }
  const info = (await resp.json()) as GoogleTokenInfoResponse;

  const expectedClientId = getConfiguredGoogleClientId();
  if (expectedClientId && info.aud !== expectedClientId) {
    throw new Error('Google credential audience mismatch.');
  }
  const isVerified = info.email_verified === 'true' || info.email_verified === true;
  if (!info.email || !isVerified) {
    throw new Error('Google account email must be verified.');
  }

  return {
    email: info.email.toLowerCase(),
    name: (info.name && info.name.trim()) || info.email.split('@')[0],
  };
}

async function verifyGoogleAccessToken(accessToken: string): Promise<{
  email: string;
  name: string;
}> {
  const expectedClientId = getConfiguredGoogleClientId();
  if (expectedClientId) {
    const tokenResp = await fetch(
      `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
    );
    if (!tokenResp.ok) {
      throw new Error('Invalid or expired Google access token.');
    }
    const tokenInfo = (await tokenResp.json()) as GoogleTokenInfoResponse;
    const tokenAudience = tokenInfo.aud || tokenInfo.azp;
    if (tokenAudience && tokenAudience !== expectedClientId) {
      throw new Error('Google OAuth client mismatch.');
    }
  }

  const profileResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!profileResp.ok) {
    throw new Error('Unable to retrieve verified Google profile.');
  }
  const profile = (await profileResp.json()) as GoogleUserInfoResponse;
  if (!profile.email || profile.email_verified === false) {
    throw new Error('Google account email must be verified.');
  }

  return {
    email: profile.email.toLowerCase(),
    name: (profile.name && profile.name.trim()) || profile.email.split('@')[0],
  };
}

export function createBackendApp(): express.Router {
  const router = express.Router();

  router.use((req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const cookies = parseCookies(req.headers.cookie);
    req.session = verifySessionToken(cookies[COOKIE_NAME]);
    next();
  });

  const requireAuthenticated = (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    next();
  };

  const requireAdmin = (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.session || req.session.type !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  };

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'campus-visitor-api' });
  });

  router.get('/bootstrap', (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const session = req.session ?? null;
    const googleClientId = getConfiguredGoogleClientId();

    if (!session) {
      res.json({
        session: null,
        hasAdmins: store.admins.length > 0,
        googleClientId,
        visitors: [],
        buildings: [],
        watchlist: [],
        auditLog: [],
        admins: [],
        adminInviteCode: '',
      });
      return;
    }

    if (session.type === 'visitor') {
      const emailLower = session.email.toLowerCase();
      const scopedVisitors = store.visitors.filter(
        (v) =>
          v.submittedByEmail?.toLowerCase() === emailLower ||
          v.email.toLowerCase() === emailLower
      );
      res.json({
        session,
        hasAdmins: store.admins.length > 0,
        googleClientId,
        visitors: scopedVisitors,
        buildings: store.buildings.filter((b) => b.active),
        watchlist: [],
        auditLog: [],
        admins: [],
        adminInviteCode: '',
      });
      return;
    }

    res.json({
      session,
      hasAdmins: store.admins.length > 0,
      googleClientId,
      visitors: store.visitors,
      buildings: store.buildings,
      watchlist: store.watchlist,
      auditLog: store.auditLog,
      admins: store.admins.map(toPublicAdminSummary),
      adminInviteCode: store.adminInviteCode,
    });
  });

  // Normal visitor registration / sign-in via form
  router.post('/auth/visitor', (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }

    const session: AuthSession = {
      type: 'visitor',
      name,
      email,
      authProvider: 'visitor_form',
      role: 'Registered Visitor',
      gateAssignment: 'Self-Service Portal',
    };

    setSessionCookie(req, res, session);
    res.json({ session });
  });

  // Direct Google OAuth credential verification for Visitors and Admins
  router.post('/auth/google', async (req: Request, res: Response) => {
    try {
      const credential = String(req.body?.credential ?? '').trim();
      const accessToken = String(req.body?.accessToken ?? '').trim();
      const mode = req.body?.mode === 'admin' ? 'admin' : 'visitor';
      const inviteCode = String(req.body?.inviteCode ?? '').trim().toUpperCase();
      const requestedRole = VALID_ROLES.includes(req.body?.role)
        ? (req.body.role as StaffRole)
        : 'System Administrator';
      const requestedGate =
        String(req.body?.gateAssignment ?? '').trim() || 'Main Campus Gate';

      if (!credential && !accessToken) {
        res.status(400).json({ error: 'Missing Google credential or access token.' });
        return;
      }

      const googleUser = credential
        ? await verifyGoogleCredential(credential)
        : await verifyGoogleAccessToken(accessToken);
      const store = loadStore();

      if (mode === 'visitor') {
        const session: AuthSession = {
          type: 'visitor',
          name: googleUser.name,
          email: googleUser.email,
          authProvider: 'google',
          role: 'Registered Visitor',
          gateAssignment: 'Self-Service Portal',
        };
        setSessionCookie(req, res, session);
        res.json({ session });
        return;
      }

      // Admin Google Sign-In
      const existingAdmin = store.admins.find(
        (a) => a.email.toLowerCase() === googleUser.email
      );

      if (existingAdmin) {
        if (!existingAdmin.googleEnabled) {
          res.status(403).json({
            error:
              'Google sign-in is disabled for this admin account. Contact your System Administrator.',
          });
          return;
        }
        existingAdmin.lastLoginAt = new Date().toISOString();
        saveStore(store);

        const session: AuthSession = {
          type: 'admin',
          adminId: existingAdmin.id,
          name: existingAdmin.name,
          email: existingAdmin.email,
          authProvider: 'google',
          role: existingAdmin.role,
          gateAssignment: existingAdmin.gateAssignment,
        };
        setSessionCookie(req, res, session);
        res.json({ session });
        return;
      }

      // Not yet registered as admin: allow if 0 admins (initial bootstrap) OR valid invite code
      const isBootstrap = store.admins.length === 0;
      if (!isBootstrap && inviteCode !== store.adminInviteCode.toUpperCase()) {
        res.status(403).json({
          error:
            'This Google account is not authorized as an administrator. Provide a valid Admin Invite Code or register as a Visitor.',
        });
        return;
      }

      const now = new Date().toISOString();
      const newAdmin: AdminAccount = {
        id: `adm_${crypto.randomUUID().slice(0, 8)}`,
        name: googleUser.name,
        email: googleUser.email,
        role: isBootstrap ? 'System Administrator' : requestedRole,
        gateAssignment: requestedGate,
        passwordSalt: null,
        passwordHash: null,
        googleEnabled: true,
        createdAt: now,
        lastLoginAt: now,
      };
      store.admins.push(newAdmin);
      store.auditLog.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actor: newAdmin.name,
        action: 'Policy Updated',
        visitorName: newAdmin.email,
        details: isBootstrap
          ? 'Initial System Administrator provisioned via Google Sign-In.'
          : `Authorized administrator registered via Google Sign-In (${newAdmin.role}).`,
      });
      saveStore(store);

      const session: AuthSession = {
        type: 'admin',
        adminId: newAdmin.id,
        name: newAdmin.name,
        email: newAdmin.email,
        authProvider: 'google',
        role: newAdmin.role,
        gateAssignment: newAdmin.gateAssignment,
      };
      setSessionCookie(req, res, session);
      res.json({ session });
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Google authentication failed.',
      });
    }
  });

  // Admin Registration (Admin-only flow)
  router.post('/auth/admin/register', (req: Request, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const inviteCode = String(req.body?.inviteCode ?? '').trim().toUpperCase();
    const role = VALID_ROLES.includes(req.body?.role)
      ? (req.body.role as StaffRole)
      : 'Front Desk Reception';
    const gateAssignment =
      String(req.body?.gateAssignment ?? '').trim() || 'Main Campus Gate';

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Administrator full name is required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Enter a valid institutional email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const store = loadStore();
    const isBootstrap = store.admins.length === 0;

    if (!isBootstrap && inviteCode !== store.adminInviteCode.toUpperCase()) {
      res.status(403).json({
        error:
          'Invalid Admin Invite Code. Obtain the current invite code from an existing administrator.',
      });
      return;
    }

    if (store.admins.some((a) => a.email.toLowerCase() === email)) {
      res.status(409).json({
        error: 'An administrator account already exists for this email address.',
      });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const now = new Date().toISOString();
    const newAdmin: AdminAccount = {
      id: `adm_${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: isBootstrap ? 'System Administrator' : role,
      gateAssignment,
      passwordSalt: salt,
      passwordHash: hash,
      googleEnabled: true,
      createdAt: now,
      lastLoginAt: now,
    };

    store.admins.push(newAdmin);
    store.auditLog.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actor: newAdmin.name,
      action: 'Policy Updated',
      visitorName: newAdmin.email,
      details: isBootstrap
        ? 'Primary System Administrator account created.'
        : `New administrator registered (${newAdmin.role}).`,
    });
    saveStore(store);

    const session: AuthSession = {
      type: 'admin',
      adminId: newAdmin.id,
      name: newAdmin.name,
      email: newAdmin.email,
      authProvider: 'credentials',
      role: newAdmin.role,
      gateAssignment: newAdmin.gateAssignment,
    };

    setSessionCookie(req, res, session);
    res.status(201).json({ session });
  });

  // Admin Login (Email & Password)
  router.post('/auth/admin/login', (req: Request, res: Response) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const store = loadStore();
    const admin = store.admins.find((a) => a.email.toLowerCase() === email);
    if (!admin || !admin.passwordSalt || !admin.passwordHash) {
      res.status(401).json({
        error:
          admin && !admin.passwordHash
            ? 'This account uses Google Sign-In. Continue with Google instead.'
            : 'Invalid administrator credentials.',
      });
      return;
    }

    if (!verifyPassword(password, admin.passwordSalt, admin.passwordHash)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    admin.lastLoginAt = new Date().toISOString();
    saveStore(store);

    const session: AuthSession = {
      type: 'admin',
      adminId: admin.id,
      name: admin.name,
      email: admin.email,
      authProvider: 'credentials',
      role: admin.role,
      gateAssignment: admin.gateAssignment,
    };

    setSessionCookie(req, res, session);
    res.json({ session });
  });

  router.post('/auth/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Create Visitor Record (Admins can check-in/pre-register/request; Visitors can only request approval for themselves)
  router.post('/visitors', requireAuthenticated, (req: AuthenticatedRequest, res: Response) => {
    const session = req.session!;
    const store = loadStore();
    const rawPayload = req.body?.payload ?? {};
    const customBuildingName = String(req.body?.customBuildingName ?? '').trim();

    let mode: 'check_in_now' | 'pre_register' | 'request_approval' =
      req.body?.mode === 'check_in_now' || req.body?.mode === 'pre_register'
        ? req.body.mode
        : 'request_approval';

    if (session.type === 'visitor') {
      mode = 'request_approval';
    }

    const fullName = String(rawPayload.fullName ?? '').trim();
    if (!fullName) {
      res.status(400).json({ error: 'Visitor full name is required.' });
      return;
    }

    const hostName = String(rawPayload.hostName ?? '').trim();
    const hostDepartment = String(rawPayload.hostDepartment ?? '').trim();
    if (!hostName || !hostDepartment) {
      res.status(400).json({ error: 'Campus host name and department are required.' });
      return;
    }

    let buildingId = String(rawPayload.buildingId ?? '').trim();
    let buildingNameFallback = customBuildingName || undefined;
    let gateName = String(rawPayload.gateName ?? '').trim() || 'Main Entrance';

    if (!buildingId && customBuildingName && session.type === 'admin') {
      const code = customBuildingName
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase() || 'FAC';
      const createdBuilding: CampusBuilding = {
        id: `bldg_${crypto.randomUUID().slice(0, 8)}`,
        code,
        name: customBuildingName,
        gateName,
        accessTier: rawPayload.escortRequired ? 'Escort Required' : 'Public Reception',
        active: true,
      };
      store.buildings.push(createdBuilding);
      buildingId = createdBuilding.id;
      buildingNameFallback = undefined;
    } else if (buildingId) {
      const foundBldg = store.buildings.find((b) => b.id === buildingId);
      if (foundBldg) {
        gateName = foundBldg.gateName;
      }
    }

    if (!buildingId && !buildingNameFallback) {
      res.status(400).json({ error: 'Destination building is required.' });
      return;
    }

    const now = new Date().toISOString();
    const status =
      mode === 'check_in_now'
        ? 'checked_in'
        : mode === 'pre_register'
        ? 'expected'
        : 'pending_approval';

    const emailValue =
      session.type === 'visitor'
        ? session.email
        : String(rawPayload.email ?? '').trim().toLowerCase();

    const record: VisitorRecord = {
      id: `vis_${crypto.randomUUID().slice(0, 10)}`,
      passCode: generatePassCode(),
      fullName,
      organization: String(rawPayload.organization ?? '').trim(),
      email: emailValue,
      phone: String(rawPayload.phone ?? '').trim(),
      idType: VALID_ID_TYPES.includes(rawPayload.idType)
        ? (rawPayload.idType as IdDocumentType)
        : 'Driver License',
      idLast4: String(rawPayload.idLast4 ?? '')
        .trim()
        .slice(0, 4)
        .toUpperCase(),
      purpose: VALID_PURPOSES.includes(rawPayload.purpose)
        ? (rawPayload.purpose as VisitPurpose)
        : 'Academic Guest',
      hostName,
      hostDepartment,
      hostEmail: String(rawPayload.hostEmail ?? '').trim().toLowerCase(),
      buildingId,
      buildingNameFallback,
      roomOrArea: String(rawPayload.roomOrArea ?? '').trim(),
      gateName,
      scheduledDate:
        String(rawPayload.scheduledDate ?? '').trim() || now.slice(0, 10),
      scheduledStartTime:
        String(rawPayload.scheduledStartTime ?? '').trim() || '09:00',
      expectedDurationHours: Math.max(
        1,
        Math.min(24, Number(rawPayload.expectedDurationHours) || 2)
      ),
      escortRequired: Boolean(rawPayload.escortRequired),
      vehiclePlate: String(rawPayload.vehiclePlate ?? '')
        .trim()
        .toUpperCase(),
      notes: String(rawPayload.notes ?? '').trim(),
      status,
      checkInAt: mode === 'check_in_now' ? now : null,
      checkOutAt: null,
      createdAt: now,
      updatedAt: now,
      approvalNotes:
        mode === 'check_in_now'
          ? `Checked in at ${gateName}`
          : mode === 'pre_register'
          ? 'Pre-registered by campus desk'
          : 'Awaiting host & security review',
      submittedByEmail:
        session.type === 'visitor' ? session.email : rawPayload.submittedByEmail,
    };

    store.visitors.unshift(record);
    store.auditLog.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actor: session.name,
      action: mode === 'check_in_now' ? 'Check In' : 'Pre-Registered',
      visitorId: record.id,
      visitorName: record.fullName,
      details:
        session.type === 'visitor'
          ? `Self-service visit request submitted for ${record.hostDepartment}`
          : `${mode === 'check_in_now' ? 'Checked in' : 'Registered'} · Pass ${record.passCode}`,
    });

    saveStore(store);
    res.status(201).json({ visitor: record });
  });

  // Visitor lifecycle transitions (Admin only)
  router.post(
    '/visitors/:id/checkin',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      const visitor = store.visitors.find((v) => v.id === req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const now = new Date().toISOString();
      visitor.status = 'checked_in';
      visitor.checkInAt = now;
      visitor.checkOutAt = null;
      visitor.updatedAt = now;
      visitor.approvalNotes = `Checked in at ${visitor.gateName} by ${req.session!.name}`;

      store.auditLog.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actor: req.session!.name,
        action: 'Check In',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: `Badge ${visitor.passCode} activated at ${visitor.gateName}`,
      });

      saveStore(store);
      res.json({ visitor });
    }
  );

  router.post(
    '/visitors/:id/checkout',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      const visitor = store.visitors.find((v) => v.id === req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const now = new Date().toISOString();
      visitor.status = 'checked_out';
      visitor.checkOutAt = now;
      visitor.updatedAt = now;

      store.auditLog.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actor: req.session!.name,
        action: 'Check Out',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: `Pass ${visitor.passCode} signed out`,
      });

      saveStore(store);
      res.json({ visitor });
    }
  );

  router.post(
    '/visitors/:id/approve',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      const visitor = store.visitors.find((v) => v.id === req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const note = String(req.body?.note ?? '').trim();
      const now = new Date().toISOString();
      visitor.status = 'expected';
      visitor.updatedAt = now;
      visitor.approvalNotes = note || `Cleared by ${req.session!.name}`;

      store.auditLog.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actor: req.session!.name,
        action: 'Approved',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: visitor.approvalNotes,
      });

      saveStore(store);
      res.json({ visitor });
    }
  );

  router.post(
    '/visitors/:id/decline',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      const visitor = store.visitors.find((v) => v.id === req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const note = String(req.body?.note ?? '').trim();
      const now = new Date().toISOString();
      visitor.status = 'declined';
      visitor.updatedAt = now;
      visitor.approvalNotes = note || `Declined by ${req.session!.name}`;

      store.auditLog.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actor: req.session!.name,
        action: 'Declined',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: visitor.approvalNotes,
      });

      saveStore(store);
      res.json({ visitor });
    }
  );

  // Buildings
  router.post('/buildings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const code = String(req.body?.code ?? '').trim().toUpperCase();
    const name = String(req.body?.name ?? '').trim();
    const gateName = String(req.body?.gateName ?? '').trim() || 'Main Entrance';
    const accessTier = VALID_TIERS.includes(req.body?.accessTier)
      ? (req.body.accessTier as BuildingAccessTier)
      : 'Public Reception';

    if (!code || !name) {
      res.status(400).json({ error: 'Building code and name are required.' });
      return;
    }

    const store = loadStore();
    const building: CampusBuilding = {
      id: `bldg_${crypto.randomUUID().slice(0, 8)}`,
      code,
      name,
      gateName,
      accessTier,
      active: true,
    };

    store.buildings.push(building);
    store.auditLog.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      actor: req.session!.name,
      action: 'Policy Updated',
      visitorName: `${building.code} · ${building.name}`,
      details: `Added campus facility (${building.accessTier})`,
    });

    saveStore(store);
    res.status(201).json({ building });
  });

  router.post(
    '/buildings/:id/toggle',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      const building = store.buildings.find((b) => b.id === req.params.id);
      if (!building) {
        res.status(404).json({ error: 'Building not found.' });
        return;
      }
      building.active = !building.active;
      saveStore(store);
      res.json({ building });
    }
  );

  // Watchlist
  router.post('/watchlist', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const organization = String(req.body?.organization ?? '').trim();
    const reason = String(req.body?.reason ?? '').trim();

    if (!fullName || !reason) {
      res.status(400).json({ error: 'Name and screening reason are required.' });
      return;
    }

    const store = loadStore();
    const now = new Date().toISOString();
    const entry = {
      id: `wl_${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      organization,
      reason,
      addedAt: now,
      addedBy: req.session!.name,
    };
    store.watchlist.unshift(entry);
    store.auditLog.unshift({
      id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      timestamp: now,
      actor: req.session!.name,
      action: 'Watchlist Flag',
      visitorName: fullName,
      details: reason,
    });
    saveStore(store);
    res.status(201).json({ entry });
  });

  router.delete(
    '/watchlist/:id',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      store.watchlist = store.watchlist.filter((w) => w.id !== req.params.id);
      saveStore(store);
      res.json({ ok: true });
    }
  );

  // Admin Authorization & Invite Management
  router.post(
    '/admins/authorize',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const role = VALID_ROLES.includes(req.body?.role)
        ? (req.body.role as StaffRole)
        : 'Campus Security';
      const gateAssignment =
        String(req.body?.gateAssignment ?? '').trim() || 'Main Campus Gate';

      if (!name || !isValidEmail(email)) {
        res.status(400).json({ error: 'Valid administrator name and email required.' });
        return;
      }

      const store = loadStore();
      const existing = store.admins.find((a) => a.email.toLowerCase() === email);
      if (existing) {
        existing.googleEnabled = true;
        existing.role = role;
        existing.gateAssignment = gateAssignment;
        saveStore(store);
        res.json({ admin: toPublicAdminSummary(existing) });
        return;
      }

      const now = new Date().toISOString();
      const created: AdminAccount = {
        id: `adm_${crypto.randomUUID().slice(0, 8)}`,
        name,
        email,
        role,
        gateAssignment,
        passwordSalt: null,
        passwordHash: null,
        googleEnabled: true,
        createdAt: now,
        lastLoginAt: null,
      };
      store.admins.push(created);
      store.auditLog.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: now,
        actor: req.session!.name,
        action: 'Policy Updated',
        visitorName: email,
        details: `Authorized Google admin sign-in (${role})`,
      });
      saveStore(store);
      res.status(201).json({ admin: toPublicAdminSummary(created) });
    }
  );

  router.post(
    '/admins/:id/toggle-google',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      const admin = store.admins.find((a) => a.id === req.params.id);
      if (!admin) {
        res.status(404).json({ error: 'Administrator account not found.' });
        return;
      }
      admin.googleEnabled = !admin.googleEnabled;
      saveStore(store);
      res.json({ admin: toPublicAdminSummary(admin) });
    }
  );

  router.post(
    '/admins/rotate-invite',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const store = loadStore();
      store.adminInviteCode = generateInviteCode();
      store.auditLog.unshift({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        actor: req.session!.name,
        action: 'Policy Updated',
        visitorName: 'Admin Invite Code',
        details: 'Rotated administrator registration invite code',
      });
      saveStore(store);
      res.json({ adminInviteCode: store.adminInviteCode });
    }
  );

  router.post('/session', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const name = String(req.body?.name ?? '').trim();
    const role = VALID_ROLES.includes(req.body?.role)
      ? (req.body.role as StaffRole)
      : req.session!.role;
    const gateAssignment = String(req.body?.gateAssignment ?? '').trim();

    const updated: AuthSession = {
      ...req.session!,
      name: name || req.session!.name,
      role,
      gateAssignment: gateAssignment || req.session!.gateAssignment,
    };

    if (req.session!.adminId) {
      const store = loadStore();
      const admin = store.admins.find((a) => a.id === req.session!.adminId);
      if (admin) {
        admin.name = updated.name;
        admin.role = updated.role as StaffRole;
        admin.gateAssignment = updated.gateAssignment;
        saveStore(store);
      }
    }

    setSessionCookie(req, res, updated);
    res.json({ session: updated });
  });

  router.post('/reset', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const currentAdmins = store.admins;
    const resetData = createEmptyStore();
    resetData.admins = currentAdmins;
    saveStore(resetData);
    res.json({ ok: true });
  });

  return router;
}
