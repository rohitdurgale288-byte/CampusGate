import type {
  AuthSession,
  BootstrapResponse,
  CampusBuilding,
  PublicAdminSummary,
  StaffRole,
  VisitorRecord,
  WatchlistEntry,
} from '../types/visitor';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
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

  signInVisitor(name: string, email: string): Promise<{ session: AuthSession }> {
    return request<{ session: AuthSession }>('/auth/visitor', {
      method: 'POST',
      body: JSON.stringify({ name, email }),
    });
  },

  signInWithGoogle(params: {
    credential?: string;
    accessToken?: string;
    mode: 'visitor' | 'admin';
    inviteCode?: string;
    role?: StaffRole;
    gateAssignment?: string;
  }): Promise<{ session: AuthSession }> {
    return request<{ session: AuthSession }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  registerAdmin(params: {
    name: string;
    email: string;
    password: string;
    role: StaffRole;
    gateAssignment: string;
    inviteCode?: string;
  }): Promise<{ session: AuthSession }> {
    return request<{ session: AuthSession }>('/auth/admin/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  loginAdmin(email: string, password: string): Promise<{ session: AuthSession }> {
    return request<{ session: AuthSession }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  logout(): Promise<{ ok: boolean }> {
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

  updateSessionMeta(
    name: string,
    role: StaffRole,
    gateAssignment: string
  ): Promise<{ session: AuthSession }> {
    return request<{ session: AuthSession }>('/session', {
      method: 'POST',
      body: JSON.stringify({ name, role, gateAssignment }),
    });
  },

  clearAllData(): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>('/reset', { method: 'POST' });
  },
};
