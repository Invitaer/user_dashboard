/**
 * SSE stream hook — the near-zero-latency path.
 *
 * Polling still exists as a fallback (see liveQuery.ts), but this is what makes
 * a confirmation show up the moment the guest taps it.
 */

import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useGuestRsvpStream } from '@/hooks/useGuestRsvpStream';
import { queryKeys } from '@/lib/liveQuery';
import { RsvpStatus } from '@/types';
import type { Guest, PaginatedResult } from '@/types';

// jsdom ships no EventSource, so stand one up that the test can drive.
class FakeEventSource {
  static instances: FakeEventSource[] = [];

  url: string;
  withCredentials: boolean;
  closed = false;
  private listeners = new Map<string, ((event: MessageEvent) => void)[]>();

  constructor(url: string, init?: { withCredentials?: boolean }) {
    this.url = url;
    this.withCredentials = init?.withCredentials ?? false;
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, handler: (event: MessageEvent) => void) {
    const existing = this.listeners.get(type) ?? [];
    this.listeners.set(type, [...existing, handler]);
  }

  close() {
    this.closed = true;
  }

  /** Drives a server frame into the hook. */
  emit(type: string, data: unknown) {
    this.emitRaw(type, JSON.stringify(data));
  }

  /** Same, but without serialising — used to feed a malformed body. */
  emitRaw(type: string, raw: string) {
    (this.listeners.get(type) ?? []).forEach((handler) =>
      handler({ data: raw } as MessageEvent),
    );
  }
}

beforeEach(() => {
  FakeEventSource.instances = [];
  (globalThis as { EventSource?: unknown }).EventSource = FakeEventSource;
});

function renderStream(eventId: string | null) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidate = jest.spyOn(client, 'invalidateQueries');

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  const view = renderHook(() => useGuestRsvpStream(eventId), { wrapper });
  return { ...view, client, invalidate };
}

describe('useGuestRsvpStream', () => {
  it('opens the stream for the event with credentials, so the cookie is attached', () => {
    renderStream('event-1');

    const [source] = FakeEventSource.instances;
    expect(source.url).toContain('/user/events/event-1/guests/stream');
    // EventSource cannot set an Authorization header — this flag is the ONLY
    // reason the httpOnly session cookie rides along.
    expect(source.withCredentials).toBe(true);
  });

  it('opens nothing until the event id is known', () => {
    renderStream(null);
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it('invalidates the guest list and the stats when an RSVP arrives', () => {
    const { invalidate } = renderStream('event-1');
    invalidate.mockClear();

    act(() => {
      FakeEventSource.instances[0].emit('guest-rsvp', {
        eventId: 'event-1',
        guestId: 'guest-1',
        rsvpStatus: 'ACCEPTED',
      });
    });

    // Refetch rather than patch the cached row: `total`, the page contents and
    // the stat counters are all server-derived, and a local edit would desync
    // them from the server's view.
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.guests });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: queryKeys.eventStats('event-1'),
    });
  });

  it('ignores heartbeat frames, which exist only to hold the connection open', () => {
    const { invalidate } = renderStream('event-1');
    invalidate.mockClear();

    act(() => {
      FakeEventSource.instances[0].emit('heartbeat', {});
    });

    expect(invalidate).not.toHaveBeenCalled();
  });

  describe('optimistic patch — what makes it feel instant', () => {
    const guestPageKey = queryKeys.guestPage('event-1', {
      search: undefined,
      page: 1,
      limit: 10,
    });

    const makeGuest = (overrides: Partial<Guest> = {}): Guest => ({
      id: 'guest-1',
      name: 'Ana García',
      phone: '+5491100000000',
      email: 'ana@test.com',
      rsvpStatus: RsvpStatus.PENDING,
      tableId: null,
      invitationSent: true,
      eventId: 'event-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      tickets: 1,
      tableNumber: null,
      additionalPhones: [],
      ...overrides,
    });

    it('flips the cached row from the frame itself, without waiting for a refetch', () => {
      const { client } = renderStream('event-1');
      client.setQueryData<PaginatedResult<Guest>>(guestPageKey, {
        data: [makeGuest()],
        total: 1,
      });

      act(() => {
        FakeEventSource.instances[0].emit('guest-rsvp', {
          eventId: 'event-1',
          guestId: 'guest-1',
          rsvpStatus: 'ACCEPTED',
        });
      });

      // The frame already carries guestId + rsvpStatus, so the badge can change
      // now instead of after a network round-trip.
      const patched = client.getQueryData<PaginatedResult<Guest>>(guestPageKey);
      expect(patched?.data[0].rsvpStatus).toBe('ACCEPTED');
    });

    it('leaves the server-derived total alone', () => {
      const { client } = renderStream('event-1');
      client.setQueryData<PaginatedResult<Guest>>(guestPageKey, {
        data: [makeGuest()],
        total: 37,
      });

      act(() => {
        FakeEventSource.instances[0].emit('guest-rsvp', {
          eventId: 'event-1',
          guestId: 'guest-1',
          rsvpStatus: 'DECLINED',
        });
      });

      expect(client.getQueryData<PaginatedResult<Guest>>(guestPageKey)?.total).toBe(37);
    });

    it('still invalidates, so the authoritative numbers catch up behind the patch', () => {
      const { client, invalidate } = renderStream('event-1');
      client.setQueryData<PaginatedResult<Guest>>(guestPageKey, {
        data: [makeGuest()],
        total: 1,
      });
      invalidate.mockClear();

      act(() => {
        FakeEventSource.instances[0].emit('guest-rsvp', {
          eventId: 'event-1',
          guestId: 'guest-1',
          rsvpStatus: 'ACCEPTED',
        });
      });

      expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.guests });
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: queryKeys.eventStats('event-1'),
      });
    });

    it('does not invent a row for a guest that is not on any cached page', () => {
      const { client } = renderStream('event-1');
      client.setQueryData<PaginatedResult<Guest>>(guestPageKey, {
        data: [makeGuest()],
        total: 1,
      });

      act(() => {
        FakeEventSource.instances[0].emit('guest-rsvp', {
          eventId: 'event-1',
          guestId: 'guest-on-another-page',
          rsvpStatus: 'ACCEPTED',
        });
      });

      const cached = client.getQueryData<PaginatedResult<Guest>>(guestPageKey);
      expect(cached?.data).toHaveLength(1);
      expect(cached?.data[0].id).toBe('guest-1');
      expect(cached?.data[0].rsvpStatus).toBe('PENDING');
    });

    it('survives a frame that arrives before any guest page is cached', () => {
      renderStream('event-1');

      expect(() =>
        act(() => {
          FakeEventSource.instances[0].emit('guest-rsvp', {
            eventId: 'event-1',
            guestId: 'guest-1',
            rsvpStatus: 'ACCEPTED',
          });
        }),
      ).not.toThrow();
    });

    it('ignores a malformed frame instead of corrupting the cache', () => {
      const { client } = renderStream('event-1');
      client.setQueryData<PaginatedResult<Guest>>(guestPageKey, {
        data: [makeGuest()],
        total: 1,
      });

      act(() => {
        (
          FakeEventSource.instances[0] as unknown as {
            emitRaw: (t: string, raw: string) => void;
          }
        ).emitRaw('guest-rsvp', 'not json');
      });

      expect(
        client.getQueryData<PaginatedResult<Guest>>(guestPageKey)?.data[0].rsvpStatus,
      ).toBe('PENDING');
    });
  });

  it('closes the connection on unmount instead of leaking it', () => {
    const { unmount } = renderStream('event-1');

    unmount();

    expect(FakeEventSource.instances[0].closed).toBe(true);
  });

  it('reopens against the new event when the id changes', () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { rerender } = renderHook(
      ({ id }: { id: string }) => useGuestRsvpStream(id),
      { wrapper, initialProps: { id: 'event-1' } },
    );

    rerender({ id: 'event-2' });

    expect(FakeEventSource.instances).toHaveLength(2);
    expect(FakeEventSource.instances[0].closed).toBe(true);
    expect(FakeEventSource.instances[1].url).toContain('event-2');
  });

  it('does not throw where EventSource is unavailable', () => {
    delete (globalThis as { EventSource?: unknown }).EventSource;

    expect(() => renderStream('event-1')).not.toThrow();
  });
});
