import { authFetch, logOut, setPortalMode } from '../lib/firebase.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function request(path, init = {}, allowAnonymous = false) {
  const response = await authFetch(`${API_BASE_URL}/api${path}`, init, allowAnonymous);

  const text = await response.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const errMessage =
      parsed && typeof parsed === 'object' && typeof parsed.error === 'string'
        ? parsed.error
        : `Request failed (${response.status})`;
    throw new Error(errMessage);
  }

  return parsed;
}

export const apiClient = {
  bootstrap() {
    return request('/bootstrap', {}, true);
  },

  async createGoogleSession({ mode, inviteCode, role, gateAssignment }) {
    setPortalMode(mode);
    try {
      return await request('/auth/session', {
        method: 'POST',
        body: JSON.stringify({ mode, inviteCode, role, gateAssignment }),
      });
    } catch (error) {
      setPortalMode('');
      throw error;
    }
  },

  async logout() {
    await logOut();
    return request('/auth/logout', { method: 'POST' }, true);
  },

  lookupPassByCode(passCode) {
    return request(`/visitors/lookup/${encodeURIComponent(passCode)}`);
  },

  createVisitor(payload, mode, customBuildingName) {
    return request('/visitors', {
      method: 'POST',
      body: JSON.stringify({ payload, mode, customBuildingName }),
    });
  },

  checkInVisitor(id) {
    return request(`/visitors/${encodeURIComponent(id)}/checkin`, {
      method: 'POST',
    });
  },

  checkOutVisitor(id) {
    return request(`/visitors/${encodeURIComponent(id)}/checkout`, {
      method: 'POST',
    });
  },

  approveVisitor(id, note) {
    return request(`/visitors/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  },

  declineVisitor(id, note) {
    return request(`/visitors/${encodeURIComponent(id)}/decline`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  },

  addBuilding(building) {
    return request('/buildings', {
      method: 'POST',
      body: JSON.stringify(building),
    });
  },

  toggleBuilding(id) {
    return request(`/buildings/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
    });
  },

  addWatchlist(entry) {
    return request('/watchlist', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  },

  removeWatchlist(id) {
    return request(`/watchlist/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  authorizeAdmin(name, email, role, gateAssignment) {
    return request('/admins/authorize', {
      method: 'POST',
      body: JSON.stringify({ name, email, role, gateAssignment }),
    });
  },

  toggleAdminGoogle(adminId) {
    return request(`/admins/${encodeURIComponent(adminId)}/toggle-google`, {
      method: 'POST',
    });
  },

  rotateInviteCode() {
    return request('/admins/rotate-invite', {
      method: 'POST',
    });
  },

  updateSessionMeta(name, role, gateAssignment) {
    return request('/session', {
      method: 'POST',
      body: JSON.stringify({ name, role, gateAssignment }),
    });
  },

  clearAllData() {
    return request('/reset', { method: 'POST' });
  },
};
