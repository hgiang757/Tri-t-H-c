import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RotateCcw, CheckCircle2, XCircle, ShieldCheck, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import ExplanationCard from '../components/ExplanationCard';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { playSelectSound, playCorrectSound, playWrongSound, playCelebrateSound } from '../lib/soundEffects';
import { useAuth } from '../context/AuthContext';
import { loadPageCache, savePageCache } from '../lib/pageCache';

export const ReviewMistakesPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const cached = loadPageCache<any>('review_mistakes', user?.id);

  const [mistakes, setMistakes] = useState<any[]>(cached?.mistakes || []);
  const [graduatedCount, setGraduatedCount] = useState<number>(cached?.graduatedCount || 0);
  const [loading, setLoading] = useState<boolean>(!(cached?.mistakes?.length > 0));
  const [activeIdx, setActiveIdx] = useState<number | null>(cached?.activeIdx ?? null);
  const [selected, setSelected] = useState<string | null>(cached?.selected ?? null);
  const [feedback, setFeedback] = useState<any>(cached?.feedback ?? null);

  const loadMistakes = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/practice/mistakes');
      setMistakes(data.mistakes || []);
      setGraduatedCount(data.graduated_count || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMistakes();
  }, []);

  useEffect(() => {
    savePageCache('review_mistakes', user?.id, {
      mistakes,
      graduatedCount,
      activeIdx,
      selected,
      feedback,
    });
  }, [user?.id, mistakes, graduatedCount, activeIdx, selected, feedback]);

  const currentQ = activeIdx !== null ? mistakes[activeIdx] : null;

  const handleRetrySubmit = async () => {
    if (!currentQ || !selected || feedback) return;
    const res = await apiRequest('/practice/submit', {
      method: 'POST',
      body: {
        question_id: currentQ.id,
        selected_answer: selected,
        mode: 'review_mistakes',
        time_spent_seconds: 15,
      },
    });
    setFeedback(res);
    if (res.is_correct) {
      if (res.graduated_from_weak) playCelebrateSound();
      else playCorrectSound();
    } else {
      playWrongSound();
    }
    refreshUser();
  };

  const handleNext = async () => {
    setSelected(null);
    setFeedback(null);
    await loadMistakes();
    setActiveIdx((prev) => {
      if (prev === null) return null;
      return prev + 1 < mistakes.length ? prev : 0;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <RotateCcw className="h-6 w-6 text-rose-500" />
            Ôn lại Câu sai & Điểm yếu
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tự động thu thập câu trả lời sai, sắp xếp theo số lần sai nhiều nhất. Đúng 2 lần liên tiếp sẽ tự động xóa khỏi danh sách yếu!
          </p>
        </div>

        {mistakes.length > 0 && activeIdx === null && (
          <button
            onClick={() => {
              setActiveIdx(0);
              setSelected(null);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-5 py-2.5 shadow-sm transition cursor-pointer"
          >
            Bắt đầu ôn ngay ({mistakes.length} câu)
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5">
          <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 p-3 text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{mistakes.length}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Câu hỏi đang cần khắc phục</div>
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5">
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 p-3 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">{graduatedCount}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Câu yếu đã chinh phục thành công</div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : mistakes.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <ShieldCheck className="h-12 w-12 text-emerald-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Tuyệt vời! Bạn chưa có câu sai nào trong danh sách yếu
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Khi bạn luyện tập hoặc thi thử, mọi câu trả lời chưa đúng sẽ tự động được tổng hợp tại đây để bạn ôn tập có trọng điểm.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              to="/practice"
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5"
            >
              Luyện tập ngay
            </Link>
            <Link
              to="/exam"
              className="rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-4 py-2.5"
            >
              Làm bài thi thử
            </Link>
          </div>
        </div>
      ) : activeIdx !== null && currentQ ? (
        /* Focused Retry Card */
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-2.5 py-1 text-xs font-bold">
                Đã sai {currentQ.wrong_count} lần
              </span>
              <span className="rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-xs font-semibold">
                Tiến độ khắc phục: {currentQ.consecutive_correct}/2 lần đúng liên tiếp
              </span>
            </div>
            <button
              onClick={() => setActiveIdx(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              ← Về danh sách
            </button>
          </div>

          <h2 className="text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">{currentQ.content}</h2>

          <div className="space-y-2.5">
            {currentQ.options.map((o: { key: string; text: string }) => {
              const isSel = selected === o.key;
              const isCorr = feedback && feedback.correct_answer === o.key;
              const isWrong = feedback && isSel && !feedback.is_correct;
              return (
                <button
                  key={o.key}
                  disabled={Boolean(feedback)}
                  onClick={() => {
                    playSelectSound();
                    setSelected(o.key);
                  }}
                  className={`relative w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 cursor-pointer ${
                    isCorr
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-2 ring-emerald-500/60 animate-correct-burst'
                      : isWrong
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-2 ring-rose-500/60 animate-wrong-shake'
                        : isSel
                          ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/15 ring-2 ring-indigo-600/20 animate-answer-pop'
                          : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 active:scale-[0.985]'
                  }`}
                >
                  {isCorr && feedback?.is_correct && <ConfettiBurst xp={feedback.xp_earned} />}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                    {o.key}
                  </span>
                  <span className="text-sm text-slate-800 dark:text-slate-100">{o.text}</span>
                </button>
              );
            })}
          </div>

          {feedback && (
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                feedback.is_correct
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm flex items-center gap-1.5">
                  {feedback.is_correct ? (
                    <span className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      {feedback.graduated_from_weak
                        ? 'Xuất sắc! Câu hỏi đã được gỡ khỏi danh sách yếu!'
                        : `Chính xác! Còn 1 lần đúng nữa để xóa khỏi danh sách yếu (${feedback.consecutive_correct}/2).`}
                    </span>
                  ) : (
                    <span className="text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                      <XCircle className="h-4 w-4" /> Chưa đúng! Đáp án chuẩn: {feedback.correct_answer}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => navigate(`/ai-tutor?question_id=${currentQ.id}`)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Nhờ AI giải thích
                </button>
              </div>
              <ExplanationCard
                detail={feedback.explanation_detail}
                fallbackText={feedback.explanation}
                isCorrect={feedback.is_correct}
                compact
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            {!feedback ? (
              <button
                onClick={handleRetrySubmit}
                disabled={!selected}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 cursor-pointer"
              >
                Kiểm tra đáp án
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 cursor-pointer"
              >
                Câu tiếp theo →
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Prioritized List */
        <div className="space-y-3">
          {mistakes.map((m, idx) => (
            <div
              key={m.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-rose-300 dark:hover:border-rose-600 transition"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-2.5 py-0.5 text-[11px] font-bold">
                    Sai {m.wrong_count} lần
                  </span>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-0.5 text-[11px]">
                    Đúng liên tiếp: {m.consecutive_correct}/2
                  </span>
                  {m.topic_name && <span className="text-xs text-slate-400">{m.topic_name}</span>}
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-2">{m.content}</div>
              </div>
              <button
                onClick={() => {
                  setActiveIdx(idx);
                  setSelected(null);
                  setFeedback(null);
                }}
                className="shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
              >
                Làm lại câu này
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
