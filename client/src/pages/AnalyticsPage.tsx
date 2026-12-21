import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Clock,
  Flame,
  Target,
  Award,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { apiRequest, formatStudyDuration } from '../lib/api';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/analytics/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  const bank = data?.bank || {};
  const progress = data?.progress || {};
  const exams = data?.exams || {};
  const weekly = data?.weekly_summary || {};
  const uStats = data?.user || {};

  const pieData = [
    { name: 'Trả lời đúng', value: progress.total_correct || 0, color: '#10b981' },
    { name: 'Trả lời sai', value: progress.total_wrong || 0, color: '#f43f5e' },
  ];
  const hasPieData = pieData[0].value + pieData[1].value > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
          <BarChart3 className="h-6 w-6 text-indigo-600" />
          Phân tích Học tập & Năng lực Triết học
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Theo dõi độ chính xác, hoạt động 14 ngày gần nhất, điểm thi trung bình và nhận diện chủ đề mạnh/yếu.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Tổng ngân hàng', value: bank.official_total || 0, sub: `${bank.official_verified || 0} đã xác minh`, icon: CheckCircle2, color: 'text-indigo-600' },
          { label: 'Đã hoàn thành', value: progress.completed_unique_questions || 0, sub: `${progress.total_attempts || 0} lượt trả lời`, icon: Target, color: 'text-sky-600' },
          { label: 'Độ chính xác', value: `${progress.accuracy || 0}%`, sub: `${progress.total_correct || 0} đúng / ${progress.total_wrong || 0} sai`, icon: TrendingUp, color: 'text-emerald-600' },
          { label: 'Điểm thi TB', value: `${exams.avg_score || 0}/10`, sub: `${exams.total_exams || 0} đề đã thi`, icon: Award, color: 'text-amber-600' },
          { label: 'Thời gian học', value: formatStudyDuration(uStats.total_study_seconds || 0), sub: `7 ngày: ${weekly.minutes || 0} phút`, icon: Clock, color: 'text-violet-600' },
          { label: 'Chuỗi học tập', value: `${uStats.current_streak || 0} ngày`, sub: `Kỷ lục: ${uStats.longest_streak || 0} ngày`, icon: Flame, color: 'text-orange-600' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <div className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{card.value}</div>
              <div className="mt-0.5 text-[11px] text-slate-400 truncate">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Daily Activity Bar Chart */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Hoạt động học tập 14 ngày gần nhất</h2>
              <p className="text-xs text-slate-500">
                Tuần này: <strong>{weekly.questions || 0} câu</strong> • {weekly.exams || 0} bài thi • {weekly.flashcards || 0} thẻ nhớ • +{weekly.xp || 0} XP
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.daily_activity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: 'none',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="questions" name="Tổng câu làm" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="correct" name="Câu trả lời đúng" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Correct vs Incorrect Donut */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Tỷ lệ Đúng / Sai tổng thể</h2>
            <p className="text-xs text-slate-500">Dựa trên toàn bộ lịch sử luyện tập & thi thử</p>
          </div>
          <div className="h-52 w-full flex items-center justify-center">
            {hasPieData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-400 text-center">Chưa có dữ liệu trả lời câu hỏi.</div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-center">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-2 text-emerald-700 dark:text-emerald-300 font-bold">
              Đúng: {progress.total_correct || 0}
            </div>
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-2 text-rose-700 dark:text-rose-300 font-bold">
              Sai: {progress.total_wrong || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Weakest vs Strongest Topics */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <TrendingDown className="h-4 w-4" />
            Chủ đề Yếu nhất (Cần ưu tiên ôn tập)
          </h2>
          {(data?.weakest_topics || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-4">Hãy luyện thêm câu hỏi để hệ thống phân tích chủ đề yếu nhất.</p>
          ) : (
            <div className="space-y-2.5">
              {data.weakest_topics.map((t: any) => (
                <div key={t.id} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{t.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.chapter_code} • Đúng {t.correct}/{t.attempts} lượt ({t.accuracy}%)
                    </div>
                  </div>
                  <Link
                    to={`/practice?topic_id=${t.id}`}
                    className="shrink-0 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-semibold px-3 py-1.5 hover:bg-rose-100 transition"
                  >
                    Ôn ngay
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Chủ đề Mạnh nhất
          </h2>
          {(data?.strongest_topics || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-4">Chưa đủ dữ liệu luyện tập để xếp hạng chủ đề mạnh.</p>
          ) : (
            <div className="space-y-2.5">
              {data.strongest_topics.map((t: any) => (
                <div key={t.id} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{t.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.chapter_code} • Đúng {t.correct}/{t.attempts} lượt
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-2.5 py-1">
                    {t.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          Lộ trình đề xuất tiếp theo cho bạn
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {(data?.recommendations || []).map((r: any, i: number) => (
            <div key={i} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{r.title}</div>
                <div className="text-[11px] text-slate-500 mt-1">{r.description}</div>
              </div>
              <Link
                to={r.route}
                className="shrink-0 rounded-xl bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5"
              >
                {r.action_label}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
