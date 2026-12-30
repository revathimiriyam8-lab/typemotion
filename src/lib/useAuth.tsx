import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { api } from './api.ts';
import type { PublicUser, UserSettings } from '../shared/types.ts';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (name: string, email: string, password: string) => Promise<PublicUser>;
  logout: () => Promise<void>;
  updateProfile: (payload: { name?: string; settings?: Partial<UserSettings> }) => Promise<PublicUser>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const applyTheme = useCallback((theme: 'dark' | 'light') => {
    document.documentElement.setAttribute('data-theme', theme);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const { user: fetched } = await api.getMe();
      setUser(fetched);
      if (fetched?.settings?.theme) {
        applyTheme(fetched.settings.theme);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyTheme]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { user: loggedIn } = await api.login({ email, password });
