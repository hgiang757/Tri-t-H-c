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
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatRelativeLoginTime } from '../lib/rememberedAccounts';

const METHOD_LABELS: Record<string, string> = {
  password: 'Mật khẩu',
  register: 'Đăng ký mới',
  quick_login: 'Đăng nhập nhanh 1 chạm',
};

export const SettingsPage: React.FC = () => {
  const { user, theme, toggleTheme, refreshUser, rememberedAccounts, quickLogin, forgetRememberedAccount } = useAuth();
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
    account_memory?: any[];
    system_logins?: any[];
  }>({ my_history: [], saved_devices_count: 0 });
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);

  useEffect(() => {
    setFullName(user?.full_name || '');
    setDailyGoal(user?.daily_goal || 20);
  }, [user?.id, user?.full_name, user?.daily_goal]);

  useEffect(() => {
    apiRequest('/questions?saved=true&limit=20').then((d) => setSavedQs(d.questions || [])).catch(() => {});
    apiRequest('/ai/status').then(setAiStatus).catch(() => {});
    apiRequest('/auth/login-history').then(setLoginMemory).catch(() => {});
    if (user?.role === 'admin') {
      apiRequest('/auth/users').then((d) => setAllUsers(d.users || [])).catch(() => {});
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
                      <td className="py-2.5 text-right">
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
