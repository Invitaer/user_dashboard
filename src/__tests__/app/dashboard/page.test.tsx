/**
 * Dashboard overview page — now backed by @tanstack/react-query.
 * Scenarios: event + stats display, empty state, and refetch-on-window-focus.
 */

import { render, screen, waitFor, act } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
} from '@tanstack/react-query';
import DashboardPage from '@/app/dashboard/page';
import { LIVE_REFETCH_INTERVAL_MS } from '@/lib/liveQuery';
import type { EventStats } from '@/types';

// Mock the API module
jest.mock('@/lib/api', () => ({
  eventsApi: {
    findAll: jest.fn(),
    getStats: jest.fn(),
  },
}));

import { eventsApi } from '@/lib/api';

const mockFindAll = eventsApi.findAll as jest.MockedFunction<typeof eventsApi.findAll>;
const mockGetStats = eventsApi.getStats as jest.MockedFunction<typeof eventsApi.getStats>;

const mockEvent = {
  id: 'event-1',
  name: 'Mi Boda',
  slug: 'mi-boda',
  date: '2026-12-15T00:00:00.000Z',
  eventType: 'wedding',
  location: 'Buenos Aires',
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

// Typed on purpose: an untyped literal let `confirmed` linger here after the
// API renamed the field to `notified`, so the "Notificados" card silently
// rendered undefined instead of failing.
const mockStats: EventStats = {
  total: 10,
  notified: 7,
  notConfirmed: 3,
  accepted: 5,
  notAccepted: 2,
};

// Each test gets a fresh client. retry:false keeps failures deterministic;
// refetchOnWindowFocus stays at its default (true) so the focus test is real.
function renderDashboard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DashboardPage />
    </QueryClientProvider>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    focusManager.setFocused(undefined); // reset to browser-driven default
  });

  it('renders event name, slug, and date when event exists', async () => {
    mockFindAll.mockResolvedValue([mockEvent]);
    mockGetStats.mockResolvedValue(mockStats);

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Mi Boda')).toBeInTheDocument();
    });
    expect(screen.getByText('mi-boda')).toBeInTheDocument();
    // The API sends the stored wall clock as UTC; a local-time render would show
    // the 14th in any zone behind UTC.
    expect(screen.getByText('15 de diciembre de 2026')).toBeInTheDocument();
  });

  it('renders all 5 stat cards with correct values', async () => {
    mockFindAll.mockResolvedValue([mockEvent]);
    mockGetStats.mockResolvedValue(mockStats);

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Total')).toBeInTheDocument();
    });

    expect(screen.getByText('Notificados')).toBeInTheDocument();
    expect(screen.getByText('No Confirmados')).toBeInTheDocument();
    expect(screen.getByText('Aceptaron')).toBeInTheDocument();
    expect(screen.getByText('No Aceptaron')).toBeInTheDocument();

    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('renders empty-state message when no events exist', async () => {
    mockFindAll.mockResolvedValue([]);

    renderDashboard();

    await waitFor(() => {
      expect(
        screen.getByText(/no tienes ning(ú|u)n evento|no event/i),
      ).toBeInTheDocument();
    });

    expect(mockGetStats).not.toHaveBeenCalled();
  });

  it('calls getStats with the event id', async () => {
    mockFindAll.mockResolvedValue([mockEvent]);
    mockGetStats.mockResolvedValue(mockStats);

    renderDashboard();

    await waitFor(() => {
      expect(mockGetStats).toHaveBeenCalledWith('event-1');
    });
  });

  it('refreshes the stats on an interval while the page stays open', async () => {
    jest.useFakeTimers();
    try {
      mockFindAll.mockResolvedValue([mockEvent]);
      mockGetStats
        .mockResolvedValueOnce(mockStats)
        .mockResolvedValue({ ...mockStats, accepted: 6, notConfirmed: 2 });

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Mi Boda')).toBeInTheDocument();
      });
      expect(screen.getByText('5')).toBeInTheDocument(); // Aceptaron

      // Nobody touched the tab — a guest confirmed from their own phone.
      await act(async () => {
        jest.advanceTimersByTime(LIVE_REFETCH_INTERVAL_MS);
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(screen.getByText('6')).toBeInTheDocument();
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('refetches events and stats when the window regains focus', async () => {
    mockFindAll.mockResolvedValue([mockEvent]);
    mockGetStats.mockResolvedValue(mockStats);

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Mi Boda')).toBeInTheDocument();
    });

    const findAllBefore = mockFindAll.mock.calls.length;
    const getStatsBefore = mockGetStats.mock.calls.length;

    // Simulate leaving and returning to the tab.
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    await waitFor(() => {
      expect(mockFindAll.mock.calls.length).toBeGreaterThan(findAllBefore);
      expect(mockGetStats.mock.calls.length).toBeGreaterThan(getStatsBefore);
    });
  });
});
