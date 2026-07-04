/**
 * T3.18 — GuestsPage test (TEST FIRST)
 * Scenarios: loads guests, opens create modal, opens edit modal, delete confirm
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GuestsPage from '@/app/dashboard/guests/page';
import { RsvpStatus } from '@/types';
import type { Guest, Event } from '@/types';

jest.mock('@/lib/api', () => ({
  eventsApi: {
    findAll: jest.fn(),
  },
  guestsApi: {
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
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

const mockGuest: Guest = {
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
};

describe('GuestsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    mockEventsApi.findAll.mockReturnValue(new Promise(() => {})); // never resolves
    render(<GuestsPage />);

    expect(screen.getByText(/loading guests/i)).toBeInTheDocument();
  });

  it('renders guest list after loading', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.findAll.mockResolvedValueOnce([mockGuest]);

    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    expect(mockGuestsApi.findAll).toHaveBeenCalledWith('event-1');
  });

  it('renders empty state when no guests', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.findAll.mockResolvedValueOnce([]);

    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getByText(/no guests yet/i)).toBeInTheDocument();
    });
  });

  it('renders error when no event found', async () => {
    mockEventsApi.findAll.mockResolvedValueOnce([]);

    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  it('opens create modal when "Nuevo invitado" button is clicked', async () => {
    const user = userEvent.setup();
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.findAll.mockResolvedValueOnce([mockGuest]);

    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /nuevo invitado/i }));

    // Modal dialog should be visible (GuestFormModal renders a dialog role)
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    // The modal heading "Nuevo invitado" appears inside the dialog
    expect(screen.getByRole('heading', { name: /nuevo invitado/i })).toBeInTheDocument();
  });

  it('opens edit modal when Edit button is clicked', async () => {
    const user = userEvent.setup();
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.findAll.mockResolvedValueOnce([mockGuest]);

    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /editar/i }));

    expect(screen.getByText('Editar invitado')).toBeInTheDocument();
    // Pre-filled name
    expect(screen.getByDisplayValue('Ana García')).toBeInTheDocument();
  });

  it('calls guestsApi.create and adds guest to list on form submit', async () => {
    const user = userEvent.setup();
    const newGuest: Guest = { ...mockGuest, id: 'guest-new', name: 'Carlos Ruiz', tickets: 1, tableNumber: null, additionalPhones: [] };
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.findAll.mockResolvedValueOnce([mockGuest]);
    mockGuestsApi.create.mockResolvedValueOnce(newGuest);

    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    // Open create modal
    await user.click(screen.getByRole('button', { name: /nuevo invitado/i }));

    await user.type(screen.getByLabelText(/nombre/i), 'Carlos Ruiz');
    await user.type(screen.getByLabelText(/teléfono/i), '+52 55 0000 0000');

    await user.click(screen.getByRole('button', { name: /crear invitado/i }));

    await waitFor(() => {
      expect(mockGuestsApi.create).toHaveBeenCalledWith(
        'event-1',
        expect.objectContaining({ name: 'Carlos Ruiz' }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Carlos Ruiz')).toBeInTheDocument();
    });
  });

  it('shows DeleteConfirmDialog when delete is triggered from GuestList', async () => {
    const user = userEvent.setup();
    mockEventsApi.findAll.mockResolvedValueOnce([mockEvent]);
    mockGuestsApi.findAll.mockResolvedValueOnce([mockGuest]);

    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    // Click delete button inside GuestList
    await user.click(screen.getByRole('button', { name: /eliminar/i }));

    // DeleteConfirmDialog appears
    expect(screen.getByRole('dialog', { name: /delete guest/i })).toBeInTheDocument();
  });
});
