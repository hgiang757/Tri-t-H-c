import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Settings,
  User,
  Lock,
  Sun,
  Moon,
  Bookmark,
  Sparkles,
  Users,
  CheckCircle2,
  Shield,
  History,
  Trash2,
  Zap,
  Monitor,
  Cloud,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  LogOut,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatRelativeLoginTime } from '../lib/rememberedAccounts';

const METHOD_LABELS: Record<string, string> = {
  password: 'Mật khẩu',
  register: 'Đăng ký mới',
  quick_login: 'Đăng nhập nhanh 1 chạm',
};

const SECURITY_EVENT_LABELS: Record<string, string> = {
  DEVICE_SESSION_STARTED: 'Bắt đầu phiên thiết bị',
  LOGIN_BLOCKED_ACTIVE_DEVICE: 'Chặn đăng nhập trùng thiết bị',
  SESSION_TAKEOVER: 'Chiếm quyền phiên từ máy mới',
  SESSION_CONFLICT_KICKED: 'Ngắt phiên máy cũ do xung đột',
  DEVICE_MISMATCH: 'Chặn token sao chép sang máy lạ',
  LOGOUT_RELEASE_DEVICE: 'Đăng xuất & nhả khóa thiết bị',
  REVOKE_OTHER_DEVICES: 'Khóa tất cả thiết bị khác',
  DEVICE_LOCK_TOGGLED: 'Thay đổi chế độ khóa thiết bị',
  ADMIN_REVOKE_SESSION: 'Admin ngắt phiên thiết bị',
  ADMIN_VAULT_SYNC: 'Đồng bộ Master Vault',
};

export const SettingsPage: React.FC = () => {
  const {
    user,
    theme,
    toggleTheme,
    refreshUser,
    rememberedAccounts,
    quickLogin,
    forgetRememberedAccount,
    revokeOtherSessions,
    toggleStrictDeviceLock,
  } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [dailyGoal, setDailyGoal] = useState(user?.daily_goal || 20);
  const [profileMsg, setProfileMsg] = useState('');

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  const [savedQs, setSavedQs] = useState<any[]>([]);
  const [aiStatus, setAiStatus] = useState<any>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [loginMemory, setLoginMemory] = useState<{
    my_history: any[];
    saved_devices_count: number;
    security_events?: any[];
    active_session?: any;
    account_memory?: any[];
    system_logins?: any[];
    system_security_events?: any[];
  }>({ my_history: [], saved_devices_count: 0 });
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const [securityMsg, setSecurityMsg] = useState('');
  const [securityErr, setSecurityErr] = useState('');
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);
  const [adminVault, setAdminVault] = useState<{ status: any; accounts: any[]; security_events: any[] } | null>(null);
  const [syncingVault, setSyncingVault] = useState(false);
  const [vaultMsg, setVaultMsg] = useState('');

  useEffect(() => {
    setFullName(user?.full_name || '');
    setDailyGoal(user?.daily_goal || 20);
  }, [user?.id, user?.full_name, user?.daily_goal]);

  const loadAdminVaultData = async () => {
    if (user?.role !== 'admin') return;
    try {
      const [usersRes, vaultRes, histRes] = await Promise.all([
        apiRequest('/auth/users'),
        apiRequest('/auth/admin/vault'),
        apiRequest('/auth/login-history'),
      ]);
      setAllUsers(usersRes.users || []);
      setAdminVault(vaultRes);
      setLoginMemory(histRes);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    apiRequest('/questions?saved=true&limit=20').then((d) => setSavedQs(d.questions || [])).catch(() => {});
    apiRequest('/ai/status').then(setAiStatus).catch(() => {});
    apiRequest('/auth/login-history').then(setLoginMemory).catch(() => {});
    if (user?.role === 'admin') {
      apiRequest('/auth/users').then((d) => setAllUsers(d.users || [])).catch(() => {});
      apiRequest('/auth/admin/vault').then(setAdminVault).catch(() => {});
    }
  }, [user?.id, user?.role]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    await apiRequest('/auth/profile', {
      method: 'PATCH',
      body: { full_name: fullName, daily_goal: Number(dailyGoal) },
    });
    await refreshUser();
    setProfileMsg('Đã lưu cài đặt hồ sơ thành công!');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: { current_password: currPass, new_password: newPass },
      });
      setCurrPass('');
      setNewPass('');
      setPassMsg('Đã đổi mật khẩu thành công!');
    } catch (err: any) {
      setPassErr(err.message);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setSecurityMsg('');
    setSecurityErr('');
    setRevokingOthers(true);
    try {
      const msg = await revokeOtherSessions();
      setSecurityMsg(msg);
      const mem = await apiRequest('/auth/login-history');
      setLoginMemory(mem);
      if (user?.role === 'admin') await loadAdminVaultData();
    } catch (err: any) {
      setSecurityErr(err?.message || 'Không thể thu hồi các phiên thiết bị khác.');
    } finally {
      setRevokingOthers(false);
    }
  };

  const handleToggleStrictLock = async () => {
    const nextEnabled = (user?.strict_device_lock ?? 1) === 0;
    setSecurityMsg('');
    setSecurityErr('');
    setTogglingLock(true);
    try {
      await toggleStrictDeviceLock(nextEnabled);
      setSecurityMsg(
        nextEnabled
          ? 'Đã bật khóa đơn thiết bị: chặn tuyệt đối đa thiết bị can thiệp cùng lúc.'
          : 'Đã tạm tắt khóa đơn thiết bị cho tài khoản này.'
      );
      if (user?.role === 'admin') await loadAdminVaultData();
    } catch (err: any) {
      setSecurityErr(err?.message || 'Không thể cập nhật chế độ khóa thiết bị.');
    } finally {
      setTogglingLock(false);
    }
  };

  const handleAdminSyncVault = async () => {
    setSyncingVault(true);
    setVaultMsg('');
    try {
      const res = await apiRequest('/auth/admin/vault-sync', { method: 'POST' });
      setVaultMsg(res.message);
      await loadAdminVaultData();
    } catch (err: any) {
      setVaultMsg(err?.message || 'Đồng bộ thất bại.');
    } finally {
      setSyncingVault(false);
    }
  };

  const handleAdminRevokeUserSession = async (targetUser: any) => {
    try {
      const res = await apiRequest(`/auth/users/${targetUser.id}/revoke-session`, { method: 'POST' });
      setVaultMsg(res.message);
      await loadAdminVaultData();
    } catch (err: any) {
      alert(err?.message || 'Không thể ngắt phiên.');
    }
  };

  const toggleUserRole = async (targetUser: any) => {
    const nextRole = targetUser.role === 'admin' ? 'student' : 'admin';
    try {
      await apiRequest(`/auth/users/${targetUser.id}/role`, {
        method: 'PATCH',
        body: { role: nextRole },
      });
      const res = await apiRequest('/auth/users');
      setAllUsers(res.users || []);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSwitchAccount = async (email: string, rememberToken?: string | null) => {
    if (!rememberToken) {
      navigate('/auth');
      return;
    }
    setSwitchingEmail(email);
    try {
      await quickLogin(email, rememberToken);
      const mem = await apiRequest('/auth/login-history');
      setLoginMemory(mem);
    } catch (err: any) {
      alert(err?.message || 'Không thể chuyển nhanh tài khoản. Vui lòng đăng nhập lại.');
      navigate('/auth');
    } finally {
      setSwitchingEmail(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Settings className="h-6 w-6 text-indigo-600" />
          Cài đặt Tài khoản & Bộ nhớ Đăng nhập
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Tùy chỉnh giao diện, mục tiêu học tập, câu hỏi đã lưu, bộ nhớ tài khoản đã đăng nhập và quản lý bảo mật.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Profile & Goal */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User className="h-4 w-4 text-indigo-600" />
            Thông tin cá nhân & Mục tiêu
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Email đăng nhập</label>
            <input
              disabled
              value={user?.email || ''}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Họ và tên</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Mục tiêu câu hỏi mỗi ngày ({dailyGoal} câu)
            </label>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-200/70 dark:border-slate-700">
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Giao diện Sáng / Tối</div>
              <div className="text-[11px] text-slate-500">
                Hiện tại: {theme === 'dark' ? 'Chế độ tối (Dark Mode)' : 'Chế độ sáng (Light Mode)'}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
              Chuyển đổi
            </button>
          </div>

          {profileMsg && (
            <div className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> {profileMsg}
            </div>
          )}

          <button
            type="submit"
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 cursor-pointer"
          >
            Lưu thay đổi
          </button>
        </form>

        {/* Change Password & AI Status */}
        <div className="space-y-6">
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="h-4 w-4 text-indigo-600" />
              Đổi mật khẩu
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="password"
                required
                value={currPass}
                onChange={(e) => setCurrPass(e.target.value)}
                placeholder="Mật khẩu hiện tại"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
              />
            </div>
            {passErr && <div className="text-xs text-rose-600">{passErr}</div>}
            {passMsg && <div className="text-xs text-emerald-600 font-semibold">{passMsg}</div>}
            <button
              type="submit"
              className="rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              Cập nhật mật khẩu
            </button>
          </form>

          {/* AI Configuration Status */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-2.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              Trạng thái Trợ lý AI
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {aiStatus?.message || 'Đang kiểm tra kết nối...'}
            </p>
            <div className="text-[11px] text-slate-400">
              API Key được bảo vệ tuyệt đối phía máy chủ qua biến môi trường <code className="font-mono">GEMINI_API_KEY</code> trong tệp <code className="font-mono">.env</code>.
            </div>
          </div>

          {/* Anti-Multi-Device Session Lock */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Chống Đa Thiết Bị Can Thiệp
              </h2>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 text-[11px] font-bold">
                Phiên v{user?.session_version || 1}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Thiết bị đang giữ khóa:</span>
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-indigo-500" />
                  {user?.active_device_label || 'Thiết bị hiện tại'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Chế độ bảo vệ 1 máy/lúc:</span>
                <button
                  type="button"
                  disabled={togglingLock}
                  onClick={handleToggleStrictLock}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer transition ${
                    (user?.strict_device_lock ?? 1) !== 0
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {(user?.strict_device_lock ?? 1) !== 0 ? 'Đang BẬT (Khuyến nghị)' : 'Đang TẮT'}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Tài khoản được đồng bộ trực tiếp trong Bộ nhớ Máy chủ Chính và gắn dấu vân tay thiết bị. Nếu phát hiện máy lạ hoặc đăng nhập chồng chéo, hệ thống sẽ chặn hoặc tự động ngắt phiên cũ ngay lập tức.
            </p>

            {securityMsg && <div className="text-xs font-semibold text-emerald-600">{securityMsg}</div>}
            {securityErr && <div className="text-xs text-rose-600">{securityErr}</div>}

            <button
              type="button"
              disabled={revokingOthers}
              onClick={handleRevokeOtherSessions}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              {revokingOthers ? 'Đang thu hồi...' : 'Khóa & Đăng xuất mọi thiết bị khác'}
            </button>
          </div>
        </div>
      </div>

      {/* Browser Remembered Accounts + Personal Login History */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Monitor className="h-4 w-4 text-indigo-600" />
              Tài khoản đã ghi nhớ trên thiết bị ({rememberedAccounts.length})
            </h2>
            <span className="text-[11px] text-slate-400">Đăng nhập nhanh 1 chạm</span>
          </div>

          {rememberedAccounts.length === 0 ? (
            <p className="text-xs text-slate-400">
              Chưa có tài khoản nào được lưu trên trình duyệt này. Khi đăng nhập hãy giữ dấu tích "Lưu tài khoản".
            </p>
          ) : (
            <div className="space-y-2.5">
              {rememberedAccounts.map((acc) => {
                const isCurrent = acc.email.toLowerCase() === user?.email?.toLowerCase();
                return (
                  <div
                    key={acc.email}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                      isCurrent
                        ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/60 dark:bg-indigo-950/30'
                        : 'border-slate-100 dark:border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">{acc.full_name}</span>
                        {isCurrent && (
                          <span className="rounded-full bg-indigo-600 text-white px-2 py-0.5 text-[10px] font-bold">
                            Đang dùng
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{acc.email}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {acc.xp} XP • Lần cuối: {formatRelativeLoginTime(acc.last_login_at)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isCurrent && (
                        <button
                          type="button"
                          disabled={switchingEmail === acc.email}
                          onClick={() => handleSwitchAccount(acc.email, acc.remember_token)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                        >
                          <Zap className="h-3 w-3" />
                          {acc.remember_token ? 'Chuyển ngay' : 'Đăng nhập'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => forgetRememberedAccount(acc.email)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-400 p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Xóa tài khoản khỏi bộ nhớ thiết bị"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Personal Server Login History */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-600" />
              Nhật ký đăng nhập tài khoản của bạn
            </h2>
            <span className="text-[11px] text-slate-400">
              Tổng {user?.login_count || loginMemory.my_history.length} lượt • {loginMemory.saved_devices_count} thiết bị nhớ
            </span>
          </div>

          {loginMemory.my_history.length === 0 ? (
            <p className="text-xs text-slate-400">Chưa ghi nhận lịch sử đăng nhập mới.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {loginMemory.my_history.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {h.device_label || 'Trình duyệt web'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {METHOD_LABELS[h.login_method] || h.login_method}
                      {h.ip_address ? ` • IP: ${h.ip_address}` : ''}
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 shrink-0">
                    {formatRelativeLoginTime(h.logged_in_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved Questions */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-amber-500" />
            Câu hỏi đã đánh dấu lưu ({savedQs.length})
          </h2>
          {savedQs.length > 0 && (
            <Link to="/practice?saved=true" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
              Luyện các câu đã lưu →
            </Link>
          )}
        </div>
        {savedQs.length === 0 ? (
          <p className="text-xs text-slate-400">Bạn chưa lưu câu hỏi nào. Nhấn nút "Lưu câu hỏi" khi luyện tập để xem lại nhanh tại đây.</p>
        ) : (
          <div className="space-y-2">
            {savedQs.slice(0, 6).map((q) => (
              <div key={q.id} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  [{q.source_number}] {q.content}
                </div>
                <div className="text-emerald-600 dark:text-emerald-400 mt-1">
                  Đáp án chuẩn: {q.correct_answer}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin User Management & Server-wide Login Memory */}
      {user?.role === 'admin' && (
        <div className="space-y-6">
          {/* Master Cloud Account Vault Panel */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-50/80 to-emerald-50/60 dark:from-indigo-950/30 dark:to-emerald-950/20 border border-indigo-200/80 dark:border-indigo-800/60 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Cloud className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  Bộ nhớ Tài khoản Máy chủ Chính (Master Server Vault)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Lưu trữ độc lập mật khẩu đã băm, tiến độ & khóa thiết bị của mọi tài khoản bằng file ký số HMAC-SHA256 để đăng nhập trên mọi thiết bị.
                </p>
              </div>
              <button
                type="button"
                disabled={syncingVault}
                onClick={handleAdminSyncVault}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingVault ? 'animate-spin' : ''}`} />
                {syncingVault ? 'Đang đồng bộ...' : 'Đồng bộ Vault & Đám mây'}
              </button>
            </div>

            {adminVault?.status && (
              <div className="grid sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 p-3">
                  <div className="text-slate-400 text-[11px]">Phiên bản Vault</div>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    v{adminVault.status.vault_revision} ({adminVault.status.total_accounts} TK)
                  </div>
                </div>
                <div className="rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 p-3">
                  <div className="text-slate-400 text-[11px]">Toàn vẹn HMAC-SHA256</div>
                  <div
                    className={`text-sm font-bold mt-0.5 ${
                      adminVault.status.hmac_valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'
                    }`}
                  >
                    {adminVault.status.hmac_valid ? 'Hợp lệ & Bảo toàn' : 'Cảnh báo chữ ký'}
                  </div>
                </div>
                <div className="rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 p-3">
                  <div className="text-slate-400 text-[11px]">Cloud Backup AES-256</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {adminVault.status.cloud_sync_enabled
                      ? `Đang bật (${adminVault.status.cloud_provider})`
                      : 'Chỉ máy chủ chính'}
                  </div>
                </div>
                <div className="rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 p-3">
                  <div className="text-slate-400 text-[11px]">Tệp Vault máy chủ</div>
                  <div className="text-[11px] font-mono text-slate-700 dark:text-slate-300 truncate mt-1" title={adminVault.status.vault_path}>
                    {adminVault.status.vault_path}
                  </div>
                </div>
              </div>
            )}

            {vaultMsg && (
              <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">{vaultMsg}</div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-600" />
              Bộ nhớ Tất cả Tài khoản từng Đăng nhập ({(loginMemory.account_memory || allUsers).length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-4">Họ tên</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Vai trò</th>
                    <th className="py-2 pr-4">Thiết bị giữ khóa</th>
                    <th className="py-2 pr-4">Số lượt vào</th>
                    <th className="py-2 pr-4">Đăng nhập gần nhất</th>
                    <th className="py-2 pr-4">XP / Chuỗi</th>
                    <th className="py-2 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(loginMemory.account_memory || allUsers).map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">{u.full_name}</td>
                      <td className="py-2.5 pr-4 text-slate-500">{u.email}</td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            u.role === 'admin'
                              ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <Shield className="h-3 w-3" />
                          {u.role === 'admin' ? 'Quản trị viên' : 'Sinh viên'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                        {u.active_device_label ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[11px] font-semibold">
                            {u.active_device_label} (v{u.session_version || 1})
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">Chưa khóa phiên</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700 dark:text-slate-200 font-semibold">
                        {u.login_count || 0} lần
                      </td>
                      <td className="py-2.5 pr-4 text-slate-500">
                        <div>{u.last_login_at ? formatRelativeLoginTime(u.last_login_at) : 'Chưa đăng nhập'}</div>
                        {u.last_device && <div className="text-[10px] text-slate-400">{u.last_device}</div>}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                        {u.xp} XP • {u.current_streak} ngày
                      </td>
                      <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                        {u.active_device_label && (
                          <button
                            onClick={() => handleAdminRevokeUserSession(u)}
                            className="rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            Ngắt phiên
                          </button>
                        )}
                        {u.id !== user.id && (
                          <button
                            onClick={() => toggleUserRole(u)}
                            className="rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            Đổi sang {u.role === 'admin' ? 'Sinh viên' : 'Quản trị'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {adminVault?.security_events && adminVault.security_events.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-500" />
                Nhật ký Chống Đa Thiết Bị Can Thiệp ({adminVault.security_events.length})
              </h2>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {adminVault.security_events.map((ev: any) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 dark:text-slate-100">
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
            </div>
          )}

          {loginMemory.system_logins && loginMemory.system_logins.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="h-4 w-4 text-amber-500" />
                Nhật ký Đăng nhập Toàn hệ thống gần đây ({loginMemory.system_logins.length})
              </h2>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {loginMemory.system_logins.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-slate-900 dark:text-white">{log.full_name}</span>
                      <span className="text-slate-400">({log.email})</span>
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px]">
                        {METHOD_LABELS[log.login_method] || log.login_method}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {log.device_label} {log.ip_address ? `• ${log.ip_address}` : ''} •{' '}
                      {formatRelativeLoginTime(log.logged_in_at)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
