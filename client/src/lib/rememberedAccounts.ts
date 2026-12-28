/**
 * Client-side Remembered Accounts Store (persists in localStorage across logouts and sessions).
 * Stores public account cards + revocable server device token (never plaintext passwords).
 */

const STORAGE_KEY = 'pm_remembered_accounts_v1';

export interface RememberedAccount {
  id: number;
  email: string;
  full_name: string;
  role: 'student' | 'admin';
  avatar_color: string;
  xp: number;
  current_streak: number;
  remember_token?: string | null;
  last_login_at: string;
}

export function getRememberedAccounts(): RememberedAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.email === 'string')
      .sort((a, b) => new Date(b.last_login_at || 0).getTime() - new Date(a.last_login_at || 0).getTime());
  } catch {
    return [];
  }
}

export function saveRememberedAccount(
  user: {
    id: number;
    email: string;
    full_name: string;
    role: 'student' | 'admin';
    avatar_color?: string;
    xp?: number;
    current_streak?: number;
    last_login_at?: string | null;
  },
  rememberToken?: string | null
): RememberedAccount[] {
  if (typeof window === 'undefined') return [];
  const existing = getRememberedAccounts();
  const normalizedEmail = user.email.trim().toLowerCase();
  const prev = existing.find((a) => a.email.toLowerCase() === normalizedEmail);

  const nextToken =
    rememberToken === undefined ? prev?.remember_token ?? null : rememberToken;

  const entry: RememberedAccount = {
    id: user.id,
    email: normalizedEmail,
    full_name: user.full_name,
    role: user.role,
    avatar_color: user.avatar_color || prev?.avatar_color || '#4f46e5',
    xp: user.xp ?? prev?.xp ?? 0,
    current_streak: user.current_streak ?? prev?.current_streak ?? 0,
    remember_token: nextToken,
    last_login_at: user.last_login_at || new Date().toISOString(),
  };

  const updated = [entry, ...existing.filter((a) => a.email.toLowerCase() !== normalizedEmail)].slice(0, 12);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}

export function removeRememberedAccount(email: string): {
  accounts: RememberedAccount[];
  removedToken: string | null;
} {
  const existing = getRememberedAccounts();
  const normalized = email.trim().toLowerCase();
  const target = existing.find((a) => a.email.toLowerCase() === normalized);
  const updated = existing.filter((a) => a.email.toLowerCase() !== normalized);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return { accounts: updated, removedToken: target?.remember_token ?? null };
}

export function formatRelativeLoginTime(dateStr?: string | null): string {
  if (!dateStr) return 'Chưa có dữ liệu';
  // Handle SQLite "YYYY-MM-DD HH:MM:SS" UTC strings cleanly
  const normalized = dateStr.includes('T') ? dateStr : `${dateStr.replace(' ', 'T')}Z`;
  const ts = new Date(normalized).getTime();
  if (Number.isNaN(ts)) return dateStr;

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  if (diffSec < 7 * 86400) return `${Math.floor(diffSec / 86400)} ngày trước`;
  return new Date(ts).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
