import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import { clearAllUserPageCaches } from '../lib/pageCache';
import {
  getRememberedAccounts,
  saveRememberedAccount,
  removeRememberedAccount,
  type RememberedAccount,
} from '../lib/rememberedAccounts';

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
  login_count?: number;
  last_login_at?: string | null;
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
  rememberedAccounts: RememberedAccount[];
  toggleTheme: () => void;
  login: (email: string, password: string, rememberAccount?: boolean) => Promise<void>;
  register: (fullName: string, email: string, password: string, rememberAccount?: boolean) => Promise<void>;
  quickLogin: (email: string, rememberToken: string) => Promise<void>;
  forgetRememberedAccount: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [rememberedAccounts, setRememberedAccounts] = useState<RememberedAccount[]>(() => getRememberedAccounts());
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
      // Keep profile/XP synced in remembered list if already remembered
      const currentList = getRememberedAccounts();
      if (currentList.some((a) => a.email.toLowerCase() === data.user.email.toLowerCase())) {
        setRememberedAccounts(saveRememberedAccount(data.user));
      }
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

  const login = async (email: string, password: string, rememberAccount = true) => {
    const data = await apiRequest<{ token: string; user: UserProfile; remember_token?: string | null }>('/auth/login', {
      method: 'POST',
      body: { email, password, remember_account: rememberAccount },
    });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.user.theme) setTheme(data.user.theme);
    // Always remember basic login card; store 1-click remember_token when rememberAccount is enabled
    setRememberedAccounts(saveRememberedAccount(data.user, rememberAccount ? data.remember_token : null));
    await refreshUser();
  };

  const register = async (fullName: string, email: string, password: string, rememberAccount = true) => {
    const data = await apiRequest<{ token: string; user: UserProfile; remember_token?: string | null }>('/auth/register', {
      method: 'POST',
      body: { full_name: fullName, email, password, remember_account: rememberAccount },
    });
    setStoredToken(data.token);
    setUser(data.user);
    setRememberedAccounts(saveRememberedAccount(data.user, rememberAccount ? data.remember_token : null));
    await refreshUser();
  };

  const quickLogin = async (email: string, rememberToken: string) => {
    try {
      const data = await apiRequest<{ token: string; user: UserProfile }>('/auth/quick-login', {
        method: 'POST',
        body: { email, remember_token: rememberToken },
      });
      setStoredToken(data.token);
      setUser(data.user);
      if (data.user.theme) setTheme(data.user.theme);
      setRememberedAccounts(saveRememberedAccount(data.user, rememberToken));
      await refreshUser();
    } catch (err) {
      // Clear expired/revoked device token cleanly while keeping the account card for password re-entry
      const prev = getRememberedAccounts().find((a) => a.email.toLowerCase() === email.toLowerCase());
      if (prev) {
        setRememberedAccounts(saveRememberedAccount(prev, null));
      }
      throw err;
    }
  };

  const forgetRememberedAccount = async (email: string) => {
    const { accounts, removedToken } = removeRememberedAccount(email);
    setRememberedAccounts(accounts);
    if (removedToken) {
      apiRequest('/auth/forget-device', {
        method: 'POST',
        body: { remember_token: removedToken },
      }).catch(() => {});
    }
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
    <AuthContext.Provider
      value={{
        user,
        badges,
        loading,
        theme,
        rememberedAccounts,
        toggleTheme,
        login,
        register,
        quickLogin,
        forgetRememberedAccount,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
