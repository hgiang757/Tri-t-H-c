import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import { clearAllUserPageCaches } from '../lib/pageCache';

export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  role: 'student' | 'admin';
  avatar_color: string;
  theme: 'light' | 'dark';
  daily_goal: number;
  xp: number;
  current_streak: number;
  longest_streak: number;
  total_study_seconds: number;
}

export interface UserBadge {
  badge_code: string;
  title: string;
  description: string;
  icon: string;
  earned_at: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  badges: UserBadge[];
  loading: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('pm_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    localStorage.setItem('pm_theme', theme);
  }, [theme]);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: UserProfile; badges: UserBadge[] }>('/auth/me');
      setUser(data.user);
      setBadges(data.badges || []);
      if (data.user.theme) setTheme(data.user.theme);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (getStoredToken()) {
        apiRequest('/auth/profile', { method: 'PATCH', body: { theme: next } }).catch(() => {});
      }
      return next;
    });
  }, []);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.user.theme) setTheme(data.user.theme);
    await refreshUser();
  };

  const register = async (fullName: string, email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: { full_name: fullName, email, password },
    });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshUser();
  };

  const logout = async () => {
    const prevUserId = user?.id;
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearAllUserPageCaches(prevUserId);
    setStoredToken(null);
    setUser(null);
    setBadges([]);
  };

  return (
    <AuthContext.Provider value={{ user, badges, loading, theme, toggleTheme, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
