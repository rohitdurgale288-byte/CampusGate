import crypto from 'crypto';
import { desc, eq, or, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

const { admins, appSettings, auditLog, buildings, users, visitors, watchlist } = schema;

export function createPool() {
  if (!global._postgresPool) {
    const sqlHost = process.env['SQL_HOST']?.trim();
    const sqlPort = process.env['SQL_PORT']?.trim();
    const sqlUser = process.env['SQL_USER']?.trim();
    const sqlPassword = process.env['SQL_PASSWORD'];
    const sqlDbName = process.env['SQL_DB_NAME']?.trim();
    const isUnixSocket = Boolean(sqlHost && sqlHost.startsWith('/'));
    const useSsl =
      !isUnixSocket &&
      (process.env['SQL_SSL']?.trim().toLowerCase() === 'true' ||
        Boolean(sqlHost && sqlHost.includes('supabase')));

    global._postgresPool = new Pool({
      host: sqlHost,
      port: sqlPort ? Number(sqlPort) : undefined,
      user: sqlUser,
      password: sqlPassword,
      database: sqlDbName,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: process.env.VERCEL ? 3 : 10,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
}

const pool = createPool();
export const db = drizzle(pool, { schema });

export function generateInviteCode() {
  return `ADM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function generatePassCode() {
  const num = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `CV-${num}-${suffix}`;
}

export function toPublicAdminSummary(admin) {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    gateAssignment: admin.gateAssignment,
    googleEnabled: Boolean(admin.googleEnabled),
    createdAt:
      admin.createdAt instanceof Date
        ? admin.createdAt.toISOString()
        : String(admin.createdAt || ''),
    lastLoginAt:
      admin.lastLoginAt instanceof Date
        ? admin.lastLoginAt.toISOString()
        : admin.lastLoginAt || null,
  };
}

function wrapDbError(label, error) {
  console.error(`${label}:`, error);
  return new Error('Database query failed. Please try again later.', { cause: error });
}

export async function upsertUser(uid, email, name) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email: email.toLowerCase(), name: name || '' })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: email.toLowerCase(), name: name || '' },
      })
      .returning();
    return result[0];
  } catch (error) {
    throw wrapDbError('Database user upsert failed', error);
  }
}

export async function getAdminInviteCode() {
  try {
    const existing = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'admin_invite_code'))
      .limit(1);
    if (existing[0]?.value) {
      return existing[0].value;
    }
    const generated = generateInviteCode();
    const inserted = await db
      .insert(appSettings)
      .values({ key: 'admin_invite_code', value: generated })
      .onConflictDoNothing({ target: appSettings.key })
      .returning();
    if (inserted[0]?.value) {
      return inserted[0].value;
    }
    const refetch = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'admin_invite_code'))
      .limit(1);
    return refetch[0]?.value || generated;
  } catch (error) {
    throw wrapDbError('Failed to retrieve admin invite code', error);
  }
}

export async function rotateAdminInviteCode() {
  try {
    const nextCode = generateInviteCode();
    await db
      .insert(appSettings)
      .values({ key: 'admin_invite_code', value: nextCode })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: nextCode },
      });
    return nextCode;
  } catch (error) {
    throw wrapDbError('Failed to rotate admin invite code', error);
  }
}

export async function listAdmins() {
  try {
    return await db.select().from(admins).orderBy(admins.createdAt);
  } catch (error) {
    throw wrapDbError('Failed to list admins', error);
  }
}

export async function countAdmins() {
  try {
    const rows = await db.select({ count: sql`count(*)::int` }).from(admins);
    return Number(rows[0]?.count ?? 0);
  } catch (error) {
    throw wrapDbError('Failed to count admins', error);
  }
}

export async function findAdminByEmail(email) {
  try {
    const rows = await db
      .select()
      .from(admins)
      .where(eq(admins.email, email.toLowerCase()))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to find admin by email', error);
  }
}

export async function findAdminById(id) {
  try {
    const rows = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to find admin by id', error);
  }
}

export async function createOrUpdateAdminOnLogin(params) {
  try {
    const now = new Date();
    const rows = await db
      .insert(admins)
      .values({
        id: `adm_${crypto.randomUUID().slice(0, 8)}`,
        uid: params.uid || null,
        name: params.name,
        email: params.email.toLowerCase(),
        role: params.role,
        gateAssignment: params.gateAssignment,
        googleEnabled: true,
        createdAt: now,
        lastLoginAt: now,
      })
      .onConflictDoUpdate({
        target: admins.email,
        set: {
          uid: params.uid || null,
          lastLoginAt: now,
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('Failed to upsert admin login', error);
  }
}

export async function authorizeAdminRecord({ name, email, role, gateAssignment }) {
  try {
    const now = new Date();
    const rows = await db
      .insert(admins)
      .values({
        id: `adm_${crypto.randomUUID().slice(0, 8)}`,
        uid: null,
        name,
        email: email.toLowerCase(),
        role,
        gateAssignment,
        googleEnabled: true,
        createdAt: now,
        lastLoginAt: null,
      })
      .onConflictDoUpdate({
        target: admins.email,
        set: {
          name,
          role,
          gateAssignment,
          googleEnabled: true,
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('Failed to authorize admin account', error);
  }
}

export async function toggleAdminGoogleAccess(id) {
  try {
    const current = await findAdminById(id);
    if (!current) return null;
    const rows = await db
      .update(admins)
      .set({ googleEnabled: !current.googleEnabled })
      .where(eq(admins.id, id))
      .returning();
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to toggle admin Google access', error);
  }
}

export async function updateAdminProfile(id, { name, role, gateAssignment }) {
  try {
    const rows = await db
      .update(admins)
      .set({ name, role, gateAssignment })
      .where(eq(admins.id, id))
      .returning();
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to update admin profile', error);
  }
}

export async function listBuildings(activeOnly = false) {
  try {
    if (activeOnly) {
      return await db
        .select()
        .from(buildings)
        .where(eq(buildings.active, true))
        .orderBy(buildings.code);
    }
    return await db.select().from(buildings).orderBy(buildings.code);
  } catch (error) {
    throw wrapDbError('Failed to list buildings', error);
  }
}

export async function findBuildingById(id) {
  try {
    if (!id) return null;
    const rows = await db.select().from(buildings).where(eq(buildings.id, id)).limit(1);
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to find building', error);
  }
}

export async function createBuildingRecord({ code, name, gateName, accessTier }) {
  try {
    const rows = await db
      .insert(buildings)
      .values({
        id: `bldg_${crypto.randomUUID().slice(0, 8)}`,
        code,
        name,
        gateName,
        accessTier,
        active: true,
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('Failed to create building', error);
  }
}

export async function toggleBuildingActive(id) {
  try {
    const current = await findBuildingById(id);
    if (!current) return null;
    const rows = await db
      .update(buildings)
      .set({ active: !current.active })
      .where(eq(buildings.id, id))
      .returning();
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to toggle building status', error);
  }
}

export async function listVisitors() {
  try {
    return await db.select().from(visitors).orderBy(desc(visitors.createdAt));
  } catch (error) {
    throw wrapDbError('Failed to list visitors', error);
  }
}

export async function listVisitorsForUser(email, uid) {
  try {
    const emailLower = (email || '').toLowerCase();
    return await db
      .select()
      .from(visitors)
      .where(
        or(
          eq(visitors.submittedByEmail, emailLower),
          eq(visitors.email, emailLower),
          uid ? eq(visitors.submittedByUid, uid) : eq(visitors.email, emailLower)
        )
      )
      .orderBy(desc(visitors.createdAt));
  } catch (error) {
    throw wrapDbError('Failed to list visitor submissions', error);
  }
}

export async function findVisitorById(id) {
  try {
    const rows = await db.select().from(visitors).where(eq(visitors.id, id)).limit(1);
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to find visitor', error);
  }
}

export async function findVisitorByPassCode(passCode) {
  try {
    const normalized = String(passCode || '').trim().toUpperCase();
    if (!normalized) return null;
    const rows = await db
      .select()
      .from(visitors)
      .where(eq(visitors.passCode, normalized))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to look up pass code', error);
  }
}

export async function createVisitorRecord(record) {
  try {
    const rows = await db.insert(visitors).values(record).returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('Failed to create visitor record', error);
  }
}

export async function updateVisitorRecord(id, patch) {
  try {
    const rows = await db
      .update(visitors)
      .set(patch)
      .where(eq(visitors.id, id))
      .returning();
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('Failed to update visitor record', error);
  }
}

export async function listWatchlist() {
  try {
    return await db.select().from(watchlist).orderBy(desc(watchlist.addedAt));
  } catch (error) {
    throw wrapDbError('Failed to list watchlist', error);
  }
}

export async function createWatchlistEntry({ fullName, organization, reason, addedBy }) {
  try {
    const rows = await db
      .insert(watchlist)
      .values({
        id: `wl_${crypto.randomUUID().slice(0, 8)}`,
        fullName,
        organization,
        reason,
        addedAt: new Date().toISOString(),
        addedBy,
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('Failed to create watchlist entry', error);
  }
}

export async function deleteWatchlistEntry(id) {
  try {
    await db.delete(watchlist).where(eq(watchlist.id, id));
  } catch (error) {
    throw wrapDbError('Failed to delete watchlist entry', error);
  }
}

export async function listAuditLog() {
  try {
    return await db.select().from(auditLog).orderBy(desc(auditLog.timestamp)).limit(200);
  } catch (error) {
    throw wrapDbError('Failed to list audit log', error);
  }
}

export async function appendAuditEvent({ actor, action, visitorId = '', visitorName, details }) {
  try {
    const rows = await db
      .insert(auditLog)
      .values({
        id: `aud_${crypto.randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        actor,
        action,
        visitorId,
        visitorName,
        details,
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('Failed to record audit event', error);
  }
}

export async function resetCampusOperationalData() {
  try {
    await db.delete(visitors);
    await db.delete(buildings);
    await db.delete(watchlist);
    await db.delete(auditLog);
  } catch (error) {
    throw wrapDbError('Failed to reset campus records', error);
  }
}
