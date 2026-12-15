import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import type { AuthSession, PersistedCampusData, PublicAdminSummary, AdminAccount } from './types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DATA_DIR = path.resolve(__dirname, 'data');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'campus-visitor-data');

function resolveDataDir(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return TMP_DATA_DIR;
  }
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    fs.accessSync(LOCAL_DATA_DIR, fs.constants.W_OK);
    return LOCAL_DATA_DIR;
  } catch {
    return TMP_DATA_DIR;
  }
}

const DATA_DIR = resolveDataDir();
const STORE_PATH = path.join(DATA_DIR, 'campus-store.json');
const SECRET_PATH = path.join(DATA_DIR, '.session-secret');

export function generateInviteCode(): string {
  return `ADM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function generatePassCode(): string {
  const num = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `CV-${num}-${suffix}`;
}

export function createEmptyStore(): PersistedCampusData {
  return {
    visitors: [],
    buildings: [],
    watchlist: [],
    auditLog: [],
    admins: [],
    adminInviteCode: generateInviteCode(),
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_PATH)) {
    const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
    if (existing.length >= 32) {
      return existing;
    }
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

export function loadStore(): PersistedCampusData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const empty = createEmptyStore();
    saveStore(empty);
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedCampusData>;
    return {
      visitors: Array.isArray(parsed.visitors) ? parsed.visitors : [],
      buildings: Array.isArray(parsed.buildings) ? parsed.buildings : [],
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      adminInviteCode:
        typeof parsed.adminInviteCode === 'string' && parsed.adminInviteCode.trim().length > 0
          ? parsed.adminInviteCode
          : generateInviteCode(),
    };
  } catch {
    const empty = createEmptyStore();
    saveStore(empty);
    return empty;
  }
}

export function saveStore(data: PersistedCampusData): void {
  ensureDataDir();
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function toPublicAdminSummary(admin: AdminAccount): PublicAdminSummary {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    gateAssignment: admin.gateAssignment,
    googleEnabled: admin.googleEnabled,
    createdAt: admin.createdAt,
    lastLoginAt: admin.lastLoginAt,
  };
}

export function signSessionToken(session: AuthSession): string {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      session,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    }),
    'utf8'
  ).toString('base64url');

  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AuthSession | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, providedSig] = parts;
  const secret = getSessionSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      session?: AuthSession;
      exp?: number;
    };
    if (!parsed.session || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed.session;
  } catch {
    return null;
  }
}
