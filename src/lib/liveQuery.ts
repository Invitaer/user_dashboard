/**
 * Query keys and refresh cadence for data that changes OUTSIDE this app.
 *
 * A guest confirms from their own phone. The organizer's browser therefore
 * never sees a mutation, a navigation, or a focus event when an RSVP flips —
 * `refetchOnWindowFocus` only covers RE-ENTERING the tab.
 *
 * The primary mechanism is now the SSE stream in `useGuestRsvpStream`, which
 * pushes the change as it happens. This interval is the FALLBACK for cases the
 * stream cannot survive: proxies that buffer or drop long-lived connections,
 * captive corporate networks, and browsers without `EventSource`. It is
 * deliberately slow — with the stream working it should never be the thing
 * that surfaces a change.
 *
 * `refetchIntervalInBackground` stays at its default (false), so a hidden tab
 * costs nothing: the poll only runs while the page is actually being watched.
 *
 * The keys live here rather than inline at each call site so the guests page,
 * the dashboard stats and the stream cannot drift apart and silently stop
 * invalidating each other.
 */

export const LIVE_REFETCH_INTERVAL_MS = 60_000;

export interface GuestPageParams {
  search: string | undefined;
  page: number;
  limit: number;
}

export const queryKeys = {
  events: ['events'] as const,

  /** Invalidation root: matches every guest page, for any event/filter/page. */
  guests: ['guests'] as const,

  guestPage: (eventId: string, params: GuestPageParams) =>
    ['guests', eventId, params] as const,

  eventStats: (eventId: string) => ['event-stats', eventId] as const,

  invitation: (eventId: string) => ['invitation', eventId] as const,

  invitationOriginal: (eventId: string) => ['invitation', eventId, 'original'] as const,
};
