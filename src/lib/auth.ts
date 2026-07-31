import type { User } from '@/types';

const USER_KEY = 'auth_user';
const LOGIN_PATH = '/login';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

/**
 * The session lives in an httpOnly cookie issued by the API, named after THIS
 * app (see `lib/session.ts`) so the admin dashboard cannot overwrite it.
 *
 * Nothing here reads or writes it: JS cannot, by design — that is what lets
 * `EventSource` open the SSE stream, since it can attach cookies but not
 * headers. The cached user below is a convenience only; `authApi.me()` is the
 * source of truth for who is signed in.
 */

export function setUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getUser(): User | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const saved = localStorage.getItem(USER_KEY);
    return saved ? (JSON.parse(saved) as User) : null;
  } catch {
    return null;
  }
}

export function clearUser(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(USER_KEY);
}

/**
 * Ends the session. The cookie can only be dropped by the server, so this
 * awaits nothing but still has to ASK — clearing local state alone would leave
 * a valid session cookie behind and the next page load would sign back in.
 *
 * Deliberately not routed through `lib/api`: that module calls this one on
 * 401, and importing it back would close the cycle.
 */
export async function logout(): Promise<void> {
  try {
    await fetch(`${API_URL}/auth/user/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Network failure must not strand the user on an authenticated screen —
    // fall through and clear locally regardless.
  }
  clearUser();

  // Guard against redirecting to the page we are already on. A 401 raised from
  // /login would otherwise reload it, remount whatever issued the request, and
  // loop — the same failure the `endSessionOn401` opt-out prevents at source.
  if (typeof window !== 'undefined' && window.location.pathname !== LOGIN_PATH) {
    window.location.href = LOGIN_PATH;
  }
}
