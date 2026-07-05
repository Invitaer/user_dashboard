/**
 * T3.16 — GuestList test (TEST FIRST)
 * Scenarios: rsvpStatus badge labels, onEdit prop, no attendanceConfirmed
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GuestList from '@/app/dashboard/guests/GuestList';
import { RsvpStatus } from '@/types';
import type { Guest } from '@/types';

// Suppress the guestsApi.remove call inside GuestList
jest.mock('@/lib/api', () => ({
  guestsApi: {
    remove: jest.fn(),
  },
}));

// Selection props added by the notify feature — defaults for tests not exercising selection
const selectionProps = {
  selectedIds: new Set<string>(),
  onToggleSelect: jest.fn(),
  onToggleSelectAll: jest.fn(),
};

const makeGuest = (overrides: Partial<Guest> = {}): Guest => ({
  id: 'guest-1',
  name: 'Test Guest',
  phone: '555-1234',
  email: 'test@example.com',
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

describe('GuestList — rsvpStatus badges', () => {
  it('shows "Confirmada" badge for ACCEPTED guest', () => {
    const guests = [makeGuest({ rsvpStatus: RsvpStatus.ACCEPTED })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    expect(screen.getByText('Confirmada')).toBeInTheDocument();
  });

  it('shows "No asistirá" badge for DECLINED guest', () => {
    const guests = [makeGuest({ rsvpStatus: RsvpStatus.DECLINED })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    expect(screen.getByText('No asistirá')).toBeInTheDocument();
  });

  it('shows "Pendiente" badge for PENDING guest', () => {
    const guests = [makeGuest({ rsvpStatus: RsvpStatus.PENDING })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });

  it('renders all three badge types for mixed guest list', () => {
    const guests = [
      makeGuest({ id: 'g1', rsvpStatus: RsvpStatus.ACCEPTED }),
      makeGuest({ id: 'g2', rsvpStatus: RsvpStatus.DECLINED }),
      makeGuest({ id: 'g3', rsvpStatus: RsvpStatus.PENDING }),
    ];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    expect(screen.getByText('Confirmada')).toBeInTheDocument();
    expect(screen.getByText('No asistirá')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });
});

describe('GuestList — onEdit prop', () => {
  it('calls onEdit with the guest when the Edit button is clicked', async () => {
    const user = userEvent.setup();
    const handleEdit = jest.fn();
    const guest = makeGuest({ id: 'guest-x', name: 'Edit Me' });

    render(
      <GuestList
        eventId="event-1"
        guests={[guest]}
        onGuestDeleted={jest.fn()}
        onEdit={handleEdit}
        {...selectionProps}
      />,
    );

    await user.click(screen.getByRole('button', { name: /editar/i }));

    expect(handleEdit).toHaveBeenCalledTimes(1);
    expect(handleEdit).toHaveBeenCalledWith(guest);
  });
});

describe('GuestList — empty state', () => {
  it('renders empty state message when guests array is empty', () => {
    render(
      <GuestList
        eventId="event-1"
        guests={[]}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    expect(screen.getByText(/no guests yet/i)).toBeInTheDocument();
  });
});
