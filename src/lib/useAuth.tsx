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
      setUser(loggedIn);
      if (loggedIn.settings?.theme) applyTheme(loggedIn.settings.theme);
      return loggedIn;
    },
    [applyTheme]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { user: created } = await api.register({ name, email, password });
      setUser(created);
      if (created.settings?.theme) applyTheme(created.settings.theme);
      return created;
    },
    [applyTheme]
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    applyTheme('dark');
  }, [applyTheme]);

  const updateProfile = useCallback(
    async (payload: { name?: string; settings?: Partial<UserSettings> }) => {
      const { user: updated } = await api.updateProfile(payload);
      setUser(updated);
      if (updated.settings?.theme) applyTheme(updated.settings.theme);
      return updated;
    },
    [applyTheme]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
