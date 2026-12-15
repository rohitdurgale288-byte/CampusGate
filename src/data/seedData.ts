import {
  CampusStoreState,
  VisitorRecord,
} from '../types/visitor';

const LEGACY_STORAGE_KEYS = ['cvms_institutional_store_v1', 'cvms_institutional_store_v2'];
const STORAGE_KEY = 'cvms_institutional_store_v3';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyState(): CampusStoreState {
  return {
    visitors: [],
    buildings: [],
    watchlist: [],
    auditLog: [],
    admins: [],
    adminInviteCode: '',
    session: null,
  };
}

export function loadCampusStore(): CampusStoreState {
  try {
    LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const empty = createEmptyState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
      return empty;
    }
    const parsed = JSON.parse(raw) as Partial<CampusStoreState>;
    if (!parsed || !Array.isArray(parsed.visitors) || !Array.isArray(parsed.buildings)) {
      const empty = createEmptyState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
      return empty;
    }
    return {
      visitors: parsed.visitors,
      buildings: parsed.buildings,
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      adminInviteCode: typeof parsed.adminInviteCode === 'string' ? parsed.adminInviteCode : '',
      session: parsed.session ?? null,
    };
  } catch {
    return createEmptyState();
  }
}

export function saveCampusStore(state: CampusStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function clearCampusStore(): CampusStoreState {
  const empty = createEmptyState();
  saveCampusStore(empty);
  return empty;
}

export function generateNextPassCode(existingVisitors: VisitorRecord[]): string {
  const numericCodes = existingVisitors
    .map((v) => {
      const match = v.passCode.match(/CVP-(\d+)/);
      return match ? parseInt(match[1], 10) : 2600;
    })
    .filter((n) => !Number.isNaN(n));
  const maxCode = numericCodes.length > 0 ? Math.max(...numericCodes) : 2600;
  return `CVP-${maxCode + 1}`;
}
