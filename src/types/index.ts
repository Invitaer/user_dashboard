export const EVENT_TYPES = [
  'wedding',
  'birthday',
  'baby_shower',
  'general',
  'xv_años',
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export enum RsvpStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
}

export interface EventStats {
  total: number;
  notified: number;
  notConfirmed: number;
  accepted: number;
  notAccepted: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
}

/**
 * No token here on purpose: it never leaves the httpOnly cookie, so nothing in
 * this app — or in an XSS running inside it — can read the credential.
 */
export interface AuthResponse {
  user: User;
}

export interface Event {
  id: string;
  name: string;
  slug: string;
  date: string;
  eventType: string;
  // Invitation design for the event type; null when the type has none yet.
  design?: string | null;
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
  rsvpStatus: RsvpStatus;
  invitationSent: boolean;
  eventId: string;
  createdAt: string;
  updatedAt: string;
  tickets: number;
  tableNumber: number | null;
  additionalPhones: string[];
}

export interface CreateGuestDto {
  name: string;
  phone: string;
  email?: string;
  tableId?: string;
  tickets?: number;
  tableNumber?: number;
  additionalPhones?: string[];
}

export interface UpdateGuestDto {
  name?: string;
  phone?: string;
  email?: string;
  tableId?: string;
  invitationSent?: boolean;
  rsvpStatus?: RsvpStatus;
  tickets?: number;
  tableNumber?: number;
  additionalPhones?: string[];
}

export interface ApiError {
  message: string;
  statusCode?: number;
}

// Server-side paginated response shape (guests search + pagination).
export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

// Response of the guest notification endpoints. PENDING: the backend delivery
// (WhatsApp/SMS/Mail) is still mocked — `status: 'mock'` flags that.
export interface NotificationResult {
  status: 'mock';
  pending: true;
  notifiedCount: number;
  recipients: { id: string; name: string; phone: string }[];
}

// Invitation content contract (see documentacion/templates-genericos.md). The
// API rejects unknown keys everywhere except inside a section's `data`.
export interface InvitationSection {
  type: string;
  enabled: boolean;
  order: number;
  data: Record<string, unknown>;
}

export interface Invitation {
  metadata: { slug: string; eventType: string; design?: string; language: string };
  theme: { bgBase: string; bgCard: string; accent: string; text: string };
  assets: { heroImage?: string | null; music?: string | null };
  settings: { whatsappNumber: string; mapsUrl: string; musicAutoplay: boolean };
  sections: InvitationSection[];
}
