import { logout } from './auth';
import type {
  AuthResponse,
  CreateGuestDto,
  Event,
  EventStats,
  Guest,
  Invitation,
  NotificationResult,
  PaginatedResult,
  UpdateGuestDto,
  User,
} from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

interface RequestOptions extends RequestInit {
  /**
   * Whether a 401 means "the session expired" (default) or simply "not signed
   * in". Probes that RUN on unauthenticated routes must opt out: ending the
   * session there redirects to /login, which remounts the caller, which probes
   * again — an infinite reload loop.
   */
  endSessionOn401?: boolean;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  // Destructured so it never reaches fetch as a bogus init field.
  const { endSessionOn401 = true, ...init } = options;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(init.headers ?? {}),
  };

  // The session is an httpOnly cookie, so JS can no longer read the JWT to
  // build an Authorization header — the browser attaches it instead, and only
  // when `credentials` says so. This also requires the API to answer with an
  // explicit CORS origin: a wildcard is invalid alongside credentials.
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    if (res.status === 401) {
      if (endSessionOn401) logout();
      return undefined as T;
    }

    let message = `Error ${res.status}`;
    try {
      const body = await res.json();
      message = body.message ?? message;
    } catch {
      // ignore
    }
    const err = new Error(message) as Error & { status: number };
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// Redirects to /auth/${provider}/user — the user_dashboard OAuth flow (not /auth/${provider})
export function initiateOAuth(provider: 'google' | 'facebook'): void {
  window.location.href = `${API_URL}/auth/${provider}/user`;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/user/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string) =>
    request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),

  /**
   * Escape hatch for a confirmation link that expired or never arrived. Runs
   * on /login with no session by definition, so it opts out of the expiry path
   * for the same reason `me()` does.
   *
   * The API answers a constant 202 whether or not the address exists — there
   * is nothing here to branch on, and the UI must not invent a difference.
   */
  resendVerification: (email: string) =>
    request<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
      endSessionOn401: false,
    }),

  /**
   * Identity of the current session — the client can no longer decode the JWT.
   * Resolves undefined when nobody is signed in; a 401 here is an ANSWER, not
   * an expiry, because this runs on /login too.
   */
  me: () => request<User>('/auth/user/me', { endSessionOn401: false }),

  /** Clearing an httpOnly cookie is only possible server-side. */
  logout: () => request<{ success: boolean }>('/auth/user/logout', { method: 'POST' }),
};

export const eventsApi = {
  findAll: () => request<Event[]>('/user/events'),

  findOne: (id: string) => request<Event>(`/user/events/${id}`),

  getStats: (id: string) => request<EventStats>(`/user/events/${id}/stats`),

  update: (id: string, data: Partial<Event>) =>
    request<Event>(`/user/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};

export const invitationApi = {
  // 404 until the invitation content is published for the event.
  get: (eventId: string) => request<Invitation>(`/user/events/${eventId}/invitation`),

  // The invitation as first stored for the event; 404 when it never had one.
  getOriginal: (eventId: string) =>
    request<Invitation>(`/user/events/${eventId}/invitation/original`),

  save: (eventId: string, invitation: Invitation) =>
    request<Invitation>(`/user/events/${eventId}/invitation`, {
      method: 'PUT',
      body: JSON.stringify(invitation),
    }),
};

export const guestsApi = {
  findAll: (eventId: string) =>
    request<Guest[]>(`/user/events/${eventId}/guests`),

  // Server-side search + pagination — `{data,total}`.
  search: (
    eventId: string,
    { search, page = 1, limit = 10 }: { search?: string; page?: number; limit?: number },
  ) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    params.set('page', String(page));
    params.set('limit', String(limit));
    return request<PaginatedResult<Guest>>(
      `/user/events/${eventId}/guests?${params.toString()}`,
    );
  },

  // All guest ids matching the current filter (unpaginated) — Gmail-style select-all.
  searchIds: (eventId: string, search?: string) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    const query = params.toString();
    return request<string[]>(
      `/user/events/${eventId}/guests/ids${query ? `?${query}` : ''}`,
    );
  },

  findOne: (eventId: string, id: string) =>
    request<Guest>(`/user/events/${eventId}/guests/${id}`),

  create: (eventId: string, data: CreateGuestDto) =>
    request<Guest>(`/user/events/${eventId}/guests`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (eventId: string, id: string, data: UpdateGuestDto) =>
    request<Guest>(`/user/events/${eventId}/guests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  remove: (eventId: string, id: string) =>
    request<void>(`/user/events/${eventId}/guests/${id}`, { method: 'DELETE' }),

  // Notifications. Backend delivery is mocked/pending — see NotificationResult.
  notifySelected: (eventId: string, guestIds: string[]) =>
    request<NotificationResult>(`/user/events/${eventId}/guests/notify`, {
      method: 'POST',
      body: JSON.stringify({ guestIds }),
    }),

  notifyAll: (eventId: string, search?: string) =>
    request<NotificationResult>(`/user/events/${eventId}/guests/notify-all`, {
      method: 'POST',
      body: JSON.stringify(search ? { search } : {}),
    }),

  notifyPending: (eventId: string, search?: string) =>
    request<NotificationResult>(
      `/user/events/${eventId}/guests/notify-pending`,
      { method: 'POST', body: JSON.stringify(search ? { search } : {}) },
    ),
};
