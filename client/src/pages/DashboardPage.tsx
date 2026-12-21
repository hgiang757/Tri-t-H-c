import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  FileClock,
  RotateCcw,
  Layers,
  Sparkles,
  Zap,
  Flame,
  Trophy,
  Clock,
  Target,
  ArrowRight,
  AlertTriangle,
  Award,
  Database,
} from 'lucide-react';
import { apiRequest, formatStudyDuration } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/analytics/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  const bank = data?.bank || {};
  const progress = data?.progress || {};
  const exams = data?.exams || {};
  const uStats = data?.user || {};
  const dailyPct = Math.min(100, Math.round(((uStats.today_questions || 0) / (uStats.daily_goal || 20)) * 100));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 text-white p-6 sm:p-8 shadow-lg shadow-indigo-600/15">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-white/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <Flame className="h-3.5 w-3.5 text-amber-300" />
              Chuỗi học tập: {uStats.current_streak || 0} ngày liên tiếp • {uStats.xp || 0} XP
            </div>
            <h1 className="font-academic text-2xl sm:text-3xl font-bold">
              Xin chào, {user?.full_name}!
            </h1>
            <p className="text-indigo-100 text-sm sm:text-base">
              Ngân hàng chính thức hiện có <strong>{bank.official_total || 0} câu hỏi</strong> (trong đó{' '}
              <strong>{bank.official_verified || 0} câu đã xác minh đáp án</strong> sẵn sàng luyện tập và thi thử).
            </p>
          </div>

          {/* Daily Goal Box */}
          <div className="shrink-0 rounded-2xl bg-white/12 backdrop-blur border border-white/20 p-4 w-full md:w-64">
            <div className="flex items-center justify-between text-xs font-medium text-indigo-100">
              <span>Mục tiêu hôm nay</span>
              <span className="font-bold text-white">
                {uStats.today_questions || 0} / {uStats.daily_goal || 20} câu
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full rounded-full bg-indigo-950/40 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                style={{ width: `${dailyPct}%` }}
              />
            </div>
            <div className="mt-3 flex gap-2">
              <Link
                to="/practice"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-semibold text-xs py-2 px-3 transition"
              >
                Luyện tập ngay
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/practice?mode=challenge"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs py-2 px-3 transition"
                title="Thử thách Ngẫu nhiên tính giờ"
              >
                <Zap className="h-3.5 w-3.5" />
                Thử thách
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Câu hỏi đã luyện</span>
            <div className="rounded-xl bg-indigo-50 dark:bg-indigo-500/15 p-2 text-indigo-600 dark:text-indigo-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {progress.completed_unique_questions || 0}
            <span className="text-sm font-normal text-slate-400"> / {bank.official_verified || 0}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tổng {progress.total_attempts || 0} lượt trả lời
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Độ chính xác chung</span>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{progress.accuracy || 0}%</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">{progress.total_correct || 0} đúng</span>
            {' • '}
            <span className="text-rose-600 dark:text-rose-400 font-medium">{progress.total_wrong || 0} sai</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Điểm thi thử TB</span>
            <div className="rounded-xl bg-amber-50 dark:bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
              <Trophy className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {exams.avg_score || 0}
            <span className="text-sm font-normal text-slate-400"> / 10</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {exams.total_exams || 0} bài thi • Cao nhất: {exams.best_score || 0}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Thời gian học tập</span>
            <div className="rounded-xl bg-violet-50 dark:bg-violet-500/15 p-2 text-violet-600 dark:text-violet-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {formatStudyDuration(uStats.total_study_seconds || 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Kỷ lục chuỗi: {uStats.longest_streak || 0} ngày
          </div>
        </div>
      </div>

      {/* 6 Learning Modes Quick Grid */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">Các chế độ học & ôn thi</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              to: '/practice',
              title: 'Luyện tập từng câu',
              desc: 'Chấm điểm tức thì, xem đáp án chuẩn và giải thích chi tiết từng câu hỏi.',
              icon: CheckCircle2,
              color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/15',
            },
            {
              to: '/exam',
              title: 'Thi thử mô phỏng',
              desc: 'Đề thi ngẫu nhiên, đảo đáp án, đồng hồ đếm ngược và đánh dấu câu xem lại.',
              icon: FileClock,
              color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15',
            },
            {
              to: '/review-mistakes',
              title: `Ôn lại câu sai (${progress.weak_questions_count || 0})`,
              desc: 'Ưu tiên câu hay sai nhất; tự động xóa khỏi danh sách yếu khi đúng 2 lần liên tiếp.',
              icon: RotateCcw,
              color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15',
            },
            {
              to: '/flashcards',
              title: 'Thẻ ghi nhớ (Flashcards)',
              desc: 'Lật thẻ khái niệm Triết học & câu hỏi trọng tâm theo thuật toán lặp lại ngắt quãng.',
              icon: Layers,
              color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/15',
            },
            {
              to: '/practice?mode=challenge',
              title: 'Thử thách Ngẫu nhiên',
              desc: 'Đấu trí giới hạn thời gian mỗi câu, tích điểm combo, chuỗi thắng và mở huy hiệu.',
              icon: Zap,
              color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/15',
            },
            {
              to: '/ai-tutor',
              title: 'Trợ lý Triết học AI',
              desc: 'Giải thích khái niệm bằng tiếng Việt dễ hiểu, so sánh cặp phạm trù, tóm tắt chương.',
              icon: Sparkles,
              color: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-500/15',
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.title}
                to={m.to}
                className="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 p-5 transition-all hover:shadow-md"
              >
                <div className="flex items-start gap-3.5">
                  <div className={`rounded-xl p-2.5 shrink-0 ${m.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition flex items-center gap-1">
                      {m.title}
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{m.desc}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recommendations + Chapter Mastery */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Personalized Recommendations */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Đề xuất ôn tập cá nhân hóa
            </h2>
            <Link to="/analytics" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
              Xem phân tích chi tiết →
            </Link>
          </div>

          <div className="space-y-3">
            {(data?.recommendations || []).map((rec: any, idx: number) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        rec.priority === 'high' ? 'bg-rose-500' : 'bg-indigo-500'
                      }`}
                    />
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">{rec.title}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pl-4">{rec.description}</p>
                </div>
                <Link
                  to={rec.route}
                  className="shrink-0 inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 transition"
                >
                  {rec.action_label}
                </Link>
              </div>
            ))}
          </div>

          {/* Chapter Progress Bars */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-500" />
                Tiến độ theo Chương học
              </h3>
              <Link to="/chapters" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
                Tất cả chương →
              </Link>
            </div>
            {(data?.chapters || []).map((ch: any) => (
              <div key={ch.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300 truncate pr-4">{ch.title}</span>
                  <span className="shrink-0 text-slate-500 dark:text-slate-400">
                    {ch.completed_questions}/{ch.verified_questions} câu ({ch.completion_rate}%) • Đúng {ch.accuracy}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                    style={{ width: `${ch.completion_rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Badges & Verification Alert */}
        <div className="space-y-4">
          {/* Verification Alert for Admins or Info for Students */}
          {(bank.needs_verification || 0) > 0 && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {bank.needs_verification} câu hỏi chờ xác minh đáp án
              </div>
              <p className="text-xs text-amber-700/90 dark:text-amber-200/80 leading-relaxed">
                Hệ thống tuyệt đối không tự đoán đáp án còn thiếu từ tệp PDF 868 câu gốc. Các câu này được tách riêng trong hàng đợi kiểm duyệt.
              </p>
              <Link
                to="/question-bank?tab=verify"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
              >
                <Database className="h-3.5 w-3.5" />
                Xem hàng đợi xác minh →
              </Link>
            </div>
          )}

          {/* Badges */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-500" />
              Huy hiệu thành tích ({(data?.badges || []).length})
            </h2>
            {(data?.badges || []).length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hoàn thành câu hỏi đầu tiên, bài thi thử hoặc chuỗi học tập để mở khóa huy hiệu!
              </p>
            ) : (
              <div className="space-y-2">
                {data.badges.slice(0, 5).map((b: any) => (
                  <div
                    key={b.badge_code}
                    className="flex items-center gap-3 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-500/20 p-2.5"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
                      <Trophy className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{b.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{b.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
