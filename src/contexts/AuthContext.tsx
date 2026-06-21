'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  clearToken,
  clearUser,
  decodeJwtPayload,
  getUser,
  getUserFromToken,
  setToken,
  setUser,
} from '@/lib/auth';
import { authApi } from '@/lib/api';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loginWithToken: (token: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [tokenState, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const saved = getUser();
    if (saved) {
      setUserState(saved);
    } else {
      const fromToken = getUserFromToken();
      if (fromToken) setUserState(fromToken);
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    setToken(data.access_token);
    setUser(data.user);
    setUserState(data.user);
  };

  const loginWithToken = (token: string) => {
    const u = decodeJwtPayload(token);
    if (!u) return;
    setToken(token);
    setUser(u);
    setUserState(u);
    setTokenState(token);
  };

  const logout = () => {
    clearToken();
    clearUser();
    setUserState(null);
    setTokenState(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, token: tokenState, isLoading, login, logout, loginWithToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
