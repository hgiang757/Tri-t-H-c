import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, BookOpen, Sparkles, ShieldCheck, ArrowRight, Loader2, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const { login, register, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(fullName, email, password);
      }
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setError('');
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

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
            className="rounded-xl bg-white/10 p-2.5 hover:bg-white/20 transition"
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
            Luyện tập từng câu có giải thích, thi thử mô phỏng tính giờ, tự động ôn lại câu sai, thẻ ghi nhớ lặp lại ngắt quãng (SM-2) và Trợ lý Triết học AI bám sát ngân hàng câu hỏi chính thức.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <BookOpen className="h-5 w-5 text-emerald-300 mb-2" />
              <div className="font-semibold text-sm">Bảo toàn nguồn gốc 100%</div>
              <p className="text-xs text-indigo-200/80 mt-1">
                Giữ nguyên nội dung, đáp án gốc và không bao giờ tự đoán đáp án chưa xác minh.
              </p>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <ShieldCheck className="h-5 w-5 text-amber-300 mb-2" />
              <div className="font-semibold text-sm">Theo dõi tiến độ cá nhân</div>
              <p className="text-xs text-indigo-200/80 mt-1">
                Phân tích chủ đề mạnh/yếu, chuỗi học tập và gợi ý lộ trình ôn tập tối ưu.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-indigo-200/60">
          “Từ trực quan sinh động đến tư duy trừu tượng, và từ tư duy trừu tượng đến thực tiễn.” — V.I. Lênin
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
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
              className={`rounded-lg py-2 text-sm font-semibold transition ${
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
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Đăng ký
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {error}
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
                Địa chỉ Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sinhvien@triethocmaster.vn"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Mật khẩu
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
              />
            </div>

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
                onClick={() => quickLogin('sinhvien@triethocmaster.vn', 'SinhVien@123')}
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
                onClick={() => quickLogin('admin@triethocmaster.vn', 'Admin@123456')}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-amber-400 dark:hover:border-amber-500 px-3 py-2.5 text-left transition cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">🛡️ Quản trị viên</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Quản lý & Nhập đề
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
