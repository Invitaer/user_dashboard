export const EVENT_TYPES = [
  'wedding',
  'birthday',
  'baby_shower',
  'general',
  'xv_años',
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface Event {
  id: string;
  name: string;
  slug: string;
  date: string;
  eventType: string;
  location: string | null;
  userId: string;
  createdAt: string;
  users?: { id: string; name: string; email: string }[];
}

export interface CreateEventDto {
  name: string;
  slug: string;
  date: string;
  eventType: string;
  location?: string;
}

export interface UpdateEventDto {
  name?: string;
  slug?: string;
  date?: string;
  eventType?: string;
  location?: string;
}

export interface Guest {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  tableId: string | null;
  attendanceConfirmed: boolean;
  invitationSent: boolean;
  eventId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGuestDto {
  name: string;
  phone: string;
  email?: string;
  tableId?: string;
}

export interface UpdateGuestDto {
  name?: string;
  phone?: string;
  email?: string;
  tableId?: string;
  invitationSent?: boolean;
}

export interface ApiError {
  message: string;
  statusCode?: number;
}
