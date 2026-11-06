/**
 * "Mis Eventos" checkout — the member picks one of their events in the sidebar
 * and every dashboard section (Inicio, Invitados, Invitación) follows it.
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Sidebar from '@/components/Sidebar';
import DashboardPage from '@/app/dashboard/page';
import GuestsPage from '@/app/dashboard/guests/page';
import {
  SELECTED_EVENT_STORAGE_KEY,
  SelectedEventProvider,
} from '@/contexts/SelectedEventContext';
import type { Event, EventStats } from '@/types';

jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { name: 'Nacho', email: 'nacho@x.com' }, logout: jest.fn() }),
}));

jest.mock('@/hooks/useGuestRsvpStream', () => ({
  useGuestRsvpStream: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  eventsApi: { findAll: jest.fn(), getStats: jest.fn() },
  guestsApi: { search: jest.fn() },
}));

import { eventsApi, guestsApi } from '@/lib/api';

const mockEventsApi = eventsApi as jest.Mocked<typeof eventsApi>;
const mockGuestsApi = guestsApi as jest.Mocked<typeof guestsApi>;

const wedding: Event = {
  id: 'event-wedding',
  name: 'Susan Y Nacho',
  slug: 'boda-susan-y-nacho-24-10-2027',
  date: '2027-10-24T12:00:00.000Z',
  eventType: 'wedding',
  location: null,
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const xv: Event = {
  ...wedding,
  id: 'event-xv',
  name: 'Areli Guzman',
  slug: 'xv-anos-areli-guzman-17-10-2029',
  eventType: 'xv_años',
};

const stats: EventStats = { total: 0, notified: 0, notConfirmed: 0, accepted: 0, notAccepted: 0 };

function renderDashboard(page: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SelectedEventProvider>
        <Sidebar />
        {page}
      </SelectedEventProvider>
    </QueryClientProvider>,
  );
}

const myEvents = () => screen.getByRole('button', { name: 'Mis Eventos' });

async function checkout(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  await user.click(myEvents());
  await user.click(screen.getByRole('option', { name }));
}

describe('Mis Eventos', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    // jsdom has no matchMedia; a desktop viewport keeps the drawer open.
    window.matchMedia = jest.fn().mockReturnValue({ matches: false });
    mockEventsApi.findAll.mockResolvedValue([wedding, xv]);
    mockEventsApi.getStats.mockResolvedValue(stats);
    mockGuestsApi.search.mockResolvedValue({ data: [], total: 0 });
  });

  it('lists every assigned event with the first one checked out by default', async () => {
    renderDashboard(<DashboardPage />);

    expect(await screen.findByRole('button', { name: 'Mis Eventos' })).toHaveTextContent(
      wedding.slug,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Susan Y Nacho' })).toBeInTheDocument();
  });

  it('switches Inicio to the checked-out event and remembers the choice', async () => {
    const user = userEvent.setup();
    renderDashboard(<DashboardPage />);

    await screen.findByRole('button', { name: 'Mis Eventos' });
    await checkout(user, /Areli Guzman/);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Areli Guzman' }),
    ).toBeInTheDocument();
    expect(myEvents()).toHaveTextContent(xv.slug);
    await waitFor(() => expect(mockEventsApi.getStats).toHaveBeenCalledWith(xv.id));
    expect(window.localStorage.getItem(SELECTED_EVENT_STORAGE_KEY)).toBe(xv.id);
  });

  it('switches Invitados to the guests of the checked-out event', async () => {
    const user = userEvent.setup();
    renderDashboard(<GuestsPage />);

    await waitFor(() =>
      expect(mockGuestsApi.search).toHaveBeenCalledWith(wedding.id, expect.anything()),
    );
    await checkout(user, /Areli Guzman/);

    await waitFor(() =>
      expect(mockGuestsApi.search).toHaveBeenCalledWith(xv.id, expect.anything()),
    );
  });

  it('restores the remembered event on the next visit', async () => {
    window.localStorage.setItem(SELECTED_EVENT_STORAGE_KEY, xv.id);
    renderDashboard(<DashboardPage />);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Areli Guzman' }),
    ).toBeInTheDocument();
  });

  it('falls back to the first event when the remembered one is no longer assigned', async () => {
    window.localStorage.setItem(SELECTED_EVENT_STORAGE_KEY, 'event-removed');
    renderDashboard(<DashboardPage />);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Susan Y Nacho' }),
    ).toBeInTheDocument();
  });
});
