'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/liveQuery';
import type { Guest, PaginatedResult, RsvpStatus } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

/** Shape pushed by the API on the `guest-rsvp` channel. */
interface GuestRsvpFrame {
  eventId: string;
  guestId: string;
  rsvpStatus: RsvpStatus;
  at: string;
}

function parseFrame(raw: unknown): GuestRsvpFrame | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as GuestRsvpFrame;
    return parsed?.guestId && parsed?.rsvpStatus ? parsed : null;
  } catch {
    // A malformed frame must not take the cache — or the stream — down with it.
    return null;
  }
}

/**
 * Subscribes to server-pushed RSVP changes for one event.
 *
 * This is the near-zero-latency path: the API publishes the moment a guest
 * confirms, so the dashboard updates without waiting for the next poll. The
 * polling in `liveQuery.ts` stays on as a fallback for networks and proxies
 * that break long-lived connections.
 *
 * `withCredentials` is load-bearing. `EventSource` cannot set an Authorization
 * header, which is the entire reason the session moved to an httpOnly cookie —
 * without this flag the browser omits it and the stream 401s.
 */
export function useGuestRsvpStream(eventId: string | null): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!eventId) return;
    // Absent in non-browser rendering and in older embedded webviews. Polling
    // still covers those, so a missing EventSource degrades rather than breaks.
    if (typeof EventSource === 'undefined') return;

    const source = new EventSource(
      `${API_URL}/user/events/${eventId}/guests/stream`,
      { withCredentials: true },
    );

    const handleChange = (event: MessageEvent) => {
      const frame = parseFrame(event.data);

      // Paint FIRST, from the frame itself. The badge only needs guestId and
      // rsvpStatus, both of which already arrived — making it wait for the
      // refetch below would charge a full network round-trip for a change we
      // can already render.
      if (frame) {
        queryClient.setQueriesData<PaginatedResult<Guest>>(
          { queryKey: queryKeys.guests },
          (cached) => {
            if (!cached?.data) return cached;
            const index = cached.data.findIndex((g) => g.id === frame.guestId);
            // Guest sits on a page we have not cached, or none at all — there
            // is nothing to paint, and inventing a row would be a lie.
            if (index === -1) return cached;

            const data = [...cached.data];
            data[index] = { ...data[index], rsvpStatus: frame.rsvpStatus };
            // `total` is untouched on purpose: an RSVP changes a status, not
            // how many guests match the filter.
            return { ...cached, data };
          },
        );
      }

      // Then reconcile. The counters (and `total`, and which guests belong on
      // this page) are server-derived and cannot be recomputed from a single
      // frame — we do not know the status the guest is moving FROM. So they
      // land one round-trip behind the badge rather than being guessed wrong.
      queryClient.invalidateQueries({ queryKey: queryKeys.guests });
      queryClient.invalidateQueries({ queryKey: queryKeys.eventStats(eventId) });
    };

    source.addEventListener('guest-rsvp', handleChange);

    // `heartbeat` frames carry nothing — they only keep proxies from culling an
    // idle connection, so they are deliberately not handled here.

    return () => source.close();
  }, [eventId, queryClient]);
}
