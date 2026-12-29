import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  ShieldAlert,
  UserPlus,
  Search,
  RefreshCw,
  KeyRound,
  Trash2,
  Edit3,
  LogOut,
  Smartphone,
  Cloud,
  Sun,
  Moon,
  ArrowLeft,
  History,
  CheckCircle2,
  AlertTriangle,
  X,
  Lock,
  Loader2,
  Unlock,
  Download,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatRelativeLoginTime } from '../lib/rememberedAccounts';

interface ManagedUser {
  id: number;
  email: string;
  full_name: string;
  role: 'student' | 'admin';
  avatar_color: string;
  daily_goal?: number;
  xp: number;
  current_streak: number;
  longest_streak?: number;
  total_study_seconds?: number;
  login_count?: number;
  last_login_at?: string | null;
  active_device_label?: string | null;
  session_locked_at?: string | null;
  session_last_seen_at?: string | null;
  strict_device_lock?: number;
  session_version?: number;
  created_at: string;
}

const SECURITY_EVENT_LABELS: Record<string, string> = {
  DEVICE_SESSION_STARTED: 'Bắt đầu phiên thiết bị',
  LOGIN_BLOCKED_ACTIVE_DEVICE: 'Chặn đăng nhập trùng thiết bị',
  SESSION_TAKEOVER: 'Chiếm quyền phiên từ máy mới',
  SESSION_CONFLICT_KICKED: 'Ngắt phiên máy cũ do xung đột',
  DEVICE_MISMATCH: 'Chặn token sao chép sang máy lạ',
  LOGOUT_RELEASE_DEVICE: 'Đăng xuất & nhả khóa thiết bị',
  REVOKE_OTHER_DEVICES: 'Khóa tất cả thiết bị khác',
  DEVICE_LOCK_TOGGLED: 'Đổi chế độ khóa thiết bị',
  ADMIN_REVOKE_SESSION: 'Quản lý ngắt phiên',
  ADMIN_CREATE_USER: 'Quản lý tạo tài khoản',
  ADMIN_UPDATE_USER: 'Quản lý cập nhật tài khoản',
  ADMIN_RESET_PASSWORD: 'Quản lý đặt lại mật khẩu',
  ADMIN_DELETE_USER: 'Quản lý xóa tài khoản',
  ADMIN_VAULT_SYNC: 'Đồng bộ Master Vault',
  ADMIN_VAULT_EXPORT: 'Xuất sao lưu Vault mã hóa',
  ADMIN_VAULT_IMPORT: 'Khôi phục Vault mã hóa',
};

const METHOD_LABELS: Record<string, string> = {
  password: 'Mật khẩu',
  register: 'Đăng ký mới',
  quick_login: 'Đăng nhập nhanh 1 chạm',
};

export const UserManagementPortalPage: React.FC = () => {
  const { user, loading, theme, toggleTheme, login, logout, sessionNotice, clearSessionNotice } = useAuth();

  // Dedicated Manager Login state (used when not signed in as Admin)
  const [mgrAccount, setMgrAccount] = useState('');
  const [mgrPassword, setMgrPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [takeoverPrompt, setTakeoverPrompt] = useState<{ label?: string } | null>(null);

  // Console Data state
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [vaultStatus, setVaultStatus] = useState<any>(null);
  const [systemLogins, setSystemLogins] = useState<any[]>([]);
  const [securityEvents, setSecurityEvents] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncingVault, setSyncingVault] = useState(false);

  // Search / Filter / Toast
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'admin' | 'online'>('all');
  const [activeLogTab, setActiveLogTab] = useState<'security' | 'logins'>('security');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Action Modals (Create / Edit / Reset Password / Delete Confirm)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    email: '',
    full_name: '',
    password: '',
    role: 'student' as 'student' | 'admin',
    daily_goal: 20,
    strict_device_lock: true,
  });

  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    role: 'student' as 'student' | 'admin',
    daily_goal: 20,
    strict_device_lock: true,
  });

  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetRevoke, setResetRevoke] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const isAdmin = user?.role === 'admin';

  const loadConsoleData = useCallback(async () => {
    if (!isAdmin) return;
    setDataLoading(true);
    try {
      const [usersRes, vaultRes, histRes] = await Promise.all([
        apiRequest('/auth/users'),
        apiRequest('/auth/admin/vault'),
        apiRequest('/auth/login-history'),
      ]);
      setUsers(usersRes.users || []);
      setVaultStatus(vaultRes.status || null);
      setSecurityEvents(vaultRes.security_events || histRes.system_security_events || []);
      setSystemLogins(histRes.system_logins || []);
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Không thể tải danh sách người dùng.' });
    } finally {
      setDataLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadConsoleData();
  }, [loadConsoleData]);

  const handleManagerLogin = async (e: React.FormEvent, forceTakeover = false) => {
    e.preventDefault();
    setLoginError('');
    if (!forceTakeover) setTakeoverPrompt(null);
    setLoginBusy(true);
    try {
      await login(mgrAccount.trim(), mgrPassword, true, forceTakeover);
      setMgrPassword('');
      setTakeoverPrompt(null);
    } catch (err: any) {
      if (err?.code === 'DEVICE_IN_USE') {
        setTakeoverPrompt({ label: err?.details?.active_device?.device_label });
      }
      setLoginError(err?.message || 'Đăng nhập quản lý thất bại.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleSyncVault = async () => {
    setSyncingVault(true);
    setBanner(null);
    try {
      const res = await apiRequest('/auth/admin/vault-sync', { method: 'POST' });
      setBanner({ type: 'ok', text: res.message });
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Đồng bộ Vault thất bại.' });
    } finally {
      setSyncingVault(false);
    }
  };

  const handleExportVault = async () => {
    setBanner(null);
    try {
      const envelope = await apiRequest('/auth/admin/vault-export');
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `triet-hoc-master-vault-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBanner({ type: 'ok', text: 'Đã tải xuống bản sao lưu Master Vault mã hóa AES-256 (.json).' });
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Không thể xuất tệp sao lưu Vault.' });
    }
  };

  const handleImportVaultFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSyncingVault(true);
    setBanner(null);
    try {
      const text = await file.text();
      const envelope = JSON.parse(text);
      const res = await apiRequest('/auth/admin/vault-import', { method: 'POST', body: envelope });
      setBanner({ type: 'ok', text: res.message });
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Khôi phục tệp sao lưu Vault thất bại.' });
    } finally {
      setSyncingVault(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy(true);
    setBanner(null);
    try {
      const res = await apiRequest('/auth/users', { method: 'POST', body: createForm });
      setBanner({ type: 'ok', text: res.message });
      setShowCreateModal(false);
      setCreateForm({ email: '', full_name: '', password: '', role: 'student', daily_goal: 20, strict_device_lock: true });
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Không thể tạo tài khoản.' });
    } finally {
      setActionBusy(false);
    }
  };

  const openEditModal = (u: ManagedUser) => {
    setEditingUser(u);
    setEditForm({
      full_name: u.full_name,
      role: u.role,
      daily_goal: u.daily_goal || 20,
      strict_device_lock: (u.strict_device_lock ?? 1) !== 0,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setActionBusy(true);
    setBanner(null);
    try {
      const res = await apiRequest(`/auth/users/${editingUser.id}`, {
        method: 'PATCH',
        body: editForm,
      });
      setBanner({ type: 'ok', text: res.message });
      setEditingUser(null);
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Cập nhật tài khoản thất bại.' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setActionBusy(true);
    setBanner(null);
    try {
      const res = await apiRequest(`/auth/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        body: { new_password: resetNewPass, revoke_sessions: resetRevoke },
      });
      setBanner({ type: 'ok', text: res.message });
      setResetTarget(null);
      setResetNewPass('');
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Đặt lại mật khẩu thất bại.' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    setBanner(null);
    try {
      const res = await apiRequest(`/auth/users/${deleteTarget.id}`, { method: 'DELETE' });
      setBanner({ type: 'ok', text: res.message });
      setDeleteTarget(null);
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Xóa tài khoản thất bại.' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleDeviceLockRow = async (u: ManagedUser) => {
    const nextLock = (u.strict_device_lock ?? 1) === 0;
    try {
      const res = await apiRequest(`/auth/users/${u.id}`, {
        method: 'PATCH',
        body: { strict_device_lock: nextLock },
      });
      setBanner({ type: 'ok', text: res.message });
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Không thể đổi trạng thái khóa.' });
    }
  };

  const handleRevokeSession = async (u: ManagedUser) => {
    try {
      const res = await apiRequest(`/auth/users/${u.id}/revoke-session`, { method: 'POST' });
      setBanner({ type: 'ok', text: res.message });
      await loadConsoleData();
    } catch (err: any) {
      setBanner({ type: 'err', text: err?.message || 'Không thể ngắt phiên.' });
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === 'student' && u.role !== 'student') return false;
      if (roleFilter === 'admin' && u.role !== 'admin') return false;
      if (roleFilter === 'online' && !u.active_device_label) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.full_name.toLowerCase().includes(q) ||
        (u.active_device_label || '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === 'admin').length;
    const activeDevices = users.filter((u) => Boolean(u.active_device_label)).length;
    return { total, admins, students: total - admins, activeDevices };
  }, [users]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 text-sm">
        Đang kiểm tra quyền Quản lý Hệ thống...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Standalone Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/25">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Cổng Quản Lý Người Dùng
                </h1>
                <span className="rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  Giao diện riêng
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Triết Học Master • Quản trị tài khoản, Master Server Vault & Chống đa thiết bị
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              aria-label="Đổi giao diện Sáng/Tối"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>

            <Link
              to={user ? '/' : '/auth'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-400 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {user ? 'Về trang học tập' : 'Trang đăng nhập chính'}
            </Link>

            {user && (
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-300 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất ({user.email})
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {!isAdmin ? (
          <div className="max-w-md mx-auto mt-8 sm:mt-14 space-y-5">
            {sessionNotice && (
              <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{sessionNotice}</div>
                <button type="button" onClick={clearSessionNotice} className="cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {user && user.role !== 'admin' && (
              <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                Bạn đang đăng nhập tài khoản Sinh viên (<strong>{user.email}</strong>). Vui lòng đăng nhập tài khoản <strong>Quản lý</strong> ở dưới để mở Cổng Quản lý Người dùng.
              </div>
            )}

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300">
                  <Lock className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Đăng nhập Tài khoản Quản lý
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Khu vực riêng biệt dành cho Quản lý Hệ thống kiểm soát người dùng & khóa thiết bị.
                </p>
              </div>

              {loginError && (
                <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 space-y-2.5">
                  <div>{loginError}</div>
                  {takeoverPrompt && (
                    <button
                      type="button"
                      disabled={loginBusy}
                      onClick={(e) => handleManagerLogin(e, true)}
                      className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Khóa thiết bị cũ ({takeoverPrompt.label || 'Thiết bị khác'}) & Tiếp quản ngay
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={(e) => handleManagerLogin(e, false)} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tài khoản quản lý
                  </label>
                  <input
                    type="text"
                    required
                    value={mgrAccount}
                    onChange={(e) => setMgrAccount(e.target.value)}
                    placeholder="Nhập tài khoản quản lý..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Mật khẩu quản lý
                  </label>
                  <input
                    type="password"
                    required
                    value={mgrPassword}
                    onChange={(e) => setMgrPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loginBusy}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 text-sm shadow-md shadow-violet-600/20 transition cursor-pointer"
                >
                  {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Mở Bảng Quản lý Người dùng
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {banner && (
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
                  banner.type === 'ok'
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {banner.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
                  <span>{banner.text}</span>
                </div>
                <button type="button" onClick={() => setBanner(null)} className="cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500">Tổng số tài khoản</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {stats.admins} Quản lý • {stats.students} Sinh viên
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500">Thiết bị đang giữ khóa</div>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  {stats.activeDevices}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Bảo vệ 1 máy/lúc đang bật</div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                <div className="text-xs text-slate-500 flex items-center gap-1">
                  <Cloud className="h-3.5 w-3.5 text-indigo-500" />
                  Master Server Vault
                </div>
                <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                  v{vaultStatus?.vault_revision ?? 1}{' '}
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {vaultStatus?.hmac_valid ? '• HMAC OK' : '• Cảnh báo'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 truncate">
                  {vaultStatus?.cloud_sync_enabled ? `Cloud: ${vaultStatus.cloud_provider}` : 'Lưu Vault máy chủ chính'}
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500">Đồng bộ & Sao lưu</div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
                    {securityEvents.length} sự kiện bảo mật gần đây
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={syncingVault}
                    onClick={handleSyncVault}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingVault ? 'animate-spin' : ''}`} />
                    Đồng bộ
                  </button>
                  <button
                    type="button"
                    onClick={handleExportVault}
                    title="Xuất bản sao lưu mã hóa AES-256"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <label
                    title="Khôi phục từ tệp sao lưu Vault (.json)"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-400 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <input type="file" accept=".json,application/json" onChange={handleImportVaultFile} className="hidden" />
                  </label>
                </div>
              </div>
            </div>

            {/* Permanent Cloud Account Memory Status Banner */}
            {vaultStatus && (
              <div
                className={`rounded-2xl border p-4 text-xs flex flex-wrap items-center justify-between gap-3 ${
                  vaultStatus.cloud_sync_enabled
                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                    : 'border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-[260px] flex-1">
                  <Cloud className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    {vaultStatus.cloud_sync_enabled ? (
                      <>
                        <strong>Bộ nhớ Tài khoản Đám mây Vĩnh viễn đang BẬT ({vaultStatus.cloud_provider}).</strong> Toàn bộ tài khoản được mã hóa AES-256-GCM và tự động khôi phục mỗi khi Render rebuild hoặc khởi động lại.
                        {vaultStatus.last_cloud_sync_at && (
                          <span className="ml-1 opacity-80">
                            (Lần đồng bộ gần nhất: {formatRelativeLoginTime(vaultStatus.last_cloud_sync_at)})
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <strong>Lưu ý Render Free (Chưa gắn Cloud Memory):</strong> Để tài khoản không bao giờ bị mất sau khi Render tự rebuild/sleep, hãy dán 2 biến môi trường{' '}
                        <code className="font-mono font-bold">UPSTASH_REDIS_REST_URL</code> +{' '}
                        <code className="font-mono font-bold">UPSTASH_REDIS_REST_TOKEN</code> (hoặc{' '}
                        <code className="font-mono font-bold">CLOUD_SYNC_GIST_ID</code> +{' '}
                        <code className="font-mono font-bold">CLOUD_SYNC_GITHUB_TOKEN</code>) trong Render Environment Variables. Bạn cũng có thể bấm nút tải xuống/khôi phục Vault mã hóa ngay bên trên.
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Toolbar: Search, Filter & Add Account */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm theo tên, email/tên đăng nhập hoặc thiết bị..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-sm outline-none focus:border-violet-500"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: `Tất cả (${users.length})` },
                    { id: 'student', label: `Sinh viên (${stats.students})` },
                    { id: 'admin', label: `Quản lý (${stats.admins})` },
                    { id: 'online', label: `Đang khóa thiết bị (${stats.activeDevices})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRoleFilter(tab.id as any)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                        roleFilter === tab.id
                          ? 'bg-violet-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 text-xs font-bold shadow-sm cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  Tạo tài khoản mới
                </button>
              </div>

              {/* Users Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2.5 pr-4">Người dùng</th>
                      <th className="py-2.5 pr-4">Vai trò</th>
                      <th className="py-2.5 pr-4">Khóa đơn thiết bị</th>
                      <th className="py-2.5 pr-4">Thiết bị giữ phiên</th>
                      <th className="py-2.5 pr-4">Hoạt động & XP</th>
                      <th className="py-2.5 text-right">Hành động quản lý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {dataLoading && filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Đang tải danh sách người dùng...
                        </td>
                      </tr>
                    ) : filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Không tìm thấy tài khoản nào khớp bộ lọc.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSelf = u.id === user?.id;
                        const lockOn = (u.strict_device_lock ?? 1) !== 0;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                                  style={{ backgroundColor: u.avatar_color || '#4f46e5' }}
                                >
                                  {(u.full_name || u.email).slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                    <span className="truncate">{u.full_name}</span>
                                    {isSelf && (
                                      <span className="rounded bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 px-1.5 py-0.5 text-[10px] font-bold">
                                        Bạn
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500 truncate">{u.email}</div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 pr-4">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  u.role === 'admin'
                                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <ShieldCheck className="h-3 w-3" />
                                {u.role === 'admin' ? 'Quản lý' : 'Sinh viên'}
                              </span>
                            </td>

                            <td className="py-3 pr-4">
                              <button
                                type="button"
                                onClick={() => handleToggleDeviceLockRow(u)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer ${
                                  lockOn
                                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                }`}
                              >
                                {lockOn ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                                {lockOn ? 'Bật khóa' : 'Đã tắt'}
                              </button>
                            </td>

                            <td className="py-3 pr-4">
                              {u.active_device_label ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold">
                                    <Smartphone className="h-3 w-3" />
                                    {u.active_device_label}
                                  </span>
                                  <div className="text-[10px] text-slate-400">
                                    Phiên v{u.session_version || 1} •{' '}
                                    {u.session_last_seen_at ? formatRelativeLoginTime(u.session_last_seen_at) : 'Vừa xong'}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400">Chưa giữ khóa</span>
                              )}
                            </td>

                            <td className="py-3 pr-4">
                              <div className="font-semibold text-slate-800 dark:text-slate-200">
                                {u.xp} XP • {u.current_streak} ngày
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {u.login_count || 0} lượt vào •{' '}
                                {u.last_login_at ? formatRelativeLoginTime(u.last_login_at) : 'Chưa đăng nhập'}
                              </div>
                            </td>

                            <td className="py-3 text-right whitespace-nowrap space-x-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                title="Chỉnh sửa thông tin & quyền"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" /> Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetNewPass('');
                                  setResetRevoke(true);
                                }}
                                title="Đặt lại mật khẩu"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-amber-400 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                              >
                                <KeyRound className="h-3 w-3" /> Đổi MK
                              </button>
                              {u.active_device_label && (
                                <button
                                  type="button"
                                  onClick={() => handleRevokeSession(u)}
                                  title="Ngắt phiên thiết bị hiện tại"
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                                >
                                  <LogOut className="h-3 w-3" /> Ngắt phiên
                                </button>
                              )}
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(u)}
                                  title="Xóa tài khoản"
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" /> Xóa
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Security & Login History Tabs */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveLogTab('security')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                      activeLogTab === 'security'
                        ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ShieldAlert className="h-4 w-4" />
                    Nhật ký Bảo mật & Quản trị ({securityEvents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLogTab('logins')}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                      activeLogTab === 'logins'
                        ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <History className="h-4 w-4" />
                    Lịch sử Đăng nhập Toàn hệ thống ({systemLogins.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={loadConsoleData}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Làm mới dữ liệu
                </button>
              </div>

              {activeLogTab === 'security' ? (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {securityEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {SECURITY_EVENT_LABELS[ev.event_type] || ev.event_type}
                        </span>
                        {ev.email && <span className="text-slate-500 ml-1.5">({ev.email})</span>}
                        <div className="text-[11px] text-slate-500">{ev.details}</div>
                      </div>
                      <div className="text-[11px] text-slate-400 shrink-0">
                        {ev.device_label} {ev.ip_address ? `• ${ev.ip_address}` : ''} •{' '}
                        {formatRelativeLoginTime(ev.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {systemLogins.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white">{log.full_name}</span>
                        <span className="text-slate-400">({log.email})</span>
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px]">
                          {METHOD_LABELS[log.login_method] || log.login_method}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 shrink-0">
                        {log.device_label} {log.ip_address ? `• ${log.ip_address}` : ''} •{' '}
                        {formatRelativeLoginTime(log.logged_in_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Modal: Create User */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Tạo tài khoản mới</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="cursor-pointer">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Email hoặc Tên đăng nhập</label>
                <input
                  type="text"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="vd: sinhvien01 hoặc sinhvien01@gmail.com"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm((f) => ({ ...f, full_name: e.target.value }))}
                  placeholder="Nguyễn Văn A"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mật khẩu (tối thiểu 6 ký tự)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={createForm.password}
                  onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Vai trò</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm((f) => ({ ...f, role: e.target.value as 'student' | 'admin' }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none"
                  >
                    <option value="student">Sinh viên</option>
                    <option value="admin">Quản lý (Admin)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Mục tiêu câu/ngày</label>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={createForm.daily_goal}
                    onChange={(e) => setCreateForm((f) => ({ ...f, daily_goal: Number(e.target.value) || 20 }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createForm.strict_device_lock}
                  onChange={(e) => setCreateForm((f) => ({ ...f, strict_device_lock: e.target.checked }))}
                  className="h-4 w-4 accent-violet-600"
                />
                <span>Bật chống đa thiết bị can thiệp ngay khi tạo</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {actionBusy ? 'Đang tạo...' : 'Tạo & Lưu vào Vault'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit User */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Chỉnh sửa: <span className="text-violet-600">{editingUser.email}</span>
              </h3>
              <button type="button" onClick={() => setEditingUser(null)} className="cursor-pointer">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={editForm.full_name}
                  onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Vai trò</label>
                  <select
                    disabled={editingUser.id === user?.id}
                    value={editForm.role}
                    onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as 'student' | 'admin' }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none disabled:opacity-60"
                  >
                    <option value="student">Sinh viên</option>
                    <option value="admin">Quản lý (Admin)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Mục tiêu câu/ngày</label>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={editForm.daily_goal}
                    onChange={(e) => setEditForm((f) => ({ ...f, daily_goal: Number(e.target.value) || 20 }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm outline-none"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.strict_device_lock}
                  onChange={(e) => setEditForm((f) => ({ ...f, strict_device_lock: e.target.checked }))}
                  className="h-4 w-4 accent-violet-600"
                />
                <span>Bật khóa đơn thiết bị (chống đa thiết bị can thiệp)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {actionBusy ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Đặt lại mật khẩu: <span className="text-amber-600">{resetTarget.email}</span>
              </h3>
              <button type="button" onClick={() => setResetTarget(null)} className="cursor-pointer">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Mật khẩu mới (tối thiểu 6 ký tự)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetRevoke}
                  onChange={(e) => setResetRevoke(e.target.checked)}
                  className="h-4 w-4 accent-amber-600"
                />
                <span>Đăng xuất ngay mọi thiết bị cũ của tài khoản này</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {actionBusy ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Delete Confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
              <Trash2 className="h-4 w-4" /> Xác nhận xóa tài khoản
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản <strong>{deleteTarget.full_name}</strong> (
              <code className="font-mono">{deleteTarget.email}</code>) khỏi cơ sở dữ liệu máy chủ và Master Vault không? Thao tác này không thể hoàn tác.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleDeleteUser}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {actionBusy ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
