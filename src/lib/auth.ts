import type { User } from '@/types';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

export function decodeJwtPayload(token: string): User | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    const payload = JSON.parse(atob(padded));
    return { id: payload.sub ?? payload.id, email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}

export function getUserFromToken(): User | null {
  const token = getToken();
  return token ? decodeJwtPayload(token) : null;
}

export function setToken(token: string): void {
  const maxAge = 60 * 60 * 24 * 7; // 7 days
  document.cookie = `${TOKEN_KEY}=${token}; Max-Age=${maxAge}; path=/; SameSite=Lax`;
}

export function getToken(): string | null {
  if (typeof document === 'undefined') return null;
  return (
    document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${TOKEN_KEY}=`))
      ?.split('=')[1] ?? null
  );
}

export function clearToken(): void {
  document.cookie = `${TOKEN_KEY}=; Max-Age=0; path=/`;
}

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
  localStorage.removeItem(USER_KEY);
}

export function logout(): void {
  clearToken();
  clearUser();
  window.location.href = '/login';
}
