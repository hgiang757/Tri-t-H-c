import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { user, theme, toggleTheme, refreshUser } = useAuth();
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

  useEffect(() => {
    apiRequest('/questions?saved=true&limit=20').then((d) => setSavedQs(d.questions || [])).catch(() => {});
    apiRequest('/ai/status').then(setAiStatus).catch(() => {});
    if (user?.role === 'admin') {
      apiRequest('/auth/users').then((d) => setAllUsers(d.users || [])).catch(() => {});
    }
  }, [user?.role]);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Settings className="h-6 w-6 text-indigo-600" />
          Cài đặt Tài khoản & Hệ thống
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Tùy chỉnh giao diện, mục tiêu học tập hằng ngày, câu hỏi đã lưu và quản lý bảo mật.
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

      {/* Admin User Management */}
      {user?.role === 'admin' && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600" />
            Quản trị Người dùng ({allUsers.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-4">Họ tên</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Vai trò</th>
                  <th className="py-2 pr-4">XP / Chuỗi</th>
                  <th className="py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allUsers.map((u) => (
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
      )}
    </div>
  );
};
