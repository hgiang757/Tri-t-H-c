import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Zap,
  Clock,
  RefreshCw,
  Search,
  Trophy,
  Flame,
  History,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ExplanationCard from '../components/ExplanationCard';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { playSelectSound, playCorrectSound, playWrongSound, playCelebrateSound } from '../lib/soundEffects';
import { loadPageCache, savePageCache } from '../lib/pageCache';

export const PracticePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const hasExplicitUrlFilter = Boolean(
    searchParams.get('chapter_id') ||
      searchParams.get('topic_id') ||
      searchParams.get('difficulty') ||
      searchParams.get('saved') ||
      searchParams.get('origin') ||
      searchParams.get('mode')
  );

  const cached = !hasExplicitUrlFilter ? loadPageCache<any>('practice', user?.id) : null;

  const initialMode = searchParams.get('mode') === 'challenge' ? 'challenge' : cached?.mode || 'practice';
  const [mode, setMode] = useState<'practice' | 'challenge'>(initialMode);
  const [chapters, setChapters] = useState<any[]>([]);

  // Filters
  const [chapterId, setChapterId] = useState(searchParams.get('chapter_id') || cached?.chapterId || '');
  const [topicId, setTopicId] = useState(searchParams.get('topic_id') || cached?.topicId || '');
  const [difficulty, setDifficulty] = useState(searchParams.get('difficulty') || cached?.difficulty || '');
  const [origin, setOrigin] = useState(searchParams.get('origin') || cached?.origin || 'official');
  const [savedOnly, setSavedOnly] = useState(
    searchParams.get('saved') ? searchParams.get('saved') === 'true' : Boolean(cached?.savedOnly)
  );
  const [keyword, setKeyword] = useState(cached?.keyword || '');
  const [randomOrder] = useState(
    searchParams.get('random') ? searchParams.get('random') !== 'false' : cached?.randomOrder ?? true
  );

  // Session state (restored from cache buffer when navigating back)
  const [questions, setQuestions] = useState<any[]>(cached?.questions || []);
  const [index, setIndex] = useState<number>(cached?.index || 0);
  const [selected, setSelected] = useState<string | null>(cached?.selected ?? null);
  const [feedback, setFeedback] = useState<any>(cached?.feedback ?? null);
  const [loading, setLoading] = useState<boolean>(!(cached?.questions?.length > 0));
  const [submitting, setSubmitting] = useState(false);

  // Challenge gamification state
  const [combo, setCombo] = useState<number>(cached?.combo || 0);
  const [sessionXp, setSessionXp] = useState<number>(cached?.sessionXp || 0);
  const [sessionCorrect, setSessionCorrect] = useState<number>(cached?.sessionCorrect || 0);
  const [sessionAnswered, setSessionAnswered] = useState<number>(cached?.sessionAnswered || 0);
  const [timeLeft, setTimeLeft] = useState<number>(cached?.timeLeft ?? 25);
  const [badgeToast, setBadgeToast] = useState<any>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const questionStartRef = useRef<number>(Date.now());
  const skipInitialFetchRef = useRef<boolean>(Boolean(cached?.questions?.length > 0));

  useEffect(() => {
    apiRequest<{ chapters: any[] }>('/questions/chapters').then((d) => setChapters(d.chapters || [])).catch(() => {});
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setSelected(null);
    setFeedback(null);
    setIndex(0);
    setCombo(0);
    setSessionXp(0);
    setSessionCorrect(0);
    setSessionAnswered(0);
    try {
      const qs = new URLSearchParams();
      qs.set('limit', mode === 'challenge' ? '15' : '30');
      qs.set('random', mode === 'challenge' ? 'true' : String(randomOrder));
      qs.set('origin', origin);
      if (chapterId) qs.set('chapter_id', chapterId);
      if (topicId) qs.set('topic_id', topicId);
      if (difficulty) qs.set('difficulty', difficulty);
      if (savedOnly) qs.set('saved', 'true');
      if (keyword.trim()) qs.set('search', keyword.trim());

      const data = await apiRequest<{ questions: any[] }>(`/practice/questions?${qs.toString()}`);
      setQuestions(data.questions || []);
      questionStartRef.current = Date.now();
      setTimeLeft(25);
    } catch {
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  }, [mode, randomOrder, origin, chapterId, topicId, difficulty, savedOnly, keyword]);

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    loadQuestions();
  }, [loadQuestions]);

  // Continuously save Practice state into cache buffer so switching pages never loses progress
  useEffect(() => {
    if (loading) return;
    savePageCache('practice', user?.id, {
      mode,
      chapterId,
      topicId,
      difficulty,
      origin,
      savedOnly,
      keyword,
      randomOrder,
      questions,
      index,
      selected,
      feedback,
      combo,
      sessionXp,
      sessionCorrect,
      sessionAnswered,
      timeLeft,
    });
  }, [
    user?.id,
    loading,
    mode,
    chapterId,
    topicId,
    difficulty,
    origin,
    savedOnly,
    keyword,
    randomOrder,
    questions,
    index,
    selected,
    feedback,
    combo,
    sessionXp,
    sessionCorrect,
    sessionAnswered,
    timeLeft,
  ]);

  // Countdown timer for Random Challenge mode
  useEffect(() => {
    if (mode !== 'challenge' || loading || feedback || questions.length === 0) return;
    if (timeLeft <= 0) {
      // Time expired for this challenge question
      setCombo(0);
      setFeedback({
        is_correct: false,
        timed_out: true,
        explanation: 'Hết thời gian cho câu thử thách này! Hãy chuyển sang câu tiếp theo và giữ tốc độ nhé.',
      });
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [mode, timeLeft, loading, feedback, questions.length]);

  const currentQ = questions[index];

  const handleSubmitAnswer = async () => {
    if (!currentQ || !selected || feedback || submitting) return;
    setSubmitting(true);
    const elapsed = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
    try {
      const res = await apiRequest('/practice/submit', {
        method: 'POST',
        body: {
          question_id: currentQ.id,
          selected_answer: selected,
          mode: mode === 'challenge' ? 'challenge' : chapterId ? 'chapter' : 'practice',
          time_spent_seconds: elapsed,
          combo,
        },
      });
      setFeedback(res);
      setSessionAnswered((c) => c + 1);
      setSessionXp((x) => x + (res.xp_earned || 0));
      if (res.is_correct) {
        setSessionCorrect((c) => c + 1);
        setCombo((c) => c + 1);
        if (res.graduated_from_weak || res.unlocked_badges?.length > 0) {
          playCelebrateSound();
        } else {
          playCorrectSound();
        }
      } else {
        setCombo(0);
        playWrongSound();
      }
      if (res.unlocked_badges?.length > 0) {
        setBadgeToast(res.unlocked_badges[0]);
        setTimeout(() => setBadgeToast(null), 5000);
      }
      refreshUser();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const goToIndex = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= questions.length) return;
    setIndex(nextIdx);
    setSelected(null);
    setFeedback(null);
    setTimeLeft(25);
    questionStartRef.current = Date.now();
  };

  const toggleSave = async () => {
    if (!currentQ) return;
    const res = await apiRequest<{ is_saved: boolean }>(`/questions/${currentQ.id}/save`, { method: 'POST' });
    setQuestions((prev) => prev.map((q) => (q.id === currentQ.id ? { ...q, is_saved: res.is_saved } : q)));
  };

  const openHistory = async () => {
    setShowHistory(true);
    const res = await apiRequest<{ history: any[] }>('/practice/history?limit=25');
    setHistory(res.history || []);
  };

  return (
    <div className="space-y-5">
      {/* Header & Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {mode === 'challenge' ? (
              <Zap className="h-6 w-6 text-amber-500" />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-indigo-600" />
            )}
            {mode === 'challenge' ? 'Thử thách Ngẫu nhiên (Tốc độ & Combo)' : 'Luyện tập Câu hỏi Triết học'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {mode === 'challenge'
              ? 'Trả lời nhanh trong 25 giây mỗi câu để nhân điểm XP, giữ chuỗi combo và mở khóa huy hiệu!'
              : 'Hiển thị từng câu một, chấm điểm tức thì, xem giải thích chi tiết và lưu lịch sử học tập.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            <button
              onClick={() => {
                setMode('practice');
                searchParams.delete('mode');
                setSearchParams(searchParams);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'practice'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Luyện tập chuẩn
            </button>
            <button
              onClick={() => {
                setMode('challenge');
                searchParams.set('mode', 'challenge');
                setSearchParams(searchParams);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'challenge'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Thử thách nhanh
            </button>
          </div>
          <button
            onClick={openHistory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition cursor-pointer"
          >
            <History className="h-3.5 w-3.5" />
            Lịch sử
          </button>
        </div>
      </div>

      {/* Badge Unlocked Toast */}
      {badgeToast && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white px-5 py-3.5 flex items-center gap-3 shadow-lg">
          <Trophy className="h-6 w-6 shrink-0" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider opacity-90">Mở khóa huy hiệu mới!</div>
            <div className="text-sm font-bold">{badgeToast.title} — {badgeToast.description}</div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Lọc theo từ khóa câu hỏi..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={chapterId}
          onChange={(e) => {
            setChapterId(e.target.value);
            setTopicId('');
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 outline-none"
        >
          <option value="">Tất cả các chương</option>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}: {c.title.replace(/^Chương \d+:\s*/i, '')}
            </option>
          ))}
        </select>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 outline-none"
        >
          <option value="">Mọi độ khó</option>
          <option value="easy">Dễ</option>
          <option value="medium">Trung bình</option>
          <option value="hard">Khó</option>
        </select>

        <select
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 outline-none"
        >
          <option value="official">Ngân hàng chính thức</option>
          <option value="sample">Ngân hàng mẫu (kiểm thử)</option>
          <option value="all">Tất cả nguồn</option>
        </select>

        <button
          onClick={() => setSavedOnly((s) => !s)}
          className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
            savedOnly
              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Đã lưu
        </button>

        <button
          onClick={loadQuestions}
          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-indigo-600 text-white px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Đổi bộ câu hỏi
        </button>
      </div>

      {/* Live Session Stats Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-3">
        <div className="flex items-center gap-4 text-xs font-medium">
          <span className="text-slate-600 dark:text-slate-300">
            Câu <strong className="text-indigo-600 dark:text-indigo-400">{questions.length > 0 ? index + 1 : 0}</strong> / {questions.length}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400">
            Đúng: <strong>{sessionCorrect}</strong>/{sessionAnswered}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <Flame className="h-3.5 w-3.5" />
            Combo: <strong>x{combo}</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
            <Zap className="h-3.5 w-3.5" />
            +{sessionXp} XP
          </span>
        </div>

        {mode === 'challenge' && currentQ && (
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              timeLeft <= 7
                ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 animate-pulse'
                : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Còn {timeLeft}s
          </div>
        )}
      </div>

      {/* Question Card */}
      {loading ? (
        <div className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : !currentQ ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <div className="text-lg font-bold text-slate-900 dark:text-white">
            Không tìm thấy câu hỏi phù hợp với bộ lọc hiện tại
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Hãy thử xóa từ khóa tìm kiếm hoặc chọn "Tất cả các chương".
          </p>
          <button
            onClick={() => {
              setChapterId('');
              setTopicId('');
              setDifficulty('');
              setSavedOnly(false);
              setKeyword('');
            }}
            className="rounded-xl bg-indigo-600 text-white text-xs font-semibold px-4 py-2.5 cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-6">
          {/* Meta Tags */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                {currentQ.source_number}
              </span>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  currentQ.origin_type === 'official'
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300'
                }`}
              >
                {currentQ.origin_type === 'official' ? 'Câu hỏi gốc chính thức' : 'Câu hỏi mẫu kiểm thử'}
              </span>
              {currentQ.topic_name && (
                <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300">
                  {currentQ.topic_name}
                </span>
              )}
              <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs text-slate-500 dark:text-slate-400">
                {currentQ.difficulty === 'easy' ? 'Dễ' : currentQ.difficulty === 'hard' ? 'Khó' : 'Trung bình'}
              </span>
            </div>

            <button
              onClick={toggleSave}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                currentQ.is_saved
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400'
              }`}
            >
              {currentQ.is_saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {currentQ.is_saved ? 'Đã lưu câu này' : 'Lưu câu hỏi'}
            </button>
          </div>

          {/* Question Stem */}
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white leading-relaxed">
              {currentQ.content}
            </h2>
            <div className="mt-1.5 text-[11px] text-slate-400">Nguồn tài liệu: {currentQ.source_file}</div>
          </div>

          {/* Choices */}
          <div className="space-y-3">
            {currentQ.options.map((opt: { key: string; text: string }) => {
              const isSelected = selected === opt.key;
              const isCorrectChoice = feedback && feedback.correct_answer === opt.key;
              const isWrongChoice = feedback && isSelected && !feedback.is_correct;

              let styleClass =
                'border-slate-200 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500 bg-white dark:bg-slate-900 active:scale-[0.985]';
              if (feedback) {
                if (isCorrectChoice) {
                  styleClass =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-2 ring-emerald-500/60 shadow-md shadow-emerald-500/15 animate-correct-burst';
                } else if (isWrongChoice) {
                  styleClass =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-2 ring-rose-500/60 shadow-md shadow-rose-500/15 animate-wrong-shake';
                } else {
                  styleClass = 'border-slate-200 dark:border-slate-800 opacity-55';
                }
              } else if (isSelected) {
                styleClass =
                  'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-500/15 ring-2 ring-indigo-600/25 animate-answer-pop';
              }

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => {
                    playSelectSound();
                    setSelected(opt.key);
                  }}
                  className={`relative w-full flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all duration-200 cursor-pointer disabled:cursor-default ${styleClass}`}
                >
                  {isCorrectChoice && feedback?.is_correct && <ConfettiBurst xp={feedback.xp_earned} />}
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isCorrectChoice
                        ? 'bg-emerald-600 text-white'
                        : isWrongChoice
                          ? 'bg-rose-600 text-white'
                          : isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed flex-1">
                    {opt.text}
                  </span>
                  {isCorrectChoice && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />}
                  {isWrongChoice && <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>

          {/* Feedback & Detailed Explanation */}
          {feedback && (
            <div
              className={`animate-feedback-in rounded-2xl border p-4 sm:p-5 space-y-2.5 ${
                feedback.is_correct
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className={`font-bold text-sm flex items-center gap-2 ${
                    feedback.is_correct ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {feedback.is_correct ? (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      Chính xác! (+{feedback.xp_earned || 0} XP)
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5" />
                      {feedback.timed_out
                        ? 'Hết giờ!'
                        : `Chưa chính xác! Đáp án đúng là ${feedback.correct_answer}.`}
                    </>
                  )}
                </div>
                <button
                  onClick={() => navigate(`/ai-tutor?question_id=${currentQ.id}`)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold px-3 py-1.5 transition cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Hỏi Trợ lý AI giải thích sâu hơn
                </button>
              </div>
              <ExplanationCard
                detail={feedback.explanation_detail}
                fallbackText={feedback.explanation}
                isCorrect={feedback.is_correct}
              />
              {feedback.graduated_from_weak && (
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  🎉 Tuyệt vời! Câu hỏi này đã được tự động gỡ khỏi danh sách Câu sai/Câu yếu sau 2 lần trả lời đúng liên tiếp.
                </div>
              )}
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => goToIndex(index - 1)}
              disabled={index === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Câu trước
            </button>

            <div className="flex items-center gap-2.5">
              {!feedback ? (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={!selected || submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-2.5 text-sm font-semibold shadow-sm transition cursor-pointer"
                >
                  Kiểm tra đáp án
                </button>
              ) : (
                <button
                  onClick={() => (index < questions.length - 1 ? goToIndex(index + 1) : loadQuestions())}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 text-sm font-semibold shadow-sm transition cursor-pointer"
                >
                  {index < questions.length - 1 ? 'Câu tiếp theo' : 'Tải bộ câu hỏi mới'}
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white">Lịch sử luyện tập gần đây</h3>
              <button
                onClick={() => setShowHistory(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Đóng
              </button>
            </div>
            <div className="overflow-y-auto p-5 space-y-2.5">
              {history.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">Chưa có lịch sử luyện tập nào.</p>
              ) : (
                history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-2">
                        [{h.source_number}] {h.content}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Đã chọn: <strong>{h.selected_answer}</strong> • Đáp án chuẩn: <strong>{h.correct_answer}</strong>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        h.is_correct
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {h.is_correct ? 'Đúng' : 'Sai'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
