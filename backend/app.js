import crypto from 'crypto';
import express from 'express';
import {
  appendAuditEvent,
  authorizeAdminRecord,
  countAdmins,
  createBuildingRecord,
  createOrUpdateAdminOnLogin,
  createVisitorRecord,
  createWatchlistEntry,
  deleteWatchlistEntry,
  findAdminByEmail,
  findBuildingById,
  findVisitorById,
  findVisitorByPassCode,
  generatePassCode,
  getAdminInviteCode,
  listAdmins,
  listAuditLog,
  listBuildings,
  listVisitors,
  listVisitorsForUser,
  listWatchlist,
  resetCampusOperationalData,
  rotateAdminInviteCode,
  toggleAdminGoogleAccess,
  toggleBuildingActive,
  toPublicAdminSummary,
  updateAdminProfile,
  updateVisitorRecord,
  upsertUser,
} from './db.js';
import {
  FIREBASE_OAUTH_CLIENT_ID,
  HAS_CUSTOM_GOOGLE_CLIENT_ID,
  requireFirebaseAuth,
  verifyBearerToken,
} from './firebase-admin.js';

const VALID_ROLES = [
  'Front Desk Reception',
  'Campus Security',
  'Facilities Manager',
  'System Administrator',
];

const VALID_PURPOSES = [
  'Academic Guest',
  'Vendor & Contractor',
  'Prospective Student',
  'Facilities Maintenance',
  'Administrative Meeting',
  'Campus Event',
];

const VALID_ID_TYPES = [
  'Driver License',
  'Passport',
  'State ID',
  'Institutional ID',
];

const VALID_TIERS = [
  'Public Reception',
  'Escort Required',
  'Restricted Laboratory',
];

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const EXCLUSIVE_ADMIN_EMAIL = 'rohitdurgale288@gmail.com';

function isAllowedAdminEmail(email) {
  return String(email || '').trim().toLowerCase() === EXCLUSIVE_ADMIN_EMAIL;
}

async function resolveSessionForUser(decodedUser, portalMode) {
  const uid = decodedUser.uid;
  const email = (decodedUser.email || '').trim().toLowerCase();
  const displayName =
    (decodedUser.name && decodedUser.name.trim()) ||
    (email ? email.split('@')[0] : 'Campus User');

  await upsertUser(uid, email, displayName);

  if (portalMode === 'visitor') {
    return {
      type: 'visitor',
      uid,
      name: displayName,
      email,
      authProvider: 'google',
      role: 'Registered Visitor',
      gateAssignment: 'Self-Service Portal',
    };
  }

  if (isAllowedAdminEmail(email)) {
    const adminRecord = await findAdminByEmail(email);
    if (adminRecord && !adminRecord.googleEnabled) {
      return null;
    }
    const ensured =
      adminRecord ||
      (await createOrUpdateAdminOnLogin({
        uid,
        name: displayName,
        email,
        role: 'System Administrator',
        gateAssignment: 'Main Campus Gate',
      }));
    return {
      type: 'admin',
      adminId: ensured.id,
      uid,
      name: ensured.name,
      email: ensured.email,
      authProvider: 'google',
      role: ensured.role,
      gateAssignment: ensured.gateAssignment,
    };
  }

  if (portalMode === 'admin') {
    return null;
  }

  return {
    type: 'visitor',
    uid,
    name: displayName,
    email,
    authProvider: 'google',
    role: 'Registered Visitor',
    gateAssignment: 'Self-Service Portal',
  };
}

export function createBackendApp() {
  const router = express.Router();

  router.use((req, res, next) => {
    const allowedOrigin = (process.env.CORS_ORIGIN || '').trim();
    const requestOrigin = req.headers.origin;
    if (allowedOrigin === '*') {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (allowedOrigin && requestOrigin) {
      const allowedList = allowedOrigin.split(',').map((o) => o.trim());
      if (allowedList.includes(requestOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        res.setHeader('Vary', 'Origin');
      }
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type,X-Portal-Mode');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'campus-visitor-api', database: 'postgresql' });
  });

  router.get('/bootstrap', async (req, res) => {
    try {
      const adminCount = await countAdmins();
      const hasAdmins = adminCount > 0;
      const portalModeHeader = String(req.headers['x-portal-mode'] || '').trim().toLowerCase();
      const portalMode =
        portalModeHeader === 'visitor' || portalModeHeader === 'admin'
          ? portalModeHeader
          : '';

      let decodedUser = null;
      try {
        decodedUser = await verifyBearerToken(req);
      } catch (err) {
        console.warn('Bootstrap token verification skipped:', err?.message || err);
        decodedUser = null;
      }

      if (!decodedUser) {
        res.json({
          session: null,
          hasAdmins,
          authMode: HAS_CUSTOM_GOOGLE_CLIENT_ID ? 'google_oauth' : 'firebase',
          googleClientId: FIREBASE_OAUTH_CLIENT_ID,
          visitors: [],
          buildings: [],
          watchlist: [],
          auditLog: [],
          admins: [],
          adminInviteCode: '',
        });
        return;
      }

      const session = await resolveSessionForUser(decodedUser, portalMode);
      if (!session) {
        res.json({
          session: null,
          hasAdmins,
          authMode: HAS_CUSTOM_GOOGLE_CLIENT_ID ? 'google_oauth' : 'firebase',
          googleClientId: FIREBASE_OAUTH_CLIENT_ID,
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
        const [scopedVisitors, activeBuildings] = await Promise.all([
          listVisitorsForUser(session.email, session.uid),
          listBuildings(true),
        ]);
        res.json({
          session,
          hasAdmins,
          authMode: HAS_CUSTOM_GOOGLE_CLIENT_ID ? 'google_oauth' : 'firebase',
          googleClientId: FIREBASE_OAUTH_CLIENT_ID,
          visitors: scopedVisitors,
          buildings: activeBuildings,
          watchlist: [],
          auditLog: [],
          admins: [],
          adminInviteCode: '',
        });
        return;
      }

      const [
        allVisitors,
        allBuildings,
        allWatchlist,
        recentAudit,
        allAdmins,
        inviteCode,
      ] = await Promise.all([
        listVisitors(),
        listBuildings(false),
        listWatchlist(),
        listAuditLog(),
        listAdmins(),
        getAdminInviteCode(),
      ]);

      res.json({
        session,
        hasAdmins,
        authMode: HAS_CUSTOM_GOOGLE_CLIENT_ID ? 'google_oauth' : 'firebase',
        googleClientId: FIREBASE_OAUTH_CLIENT_ID,
        visitors: allVisitors,
        buildings: allBuildings,
        watchlist: allWatchlist,
        auditLog: recentAudit,
        admins: allAdmins.map(toPublicAdminSummary),
        adminInviteCode: inviteCode,
      });
    } catch (error) {
      console.error('Bootstrap failed:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to load campus data.',
      });
    }
  });

  router.post('/auth/session', requireFirebaseAuth, async (req, res) => {
    try {
      const uid = req.user.uid;
      const email = (req.user.email || '').trim().toLowerCase();
      if (!email) {
        res.status(400).json({ error: 'Verified Google email address is required.' });
        return;
      }
      const displayName =
        (req.user.name && req.user.name.trim()) || email.split('@')[0];

      await upsertUser(uid, email, displayName);

      const mode = req.body?.mode === 'admin' ? 'admin' : 'visitor';
      if (mode === 'visitor') {
        res.json({
          session: {
            type: 'visitor',
            uid,
            name: displayName,
            email,
            authProvider: 'google',
            role: 'Registered Visitor',
            gateAssignment: 'Self-Service Portal',
          },
        });
        return;
      }

      if (!isAllowedAdminEmail(email)) {
        res.status(403).json({
          error:
            'Administrator access is restricted exclusively to rohitdurgale288@gmail.com. Please sign in as a Visitor.',
        });
        return;
      }

      const existingAdmin = await findAdminByEmail(email);
      if (existingAdmin && !existingAdmin.googleEnabled) {
        res.status(403).json({
          error: 'Google sign-in is disabled for this admin account.',
        });
        return;
      }

      const requestedRole = VALID_ROLES.includes(req.body?.role)
        ? req.body.role
        : existingAdmin?.role || 'System Administrator';
      const requestedGate =
        String(req.body?.gateAssignment || '').trim() ||
        existingAdmin?.gateAssignment ||
        'Main Campus Gate';

      const adminAccount = await createOrUpdateAdminOnLogin({
        uid,
        name: existingAdmin?.name || displayName,
        email,
        role: existingAdmin ? existingAdmin.role : requestedRole,
        gateAssignment: existingAdmin ? existingAdmin.gateAssignment : requestedGate,
      });

      if (!existingAdmin) {
        await appendAuditEvent({
          actor: adminAccount.name,
          action: 'Policy Updated',
          visitorName: adminAccount.email,
          details: 'Primary System Administrator registered via Google Sign-In.',
        });
      }

      res.json({
        session: {
          type: 'admin',
          adminId: adminAccount.id,
          uid,
          name: adminAccount.name,
          email: adminAccount.email,
          authProvider: 'google',
          role: adminAccount.role,
          gateAssignment: adminAccount.gateAssignment,
        },
      });
    } catch (error) {
      console.error('Auth session failed:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Google authentication failed.',
      });
    }
  });

  router.post('/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  const requireAdmin = async (req, res, next) => {
    try {
      const decoded = await verifyBearerToken(req);
      if (!decoded) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const email = (decoded.email || '').trim().toLowerCase();
      if (!isAllowedAdminEmail(email)) {
        res.status(403).json({
          error: 'Administrator access is restricted exclusively to rohitdurgale288@gmail.com.',
        });
        return;
      }
      let adminRecord = await findAdminByEmail(email);
      if (!adminRecord) {
        const displayName =
          (decoded.name && decoded.name.trim()) || email.split('@')[0];
        adminRecord = await createOrUpdateAdminOnLogin({
          uid: decoded.uid,
          name: displayName,
          email,
          role: 'System Administrator',
          gateAssignment: 'Main Campus Gate',
        });
      }
      if (!adminRecord.googleEnabled) {
        res.status(403).json({ error: 'Administrator access is disabled.' });
        return;
      }
      req.user = decoded;
      req.admin = adminRecord;
      next();
    } catch (error) {
      console.error('Admin verification failed:', error);
      res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
  };

  router.get('/visitors/lookup/:passCode', requireAdmin, async (req, res) => {
    try {
      const rawCode = decodeURIComponent(req.params.passCode || '').trim();
      let passCode = rawCode;
      if (rawCode.startsWith('{')) {
        try {
          const parsed = JSON.parse(rawCode);
          if (parsed && typeof parsed.passCode === 'string') {
            passCode = parsed.passCode.trim();
          }
        } catch {
          // treat as literal passCode string
        }
      }
      const visitor = await findVisitorByPassCode(passCode);
      if (!visitor) {
        res.status(404).json({ error: `No visitor pass found for code "${passCode}".` });
        return;
      }
      const building = visitor.buildingId ? await findBuildingById(visitor.buildingId) : null;
      res.json({ visitor, building });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to look up pass code.',
      });
    }
  });

  router.post('/visitors', requireFirebaseAuth, async (req, res) => {
    try {
      const email = (req.user.email || '').trim().toLowerCase();
      const displayName =
        (req.user.name && req.user.name.trim()) || email.split('@')[0] || 'Visitor';
      await upsertUser(req.user.uid, email, displayName);

      const portalModeHeader = String(req.headers['x-portal-mode'] || '').trim().toLowerCase();
      const adminRecord =
        portalModeHeader === 'visitor' || !isAllowedAdminEmail(email)
          ? null
          : await findAdminByEmail(email);
      const isAdmin = Boolean(isAllowedAdminEmail(email) && adminRecord && adminRecord.googleEnabled);

      const rawPayload = req.body?.payload || {};
      const customBuildingName = String(req.body?.customBuildingName || '').trim();

      let mode =
        req.body?.mode === 'check_in_now' || req.body?.mode === 'pre_register'
          ? req.body.mode
          : 'request_approval';

      if (!isAdmin) {
        mode = 'request_approval';
      }

      const fullName = String(rawPayload.fullName || '').trim();
      if (!fullName) {
        res.status(400).json({ error: 'Visitor full name is required.' });
        return;
      }

      const hostName = String(rawPayload.hostName || '').trim();
      const hostDepartment = String(rawPayload.hostDepartment || '').trim();
      if (!hostName || !hostDepartment) {
        res.status(400).json({ error: 'Campus host name and department are required.' });
        return;
      }

      let buildingId = String(rawPayload.buildingId || '').trim();
      let buildingNameFallback = customBuildingName || '';
      let gateName = String(rawPayload.gateName || '').trim() || 'Main Entrance';

      if (!buildingId && customBuildingName && isAdmin) {
        const code =
          customBuildingName
            .replace(/[^A-Za-z0-9]/g, '')
            .slice(0, 4)
            .toUpperCase() || 'FAC';
        const createdBuilding = await createBuildingRecord({
          code,
          name: customBuildingName,
          gateName,
          accessTier: rawPayload.escortRequired ? 'Escort Required' : 'Public Reception',
        });
        buildingId = createdBuilding.id;
        buildingNameFallback = '';
      } else if (buildingId) {
        const foundBldg = await findBuildingById(buildingId);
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

      const emailValue = !isAdmin
        ? email
        : String(rawPayload.email || '').trim().toLowerCase();

      const recordInput = {
        id: `vis_${crypto.randomUUID().slice(0, 10)}`,
        passCode: generatePassCode(),
        fullName,
        organization: String(rawPayload.organization || '').trim(),
        email: emailValue,
        phone: String(rawPayload.phone || '').trim(),
        idType: VALID_ID_TYPES.includes(rawPayload.idType)
          ? rawPayload.idType
          : 'Driver License',
        idLast4: String(rawPayload.idLast4 || '')
          .trim()
          .slice(0, 4)
          .toUpperCase(),
        purpose: VALID_PURPOSES.includes(rawPayload.purpose)
          ? rawPayload.purpose
          : 'Academic Guest',
        hostName,
        hostDepartment,
        hostEmail: String(rawPayload.hostEmail || '').trim().toLowerCase(),
        buildingId,
        buildingNameFallback,
        roomOrArea: String(rawPayload.roomOrArea || '').trim(),
        gateName,
        scheduledDate: String(rawPayload.scheduledDate || '').trim() || now.slice(0, 10),
        scheduledStartTime: String(rawPayload.scheduledStartTime || '').trim() || '09:00',
        expectedDurationHours: Math.max(
          1,
          Math.min(24, Number(rawPayload.expectedDurationHours) || 2)
        ),
        escortRequired: Boolean(rawPayload.escortRequired),
        vehiclePlate: String(rawPayload.vehiclePlate || '').trim().toUpperCase(),
        notes: String(rawPayload.notes || '').trim(),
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
        submittedByEmail: !isAdmin
          ? email
          : String(rawPayload.submittedByEmail || '').trim().toLowerCase(),
        submittedByUid: !isAdmin ? req.user.uid : '',
      };

      const visitor = await createVisitorRecord(recordInput);
      const actorName = isAdmin ? adminRecord.name : displayName;

      await appendAuditEvent({
        actor: actorName,
        action: mode === 'check_in_now' ? 'Check In' : 'Pre-Registered',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: !isAdmin
          ? `Self-service visit request submitted for ${visitor.hostDepartment}`
          : `${mode === 'check_in_now' ? 'Checked in' : 'Registered'} · Pass ${visitor.passCode}`,
      });

      res.status(201).json({ visitor });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to save visitor record.',
      });
    }
  });

  router.post('/visitors/:id/checkin', requireAdmin, async (req, res) => {
    try {
      const visitor = await findVisitorById(req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const now = new Date().toISOString();
      const updated = await updateVisitorRecord(visitor.id, {
        status: 'checked_in',
        checkInAt: now,
        checkOutAt: null,
        updatedAt: now,
        approvalNotes: `Checked in at ${visitor.gateName} by ${req.admin.name}`,
      });

      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Check In',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: `Badge ${visitor.passCode} activated at ${visitor.gateName}`,
      });

      res.json({ visitor: updated });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Check-in failed.',
      });
    }
  });

  router.post('/visitors/:id/checkout', requireAdmin, async (req, res) => {
    try {
      const visitor = await findVisitorById(req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const now = new Date().toISOString();
      const updated = await updateVisitorRecord(visitor.id, {
        status: 'checked_out',
        checkOutAt: now,
        updatedAt: now,
      });

      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Check Out',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: `Pass ${visitor.passCode} signed out`,
      });

      res.json({ visitor: updated });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Check-out failed.',
      });
    }
  });

  router.post('/visitors/:id/approve', requireAdmin, async (req, res) => {
    try {
      const visitor = await findVisitorById(req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const note = String(req.body?.note || '').trim();
      const now = new Date().toISOString();
      const approvalNotes = note || `Cleared by ${req.admin.name}`;
      const updated = await updateVisitorRecord(visitor.id, {
        status: 'expected',
        updatedAt: now,
        approvalNotes,
      });

      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Approved',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: approvalNotes,
      });

      res.json({ visitor: updated });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Approval failed.',
      });
    }
  });

  router.post('/visitors/:id/decline', requireAdmin, async (req, res) => {
    try {
      const visitor = await findVisitorById(req.params.id);
      if (!visitor) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      const note = String(req.body?.note || '').trim();
      const now = new Date().toISOString();
      const approvalNotes = note || `Declined by ${req.admin.name}`;
      const updated = await updateVisitorRecord(visitor.id, {
        status: 'declined',
        updatedAt: now,
        approvalNotes,
      });

      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Declined',
        visitorId: visitor.id,
        visitorName: visitor.fullName,
        details: approvalNotes,
      });

      res.json({ visitor: updated });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Decline action failed.',
      });
    }
  });

  router.post('/buildings', requireAdmin, async (req, res) => {
    try {
      const code = String(req.body?.code || '').trim().toUpperCase();
      const name = String(req.body?.name || '').trim();
      const gateName = String(req.body?.gateName || '').trim() || 'Main Entrance';
      const accessTier = VALID_TIERS.includes(req.body?.accessTier)
        ? req.body.accessTier
        : 'Public Reception';

      if (!code || !name) {
        res.status(400).json({ error: 'Building code and name are required.' });
        return;
      }

      const building = await createBuildingRecord({
        code,
        name,
        gateName,
        accessTier,
      });

      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Policy Updated',
        visitorName: `${building.code} · ${building.name}`,
        details: `Added campus facility (${building.accessTier})`,
      });

      res.status(201).json({ building });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to add building.',
      });
    }
  });

  router.post('/buildings/:id/toggle', requireAdmin, async (req, res) => {
    try {
      const building = await toggleBuildingActive(req.params.id);
      if (!building) {
        res.status(404).json({ error: 'Building not found.' });
        return;
      }
      res.json({ building });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to update building.',
      });
    }
  });

  router.post('/watchlist', requireAdmin, async (req, res) => {
    try {
      const fullName = String(req.body?.fullName || '').trim();
      const organization = String(req.body?.organization || '').trim();
      const reason = String(req.body?.reason || '').trim();

      if (!fullName || !reason) {
        res.status(400).json({ error: 'Name and screening reason are required.' });
        return;
      }

      const entry = await createWatchlistEntry({
        fullName,
        organization,
        reason,
        addedBy: req.admin.name,
      });

      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Watchlist Flag',
        visitorName: fullName,
        details: reason,
      });

      res.status(201).json({ entry });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to add watchlist entry.',
      });
    }
  });

  router.delete('/watchlist/:id', requireAdmin, async (req, res) => {
    try {
      await deleteWatchlistEntry(req.params.id);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to remove watchlist entry.',
      });
    }
  });

  router.post('/admins/authorize', requireAdmin, async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const role = VALID_ROLES.includes(req.body?.role)
        ? req.body.role
        : 'Campus Security';
      const gateAssignment =
        String(req.body?.gateAssignment || '').trim() || 'Main Campus Gate';

      if (!name || !isValidEmail(email)) {
        res.status(400).json({ error: 'Valid administrator name and email required.' });
        return;
      }

      if (!isAllowedAdminEmail(email)) {
        res.status(403).json({
          error: 'Administrator access is restricted exclusively to rohitdurgale288@gmail.com.',
        });
        return;
      }

      const admin = await authorizeAdminRecord({
        name,
        email,
        role,
        gateAssignment,
      });

      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Policy Updated',
        visitorName: email,
        details: `Authorized Google admin sign-in (${role})`,
      });

      res.status(201).json({ admin: toPublicAdminSummary(admin) });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to authorize admin.',
      });
    }
  });

  router.post('/admins/:id/toggle-google', requireAdmin, async (req, res) => {
    try {
      const admin = await toggleAdminGoogleAccess(req.params.id);
      if (!admin) {
        res.status(404).json({ error: 'Administrator account not found.' });
        return;
      }
      res.json({ admin: toPublicAdminSummary(admin) });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to update admin.',
      });
    }
  });

  router.post('/admins/rotate-invite', requireAdmin, async (req, res) => {
    try {
      const adminInviteCode = await rotateAdminInviteCode();
      await appendAuditEvent({
        actor: req.admin.name,
        action: 'Policy Updated',
        visitorName: 'Admin Invite Code',
        details: 'Rotated administrator registration invite code',
      });
      res.json({ adminInviteCode });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to rotate invite code.',
      });
    }
  });

  router.post('/session', requireAdmin, async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim() || req.admin.name;
      const role = VALID_ROLES.includes(req.body?.role)
        ? req.body.role
        : req.admin.role;
      const gateAssignment =
        String(req.body?.gateAssignment || '').trim() || req.admin.gateAssignment;

      const updated = await updateAdminProfile(req.admin.id, {
        name,
        role,
        gateAssignment,
      });

      res.json({
        session: {
          type: 'admin',
          adminId: updated.id,
          uid: req.user.uid,
          name: updated.name,
          email: updated.email,
          authProvider: 'google',
          role: updated.role,
          gateAssignment: updated.gateAssignment,
        },
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to update operator profile.',
      });
    }
  });

  router.post('/reset', requireAdmin, async (_req, res) => {
    try {
      await resetCampusOperationalData();
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Unable to reset records.',
      });
    }
  });

  return router;
}
