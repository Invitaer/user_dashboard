/**
 * T3.8 — Sidebar active link test (TEST FIRST)
 * Scenario: Active nav item is highlighted based on current pathname
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sidebar from '@/components/Sidebar';

// Mock next/navigation
const mockUsePathname = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

// Mock useAuth
const logout = jest.fn();
let mockUser: { name: string; email: string } | null = { name: 'Jane Doe', email: 'jane@x.com' };
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, logout }),
}));

// Mock the event checkout
const selectEvent = jest.fn();
const wedding = { id: 'event-wedding', name: 'Susan Y Nacho', slug: 'boda-susan-y-nacho' };
const xv = { id: 'event-xv', name: 'Areli Guzman', slug: 'xv-anos-areli-guzman' };
let mockEvents: { id: string; name: string; slug: string }[] = [wedding, xv];
jest.mock('@/contexts/SelectedEventContext', () => ({
  useSelectedEvent: () => ({
    events: mockEvents,
    event: mockEvents[0] ?? null,
    selectEvent,
  }),
}));

describe('Sidebar', () => {
  beforeEach(() => {
    logout.mockClear();
    selectEvent.mockClear();
    mockUser = { name: 'Jane Doe', email: 'jane@x.com' };
    mockEvents = [wedding, xv];
    mockUsePathname.mockReturnValue('/dashboard');
    // jsdom has no matchMedia; a desktop viewport keeps the drawer open.
    window.matchMedia = jest.fn().mockReturnValue({ matches: false });
  });

  it('shows the slug of the checked-out event in the closed "Mis Eventos" select', () => {
    render(<Sidebar />);

    const trigger = screen.getByRole('button', { name: 'Mis Eventos' });
    expect(trigger).toHaveTextContent('boda-susan-y-nacho');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('lists every event with its title and slug when opened', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.click(screen.getByRole('button', { name: 'Mis Eventos' }));

    const options = within(screen.getByRole('listbox', { name: 'Mis Eventos' })).getAllByRole(
      'option',
    );
    expect(options.map((o) => o.textContent)).toEqual([
      'Susan Y Nachoboda-susan-y-nacho',
      'Areli Guzmanxv-anos-areli-guzman',
    ]);
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]).toHaveAttribute('aria-selected', 'false');
  });

  it('checks out the chosen event and closes the list', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.click(screen.getByRole('button', { name: 'Mis Eventos' }));
    await user.click(screen.getByRole('option', { name: /Areli Guzman/ }));

    expect(selectEvent).toHaveBeenCalledWith('event-xv');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes the list on Escape without changing the event', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.click(screen.getByRole('button', { name: 'Mis Eventos' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(selectEvent).not.toHaveBeenCalled();
  });

  it('closes the list when clicking outside of it', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.click(screen.getByRole('button', { name: 'Mis Eventos' }));
    await user.click(screen.getByText('Invitae'));

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('hides "Mis Eventos" when the user has no events', () => {
    mockEvents = [];
    render(<Sidebar />);

    expect(screen.queryByRole('button', { name: 'Mis Eventos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  it('separates "Mis Eventos" from the menu with a single divider', () => {
    render(<Sidebar />);

    expect(screen.getAllByRole('separator')).toHaveLength(1);
    expect(screen.getByRole('navigation').querySelector('hr')).toBeNull();
  });

  it('renders all three nav items', () => {
    mockUsePathname.mockReturnValue('/dashboard');
    render(<Sidebar />);

    expect(screen.getByText('Inicio')).toBeInTheDocument();
    expect(screen.getByText('Invitados')).toBeInTheDocument();
    expect(screen.getByText('Invitación')).toBeInTheDocument();
  });

  it('marks Inicio as active when on /dashboard', () => {
    mockUsePathname.mockReturnValue('/dashboard');
    render(<Sidebar />);

    const inicioLink = screen.getByText('Inicio').closest('a');
    expect(inicioLink).toHaveAttribute('aria-current', 'page');
  });

  it('marks Invitados as active when on /dashboard/guests', () => {
    mockUsePathname.mockReturnValue('/dashboard/guests');
    render(<Sidebar />);

    const invitadosLink = screen.getByText('Invitados').closest('a');
    expect(invitadosLink).toHaveAttribute('aria-current', 'page');
  });

  it('marks Invitación as active when on /dashboard/invitacion', () => {
    mockUsePathname.mockReturnValue('/dashboard/invitacion');
    render(<Sidebar />);

    const invitacionLink = screen.getByText('Invitación').closest('a');
    expect(invitacionLink).toHaveAttribute('aria-current', 'page');
  });

  it('does not mark non-active items with aria-current', () => {
    mockUsePathname.mockReturnValue('/dashboard');
    render(<Sidebar />);

    const invitadosLink = screen.getByText('Invitados').closest('a');
    const invitacionLink = screen.getByText('Invitación').closest('a');

    expect(invitadosLink).not.toHaveAttribute('aria-current', 'page');
    expect(invitacionLink).not.toHaveAttribute('aria-current', 'page');
  });

  it('renders a "Cerrar sesión" button for an authenticated user', () => {
    render(<Sidebar />);

    expect(screen.getByRole('button', { name: /cerrar sesión/i })).toBeInTheDocument();
  });

  it("displays the user's name above the sign-out button when available", () => {
    mockUser = { name: 'Jane Doe', email: 'jane@x.com' };
    render(<Sidebar />);

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('falls back to email when name is empty', () => {
    mockUser = { name: '', email: 'jane@x.com' };
    render(<Sidebar />);

    expect(screen.getByText('jane@x.com')).toBeInTheDocument();
    expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument();
  });

  it('hides the identity block and sign-out button when there is no user', () => {
    mockUser = null;
    render(<Sidebar />);

    expect(screen.queryByRole('button', { name: /cerrar sesión/i })).not.toBeInTheDocument();
    expect(screen.queryByText('jane@x.com')).not.toBeInTheDocument();
  });

  it('opens the confirmation dialog on click without calling logout', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.click(screen.getByRole('button', { name: /cerrar sesión/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('calls logout exactly once and closes the dialog on confirm', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.click(screen.getByRole('button', { name: /cerrar sesión/i }));
    const dialogButtons = screen.getAllByRole('button', { name: /cerrar sesión/i });
    await user.click(dialogButtons[dialogButtons.length - 1]);

    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the dialog without calling logout on cancel', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);

    await user.click(screen.getByRole('button', { name: /cerrar sesión/i }));
    await user.click(screen.getByRole('button', { name: /cancelar/i }));

    expect(logout).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
