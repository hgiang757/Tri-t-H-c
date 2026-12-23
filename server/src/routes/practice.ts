import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';
import { awardBadge, recordStudyActivity } from '../services/gamification.js';
import { generateDetailedExplanation, formatExplanationText } from '../services/explanationEngine.js';

const router = Router();

function mapPracticeQuestion(r: any) {
  return {
    id: r.id,
    source_number: r.source_number,
    source_file: r.source_file,
    origin_type: r.origin_type,
    chapter_id: r.chapter_id,
    chapter_title: r.chapter_title ?? null,
    topic_id: r.topic_id,
    topic_name: r.topic_name ?? null,
    difficulty: r.difficulty,
    question_type: r.question_type,
    content: r.content,
    options: JSON.parse(r.options_json || '[]'),
    is_verified: Boolean(r.is_verified),
    is_saved: Boolean(r.is_saved),
    wrong_count: r.wrong_count ?? 0,
    consecutive_correct: r.consecutive_correct ?? 0,
    attempts_count: r.attempts_count ?? 0,
    is_weak: Boolean(r.is_weak),
  };
}

// Get questions for Practice Mode or Random Challenge Mode
router.get('/questions', requireAuth, (req, res) => {
  const db = getDb();
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const random = req.query.random !== 'false';
  const origin = req.query.origin === 'sample' ? 'sample' : req.query.origin === 'all' ? 'all' : 'official';

  const where: string[] = ["q.is_verified = 1", "q.question_type IN ('single_choice', 'multi_choice')"];
  const params: any[] = [req.user!.id];

  if (origin !== 'all') {
    where.push('q.origin_type = ?');
    params.push(origin);
  }
  if (req.query.chapter_id) {
    where.push('q.chapter_id = ?');
    params.push(Number(req.query.chapter_id));
  }
  if (req.query.topic_id) {
    where.push('q.topic_id = ?');
    params.push(Number(req.query.topic_id));
  }
  if (req.query.difficulty && ['easy', 'medium', 'hard'].includes(String(req.query.difficulty))) {
    where.push('q.difficulty = ?');
    params.push(String(req.query.difficulty));
  }
  if (req.query.saved === 'true') {
    where.push('uqs.is_saved = 1');
  }
  if (req.query.unseen === 'true') {
    where.push('(uqs.attempts_count IS NULL OR uqs.attempts_count = 0)');
  }
  if (req.query.search && String(req.query.search).trim()) {
    const s = `%${String(req.query.search).trim()}%`;
    where.push('(q.content LIKE ? OR q.options_json LIKE ?)');
    params.push(s, s);
  }

  const orderSql = random ? 'ORDER BY RANDOM()' : 'ORDER BY q.id ASC';
  const rows = db
    .prepare(
      `SELECT q.*, c.title as chapter_title, t.name as topic_name,
              COALESCE(uqs.is_saved, 0) as is_saved,
              COALESCE(uqs.wrong_count, 0) as wrong_count,
              COALESCE(uqs.consecutive_correct, 0) as consecutive_correct,
              COALESCE(uqs.attempts_count, 0) as attempts_count,
              COALESCE(uqs.is_weak, 0) as is_weak
       FROM questions q
       LEFT JOIN chapters c ON q.chapter_id = c.id
       LEFT JOIN topics t ON q.topic_id = t.id
       LEFT JOIN user_question_stats uqs ON uqs.question_id = q.id AND uqs.user_id = ?
       WHERE ${where.join(' AND ')}
       ${orderSql}
       LIMIT ?`
    )
    .all(...params, limit) as any[];

  res.json({ questions: rows.map(mapPracticeQuestion), total: rows.length });
});

// Submit a practice answer (immediate grading + weak-list tracking + history)
router.post('/submit', requireAuth, (req, res) => {
  const schema = z.object({
    question_id: z.number().int(),
    selected_answer: z.string().min(1),
    mode: z.enum(['practice', 'chapter', 'review_mistakes', 'challenge']).optional().default('practice'),
    time_spent_seconds: z.number().int().min(0).max(3600).optional().default(15),
    combo: z.number().int().min(0).optional().default(0),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu nộp bài không hợp lệ.' });
    return;
  }

  const { question_id, selected_answer, mode, time_spent_seconds, combo } = parsed.data;
  const db = getDb();
  const q = db
    .prepare(
      `SELECT q.*, c.title as chapter_title, t.name as topic_name
       FROM questions q LEFT JOIN chapters c ON q.chapter_id = c.id LEFT JOIN topics t ON q.topic_id = t.id
       WHERE q.id = ?`
    )
    .get(question_id) as any;

  if (!q) {
    res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    return;
  }
  if (!q.is_verified || !q.correct_answer) {
    res.status(400).json({ error: 'Câu hỏi này đang chờ xác minh đáp án và chưa thể chấm điểm tự động.' });
    return;
  }

  const normSelected = selected_answer
    .toUpperCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .sort()
    .join(',');
  const normCorrect = String(q.correct_answer)
    .toUpperCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .sort()
    .join(',');

  const isCorrect = normSelected === normCorrect;

  // Record practice attempt
  db.prepare(
    `INSERT INTO practice_attempts (user_id, question_id, mode, selected_answer, is_correct, time_spent_seconds)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(req.user!.id, question_id, mode, normSelected, isCorrect ? 1 : 0, time_spent_seconds);

  // Update per-question mastery & weak-question graduation logic
  // Automatically removes from weak list after 2 consecutive correct answers!
  const prev = db
    .prepare('SELECT * FROM user_question_stats WHERE user_id = ? AND question_id = ?')
    .get(req.user!.id, question_id) as any;

  const prevConsec = prev?.consecutive_correct ?? 0;
  const prevIsWeak = Boolean(prev?.is_weak);
  const nextConsec = isCorrect ? prevConsec + 1 : 0;
  let nextIsWeak = prevIsWeak;
  let graduatedFromWeak = false;

  if (!isCorrect) {
    nextIsWeak = true;
  } else if (prevIsWeak && nextConsec >= 2) {
    nextIsWeak = false;
    graduatedFromWeak = true;
  }

  db.prepare(
    `INSERT INTO user_question_stats (
      user_id, question_id, attempts_count, correct_count, wrong_count,
      consecutive_correct, is_weak, last_attempt_at, last_correct_at
    ) VALUES (?, ?, 1, ?, ?, ?, ?, datetime('now'), ?)
    ON CONFLICT(user_id, question_id) DO UPDATE SET
      attempts_count = attempts_count + 1,
      correct_count = correct_count + excluded.correct_count,
      wrong_count = wrong_count + excluded.wrong_count,
      consecutive_correct = ?,
      is_weak = ?,
      last_attempt_at = datetime('now'),
      last_correct_at = CASE WHEN excluded.correct_count > 0 THEN datetime('now') ELSE last_correct_at END`
  ).run(
    req.user!.id,
    question_id,
    isCorrect ? 1 : 0,
    isCorrect ? 0 : 1,
    nextConsec,
    nextIsWeak ? 1 : 0,
    isCorrect ? new Date().toISOString() : null,
    nextConsec,
    nextIsWeak ? 1 : 0
  );

  // XP & Gamification
  const baseXp = isCorrect ? (mode === 'challenge' ? 15 + Math.min(combo * 3, 25) : 10) : 2;
  const unlockedBadges = recordStudyActivity(req.user!.id, {
    questions: 1,
    correct: isCorrect ? 1 : 0,
    seconds: time_spent_seconds,
    xp: baseXp,
  });

  if (graduatedFromWeak) {
    const b = awardBadge(req.user!.id, 'mistake_master');
    if (b) unlockedBadges.push(b);
  }
  if (mode === 'challenge' && isCorrect && combo + 1 >= 5) {
    const b = awardBadge(req.user!.id, 'combo_5');
    if (b) unlockedBadges.push(b);
  }

  const options = JSON.parse(q.options_json || '[]') as Array<{ key: string; text: string }>;
  const correctOpt = options.find((o) => o.key === q.correct_answer);
  const selectedOpt = options.find((o) => o.key === normSelected);

  const explanationDetail = generateDetailedExplanation({
    content: q.content,
    options,
    correctAnswer: q.correct_answer,
    selectedAnswer: normSelected,
    isCorrect,
    topicName: q.topic_name,
    chapterTitle: q.chapter_title,
    sourceNumber: q.source_number,
    sourceFile: q.source_file,
    storedExplanation: q.explanation,
  });

  res.json({
    is_correct: isCorrect,
    selected_answer: normSelected,
    correct_answer: q.correct_answer,
    correct_option_text: correctOpt?.text ?? '',
    selected_option_text: selectedOpt?.text ?? '',
    explanation: formatExplanationText(explanationDetail),
    explanation_detail: explanationDetail,
    xp_earned: baseXp,
    consecutive_correct: nextConsec,
    is_weak: nextIsWeak,
    graduated_from_weak: graduatedFromWeak,
    unlocked_badges: unlockedBadges,
  });
});

// Get Review Mistakes queue (prioritized by wrong_count DESC)
router.get('/mistakes', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT q.*, c.title as chapter_title, t.name as topic_name,
              uqs.wrong_count, uqs.attempts_count, uqs.correct_count,
              uqs.consecutive_correct, uqs.is_weak, uqs.is_saved, uqs.last_attempt_at
       FROM user_question_stats uqs
       JOIN questions q ON q.id = uqs.question_id
       LEFT JOIN chapters c ON q.chapter_id = c.id
       LEFT JOIN topics t ON q.topic_id = t.id
       WHERE uqs.user_id = ? AND uqs.is_weak = 1 AND q.is_verified = 1
       ORDER BY uqs.wrong_count DESC, uqs.last_attempt_at DESC`
    )
    .all(req.user!.id) as any[];

  const graduatedCount = (
    db
      .prepare('SELECT COUNT(*) as cnt FROM user_question_stats WHERE user_id = ? AND wrong_count > 0 AND is_weak = 0')
      .get(req.user!.id) as { cnt: number }
  ).cnt;

  res.json({
    mistakes: rows.map((r) => ({
      ...mapPracticeQuestion(r),
      last_attempt_at: r.last_attempt_at,
    })),
    total_weak: rows.length,
    graduated_count: graduatedCount,
    graduation_threshold: 2,
  });
});

// Recent Practice History
router.get('/history', requireAuth, (req, res) => {
  const db = getDb();
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const rows = db
    .prepare(
      `SELECT pa.id, pa.question_id, pa.mode, pa.selected_answer, pa.is_correct, pa.time_spent_seconds, pa.created_at,
              q.content, q.source_number, q.correct_answer, c.title as chapter_title
       FROM practice_attempts pa
       JOIN questions q ON q.id = pa.question_id
       LEFT JOIN chapters c ON q.chapter_id = c.id
       WHERE pa.user_id = ?
       ORDER BY pa.created_at DESC
       LIMIT ?`
    )
    .all(req.user!.id, limit);

  res.json({ history: rows });
});

export default router;
