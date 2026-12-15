import type {
  AuthSession,
  BootstrapResponse,
  CampusBuilding,
  PublicAdminSummary,
  StaffRole,
  VisitorRecord,
  WatchlistEntry,
} from '../types/visitor';

const TOKEN_STORAGE_KEY = 'cvms_session_token';

function getStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredToken(token: string | undefined): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage unavailability
  }
}

function clearStoredToken(): void {
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

interface AuthResponse {
  session: AuthSession;
  sessionToken?: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...init,
    headers,
  });

  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearStoredToken();
    }
    const errMessage =
      parsed &&
      typeof parsed === 'object' &&
      'error' in parsed &&
      typeof (parsed as { error: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed (${response.status})`;
    throw new Error(errMessage);
  }

  return parsed as T;
}

export const apiClient = {
  bootstrap(): Promise<BootstrapResponse> {
    return request<BootstrapResponse>('/bootstrap');
  },

  async signInWithGoogle(params: {
    credential?: string;
    accessToken?: string;
    mode: 'visitor' | 'admin';
    inviteCode?: string;
    role?: StaffRole;
    gateAssignment?: string;
  }): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    setStoredToken(res.sessionToken);
    return res;
  },

  async logout(): Promise<{ ok: boolean }> {
    clearStoredToken();
    return request<{ ok: boolean }>('/auth/logout', { method: 'POST' });
  },

  createVisitor(
    payload: Omit<
      VisitorRecord,
      'id' | 'passCode' | 'status' | 'checkInAt' | 'checkOutAt' | 'createdAt' | 'updatedAt' | 'approvalNotes'
    >,
    mode: 'check_in_now' | 'pre_register' | 'request_approval',
    customBuildingName?: string
  ): Promise<{ visitor: VisitorRecord }> {
    return request<{ visitor: VisitorRecord }>('/visitors', {
      method: 'POST',
      body: JSON.stringify({ payload, mode, customBuildingName }),
    });
  },

  checkInVisitor(id: string): Promise<{ visitor: VisitorRecord }> {
    return request<{ visitor: VisitorRecord }>(`/visitors/${encodeURIComponent(id)}/checkin`, {
      method: 'POST',
    });
  },

  checkOutVisitor(id: string): Promise<{ visitor: VisitorRecord }> {
    return request<{ visitor: VisitorRecord }>(`/visitors/${encodeURIComponent(id)}/checkout`, {
      method: 'POST',
    });
  },

  approveVisitor(id: string, note: string): Promise<{ visitor: VisitorRecord }> {
    return request<{ visitor: VisitorRecord }>(`/visitors/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  },

  declineVisitor(id: string, note: string): Promise<{ visitor: VisitorRecord }> {
    return request<{ visitor: VisitorRecord }>(`/visitors/${encodeURIComponent(id)}/decline`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  },

  addBuilding(b: Omit<CampusBuilding, 'id' | 'active'>): Promise<{ building: CampusBuilding }> {
    return request<{ building: CampusBuilding }>('/buildings', {
      method: 'POST',
      body: JSON.stringify(b),
    });
  },

  toggleBuilding(id: string): Promise<{ building: CampusBuilding }> {
    return request<{ building: CampusBuilding }>(`/buildings/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
    });
  },

  addWatchlist(entry: {
    fullName: string;
    organization: string;
    reason: string;
  }): Promise<{ entry: WatchlistEntry }> {
    return request<{ entry: WatchlistEntry }>('/watchlist', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  },

  removeWatchlist(id: string): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(`/watchlist/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  authorizeAdmin(
    name: string,
    email: string,
    role: StaffRole,
    gateAssignment: string
  ): Promise<{ admin: PublicAdminSummary }> {
    return request<{ admin: PublicAdminSummary }>('/admins/authorize', {
      method: 'POST',
      body: JSON.stringify({ name, email, role, gateAssignment }),
    });
  },

  toggleAdminGoogle(adminId: string): Promise<{ admin: PublicAdminSummary }> {
    return request<{ admin: PublicAdminSummary }>(
      `/admins/${encodeURIComponent(adminId)}/toggle-google`,
      { method: 'POST' }
    );
  },

  rotateInviteCode(): Promise<{ adminInviteCode: string }> {
    return request<{ adminInviteCode: string }>('/admins/rotate-invite', {
      method: 'POST',
    });
  },

  async updateSessionMeta(
    name: string,
    role: StaffRole,
    gateAssignment: string
  ): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/session', {
      method: 'POST',
      body: JSON.stringify({ name, role, gateAssignment }),
    });
    setStoredToken(res.sessionToken);
    return res;
  },

  clearAllData(): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/reset', { method: 'POST' });
  },
};
