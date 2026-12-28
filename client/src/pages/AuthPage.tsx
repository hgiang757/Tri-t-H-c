import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  GraduationCap,
  BookOpen,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Sun,
  Moon,
  History,
  X,
  KeyRound,
  Zap,
  Cloud,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatRelativeLoginTime, type RememberedAccount } from '../lib/rememberedAccounts';

interface PendingTakeover {
  type: 'password' | 'quick';
  email: string;
  password?: string;
  rememberToken?: string;
  activeDevice?: { device_label?: string; last_seen_at?: string | null; in_exam?: boolean };
}

export const AuthPage: React.FC = () => {
  const {
    login,
    register,
    quickLogin,
    forgetRememberedAccount,
    rememberedAccounts,
    sessionNotice,
    clearSessionNotice,
    theme,
    toggleTheme,
  } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberAccount, setRememberAccount] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pendingTakeover, setPendingTakeover] = useState<PendingTakeover | null>(null);
  const [vaultStatus, setVaultStatus] = useState<{
    vault_revision: number;
    total_accounts: number;
    cloud_sync_enabled: boolean;
  } | null>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiRequest('/auth/vault-status')
      .then((d) => setVaultStatus(d))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPendingTakeover(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password, rememberAccount, false);
      } else {
        await register(fullName, email, password, rememberAccount);
      }
      navigate('/');
    } catch (err: any) {
      if (mode === 'login' && err?.code === 'DEVICE_IN_USE') {
        setPendingTakeover({
          type: 'password',
          email,
          password,
          activeDevice: err.details?.active_device,
        });
      }
      setError(err?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectSavedAccount = async (acc: RememberedAccount) => {
    setError('');
    setPendingTakeover(null);
    if (acc.remember_token) {
      setSubmitting(true);
      try {
        await quickLogin(acc.email, acc.remember_token, false);
        navigate('/');
        return;
      } catch (err: any) {
        if (err?.code === 'DEVICE_IN_USE') {
          setPendingTakeover({
            type: 'quick',
            email: acc.email,
            rememberToken: acc.remember_token,
            activeDevice: err.details?.active_device,
          });
        } else {
          setMode('login');
          setEmail(acc.email);
          setPassword('');
          setTimeout(() => passwordInputRef.current?.focus(), 50);
        }
        setError(err?.message || 'Phiên ghi nhớ đã hết hạn. Vui lòng nhập mật khẩu.');
      } finally {
        setSubmitting(false);
      }
    } else {
      setMode('login');
      setEmail(acc.email);
      setPassword('');
      setTimeout(() => passwordInputRef.current?.focus(), 50);
    }
  };

  const handleForceTakeover = async () => {
    if (!pendingTakeover) return;
    setError('');
    setSubmitting(true);
    try {
      if (pendingTakeover.type === 'password' && pendingTakeover.password !== undefined) {
        await login(pendingTakeover.email, pendingTakeover.password, rememberAccount, true);
      } else if (pendingTakeover.type === 'quick' && pendingTakeover.rememberToken) {
        await quickLogin(pendingTakeover.email, pendingTakeover.rememberToken, true);
      }
      setPendingTakeover(null);
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Không thể tiếp quản phiên từ thiết bị cũ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgetAccount = async (e: React.MouseEvent, targetEmail: string) => {
    e.stopPropagation();
    await forgetRememberedAccount(targetEmail);
  };

  const demoQuickLogin = async (demoEmail: string, demoPassword: string) => {
    setError('');
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword, rememberAccount);
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const getInitials = (name: string) =>
    name
      .replace(/\([^)]*\)/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'SV';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950">
      {/* Left Hero Panel */}
      <div className="relative lg:w-1/2 bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white p-8 lg:p-14 flex flex-col justify-between overflow-hidden">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur border border-white/20">
              <GraduationCap className="h-6 w-6 text-indigo-200" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">Triết Học Master</div>
              <div className="text-xs text-indigo-200">Nền tảng Ôn thi Triết học Mác - Lênin AI</div>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="rounded-xl bg-white/10 p-2.5 hover:bg-white/20 transition cursor-pointer"
            aria-label="Đổi giao diện sáng/tối"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-indigo-100" />}
          </button>
        </div>

        <div className="relative z-10 my-10 lg:my-0 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-medium text-indigo-100">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Ngân hàng 1.300+ câu hỏi gốc đã nhập sẵn từ tài liệu của bạn
          </div>
          <h2 className="font-academic text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight">
            Chinh phục kỳ thi Triết học bằng tư duy biện chứng và AI thông minh.
          </h2>
          <p className="text-indigo-100/85 text-sm sm:text-base max-w-lg leading-relaxed">
            Luyện tập từng câu có giải thích chuẩn giáo trình, thi thử mô phỏng tính giờ, tự động ôn lại câu sai, thẻ ghi nhớ lặp lại ngắt quãng (SM-2) và Trợ lý Triết học AI.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <BookOpen className="h-5 w-5 text-emerald-300 mb-2" />
              <div className="font-semibold text-sm">Giải thích chuẩn Giáo trình</div>
              <p className="text-xs text-indigo-200/80 mt-1">
                Phân tích từng phương án A/B/C/D, chỉ rõ bẫy nhầm lẫn khi trả lời đúng hoặc sai.
              </p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <ShieldCheck className="h-5 w-5 text-amber-300 mb-2" />
              <div className="font-semibold text-sm">Ghi nhớ tài khoản tiện lợi</div>
              <p className="text-xs text-indigo-200/80 mt-1">
                Lưu danh sách các tài khoản từng đăng nhập, chuyển đổi nhanh 1 chạm ngay trên thiết bị.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-indigo-200/60">
          “Từ trực quan sinh động đến tư duy trừu tượng, và từ tư duy trừu tượng đến thực tiễn.” — V.I. Lênin
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 overflow-y-auto">
        <div className="w-full max-w-md space-y-6">
          {/* Session Conflict / Kicked Notice */}
          {sessionNotice && (
            <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{sessionNotice}</div>
              <button
                type="button"
                onClick={clearSessionNotice}
                className="text-amber-500 hover:text-amber-700 cursor-pointer shrink-0"
                aria-label="Đóng thông báo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Master Server Account Vault Indicator */}
          {vaultStatus && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2 text-[11px] text-emerald-800 dark:text-emerald-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Cloud className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Bộ nhớ máy chủ chính • {vaultStatus.total_accounts} tài khoản
                {vaultStatus.cloud_sync_enabled ? ' (Cloud Sync bật)' : ''}
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Chống đa thiết bị
              </span>
            </div>
          )}

          {/* Remembered Accounts Shelf */}
          {rememberedAccounts.length > 0 && (
            <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/60 dark:bg-indigo-950/25 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  <History className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Tài khoản từng đăng nhập ({rememberedAccounts.length})
                </div>
                <span className="text-[11px] text-indigo-600/80 dark:text-indigo-300/80">Bấm để vào nhanh</span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                {rememberedAccounts.map((acc) => (
                  <div
                    key={acc.email}
                    className="group flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:border-indigo-500 dark:hover:border-indigo-400 p-2 shadow-2xs transition"
                  >
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSelectSavedAccount(acc)}
                      className="flex flex-1 min-w-0 items-center gap-3 text-left p-0.5 cursor-pointer disabled:opacity-60"
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                        style={{ backgroundColor: acc.avatar_color || '#4f46e5' }}
                      >
                        {getInitials(acc.full_name)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {acc.full_name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              acc.role === 'admin'
                                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {acc.role === 'admin' ? 'Admin' : 'SV'}
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">{acc.email}</div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                          <span>{acc.xp || 0} XP</span>
                          <span>•</span>
                          <span>{formatRelativeLoginTime(acc.last_login_at)}</span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {acc.remember_token ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2 py-1 text-[10px] font-bold">
                            <Zap className="h-3 w-3" />
                            1 chạm
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-1 text-[10px] font-medium">
                            <KeyRound className="h-3 w-3" />
                            Điền email
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleForgetAccount(e, acc.email)}
                      title="Xóa tài khoản này khỏi bộ nhớ thiết bị"
                      aria-label={`Xóa ghi nhớ ${acc.email}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 transition cursor-pointer shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-center lg:text-left">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản Sinh viên mới'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? 'Tiếp tục hành trình ôn thi Triết học Mác - Lênin của bạn.'
                : 'Đăng ký miễn phí để lưu tiến độ học tập và lịch sử thi thử cá nhân.'}
            </p>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Đăng ký
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300 space-y-3">
              <div>{error}</div>
              {pendingTakeover && (
                <div className="pt-2 border-t border-rose-200/80 dark:border-rose-800/80 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleForceTakeover}
                    className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    Khóa máy cũ ({pendingTakeover.activeDevice?.device_label || 'Thiết bị khác'}) & Đăng nhập máy này
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingTakeover(null);
                      setError('');
                    }}
                    className="rounded-lg border border-rose-300 dark:border-rose-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Họ và tên
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {mode === 'login' ? 'Email hoặc Tên đăng nhập' : 'Địa chỉ Email'}
              </label>
              <input
                type={mode === 'login' ? 'text' : 'email'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'login' ? 'sinhvien@triethocmaster.vn hoặc tên đăng nhập' : 'sinhvien@triethocmaster.vn'}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Mật khẩu
              </label>
              <input
                ref={passwordInputRef}
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberAccount}
                onChange={(e) => setRememberAccount(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <span>Lưu tài khoản & cho phép đăng nhập nhanh 1 chạm trên thiết bị này</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm shadow-md shadow-indigo-600/20 transition cursor-pointer"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === 'login' ? 'Đăng nhập vào hệ thống' : 'Tạo tài khoản ngay'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {/* Quick Demo Access */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400 text-center">
              Truy cập nhanh tài khoản trải nghiệm
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => demoQuickLogin('sinhvien@triethocmaster.vn', 'SinhVien@123')}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 px-3 py-2.5 text-left transition cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">👨‍🎓 Sinh viên</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Luyện tập & Thi thử
                </div>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => demoQuickLogin('admin@triethocmaster.vn', 'Admin@123456')}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-400 dark:hover:border-amber-500 px-3 py-2.5 text-left transition cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">🛡️ Quản trị viên</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Quản lý & Nhập đề
                </div>
              </button>
            </div>

            <Link
              to="/admin-users"
              className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-violet-200 dark:border-violet-800/80 bg-violet-50/70 dark:bg-violet-950/30 hover:bg-violet-100/80 dark:hover:bg-violet-900/40 px-3.5 py-2.5 text-xs font-bold text-violet-700 dark:text-violet-300 transition"
            >
              <Users className="h-4 w-4" />
              Mở Giao diện Quản lý Người dùng riêng
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
