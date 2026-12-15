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
  totalMatching: 0,
  onToggleSelect: jest.fn(),
  onToggleSelectAll: jest.fn(),
  onSelectAllMatching: jest.fn(),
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

describe('GuestList — filter-aware selection (T4.5)', () => {
  it('marks the header checkbox as checked when all CURRENT PAGE guests are selected, even if selectedIds also holds ids from other pages', () => {
    const guests = [
      makeGuest({ id: 'g1' }),
      makeGuest({ id: 'g2' }),
      makeGuest({ id: 'g3' }),
    ];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
        // g99 belongs to a different page — must NOT prevent "all selected" on this page
        selectedIds={new Set(['g1', 'g2', 'g3', 'g99'])}
        totalMatching={4}
      />,
    );

    const headerCheckbox = screen.getByLabelText(/seleccionar todos/i) as HTMLInputElement;
    expect(headerCheckbox.checked).toBe(true);
  });

  it('marks the header checkbox as indeterminate when only SOME current-page guests are selected', () => {
    const guests = [makeGuest({ id: 'g1' }), makeGuest({ id: 'g2' })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
        selectedIds={new Set(['g1'])}
        totalMatching={2}
      />,
    );

    const headerCheckbox = screen.getByLabelText(/seleccionar todos/i) as HTMLInputElement;
    expect(headerCheckbox.checked).toBe(false);
    expect(headerCheckbox.indeterminate).toBe(true);
  });

  it('shows a "select all N matching" banner when the current page is fully selected AND more guests match the filter across other pages', () => {
    const guests = [makeGuest({ id: 'g1' }), makeGuest({ id: 'g2' })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
        selectedIds={new Set(['g1', 'g2'])}
        totalMatching={37}
      />,
    );

    expect(screen.getByText(/37/)).toBeInTheDocument();
  });

  it('does NOT show the "select all N matching" banner when totalMatching equals the current page size', () => {
    const guests = [makeGuest({ id: 'g1' }), makeGuest({ id: 'g2' })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
        selectedIds={new Set(['g1', 'g2'])}
        totalMatching={2}
      />,
    );

    expect(screen.queryByRole('button', { name: /seleccionar.*coinciden/i })).not.toBeInTheDocument();
  });

  it('calls onSelectAllMatching when the "select all N matching" banner button is clicked', async () => {
    const user = userEvent.setup();
    const onSelectAllMatching = jest.fn();
    const guests = [makeGuest({ id: 'g1' }), makeGuest({ id: 'g2' })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
        selectedIds={new Set(['g1', 'g2'])}
        totalMatching={37}
        onSelectAllMatching={onSelectAllMatching}
      />,
    );

    await user.click(screen.getByRole('button', { name: /seleccionar.*37.*coinciden/i }));
    expect(onSelectAllMatching).toHaveBeenCalledTimes(1);
  });

  it('calls onToggleSelectAll(true) when the header checkbox is checked (page-level toggle unchanged)', async () => {
    const user = userEvent.setup();
    const onToggleSelectAll = jest.fn();
    const guests = [makeGuest({ id: 'g1' }), makeGuest({ id: 'g2' })];
    render(
      <GuestList
        eventId="event-1"
        guests={guests}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
        onToggleSelectAll={onToggleSelectAll}
      />,
    );

    await user.click(screen.getByLabelText(/seleccionar todos/i));
    expect(onToggleSelectAll).toHaveBeenCalledWith(true);
  });
});

describe('GuestList — invitation link button', () => {
  it('does NOT render the Link button when no slug is provided', () => {
    render(
      <GuestList
        eventId="event-1"
        guests={[makeGuest()]}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    expect(
      screen.queryByRole('button', { name: /link de invitaci/i }),
    ).not.toBeInTheDocument();
  });

  it('renders a Link button between Edit and Delete when a slug is provided', () => {
    render(
      <GuestList
        eventId="event-1"
        slug="mi-boda"
        guests={[makeGuest({ name: 'Susan' })]}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    const actions = screen.getByRole('row', { name: /susan/i });
    const buttons = actions.querySelectorAll('button');
    const labels = Array.from(buttons).map((b) => b.textContent);
    // Order within the actions cell: Editar → Link → Eliminar
    expect(labels).toEqual(
      expect.arrayContaining(['Editar', 'Link', 'Eliminar']),
    );
    expect(labels.indexOf('Link')).toBeGreaterThan(labels.indexOf('Editar'));
    expect(labels.indexOf('Link')).toBeLessThan(labels.indexOf('Eliminar'));
  });

  it('opens a dialog showing the per-guest invitation URL when Link is clicked', async () => {
    const user = userEvent.setup();
    render(
      <GuestList
        eventId="event-1"
        slug="boda-susan-y-nacho-24-10-2027"
        guests={[makeGuest({ id: 'guest-42', name: 'Nacho' })]}
        onGuestDeleted={jest.fn()}
        onEdit={jest.fn()}
        {...selectionProps}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: /ver link de invitaci.n de nacho/i }),
    );

    const input = screen.getByLabelText(/url de la invitaci/i) as HTMLInputElement;
    expect(input.value).toBe(
      'http://localhost:8095/boda-susan-y-nacho-24-10-2027?uuid_guess=guest-42',
    );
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
