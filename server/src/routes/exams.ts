import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';
import { awardBadge, recordStudyActivity } from '../services/gamification.js';
import { generateDetailedExplanation, formatExplanationText } from '../services/explanationEngine.js';

const router = Router();

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface ExamQuestionPayload {
  question_id: number;
  order: number;
  shuffled_options: Array<{ display_key: string; original_key: string; text: string }>;
}

// Create a randomized Exam Simulation or Random Challenge session
router.post('/start', requireAuth, (req, res) => {
  const schema = z.object({
    title: z.string().max(120).optional(),
    mode: z.enum(['simulation', 'challenge']).optional().default('simulation'),
    question_count: z.number().int().min(3).max(100).default(20),
    time_limit_minutes: z.number().int().min(1).max(180).default(30),
    chapter_id: z.number().int().nullable().optional(),
    difficulty: z.enum(['all', 'easy', 'medium', 'hard']).optional().default('all'),
    origin: z.enum(['official', 'sample', 'all']).optional().default('official'),
    shuffle_options: z.boolean().optional().default(true),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Cấu hình bài thi không hợp lệ.' });
    return;
  }

  const cfg = parsed.data;
  const db = getDb();

  const where: string[] = ["is_verified = 1", "question_type = 'single_choice'"];
  const params: any[] = [];

  if (cfg.origin !== 'all') {
    where.push('origin_type = ?');
    params.push(cfg.origin);
  }
  if (cfg.chapter_id) {
    where.push('chapter_id = ?');
    params.push(cfg.chapter_id);
  }
  if (cfg.difficulty !== 'all') {
    where.push('difficulty = ?');
    params.push(cfg.difficulty);
  }

  const rows = db
    .prepare(
      `SELECT q.id, q.source_number, q.source_file, q.content, q.options_json, q.difficulty, q.chapter_id, c.title as chapter_title, t.name as topic_name
       FROM questions q
       LEFT JOIN chapters c ON q.chapter_id = c.id
       LEFT JOIN topics t ON q.topic_id = t.id
       WHERE ${where.join(' AND ')}
       ORDER BY RANDOM()
       LIMIT ?`
    )
    .all(...params, cfg.question_count) as any[];

  if (rows.length === 0) {
    res.status(400).json({ error: 'Không có đủ câu hỏi đã xác minh đáp án theo bộ lọc bạn chọn.' });
    return;
  }

  const payload: ExamQuestionPayload[] = rows.map((r, idx) => {
    const rawOpts = JSON.parse(r.options_json || '[]') as Array<{ key: string; text: string }>;
    // Keep options like "Cả A, B và C" / "Cả a và b" at the bottom if shuffling!
    const hasMetaRef = rawOpts.some((o) => /cả\s+[a-d]|gồm\s+[a-d]|hai điểm|tất cả/i.test(o.text));
    const orderedOpts = cfg.shuffle_options && !hasMetaRef ? shuffleArray(rawOpts) : rawOpts;

    return {
      question_id: r.id,
      order: idx + 1,
      shuffled_options: orderedOpts.map((o, oIdx) => ({
        display_key: String.fromCharCode(65 + oIdx),
        original_key: o.key,
        text: o.text,
      })),
    };
  });

  const examTitle =
    cfg.title?.trim() ||
    (cfg.mode === 'challenge'
      ? `Thử thách Ngẫu nhiên (${rows.length} câu)`
      : `Đề thi mô phỏng Triết học Mác - Lênin (${rows.length} câu)`);

  const timeLimitSec = cfg.time_limit_minutes * 60;
  const insertRes = db
    .prepare(
      `INSERT INTO exam_sessions (
        user_id, title, mode, chapter_id, origin_filter,
        total_questions, time_limit_seconds, status, questions_payload_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'in_progress', ?)`
    )
    .run(
      req.user!.id,
      examTitle,
      cfg.mode,
      cfg.chapter_id ?? null,
      cfg.origin,
      rows.length,
      timeLimitSec,
      JSON.stringify(payload)
    );

  const examId = Number(insertRes.lastInsertRowid);
  const rowMap = new Map(rows.map((r) => [r.id, r]));

  res.status(201).json({
    exam: {
      id: examId,
      title: examTitle,
      mode: cfg.mode,
      total_questions: rows.length,
      time_limit_seconds: timeLimitSec,
      status: 'in_progress',
      started_at: new Date().toISOString(),
    },
    questions: payload.map((p) => {
      const q = rowMap.get(p.question_id);
      return {
        order: p.order,
        question_id: p.question_id,
        source_number: q.source_number,
        source_file: q.source_file,
        chapter_title: q.chapter_title,
        topic_name: q.topic_name,
        difficulty: q.difficulty,
        content: q.content,
        options: p.shuffled_options.map((o) => ({ key: o.display_key, text: o.text })),
      };
    }),
  });
});

// Submit completed Exam Simulation for automatic grading
router.post('/:id/submit', requireAuth, (req, res) => {
  const examId = Number(req.params.id);
  const schema = z.object({
    answers: z.record(z.string(), z.string().nullable()).default({}),
    flagged: z.array(z.number().int()).optional().default([]),
    time_spent_seconds: z.number().int().min(0).max(20000).optional().default(0),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu nộp bài thi không hợp lệ.' });
    return;
  }

  const db = getDb();
  const exam = db.prepare('SELECT * FROM exam_sessions WHERE id = ? AND user_id = ?').get(examId, req.user!.id) as any;
  if (!exam) {
    res.status(404).json({ error: 'Không tìm thấy bài thi.' });
    return;
  }

  const payload = JSON.parse(exam.questions_payload_json || '[]') as ExamQuestionPayload[];
  const flaggedSet = new Set(parsed.data.flagged);

  const getQStmt = db.prepare(
    `SELECT q.*, c.title as chapter_title, t.name as topic_name
     FROM questions q LEFT JOIN chapters c ON q.chapter_id = c.id LEFT JOIN topics t ON q.topic_id = t.id
     WHERE q.id = ?`
  );

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let currentCombo = 0;
  let maxCombo = 0;

  const insertAnsStmt = db.prepare(
    `INSERT INTO exam_answers (exam_id, question_id, selected_answer, is_correct, is_flagged)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(exam_id, question_id) DO UPDATE SET
       selected_answer = excluded.selected_answer,
       is_correct = excluded.is_correct,
       is_flagged = excluded.is_flagged,
       answered_at = datetime('now')`
  );

  const reviewItems: any[] = [];

  for (const item of payload) {
    const q = getQStmt.get(item.question_id) as any;
    if (!q) continue;

    const selectedDisplayKey = parsed.data.answers[String(item.question_id)]?.toUpperCase() || null;
    const selectedOpt = selectedDisplayKey
      ? item.shuffled_options.find((o) => o.display_key === selectedDisplayKey)
      : null;
    const correctOpt = item.shuffled_options.find((o) => o.original_key === String(q.correct_answer).toUpperCase());

    let isCorrect = false;
    if (!selectedOpt) {
      unansweredCount++;
      currentCombo = 0;
    } else if (selectedOpt.original_key === String(q.correct_answer).toUpperCase()) {
      isCorrect = true;
      correctCount++;
      currentCombo++;
      if (currentCombo > maxCombo) maxCombo = currentCombo;
    } else {
      wrongCount++;
      currentCombo = 0;
    }

    insertAnsStmt.run(
      examId,
      item.question_id,
      selectedDisplayKey,
      isCorrect ? 1 : 0,
      flaggedSet.has(item.question_id) ? 1 : 0
    );

    // Update user_question_stats so wrong exam answers also feed into Review Mistakes!
    if (selectedOpt) {
      const prev = db
        .prepare('SELECT consecutive_correct, is_weak FROM user_question_stats WHERE user_id = ? AND question_id = ?')
        .get(req.user!.id, item.question_id) as { consecutive_correct: number; is_weak: number } | undefined;

      const nextConsec = isCorrect ? (prev?.consecutive_correct ?? 0) + 1 : 0;
      const nextWeak = !isCorrect ? 1 : prev?.is_weak && nextConsec < 2 ? 1 : 0;

      db.prepare(
        `INSERT INTO user_question_stats (user_id, question_id, attempts_count, correct_count, wrong_count, consecutive_correct, is_weak, last_attempt_at, last_correct_at)
         VALUES (?, ?, 1, ?, ?, ?, ?, datetime('now'), ?)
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
        item.question_id,
        isCorrect ? 1 : 0,
        isCorrect ? 0 : 1,
        nextConsec,
        nextWeak,
        isCorrect ? new Date().toISOString() : null,
        nextConsec,
        nextWeak
      );
    }

    const displayOptions = item.shuffled_options.map((o) => ({ key: o.display_key, text: o.text }));
    const displayCorrectKey = correctOpt?.display_key ?? q.correct_answer;
    const explanationDetail = generateDetailedExplanation({
      content: q.content,
      options: displayOptions,
      correctAnswer: displayCorrectKey,
      selectedAnswer: selectedDisplayKey,
      isCorrect,
      topicName: q.topic_name,
      chapterTitle: q.chapter_title,
      sourceNumber: q.source_number,
      sourceFile: q.source_file,
      storedExplanation: q.explanation,
      originalCorrectKey: correctOpt?.original_key ?? q.correct_answer,
    });

    reviewItems.push({
      order: item.order,
      question_id: item.question_id,
      source_number: q.source_number,
      source_file: q.source_file,
      chapter_title: q.chapter_title,
      topic_name: q.topic_name,
      content: q.content,
      options: displayOptions,
      selected_answer: selectedDisplayKey,
      correct_answer: displayCorrectKey,
      is_correct: isCorrect,
      is_flagged: flaggedSet.has(item.question_id),
      explanation: formatExplanationText(explanationDetail),
      explanation_detail: explanationDetail,
    });
  }

  const total = payload.length || 1;
  const percentage = Math.round((correctCount / total) * 1000) / 10;
  const score10 = Math.round((correctCount / total) * 100) / 10;
  const pointsEarned = correctCount * (exam.mode === 'challenge' ? 20 : 12) + maxCombo * 5;
  const safeTimeSpent = Math.min(parsed.data.time_spent_seconds || 0, exam.time_limit_seconds);

  db.prepare(
    `UPDATE exam_sessions
     SET status = 'completed',
         time_spent_seconds = ?,
         score = ?,
         percentage = ?,
         correct_count = ?,
         wrong_count = ?,
         unanswered_count = ?,
         max_combo = ?,
         points_earned = ?,
         completed_at = datetime('now')
     WHERE id = ?`
  ).run(safeTimeSpent, score10, percentage, correctCount, wrongCount, unansweredCount, maxCombo, pointsEarned, examId);

  const unlockedBadges = recordStudyActivity(req.user!.id, {
    questions: correctCount + wrongCount,
    correct: correctCount,
    exams: 1,
    seconds: safeTimeSpent,
    xp: pointsEarned,
  });

  if (percentage >= 70) {
    const b = awardBadge(req.user!.id, 'exam_pass');
    if (b) unlockedBadges.push(b);
  }
  if (percentage >= 90) {
    const b = awardBadge(req.user!.id, 'exam_excellence');
    if (b) unlockedBadges.push(b);
  }
  if (maxCombo >= 5) {
    const b = awardBadge(req.user!.id, 'combo_5');
    if (b) unlockedBadges.push(b);
  }

  res.json({
    result: {
      id: examId,
      title: exam.title,
      mode: exam.mode,
      total_questions: total,
      correct_count: correctCount,
      wrong_count: wrongCount,
      unanswered_count: unansweredCount,
      score: score10,
      percentage,
      max_combo: maxCombo,
      points_earned: pointsEarned,
      time_spent_seconds: safeTimeSpent,
      time_limit_seconds: exam.time_limit_seconds,
      unlocked_badges: unlockedBadges,
    },
    review: reviewItems,
  });
});

// List user's Exam History
router.get('/history', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, title, mode, total_questions, time_limit_seconds, time_spent_seconds,
              score, percentage, correct_count, wrong_count, unanswered_count, max_combo,
              points_earned, status, started_at, completed_at
       FROM exam_sessions
       WHERE user_id = ? AND status = 'completed'
       ORDER BY completed_at DESC
       LIMIT 30`
    )
    .all(req.user!.id);
  res.json({ exams: rows });
});

// Get detailed review of a past completed exam
router.get('/:id', requireAuth, (req, res) => {
  const examId = Number(req.params.id);
  const db = getDb();
  const exam = db.prepare('SELECT * FROM exam_sessions WHERE id = ? AND user_id = ?').get(examId, req.user!.id) as any;
  if (!exam) {
    res.status(404).json({ error: 'Không tìm thấy bài thi.' });
    return;
  }

  const payload = JSON.parse(exam.questions_payload_json || '[]') as ExamQuestionPayload[];
  const answers = db.prepare('SELECT * FROM exam_answers WHERE exam_id = ?').all(examId) as any[];
  const ansMap = new Map(answers.map((a) => [a.question_id, a]));
  const getQ = db.prepare(
    `SELECT q.*, c.title as chapter_title, t.name as topic_name
     FROM questions q LEFT JOIN chapters c ON q.chapter_id = c.id LEFT JOIN topics t ON q.topic_id = t.id
     WHERE q.id = ?`
  );

  const review = payload.map((item) => {
    const q = getQ.get(item.question_id) as any;
    const ans = ansMap.get(item.question_id);
    const correctOpt = item.shuffled_options.find((o) => o.original_key === String(q?.correct_answer).toUpperCase());
    const displayOptions = item.shuffled_options.map((o) => ({ key: o.display_key, text: o.text }));
    const displayCorrectKey = correctOpt?.display_key ?? q?.correct_answer ?? '';
    const explanationDetail = generateDetailedExplanation({
      content: q?.content ?? '',
      options: displayOptions,
      correctAnswer: displayCorrectKey,
      selectedAnswer: ans?.selected_answer ?? null,
      isCorrect: Boolean(ans?.is_correct),
      topicName: q?.topic_name ?? null,
      chapterTitle: q?.chapter_title ?? null,
      sourceNumber: q?.source_number ?? '',
      sourceFile: q?.source_file ?? '',
      storedExplanation: q?.explanation ?? '',
      originalCorrectKey: correctOpt?.original_key ?? q?.correct_answer ?? null,
    });

    return {
      order: item.order,
      question_id: item.question_id,
      source_number: q?.source_number ?? '',
      source_file: q?.source_file ?? '',
      chapter_title: q?.chapter_title ?? null,
      topic_name: q?.topic_name ?? null,
      content: q?.content ?? '',
      options: displayOptions,
      selected_answer: ans?.selected_answer ?? null,
      correct_answer: displayCorrectKey || null,
      is_correct: Boolean(ans?.is_correct),
      is_flagged: Boolean(ans?.is_flagged),
      explanation: formatExplanationText(explanationDetail),
      explanation_detail: explanationDetail,
    };
  });

  res.json({ exam, review });
});

export default router;
