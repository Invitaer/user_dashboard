'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { authApi, initiateOAuth } from '@/lib/api';

/**
 * Why the confirmation step is being shown. Neither case is a failure the user
 * caused, so both render as a pending step (amber) and never in the red error
 * box — that one is reserved for "something went wrong".
 */
type VerificationNotice = 'expired-link' | 'unconfirmed';

const NOTICE_MESSAGE: Record<VerificationNotice, string> = {
  unconfirmed: 'Te falta un paso: confirma tu correo. Te enviamos un enlace a tu bandeja de entrada.',
  'expired-link': 'No pudimos confirmar tu correo: el enlace es inválido o ya expiró.',
};

/** Outcome of the last resend attempt — drives both the copy and the button. */
type ResendStatus = 'idle' | 'missing-email' | 'sending' | 'sent' | 'error';

const RESEND_MESSAGE: Record<Exclude<ResendStatus, 'idle' | 'sending'>, string> = {
  // Mirrors the API's constant 202: saying "we sent it" would confirm the
  // address is registered to anyone who types one in.
  sent: 'Si esa dirección tiene una cuenta sin confirmar, te enviamos un correo.',
  'missing-email': 'Escribe tu correo arriba y te reenviamos el enlace.',
  error: 'No pudimos enviar el correo. Inténtalo de nuevo en un momento.',
};

/**
 * The API and the browser answer in English, so their text is never shown:
 * each failure is mapped to Spanish copy here. Only the social-login 401 gets
 * its own wording — every other 401 must read the same so a wrong password
 * never reveals whether the address is registered.
 */
function signInErrorMessage(err: unknown): string {
  const { status, message } = err as { status?: number; message?: string };
  if (status === 401 && message === 'Use social login') {
    return 'Esta cuenta inicia sesión con Google o Facebook. Usa uno de esos botones.';
  }
  if (status === 401) return 'Correo o contraseña incorrectos.';
  if (status === undefined) {
    return 'No pudimos conectar con el servidor. Inténtalo de nuevo en un momento.';
  }
  return 'No pudimos iniciar sesión. Inténtalo de nuevo en un momento.';
}

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();

  // Where the link in the confirmation email lands, via a redirect from the
  // API. It carries the outcome and nothing else — all the wording is here.
  const verified = useSearchParams().get('verified');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // A dead link and a 403 are the same dead end for the user, so both open the
  // same escape hatch.
  const [notice, setNotice] = useState<VerificationNotice | null>(
    verified === '0' ? 'expired-link' : null,
  );
  const [resendStatus, setResendStatus] = useState<ResendStatus>('idle');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      router.replace('/');
    } catch (err) {
      // Only a 403 means "the account exists but is unconfirmed". Offering the
      // resend on a 401 too would turn this form into a user-enumeration
      // oracle, undoing the care the API takes to keep both cases identical.
      //
      // The API's own wording is dropped on purpose: the credentials were
      // correct, so this is an instruction, not an error, and the tone belongs
      // to whoever paints it.
      if ((err as { status?: number }).status === 403) {
        setNotice('unconfirmed');
      } else {
        setError(signInErrorMessage(err));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const onEmailChange = (value: string) => {
    setEmail(value);
    // A send is scoped to the address it was sent to: editing it makes the
    // previous outcome meaningless and re-arms the button for the fix.
    if (resendStatus !== 'idle') setResendStatus('idle');
  };

  const onResend = async () => {
    if (!email.trim()) {
      setResendStatus('missing-email');
      return;
    }

    setResendStatus('sending');
    try {
      await authApi.resendVerification(email);
      setResendStatus('sent');
    } catch {
      setResendStatus('error');
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-rose-50 to-pink-50 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Invitae</h1>
            <p className="mt-1 text-sm text-gray-500">Inicia sesión para administrar tu evento</p>
          </div>
        </div>

        {verified === '1' && (
          <div
            role="status"
            className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            Tu correo quedó confirmado. Ya puedes iniciar sesión.
          </div>
        )}

        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-200">
          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                placeholder="tu@correo.com"
                autoComplete="email"
                required
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
              />
            </div>

            {error && (
              <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>

          {notice && (
            <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p>{NOTICE_MESSAGE[notice]}</p>

              <button
                type="button"
                onClick={onResend}
                disabled={resendStatus === 'sending' || resendStatus === 'sent'}
                className="mt-2 font-medium text-amber-900 underline underline-offset-2 hover:text-amber-950 disabled:no-underline disabled:opacity-50"
              >
                {resendStatus === 'sending'
                  ? 'Reenviando...'
                  : 'Reenviar correo de confirmación'}
              </button>

              {resendStatus !== 'idle' && resendStatus !== 'sending' && (
                <p className="mt-2 text-amber-800">{RESEND_MESSAGE[resendStatus]}</p>
              )}
            </div>
          )}

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-2 text-gray-500">O continúa con</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => initiateOAuth('google')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Continuar con Google
            </button>
            <button
              type="button"
              onClick={() => initiateOAuth('facebook')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Continuar con Facebook
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

// `useSearchParams` opts the subtree out of prerendering, and Next fails the
// build unless that boundary is explicit — hence the Suspense wrapper rather
// than reading the query string inside the page component itself.
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
