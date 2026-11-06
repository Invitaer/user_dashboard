/**
 * SignOutConfirmDialog — confirmation dialog for signing out (TEST FIRST)
 * Spec: Sign-Out Confirmation Gate, Confirmation Dialog Accessibility
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignOutConfirmDialog from '@/components/SignOutConfirmDialog';

describe('SignOutConfirmDialog', () => {
  it('renders an accessible dialog with title and confirmation message', () => {
    render(<SignOutConfirmDialog onConfirm={jest.fn()} onCancel={jest.fn()} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Cerrar sesión' })).toBeInTheDocument();
    expect(screen.getByText(/¿Seguro que quieres cerrar sesión\?/i)).toBeInTheDocument();
  });

  it('calls onConfirm when the confirm button is clicked', async () => {
    const user = userEvent.setup();
    const onConfirm = jest.fn();
    render(<SignOutConfirmDialog onConfirm={onConfirm} onCancel={jest.fn()} />);

    await user.click(screen.getByRole('button', { name: /^cerrar sesión$/i }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when the cancel button is clicked', async () => {
    const user = userEvent.setup();
    const onCancel = jest.fn();
    render(<SignOutConfirmDialog onConfirm={jest.fn()} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: /cancelar/i }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
