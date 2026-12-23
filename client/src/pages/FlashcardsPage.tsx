import React, { useEffect, useState } from 'react';
import { Layers, RotateCw, Plus, CheckCircle2, Brain, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { playFlipSound, playSelectSound } from '../lib/soundEffects';
import { loadPageCache, savePageCache } from '../lib/pageCache';

export const FlashcardsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const cached = loadPageCache<any>('flashcards', user?.id);

  const [cards, setCards] = useState<any[]>(cached?.cards || []);
  const [chapters, setChapters] = useState<any[]>([]);
  const [chapterId, setChapterId] = useState<string>(cached?.chapterId || '');
  const [origin, setOrigin] = useState<'all' | 'concept' | 'official'>(cached?.origin || 'all');
  const [dueOnly, setDueOnly] = useState<boolean>(Boolean(cached?.dueOnly));
  const [dueCount, setDueCount] = useState<number>(cached?.dueCount || 0);
  const [idx, setIdx] = useState<number>(cached?.idx || 0);
  const [flipped, setFlipped] = useState<boolean>(Boolean(cached?.flipped));
  const [loading, setLoading] = useState<boolean>(!(cached?.cards?.length > 0));
  const [reviewedInSession, setReviewedInSession] = useState<number>(cached?.reviewedInSession || 0);
  const skipInitialFetchRef = React.useRef<boolean>(Boolean(cached?.cards?.length > 0));

  // New card modal
  const [showCreate, setShowCreate] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const [newChapter, setNewChapter] = useState('');

  const loadCards = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (chapterId) qs.set('chapter_id', chapterId);
      if (origin !== 'all') qs.set('origin', origin);
      if (dueOnly) qs.set('due_only', 'true');
      const data = await apiRequest(`/flashcards?${qs.toString()}`);
      setCards(data.flashcards || []);
      setDueCount(data.due_count || 0);
      setIdx(0);
      setFlipped(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest<{ chapters: any[] }>('/questions/chapters').then((d) => setChapters(d.chapters || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    loadCards();
  }, [chapterId, origin, dueOnly]);

  useEffect(() => {
    if (loading) return;
    savePageCache('flashcards', user?.id, {
      cards,
      chapterId,
      origin,
      dueOnly,
      dueCount,
      idx,
      flipped,
      reviewedInSession,
    });
  }, [user?.id, loading, cards, chapterId, origin, dueOnly, dueCount, idx, flipped, reviewedInSession]);

  const card = cards[idx];

  const handleRate = async (rating: 1 | 2 | 3 | 4) => {
    if (!card) return;
    playSelectSound();
    await apiRequest(`/flashcards/${card.id}/review`, {
      method: 'POST',
      body: { rating },
    });
    setReviewedInSession((c) => c + 1);
    refreshUser();
    setFlipped(false);
    setTimeout(() => {
      if (idx < cards.length - 1) setIdx((i) => i + 1);
      else loadCards();
    }, 180);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/flashcards', {
      method: 'POST',
      body: {
        front: newFront,
        back: newBack,
        hint: newHint,
        chapter_id: newChapter ? Number(newChapter) : null,
      },
    });
    setShowCreate(false);
    setNewFront('');
    setNewBack('');
    setNewHint('');
    loadCards();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Layers className="h-6 w-6 text-sky-500" />
            Thẻ ghi nhớ (Flashcards & Lặp lại ngắt quãng SM-2)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Ghi nhớ khái niệm triết học cốt lõi và câu hỏi trọng tâm theo thuật toán Spaced Repetition.
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 shadow-sm transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tạo thẻ mới
        </button>
      </div>

      {/* Filters & Status */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={origin}
            onChange={(e) => setOrigin(e.target.value as any)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="all">Tất cả thẻ ({cards.length})</option>
            <option value="concept">Khái niệm Triết học trọng tâm</option>
            <option value="official">Thẻ từ Ngân hàng câu hỏi chính thức</option>
          </select>

          <select
            value={chapterId}
            onChange={(e) => setChapterId(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="">Tất cả các chương</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer pl-1">
            <input
              type="checkbox"
              checked={dueOnly}
              onChange={(e) => setDueOnly(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Chỉ thẻ đến hạn ôn ({dueCount})
          </label>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>
            Thẻ <strong>{cards.length > 0 ? idx + 1 : 0}</strong>/{cards.length}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
            Đã ôn phiên này: {reviewedInSession}
          </span>
        </div>
      </div>

      {/* 3D Flip Card Stage */}
      {loading ? (
        <div className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : !card ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
          <div className="text-lg font-bold text-slate-900 dark:text-white">
            Bạn đã ôn hết thẻ ghi nhớ trong bộ lọc này!
          </div>
          <button
            onClick={() => {
              setDueOnly(false);
              setChapterId('');
              setOrigin('all');
            }}
            className="rounded-xl bg-indigo-600 text-white text-xs font-semibold px-4 py-2.5 cursor-pointer"
          >
            Xem lại toàn bộ thẻ
          </button>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-5">
          <div
            onClick={() => {
              playFlipSound();
              setFlipped((f) => !f);
            }}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={`relative w-full min-h-[320px] transition-transform duration-500 transform-style-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Side */}
              <div className="absolute inset-0 backface-hidden rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-100 dark:border-slate-700 shadow-lg p-7 sm:p-10 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 px-3 py-1 text-xs font-bold">
                    <Brain className="h-3.5 w-3.5" />
                    {card.origin_type === 'concept' ? 'Khái niệm cốt lõi' : 'Câu hỏi chính thức'}
                  </span>
                  <span className="text-xs text-slate-400">
                    Lặp lại: {card.repetitions} lần • Nhấn để lật thẻ
                  </span>
                </div>

                <div className="my-auto py-6 text-center space-y-3">
                  <div className="font-academic text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-relaxed">
                    {card.front}
                  </div>
                  {card.hint && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 italic">Gợi ý: {card.hint}</div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <RotateCw className="h-4 w-4" />
                  Chạm vào thẻ để xem giải thích & đáp án
                </div>
              </div>

              {/* Back Side */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 text-white border-2 border-indigo-500/40 shadow-xl p-7 sm:p-10 flex flex-col justify-between overflow-y-auto">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 text-emerald-300 px-3 py-1 text-xs font-bold">
                    <Sparkles className="h-3.5 w-3.5" />
                    Giải thích & Kiến thức chuẩn
                  </span>
                  <span className="text-xs text-indigo-300">{card.chapter_title || 'Triết học Mác - Lênin'}</span>
                </div>

                <div className="my-auto py-4 text-sm sm:text-base text-slate-100 leading-relaxed whitespace-pre-line">
                  {card.back}
                </div>

                <div className="text-center text-xs text-indigo-300">
                  Đánh giá mức độ ghi nhớ của bạn bên dưới để tối ưu lịch ôn tập SM-2
                </div>
              </div>
            </div>
          </div>

          {/* SM-2 Rating Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { rating: 1 as const, label: 'Quên', sub: 'Ôn lại ngay (1 ngày)', cls: 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100' },
              { rating: 2 as const, label: 'Khó', sub: 'Nhắc sớm', cls: 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100' },
              { rating: 3 as const, label: 'Tốt', sub: 'Chu kỳ chuẩn', cls: 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100' },
              { rating: 4 as const, label: 'Rất dễ', sub: 'Giãn lịch dài', cls: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100' },
            ].map((btn) => (
              <button
                key={btn.rating}
                onClick={() => handleRate(btn.rating)}
                className={`rounded-2xl border p-3 text-center transition cursor-pointer ${btn.cls}`}
              >
                <div className="text-sm font-bold">{btn.label}</div>
                <div className="text-[11px] opacity-80 mt-0.5">{btn.sub}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Create Flashcard Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Tạo thẻ ghi nhớ mới</h3>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Mặt trước (Khái niệm / Câu hỏi)
                </label>
                <textarea
                  required
                  rows={2}
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="Ví dụ: Quy luật phủ định của phủ định chỉ ra điều gì?"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Mặt sau (Giải thích / Đáp án)
                </label>
                <textarea
                  required
                  rows={4}
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="Chỉ ra khuynh hướng phát triển tiến lên theo đường xoáy ốc..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Gợi ý (tùy chọn)</label>
                  <input
                    value={newHint}
                    onChange={(e) => setNewHint(e.target.value)}
                    placeholder="Mẹo nhớ ngắn..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Chương</label>
                  <select
                    value={newChapter}
                    onChange={(e) => setNewChapter(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs outline-none"
                  >
                    <option value="">Chung</option>
                    {chapters.map((c) => (
                      <option key={c.id} value={c.id}>{c.code}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  Lưu thẻ ghi nhớ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
