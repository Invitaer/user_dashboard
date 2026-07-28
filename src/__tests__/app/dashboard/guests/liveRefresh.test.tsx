/**
 * Guests page — live cache refresh.
 *
 * Driving scenario: a guest confirms from their own phone while the organizer
 * is ALREADY looking at /dashboard/guests. There is no focus event, no
 * navigation and no local mutation, so nothing but a poll can make the new
 * RSVP status appear. These tests pin that, plus the cache coherence between
 * the guest list and the dashboard stats.
 */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
} from '@tanstack/react-query';
import GuestsPage from '@/app/dashboard/guests/page';
import { LIVE_REFETCH_INTERVAL_MS, queryKeys } from '@/lib/liveQuery';
import { RsvpStatus } from '@/types';
import type { Event, Guest } from '@/types';

jest.mock('@/lib/api', () => ({
  eventsApi: { findAll: jest.fn(), getStats: jest.fn() },
  guestsApi: {
    search: jest.fn(),
    searchIds: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    notifySelected: jest.fn(),
    notifyAll: jest.fn(),
    notifyPending: jest.fn(),
  },
}));

import { eventsApi, guestsApi } from '@/lib/api';

const mockEventsApi = eventsApi as jest.Mocked<typeof eventsApi>;
const mockGuestsApi = guestsApi as jest.Mocked<typeof guestsApi>;

const mockEvent: Event = {
  id: 'event-1',
  name: 'Mi Boda',
  slug: 'mi-boda',
  date: '2026-12-15T00:00:00.000Z',
  eventType: 'wedding',
  location: 'Buenos Aires',
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const makeGuest = (overrides: Partial<Guest> = {}): Guest => ({
  id: 'guest-1',
  name: 'Ana García',
  phone: '+52 55 1234 5678',
  email: 'ana@test.com',
  rsvpStatus: RsvpStatus.PENDING,
  tableId: null,
  invitationSent: false,
  eventId: 'event-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  tickets: 1,
  tableNumber: null,
  additionalPhones: [],
  ...overrides,
});

// retry:false keeps failures deterministic. Everything else stays at its
// default so refetchOnWindowFocus and the page's own refetchInterval are the
// real thing under test, not a test-only override.
function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const utils = render(
    <QueryClientProvider client={client}>
      <GuestsPage />
    </QueryClientProvider>,
  );
  return { ...utils, client };
}

/** Runs the poll timer and lets the resulting refetch settle. */
async function elapsePollInterval() {
  await act(async () => {
    jest.advanceTimersByTime(LIVE_REFETCH_INTERVAL_MS);
    await Promise.resolve();
  });
}

describe('GuestsPage — live status refresh', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    focusManager.setFocused(undefined); // browser-driven default
    mockEventsApi.findAll.mockResolvedValue([mockEvent]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows a guest that confirmed while the page stayed open, with no user interaction', async () => {
    mockGuestsApi.search
      .mockResolvedValueOnce({ data: [makeGuest()], total: 1 })
      .mockResolvedValue({
        data: [makeGuest({ rsvpStatus: RsvpStatus.ACCEPTED })],
        total: 1,
      });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Pendiente')).toBeInTheDocument();
    });

    await elapsePollInterval();

    await waitFor(() => {
      expect(screen.getByText('Confirmada')).toBeInTheDocument();
    });
    expect(screen.queryByText('Pendiente')).not.toBeInTheDocument();
  });

  it('keeps the list rendered during a background refresh instead of flashing the loader', async () => {
    mockGuestsApi.search.mockResolvedValue({ data: [makeGuest()], total: 1 });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    await elapsePollInterval();

    expect(screen.getByText('Ana García')).toBeInTheDocument();
    expect(screen.queryByText(/loading guests/i)).not.toBeInTheDocument();
  });

  it('refetches the guest list when the window regains focus', async () => {
    mockGuestsApi.search.mockResolvedValue({ data: [makeGuest()], total: 1 });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });
    const callsBefore = mockGuestsApi.search.mock.calls.length;

    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    await waitFor(() => {
      expect(mockGuestsApi.search.mock.calls.length).toBeGreaterThan(callsBefore);
    });
  });

  it('stops polling once the page unmounts', async () => {
    mockGuestsApi.search.mockResolvedValue({ data: [makeGuest()], total: 1 });

    const { unmount } = renderPage();
    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    unmount();
    const callsAfterUnmount = mockGuestsApi.search.mock.calls.length;

    await elapsePollInterval();
    await elapsePollInterval();

    expect(mockGuestsApi.search).toHaveBeenCalledTimes(callsAfterUnmount);
  });
});

describe('GuestsPage — cache coherence with the dashboard stats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    focusManager.setFocused(undefined);
    mockEventsApi.findAll.mockResolvedValue([mockEvent]);
  });

  it('invalidates the cached event stats after a guest is deleted', async () => {
    mockGuestsApi.search.mockResolvedValue({ data: [makeGuest()], total: 1 });
    mockGuestsApi.remove.mockResolvedValue(undefined);

    const { client } = renderPage();

    // Pretend /dashboard was visited earlier and left its stats in the cache.
    const statsKey = queryKeys.eventStats('event-1');
    client.setQueryData(statsKey, {
      total: 1,
      notified: 1,
      notConfirmed: 1,
      accepted: 0,
      notAccepted: 0,
    });
    expect(client.getQueryState(statsKey)?.isInvalidated).toBe(false);

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /eliminar/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(client.getQueryState(statsKey)?.isInvalidated).toBe(true);
    });
  });

  it('invalidates the cached event stats after guests are notified', async () => {
    mockGuestsApi.search.mockResolvedValue({ data: [makeGuest()], total: 1 });
    mockGuestsApi.notifyAll.mockResolvedValue({
      status: 'mock',
      pending: true,
      notifiedCount: 1,
      recipients: [],
    });

    const { client } = renderPage();

    const statsKey = queryKeys.eventStats('event-1');
    client.setQueryData(statsKey, {
      total: 1,
      notified: 0,
      notConfirmed: 1,
      accepted: 0,
      notAccepted: 0,
    });

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^notificar todos$/i }));

    await waitFor(() => {
      expect(client.getQueryState(statsKey)?.isInvalidated).toBe(true);
    });
  });
});
