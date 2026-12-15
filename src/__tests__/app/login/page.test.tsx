/**
 * Login page — email-confirmation feedback (TEST FIRST).
 *
 * The confirmation link in the email lands on the API, which redirects here
 * with `?verified=1|0`. The API deliberately says nothing else, so this page
 * owns every word the user reads about the outcome — and owns the only escape
 * hatch for a link that expired.
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '@/app/login/page';

let mockSearchParams = new URLSearchParams();
const mockLogin = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useSearchParams: () => mockSearchParams,
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin }),
}));

jest.mock('@/lib/api', () => ({
  initiateOAuth: jest.fn(),
  authApi: { resendVerification: jest.fn() },
}));

import { authApi } from '@/lib/api';

const mockResend = authApi.resendVerification as jest.MockedFunction<
  typeof authApi.resendVerification
>;

const forbidden = (message: string) => {
  const err = new Error(message) as Error & { status: number };
  err.status = 403;
  return err;
};

const unauthorized = (message: string) => {
  const err = new Error(message) as Error & { status: number };
  err.status = 401;
  return err;
};

const resendButton = () => screen.queryByRole('button', { name: /reenviar/i });

beforeEach(() => {
  jest.clearAllMocks();
  mockSearchParams = new URLSearchParams();
  mockResend.mockResolvedValue({ message: 'ok' });
});

describe('login page — ?verified banner', () => {
  it('confirms the account when the API redirects with verified=1', async () => {
    mockSearchParams = new URLSearchParams('verified=1');

    render(<LoginPage />);

    expect(await screen.findByRole('status')).toHaveTextContent(/confirmado/i);
    // Nothing failed, so nothing to retry.
    expect(resendButton()).not.toBeInTheDocument();
  });

  it('offers a resend when the link was invalid or expired (verified=0)', async () => {
    mockSearchParams = new URLSearchParams('verified=0');

    render(<LoginPage />);

    expect(await screen.findByText(/no pudimos confirmar/i)).toBeInTheDocument();
    expect(resendButton()).toBeInTheDocument();
  });

  it('shows no banner at all on a plain visit to /login', () => {
    render(<LoginPage />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(resendButton()).not.toBeInTheDocument();
  });
});

describe('login page — unconfirmed account on sign in', () => {
  it('treats 403 as a pending step, not a failure, and opens the resend', async () => {
    mockLogin.mockRejectedValueOnce(forbidden('Confirma tu correo antes de iniciar sesion.'));

    render(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/contraseña/i), 'secret');
    await userEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(await screen.findByText(/te falta un paso/i)).toBeInTheDocument();
    expect(resendButton()).toBeInTheDocument();
    // The red error box is for things that went wrong. Nothing did: the
    // credentials were right and the account simply is not confirmed yet.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does NOT offer a resend on bad credentials — that would leak which addresses exist', async () => {
    mockLogin.mockRejectedValueOnce(unauthorized('Invalid credentials'));

    render(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/contraseña/i), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.');
    expect(resendButton()).not.toBeInTheDocument();
  });
});

describe('login page — Spanish copy', () => {
  const signIn = async () => {
    render(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'ana@example.com');
    await userEvent.type(screen.getByLabelText(/contraseña/i), 'secret');
    await userEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));
  };

  it('renders every label and button in Spanish', () => {
    render(<LoginPage />);

    expect(screen.getByText('Inicia sesión para administrar tu evento')).toBeInTheDocument();
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('placeholder', 'tu@correo.com');
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.getByText('O continúa con')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar con Facebook' })).toBeInTheDocument();
  });

  it('tells a social-login account to use Google or Facebook', async () => {
    mockLogin.mockRejectedValueOnce(unauthorized('Use social login'));

    await signIn();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Esta cuenta inicia sesión con Google o Facebook. Usa uno de esos botones.',
    );
  });

  it('replaces a network failure with a Spanish connection message', async () => {
    mockLogin.mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'));

    await signIn();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos conectar con el servidor. Inténtalo de nuevo en un momento.',
    );
  });
});

describe('login page — resending the confirmation email', () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams('verified=0');
  });

  it('sends to the address typed in the form and answers without confirming it exists', async () => {
    render(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'ana@example.com');
    await userEvent.click(resendButton()!);

    await waitFor(() => expect(mockResend).toHaveBeenCalledWith('ana@example.com'));
    // Same non-committal wording as the API: never "that account exists".
    expect(await screen.findByText(/si esa direcci/i)).toBeInTheDocument();
  });

  it('asks for the address instead of calling the API with an empty one', async () => {
    render(<LoginPage />);
    await userEvent.click(resendButton()!);

    expect(mockResend).not.toHaveBeenCalled();
    expect(await screen.findByText(/escribe tu correo/i)).toBeInTheDocument();
  });

  it('re-arms itself when the address is edited, so a typo can be retried', async () => {
    render(<LoginPage />);
    const email = screen.getByLabelText(/correo electrónico/i);

    await userEvent.type(email, 'ana@example.com');
    await userEvent.click(resendButton()!);
    await waitFor(() => expect(resendButton()).toBeDisabled());

    await userEvent.type(email, 'x');

    await waitFor(() => expect(resendButton()).toBeEnabled());
  });

  it('reports a failed send instead of pretending the email went out', async () => {
    mockResend.mockRejectedValueOnce(new Error('Network down'));

    render(<LoginPage />);
    await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'ana@example.com');
    await userEvent.click(resendButton()!);

    expect(await screen.findByText(/no pudimos enviar/i)).toBeInTheDocument();
  });
});
