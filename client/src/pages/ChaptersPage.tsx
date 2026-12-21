import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Search,
  Play,
  Shuffle,
  FileClock,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export const ChaptersPage: React.FC = () => {
  const [chapters, setChapters] = useState<any[]>([]);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [origin, setOrigin] = useState<'official' | 'sample' | 'all'>('official');
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ chapters: any[] }>(`/questions/chapters?origin=${origin}`)
      .then((res) => {
        setChapters(res.chapters || []);
        const init: Record<number, boolean> = {};
        (res.chapters || []).forEach((c) => {
          init[c.id] = true;
        });
        setExpanded(init);
      })
      .finally(() => setLoading(false));
  }, [origin]);

  const filteredChapters = chapters.map((ch) => {
    if (!search.trim()) return ch;
    const kw = search.toLowerCase();
    const matchChapter = ch.title.toLowerCase().includes(kw) || ch.description.toLowerCase().includes(kw);
    const matchingTopics = ch.topics.filter(
      (t: any) => t.name.toLowerCase().includes(kw) || t.description.toLowerCase().includes(kw)
    );
    if (matchChapter) return ch;
    return { ...ch, topics: matchingTopics };
  }).filter((ch) => !search.trim() || ch.topics.length > 0 || ch.title.toLowerCase().includes(search.toLowerCase()));

  const diffQuery = difficulty !== 'all' ? `&difficulty=${difficulty}` : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <BookOpen className="h-6 w-6 text-indigo-600" />
            Học theo Chương & Chủ đề Triết học
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Hệ thống tự động phân loại câu hỏi theo 3 chương trọng tâm của giáo trình Triết học Mác - Lênin.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/practice?random=false&origin=${origin}${diffQuery}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 shadow-sm transition"
          >
            <Play className="h-3.5 w-3.5" />
            Luyện toàn khóa
          </Link>
          <Link
            to={`/practice?random=true&origin=${origin}${diffQuery}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 text-xs font-semibold px-4 py-2.5 transition"
          >
            <Shuffle className="h-3.5 w-3.5 text-indigo-500" />
            Luyện ngẫu nhiên toàn bộ
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm chương hoặc chủ đề (vd: Vật chất, Quy luật, Cơ sở hạ tầng, Con người)..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="all">Mọi độ khó</option>
            <option value="easy">Dễ</option>
            <option value="medium">Trung bình</option>
            <option value="hard">Khó</option>
          </select>
          <select
            value={origin}
            onChange={(e) => setOrigin(e.target.value as any)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="official">Ngân hàng chính thức</option>
            <option value="sample">Ngân hàng mẫu (kiểm thử)</option>
            <option value="all">Tất cả nguồn</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredChapters.map((ch) => {
            const isOpen = Boolean(expanded[ch.id]);
            const pct = ch.verified_questions > 0 ? Math.round((ch.attempted_questions / ch.verified_questions) * 100) : 0;

            return (
              <div
                key={ch.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs"
              >
                {/* Chapter Header */}
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setExpanded((p) => ({ ...p, [ch.id]: !p[ch.id] }))}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    <div className="mt-0.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 p-2 text-indigo-600 dark:text-indigo-400">
                      {isOpen ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-indigo-100 dark:bg-indigo-500/20 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                          {ch.code}
                        </span>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{ch.title}</h2>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{ch.description}</p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          <strong className="text-slate-800 dark:text-slate-200">{ch.verified_questions}</strong> câu đã xác minh /{' '}
                          {ch.total_questions} tổng
                        </span>
                        <span>Hoàn thành: {pct}%</span>
                        <span>Độ chính xác: {ch.accuracy}%</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 pl-12 lg:pl-0">
                    <Link
                      to={`/practice?chapter_id=${ch.id}&origin=${origin}${diffQuery}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 transition"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Luyện chương
                    </Link>
                    <Link
                      to={`/exam?chapter_id=${ch.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3.5 py-2 transition"
                    >
                      <FileClock className="h-3.5 w-3.5 text-emerald-500" />
                      Thi thử chương
                    </Link>
                  </div>
                </div>

                {/* Topics Grid */}
                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 sm:p-5 grid sm:grid-cols-2 gap-3">
                    {ch.topics.map((t: any) => {
                      const tPct =
                        t.verified_questions > 0 ? Math.round((t.attempted_questions / t.verified_questions) * 100) : 0;
                      return (
                        <div
                          key={t.id}
                          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-600 transition"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</h3>
                              <span className="shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                {t.verified_questions} câu
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{t.description}</p>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                              <span>Tiến độ: {t.attempted_questions}/{t.verified_questions} ({tPct}%)</span>
                              <span>Chính xác: {t.accuracy}%</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div className="h-full rounded-full bg-indigo-500" style={{ width: `${tPct}%` }} />
                            </div>
                            <div className="flex justify-end pt-1">
                              <Link
                                to={`/practice?topic_id=${t.id}&origin=${origin}${diffQuery}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                Luyện chủ đề này →
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
