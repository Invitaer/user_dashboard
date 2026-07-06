import { getToken, logout } from './auth';
import type {
  AuthResponse,
  CreateGuestDto,
  Event,
  EventStats,
  Guest,
  NotificationResult,
  PaginatedResult,
  UpdateGuestDto,
  User,
} from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers ?? {}),
  };

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  if (!res.ok) {
    if (res.status === 401) {
      logout();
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
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string) =>
    request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),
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
