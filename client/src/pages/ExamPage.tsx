import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  FileClock,
  Clock,
  Flag,
  CheckCircle2,
  XCircle,
  Send,
  Sparkles,
  Trophy,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  History,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ExplanationCard from '../components/ExplanationCard';
import { playSelectSound, playCelebrateSound } from '../lib/soundEffects';
import { loadPageCache, savePageCache } from '../lib/pageCache';

export const ExamPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const cached = loadPageCache<any>('exam', user?.id);
  const restoredRemainingSec =
    cached?.stage === 'running' && typeof cached.endsAt === 'number'
      ? Math.max(0, Math.round((cached.endsAt - Date.now()) / 1000))
      : cached?.remainingSec || 0;

  const [chapters, setChapters] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  // Config state
  const [questionCount, setQuestionCount] = useState<number>(
    [20, 30, 50].includes(cached?.questionCount) ? cached.questionCount : 20
  );
  const [timeMinutes, setTimeMinutes] = useState<number>(cached?.timeMinutes ?? 15);
  const [chapterId, setChapterId] = useState<string>(searchParams.get('chapter_id') || cached?.chapterId || '');
  const [difficulty, setDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>(cached?.difficulty || 'all');
  const [origin, setOrigin] = useState<'official' | 'sample' | 'all'>(cached?.origin || 'official');
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(cached?.shuffleOptions ?? true);

  // Active exam state (automatically restored across page switches & refreshes)
  const [stage, setStage] = useState<'setup' | 'running' | 'result'>(
    cached?.stage === 'running' && (!Array.isArray(cached?.questions) || cached.questions.length === 0)
      ? 'setup'
      : cached?.stage || 'setup'
  );
  const [examMeta, setExamMeta] = useState<any>(cached?.examMeta || null);
  const [questions, setQuestions] = useState<any[]>(cached?.questions || []);
  const [currentIdx, setCurrentIdx] = useState<number>(cached?.currentIdx || 0);
  const [answers, setAnswers] = useState<Record<string, string>>(cached?.answers || {});
  const [flagged, setFlagged] = useState<Set<number>>(new Set(Array.isArray(cached?.flagged) ? cached.flagged : []));
  const [remainingSec, setRemainingSec] = useState<number>(restoredRemainingSec);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [result, setResult] = useState<any>(cached?.result || null);
  const [review, setReview] = useState<any[]>(cached?.review || []);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'wrong' | 'flagged'>(cached?.reviewFilter || 'all');

  // Persist Exam state into cache buffer continuously
  useEffect(() => {
    savePageCache('exam', user?.id, {
      questionCount,
      timeMinutes,
      chapterId,
      difficulty,
      origin,
      shuffleOptions,
      stage,
      examMeta,
      questions,
      currentIdx,
      answers,
      flagged: Array.from(flagged),
      remainingSec,
      endsAt: stage === 'running' ? Date.now() + remainingSec * 1000 : null,
      result,
      review,
      reviewFilter,
    });
  }, [
    user?.id,
    questionCount,
    timeMinutes,
    chapterId,
    difficulty,
    origin,
    shuffleOptions,
    stage,
    examMeta,
    questions,
    currentIdx,
    answers,
    flagged,
    remainingSec,
    result,
    review,
    reviewFilter,
  ]);

  const loadMeta = () => {
    apiRequest<{ chapters: any[] }>('/questions/chapters').then((d) => setChapters(d.chapters || [])).catch(() => {});
    apiRequest<{ exams: any[] }>('/exams/history').then((d) => setHistory(d.exams || [])).catch(() => {});
  };

  useEffect(() => {
    loadMeta();
  }, []);

  const submitExam = async (autoTimeout = false) => {
    if (!examMeta || submitting) return;
    if (!autoTimeout) {
      const unanswered = questions.length - Object.keys(answers).length;
      if (unanswered > 0 && !window.confirm(`Bạn còn ${unanswered} câu chưa trả lời. Xác nhận nộp bài ngay?`)) {
        return;
      }
    }
    setSubmitting(true);
    try {
      const timeSpent = Math.max(1, examMeta.time_limit_seconds - remainingSec);
      const data = await apiRequest(`/exams/${examMeta.id}/submit`, {
        method: 'POST',
        body: {
          answers,
          flagged: Array.from(flagged),
          time_spent_seconds: timeSpent,
        },
      });
      setResult(data.result);
      setReview(data.review || []);
      setStage('result');
      playCelebrateSound();
      refreshUser();
      loadMeta();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Countdown timer
  useEffect(() => {
    if (stage !== 'running') return;
    if (remainingSec <= 0) {
      submitExam(true);
      return;
    }
    const timer = setTimeout(() => setRemainingSec((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [stage, remainingSec]);

  const startExam = async () => {
    setStarting(true);
    try {
      const data = await apiRequest('/exams/start', {
        method: 'POST',
        body: {
          question_count: questionCount,
          time_limit_minutes: timeMinutes,
          chapter_id: chapterId ? Number(chapterId) : null,
          difficulty,
          origin,
          shuffle_options: shuffleOptions,
        },
      });
      setExamMeta(data.exam);
      setQuestions(data.questions || []);
      setCurrentIdx(0);
      setAnswers({});
      setFlagged(new Set());
      setRemainingSec(data.exam.time_limit_seconds);
      setStage('running');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setStarting(false);
    }
  };

  const viewPastExam = async (id: number) => {
    const data = await apiRequest(`/exams/${id}`);
    setResult(data.exam);
    setReview(data.review || []);
    setStage('result');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ================= SETUP SCREEN =================
  if (stage === 'setup') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <FileClock className="h-6 w-6 text-indigo-600" />
            Thi thử Mô phỏng (Đề thi Ngẫu nhiên)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tạo đề thi chuẩn phòng máy từ ngân hàng câu hỏi đã xác minh: trộn câu hỏi, đảo đáp án, đếm ngược và chấm điểm tự động.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Cấu hình đề thi thử</h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Số lượng câu hỏi
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[20, 30, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setQuestionCount(n);
                        setTimeMinutes(Math.max(15, Math.round(n * 0.75)));
                      }}
                      className={`rounded-xl py-2.5 text-xs font-bold border transition cursor-pointer ${
                        questionCount === n
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                      }`}
                    >
                      Bộ {n} câu
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Thời gian làm bài (phút)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={timeMinutes}
                  onChange={(e) => setTimeMinutes(Math.max(1, Number(e.target.value) || 15))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Phạm vi Chương học
                </label>
                <select
                  value={chapterId}
                  onChange={(e) => setChapterId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
                >
                  <option value="">Toàn bộ chương trình Triết học Mác - Lênin</option>
                  {chapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Độ khó & Nguồn câu hỏi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
                  >
                    <option value="all">Mọi độ khó</option>
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                  <select
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value as any)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
                  >
                    <option value="official">Chính thức</option>
                    <option value="sample">Mẫu kiểm thử</option>
                    <option value="all">Tất cả</option>
                  </select>
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Xáo trộn thứ tự các phương án trả lời (tự động giữ nguyên các câu có "Cả A, B và C")
            </label>

            <button
              onClick={startExam}
              disabled={starting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-7 py-3 text-sm shadow-md shadow-indigo-600/20 transition cursor-pointer"
            >
              <FileClock className="h-4 w-4" />
              {starting ? 'Đang tạo đề thi...' : 'Bắt đầu làm bài thi ngay'}
            </button>
          </div>

          {/* Past Exam History */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-500" />
              Lịch sử thi thử ({history.length})
            </h2>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bạn chưa hoàn thành bài thi thử nào. Hãy tạo đề thi đầu tiên!
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {history.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => viewPastExam(ex.id)}
                    className="w-full text-left rounded-xl border border-slate-100 dark:border-slate-800 hover:border-indigo-400 p-3 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{ex.title}</span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          ex.percentage >= 70
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {ex.score}/10 ({ex.percentage}%)
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Đúng {ex.correct_count}/{ex.total_questions} câu • {new Date(ex.completed_at).toLocaleDateString('vi-VN')}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ================= RUNNING EXAM SCREEN =================
  if (stage === 'running') {
    const q = questions[currentIdx];
    const isFlagged = q && flagged.has(q.question_id);
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="space-y-5">
        {/* Top Sticky Exam Bar */}
        <div className="sticky top-0 z-20 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{examMeta?.title}</div>
            <div className="text-xs text-slate-500">
              Đã trả lời <strong>{answeredCount}</strong>/{questions.length} câu • Đánh dấu xem lại: <strong>{flagged.size}</strong>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold tabular-nums ${
                remainingSec <= 120
                  ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 animate-pulse'
                  : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTimer(remainingSec)}
            </div>
            <button
              onClick={() => submitExam(false)}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 shadow-sm transition cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Đang chấm...' : 'Nộp bài'}
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-5">
          {/* Active Question Panel */}
          <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-indigo-600 text-white px-3 py-1 text-xs font-bold">
                  Câu {currentIdx + 1} / {questions.length}
                </span>
                {q?.topic_name && (
                  <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">{q.topic_name}</span>
                )}
              </div>
              <button
                onClick={() => {
                  const next = new Set(flagged);
                  if (next.has(q.question_id)) next.delete(q.question_id);
                  else next.add(q.question_id);
                  setFlagged(next);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  isFlagged
                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {isFlagged ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}
              </button>
            </div>

            <h2 className="text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">{q?.content}</h2>

            <div className="space-y-3">
              {q?.options.map((opt: { key: string; text: string }) => {
                const isSelected = answers[String(q.question_id)] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      playSelectSound();
                      setAnswers((prev) => ({ ...prev, [String(q.question_id)]: opt.key }));
                    }}
                    className={`w-full flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-500/15 ring-2 ring-indigo-600/25 animate-answer-pop'
                        : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 active:scale-[0.985]'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Câu trước
              </button>
              <button
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                disabled={currentIdx === questions.length - 1}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Câu tiếp theo
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Navigator Grid */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 h-fit">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Bảng câu hỏi</div>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((item, idx) => {
                const isAns = Boolean(answers[String(item.question_id)]);
                const isFlg = flagged.has(item.question_id);
                const isCurr = idx === currentIdx;
                return (
                  <button
                    key={item.question_id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`relative h-9 rounded-lg text-xs font-bold transition cursor-pointer ${
                      isCurr
                        ? 'bg-indigo-600 text-white ring-2 ring-indigo-300'
                        : isAns
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {idx + 1}
                    {isFlg && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900" />}
                  </button>
                );
              })}
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-500">
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-200 dark:bg-emerald-500/30" /> Đã trả lời</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-slate-200 dark:bg-slate-800" /> Chưa trả lời</div>
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Đánh dấu xem lại</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= RESULT & REVIEW SCREEN =================
  const filteredReview = review.filter((r) => {
    if (reviewFilter === 'correct') return r.is_correct;
    if (reviewFilter === 'wrong') return !r.is_correct;
    if (reviewFilter === 'flagged') return r.is_flagged;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Score Summary Card */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            {result?.percentage >= 70 ? 'Chúc mừng — Đạt yêu cầu!' : 'Cần ôn tập thêm các câu sai'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">{result?.title}</h1>
          <p className="text-indigo-200 text-sm">
            Đúng <strong>{result?.correct_count}</strong>/{result?.total_questions} câu • Sai {result?.wrong_count} • Bỏ trống{' '}
            {result?.unanswered_count} • +{result?.points_earned || 0} XP
          </p>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-center rounded-2xl bg-white/12 backdrop-blur border border-white/20 px-6 py-4">
            <div className="text-4xl font-extrabold">{result?.score}</div>
            <div className="text-xs text-indigo-200 mt-0.5">Thang điểm 10 ({result?.percentage}%)</div>
          </div>
          <button
            onClick={() => setStage('setup')}
            className="inline-flex items-center gap-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs px-4 py-3 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Thi đề mới
          </button>
        </div>
      </div>

      {/* Review Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Chi tiết đáp án & Giải thích</h2>
        <div className="flex gap-1.5">
          {[
            { k: 'all', label: `Tất cả (${review.length})` },
            { k: 'wrong', label: `Câu sai (${review.filter((r) => !r.is_correct).length})` },
            { k: 'correct', label: `Câu đúng (${review.filter((r) => r.is_correct).length})` },
            { k: 'flagged', label: `Đánh dấu (${review.filter((r) => r.is_flagged).length})` },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setReviewFilter(t.k as any)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                reviewFilter === t.k
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Review List */}
      <div className="space-y-4">
        {filteredReview.map((item) => (
          <div
            key={item.question_id}
            className={`rounded-2xl bg-white dark:bg-slate-900 border p-5 space-y-3 ${
              item.is_correct
                ? 'border-emerald-200 dark:border-emerald-800/60'
                : 'border-rose-200 dark:border-rose-800/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Câu {item.order}</span>
                {item.is_correct ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đúng
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-2.5 py-0.5 text-xs font-bold">
                    <XCircle className="h-3.5 w-3.5" /> {item.selected_answer ? 'Sai' : 'Chưa trả lời'}
                  </span>
                )}
                <span className="text-[11px] text-slate-400">({item.source_number})</span>
              </div>
              <button
                onClick={() => navigate(`/ai-tutor?question_id=${item.question_id}`)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" /> Hỏi AI câu này
              </button>
            </div>

            <div className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white">{item.content}</div>

            <div className="grid sm:grid-cols-2 gap-2">
              {item.options.map((o: { key: string; text: string }) => {
                const isCorr = o.key === item.correct_answer;
                const isSel = o.key === item.selected_answer;
                return (
                  <div
                    key={o.key}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm ${
                      isCorr
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 font-semibold text-emerald-900 dark:text-emerald-200'
                        : isSel
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                          : 'border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <strong>{o.key}.</strong> {o.text}
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 p-3.5">
              <ExplanationCard
                detail={item.explanation_detail}
                fallbackText={item.explanation}
                isCorrect={item.is_correct}
                compact
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
