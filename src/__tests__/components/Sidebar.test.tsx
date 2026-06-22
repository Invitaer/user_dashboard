/**
 * T3.8 — Sidebar active link test (TEST FIRST)
 * Scenario: Active nav item is highlighted based on current pathname
 */

import { render, screen } from '@testing-library/react';
import Sidebar from '@/components/Sidebar';

// Mock next/navigation
const mockUsePathname = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => mockUsePathname(),
}));

describe('Sidebar', () => {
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
});
