/**
 * Invitation gate — while the checked-out event has no invitation yet, every
 * dashboard section sends the member to the invitation wizard.
 */

import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import InvitationGate from '@/components/InvitationGate';
import { SelectedEventProvider } from '@/contexts/SelectedEventContext';
import type { Event, Invitation } from '@/types';

const mockReplace = jest.fn();
let mockPathname = '/dashboard';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
}));

jest.mock('@/lib/api', () => ({
  eventsApi: { findAll: jest.fn() },
  invitationApi: { get: jest.fn() },
}));

import { eventsApi, invitationApi } from '@/lib/api';

const mockFindAll = eventsApi.findAll as jest.MockedFunction<typeof eventsApi.findAll>;
const mockGet = invitationApi.get as jest.MockedFunction<typeof invitationApi.get>;

const wedding: Event = {
  id: 'event-wedding',
  name: 'Susan Y Nacho',
  slug: 'boda-susan-y-nacho-24-10-2027',
  date: '2027-10-24T00:00:00.000Z',
  eventType: 'wedding',
  location: null,
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function httpError(status: number) {
  return Object.assign(new Error(`Error ${status}`), { status });
}

function renderGate() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SelectedEventProvider>
        <InvitationGate>
          <p>section content</p>
        </InvitationGate>
      </SelectedEventProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPathname = '/dashboard';
  mockFindAll.mockResolvedValue([wedding]);
});

describe('InvitationGate', () => {
  it.each(['/dashboard', '/dashboard/guests'])(
    'sends %s to the wizard and hides it while the invitation is not created',
    async (path) => {
      mockPathname = path;
      mockGet.mockRejectedValue(httpError(404));
      renderGate();

      await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/dashboard/invitacion'));
      expect(screen.queryByText('section content')).not.toBeInTheDocument();
    },
  );

  it('shows the wizard page itself without redirecting', async () => {
    mockPathname = '/dashboard/invitacion';
    mockGet.mockRejectedValue(httpError(404));
    renderGate();

    expect(await screen.findByText('section content')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('lets every section through once the invitation exists', async () => {
    mockGet.mockResolvedValue({} as Invitation);
    renderGate();

    expect(await screen.findByText('section content')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not trap an event type that has no design to create', async () => {
    mockFindAll.mockResolvedValue([{ ...wedding, eventType: 'birthday' }]);
    mockGet.mockRejectedValue(httpError(404));
    renderGate();

    expect(await screen.findByText('section content')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not block the dashboard when the invitation fails for another reason', async () => {
    mockGet.mockRejectedValue(httpError(500));
    renderGate();

    expect(await screen.findByText('section content')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('lets the sections through when there is no event checked out', async () => {
    mockFindAll.mockResolvedValue([]);
    renderGate();

    expect(await screen.findByText('section content')).toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
