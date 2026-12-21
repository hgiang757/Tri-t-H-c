import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';
import { recordStudyActivity } from '../services/gamification.js';

const router = Router();

// List flashcards with SM-2 spaced repetition status for current user
router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const where: string[] = ['1=1'];
  const params: any[] = [req.user!.id];

  if (req.query.chapter_id) {
    where.push('f.chapter_id = ?');
    params.push(Number(req.query.chapter_id));
  }
  if (req.query.origin && req.query.origin !== 'all') {
    where.push('f.origin_type = ?');
    params.push(String(req.query.origin));
  }
  if (req.query.due_only === 'true') {
    where.push("(fp.next_review_at IS NULL OR datetime(fp.next_review_at) <= datetime('now'))");
  }

  const rows = db
    .prepare(
      `SELECT f.*, c.title as chapter_title,
              COALESCE(fp.repetitions, 0) as repetitions,
              COALESCE(fp.interval_days, 0) as interval_days,
              COALESCE(fp.ease_factor, 2.5) as ease_factor,
              fp.next_review_at,
              COALESCE(fp.last_rating, 0) as last_rating
       FROM flashcards f
       LEFT JOIN chapters c ON f.chapter_id = c.id
       LEFT JOIN flashcard_progress fp ON fp.flashcard_id = f.id AND fp.user_id = ?
       WHERE ${where.join(' AND ')}
       ORDER BY CASE WHEN fp.next_review_at IS NULL OR datetime(fp.next_review_at) <= datetime('now') THEN 0 ELSE 1 END,
                CASE WHEN f.origin_type = 'concept' THEN 0 ELSE 1 END,
                f.id ASC`
    )
    .all(...params) as any[];

  const dueCount = rows.filter(
    (r) => !r.next_review_at || new Date(r.next_review_at).getTime() <= Date.now()
  ).length;

  res.json({ flashcards: rows, total: rows.length, due_count: dueCount });
});

// SM-2 Spaced Repetition Review (rating: 1=Quên, 2=Khó, 3=Tốt, 4=Dễ)
router.post('/:id/review', requireAuth, (req, res) => {
  const flashcardId = Number(req.params.id);
  const schema = z.object({
    rating: z.number().int().min(1).max(4),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Đánh giá mức độ ghi nhớ không hợp lệ (1-4).' });
    return;
  }

  const db = getDb();
  const fc = db.prepare('SELECT id FROM flashcards WHERE id = ?').get(flashcardId);
  if (!fc) {
    res.status(404).json({ error: 'Không tìm thấy thẻ ghi nhớ.' });
    return;
  }

  const prev = db
    .prepare('SELECT * FROM flashcard_progress WHERE user_id = ? AND flashcard_id = ?')
    .get(req.user!.id, flashcardId) as any;

  // Map 1..4 to SM-2 quality (0, 3, 4, 5)
  const qualityMap: Record<number, number> = { 1: 1, 2: 3, 3: 4, 4: 5 };
  const q = qualityMap[parsed.data.rating];

  let reps = prev?.repetitions ?? 0;
  let interval = prev?.interval_days ?? 1;
  let ef = prev?.ease_factor ?? 2.5;

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 3;
    else interval = Math.round(interval * ef);
    reps += 1;
  }

  ef = Math.max(1.3, ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const nextDate = new Date(Date.now() + interval * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO flashcard_progress (user_id, flashcard_id, repetitions, interval_days, ease_factor, next_review_at, last_rating, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, flashcard_id) DO UPDATE SET
       repetitions = excluded.repetitions,
       interval_days = excluded.interval_days,
       ease_factor = excluded.ease_factor,
       next_review_at = excluded.next_review_at,
       last_rating = excluded.last_rating,
       updated_at = datetime('now')`
  ).run(req.user!.id, flashcardId, reps, interval, ef, nextDate, parsed.data.rating);

  const unlockedBadges = recordStudyActivity(req.user!.id, {
    flashcards: 1,
    seconds: 12,
    xp: 5,
  });

  res.json({
    flashcard_id: flashcardId,
    repetitions: reps,
    interval_days: interval,
    ease_factor: Math.round(ef * 100) / 100,
    next_review_at: nextDate,
    unlocked_badges: unlockedBadges,
  });
});

// Create custom flashcard or convert an existing question into a flashcard
router.post('/', requireAuth, (req, res) => {
  const schema = z.object({
    question_id: z.number().int().nullable().optional(),
    chapter_id: z.number().int().nullable().optional(),
    front: z.string().min(3, 'Mặt trước thẻ quá ngắn.'),
    back: z.string().min(3, 'Mặt sau thẻ quá ngắn.'),
    hint: z.string().optional().default(''),
    tags: z.string().optional().default('tự tạo'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu thẻ ghi nhớ không hợp lệ.' });
    return;
  }

  const db = getDb();
  const d = parsed.data;
  const result = db
    .prepare(
      `INSERT INTO flashcards (question_id, chapter_id, origin_type, front, back, hint, tags)
       VALUES (?, ?, 'concept', ?, ?, ?, ?)`
    )
    .run(d.question_id ?? null, d.chapter_id ?? null, d.front.trim(), d.back.trim(), d.hint, d.tags);

  const created = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ flashcard: created });
});

export default router;
