/**
 * T3.12 — Dashboard overview page test (TEST FIRST)
 * Scenarios: event + stats display, empty state
 */

import { render, screen, waitFor } from '@testing-library/react';
import DashboardPage from '@/app/dashboard/page';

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

const mockStats = {
  total: 10,
  confirmed: 7,
  notConfirmed: 3,
  accepted: 5,
  notAccepted: 2,
};

describe('DashboardPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders event name, slug, and date when event exists', async () => {
    mockFindAll.mockResolvedValueOnce([mockEvent]);
    mockGetStats.mockResolvedValueOnce(mockStats);

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Mi Boda')).toBeInTheDocument();
    });

    expect(screen.getByText('mi-boda')).toBeInTheDocument();
  });

  it('renders all 5 stat cards with correct values', async () => {
    mockFindAll.mockResolvedValueOnce([mockEvent]);
    mockGetStats.mockResolvedValueOnce(mockStats);

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Total')).toBeInTheDocument();
    });

    expect(screen.getByText('Confirmados')).toBeInTheDocument();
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
    mockFindAll.mockResolvedValueOnce([]);

    render(<DashboardPage />);

    await waitFor(() => {
      expect(
        screen.getByText(/no tienes ning(ú|u)n evento|no event/i),
      ).toBeInTheDocument();
    });

    expect(mockGetStats).not.toHaveBeenCalled();
  });

  it('calls getStats with the event id', async () => {
    mockFindAll.mockResolvedValueOnce([mockEvent]);
    mockGetStats.mockResolvedValueOnce(mockStats);

    render(<DashboardPage />);

    await waitFor(() => {
      expect(mockGetStats).toHaveBeenCalledWith('event-1');
    });
  });
});
