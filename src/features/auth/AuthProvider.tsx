import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../../lib/api';

type User = { id: string; email: string; display_name: string };
type Auth = {
  user: User | null; loading: boolean;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
};
const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<User>('/auth/me').then(setUser).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setUser(await api<User>('/auth/me'));
  }
  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
  }
  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}