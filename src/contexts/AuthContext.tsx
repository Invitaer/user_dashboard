'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { clearUser, getUser, logout as endSession, setUser } from '@/lib/auth';
import { authApi } from '@/lib/api';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  /** Re-reads the session from the API — used after the OAuth redirect lands. */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // The cached user paints the UI immediately; `/auth/me` then confirms it.
  // The JWT is httpOnly now, so decoding it client-side is no longer possible —
  // the API is the only thing that can say who is signed in.
  //
  // This provider mounts on EVERY route, /login included, where no session is
  // the normal case. `authApi.me()` therefore resolves undefined rather than
  // ending the session on 401 — see the opt-out in lib/api.ts.
  useEffect(() => {
    let cancelled = false;

    const cached = getUser();
    if (cached) setUserState(cached);

    authApi
      .me()
      .then((me) => {
        if (cancelled) return;
        if (me) {
          setUserState(me);
          setUser(me);
        } else {
          // Nobody signed in. Drop any cached user so the UI does not keep
          // showing an identity the server no longer recognises.
          setUserState(null);
          clearUser();
        }
      })
      .catch(() => {
        if (cancelled) return;
        setUserState(null);
        clearUser();
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    // The body carries the user only. The session itself arrives as the
    // Set-Cookie on this same response.
    const data = await authApi.login(email, password);
    setUser(data.user);
    setUserState(data.user);
  }, []);

  const refresh = useCallback(async () => {
    const me = await authApi.me();
    if (!me) return;
    setUserState(me);
    setUser(me);
  }, []);

  const logout = useCallback(() => {
    setUserState(null);
    void endSession();
  }, []);

  // Memoised: this provider sits in the root layout, so a fresh object here
  // would push a re-render into every consumer on any parent render.
  const value = useMemo(
    () => ({ user, isLoading, login, logout, refresh }),
    [user, isLoading, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
