import { getToken } from './auth';
import type {
  AuthResponse,
  CreateEventDto,
  CreateGuestDto,
  Event,
  Guest,
  UpdateEventDto,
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

  findOne: (id: string) => request<Event>(`/admin/events/${id}`),

  create: (data: CreateEventDto) =>
    request<Event>('/admin/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateEventDto) =>
    request<Event>(`/user/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    request<void>(`/admin/events/${id}`, { method: 'DELETE' }),
};

export const guestsApi = {
  findAll: (eventId: string, page = 1, limit = 20) =>
    request<Guest[]>(`/admin/events/${eventId}/guests?page=${page}&limit=${limit}`),

  findOne: (eventId: string, id: string) =>
    request<Guest>(`/admin/events/${eventId}/guests/${id}`),

  create: (eventId: string, data: CreateGuestDto) =>
    request<Guest>(`/admin/events/${eventId}/guests`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (eventId: string, id: string, data: UpdateGuestDto) =>
    request<Guest>(`/admin/events/${eventId}/guests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  remove: (eventId: string, id: string) =>
    request<void>(`/admin/events/${eventId}/guests/${id}`, { method: 'DELETE' }),
};
