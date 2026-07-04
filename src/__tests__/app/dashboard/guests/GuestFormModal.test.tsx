/**
 * T3.14 — GuestFormModal test (TEST FIRST)
 * Scenarios: valid create, missing required field shows error, edit pre-fills + changes rsvpStatus
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GuestFormModal from '@/app/dashboard/guests/GuestFormModal';
import { RsvpStatus } from '@/types';

const noop = () => Promise.resolve();

describe('GuestFormModal — create mode', () => {
  it('renders create title and empty fields', () => {
    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={noop} />,
    );

    expect(screen.getByText('Nuevo invitado')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveValue('');
    expect(screen.getByLabelText(/teléfono principal/i)).toHaveValue('');
  });

  it('calls onSubmit with valid data when form is filled correctly', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn().mockResolvedValue(undefined);

    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={handleSubmit} />,
    );

    await user.type(screen.getByLabelText(/nombre/i), 'Ana García');
    await user.type(screen.getByLabelText(/teléfono principal/i), '+52 55 1234 5678');

    await user.click(screen.getByRole('button', { name: /crear invitado/i }));

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });

    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Ana García',
        phone: '+52 55 1234 5678',
        tickets: 1,
        additionalPhones: [],
      }),
    );
  });

  it('shows validation error for missing name', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn();

    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={handleSubmit} />,
    );

    // Leave name empty, fill phone
    await user.type(screen.getByLabelText(/teléfono principal/i), '+52 55 0000 0000');
    await user.click(screen.getByRole('button', { name: /crear invitado/i }));

    await waitFor(() => {
      expect(screen.getByText(/nombre es requerido/i)).toBeInTheDocument();
    });

    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('shows validation error for missing phone', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn();

    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={handleSubmit} />,
    );

    await user.type(screen.getByLabelText(/nombre/i), 'Ana García');
    await user.click(screen.getByRole('button', { name: /crear invitado/i }));

    await waitFor(() => {
      expect(screen.getByText(/teléfono es requerido/i)).toBeInTheDocument();
    });

    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it('does not render when open is false', () => {
    render(
      <GuestFormModal open={false} onClose={noop} onSubmit={noop} />,
    );

    expect(screen.queryByText('Nuevo invitado')).not.toBeInTheDocument();
  });

  it('renders tickets input with default value 1', () => {
    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={noop} />,
    );

    expect(screen.getByLabelText(/boletos/i)).toHaveValue(1);
  });

  it('renders optional mesa field as empty by default', () => {
    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={noop} />,
    );

    expect(screen.getByLabelText(/mesa/i)).toHaveValue(null);
  });

  it('submits with additionalPhones filtered and mapped to string[]', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn().mockResolvedValue(undefined);

    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={handleSubmit} />,
    );

    await user.type(screen.getByLabelText(/nombre/i), 'Fam. González');
    await user.type(screen.getByLabelText(/teléfono principal/i), '+52 55 0000 0001');

    // Add one additional phone
    await user.click(screen.getByRole('button', { name: /agregar teléfono/i }));
    await user.type(screen.getByRole('textbox', { name: /teléfono adicional 1/i }), '+52 55 0000 0002');

    await user.click(screen.getByRole('button', { name: /crear invitado/i }));

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });

    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        additionalPhones: ['+52 55 0000 0002'],
      }),
    );
  });
});

describe('GuestFormModal — edit mode', () => {
  const existingGuest = {
    id: 'guest-1',
    name: 'Carlos López',
    phone: '+52 55 9999 8888',
    email: 'carlos@test.com',
    rsvpStatus: RsvpStatus.PENDING,
    tableId: null,
    invitationSent: false,
    eventId: 'event-1',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    tickets: 3,
    tableNumber: 7,
    additionalPhones: ['+52 55 1111 2222'],
  };

  it('renders edit title and pre-fills fields from guest', () => {
    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={noop} guest={existingGuest} />,
    );

    expect(screen.getByText('Editar invitado')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveValue('Carlos López');
    expect(screen.getByLabelText(/teléfono principal/i)).toHaveValue('+52 55 9999 8888');
  });

  it('pre-fills tickets and tableNumber from existing guest', () => {
    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={noop} guest={existingGuest} />,
    );

    expect(screen.getByLabelText(/boletos/i)).toHaveValue(3);
    expect(screen.getByLabelText(/mesa/i)).toHaveValue(7);
  });

  it('pre-fills additionalPhones from existing guest', () => {
    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={noop} guest={existingGuest} />,
    );

    expect(screen.getByRole('textbox', { name: /teléfono adicional 1/i })).toHaveValue('+52 55 1111 2222');
  });

  it('calls onSubmit with updated rsvpStatus when changed in edit mode', async () => {
    const user = userEvent.setup();
    const handleSubmit = jest.fn().mockResolvedValue(undefined);

    render(
      <GuestFormModal open={true} onClose={noop} onSubmit={handleSubmit} guest={existingGuest} />,
    );

    const select = screen.getByLabelText(/estado rsvp/i);
    await user.selectOptions(select, RsvpStatus.ACCEPTED);

    await user.click(screen.getByRole('button', { name: /guardar cambios/i }));

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });

    expect(handleSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ rsvpStatus: RsvpStatus.ACCEPTED }),
    );
  });
});
