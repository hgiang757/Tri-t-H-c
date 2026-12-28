import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { parseUploadedFile, commitParsedDrafts } from '../services/questionImporter.js';
import { computeQuestionHash } from '../services/classifier.js';
import { generateDetailedExplanation } from '../services/explanationEngine.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function formatQuestionRow(r: any) {
  let options: Array<{ key: string; text: string }> = [];
  try {
    options = JSON.parse(r.options_json || '[]');
  } catch {
    options = [];
  }
  const isVerified = Boolean(r.is_verified);
  const explanationDetail =
    isVerified && r.correct_answer
      ? generateDetailedExplanation({
          content: r.content,
          options,
          correctAnswer: r.correct_answer,
          topicName: r.topic_name ?? null,
          chapterTitle: r.chapter_title ?? null,
          sourceNumber: r.source_number,
          sourceFile: r.source_file,
          storedExplanation: r.explanation,
        })
      : null;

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
    options,
    correct_answer: r.correct_answer,
    explanation: r.explanation,
    explanation_detail: explanationDetail,
    needs_verification: Boolean(r.needs_verification),
    is_verified: isVerified,
    is_saved: Boolean(r.is_saved),
    wrong_count: r.wrong_count ?? 0,
    attempts_count: r.attempts_count ?? 0,
    correct_count: r.correct_count ?? 0,
    is_weak: Boolean(r.is_weak),
    created_at: r.created_at,
  };
}

// Get Chapters + Topics with user mastery stats
router.get('/chapters', requireAuth, (req, res) => {
  const db = getDb();
  const originFilter = (req.query.origin as string) || 'official';
  const originClause = originFilter === 'all' ? '' : `AND q.origin_type = '${originFilter === 'sample' ? 'sample' : 'official'}'`;

  const chapters = db.prepare('SELECT * FROM chapters ORDER BY sort_order ASC, id ASC').all() as any[];
  const topics = db.prepare('SELECT * FROM topics ORDER BY sort_order ASC, id ASC').all() as any[];

  const chapterStats = db
    .prepare(
      `SELECT q.chapter_id,
              COUNT(q.id) as total_questions,
              SUM(CASE WHEN q.is_verified = 1 THEN 1 ELSE 0 END) as verified_questions,
              SUM(CASE WHEN uqs.attempts_count > 0 THEN 1 ELSE 0 END) as attempted_questions,
              SUM(CASE WHEN uqs.correct_count > 0 THEN 1 ELSE 0 END) as mastered_questions,
              COALESCE(SUM(uqs.correct_count), 0) as total_correct,
              COALESCE(SUM(uqs.attempts_count), 0) as total_attempts
       FROM questions q
       LEFT JOIN user_question_stats uqs ON uqs.question_id = q.id AND uqs.user_id = ?
       WHERE 1=1 ${originClause}
       GROUP BY q.chapter_id`
    )
    .all(req.user!.id) as any[];

  const topicStats = db
    .prepare(
      `SELECT q.topic_id,
              COUNT(q.id) as total_questions,
              SUM(CASE WHEN q.is_verified = 1 THEN 1 ELSE 0 END) as verified_questions,
              SUM(CASE WHEN uqs.attempts_count > 0 THEN 1 ELSE 0 END) as attempted_questions,
              COALESCE(SUM(uqs.correct_count), 0) as total_correct,
              COALESCE(SUM(uqs.attempts_count), 0) as total_attempts
       FROM questions q
       LEFT JOIN user_question_stats uqs ON uqs.question_id = q.id AND uqs.user_id = ?
       WHERE 1=1 ${originClause}
       GROUP BY q.topic_id`
    )
    .all(req.user!.id) as any[];

  const chStatMap = new Map(chapterStats.map((s) => [s.chapter_id, s]));
  const tpStatMap = new Map(topicStats.map((s) => [s.topic_id, s]));

  const tree = chapters.map((ch) => {
    const cs = chStatMap.get(ch.id) || {
      total_questions: 0,
      verified_questions: 0,
      attempted_questions: 0,
      mastered_questions: 0,
      total_correct: 0,
      total_attempts: 0,
    };
    return {
      ...ch,
      ...cs,
      accuracy: cs.total_attempts > 0 ? Math.round((cs.total_correct / cs.total_attempts) * 100) : 0,
      topics: topics
        .filter((t) => t.chapter_id === ch.id)
        .map((t) => {
          const ts = tpStatMap.get(t.id) || {
            total_questions: 0,
            verified_questions: 0,
            attempted_questions: 0,
            total_correct: 0,
            total_attempts: 0,
          };
          return {
            ...t,
            ...ts,
            accuracy: ts.total_attempts > 0 ? Math.round((ts.total_correct / ts.total_attempts) * 100) : 0,
          };
        }),
    };
  });

  res.json({ chapters: tree });
});

// List / Search / Filter Questions
router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const where: string[] = ['1=1'];
  const params: any[] = [req.user!.id];

  const origin = req.query.origin as string | undefined;
  if (origin && origin !== 'all') {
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
  if (req.query.verified === 'true') {
    where.push('q.is_verified = 1');
  } else if (req.query.verified === 'false' || req.query.needs_verification === 'true') {
    where.push('q.needs_verification = 1');
  }
  if (req.query.saved === 'true') {
    where.push('uqs.is_saved = 1');
  }
  if (req.query.source_file) {
    where.push('q.source_file = ?');
    params.push(String(req.query.source_file));
  }
  if (req.query.search && String(req.query.search).trim()) {
    const qStr = `%${String(req.query.search).trim()}%`;
    where.push('(q.content LIKE ? OR q.options_json LIKE ? OR q.source_number LIKE ? OR q.source_file LIKE ?)');
    params.push(qStr, qStr, qStr, qStr);
  }

  const whereSql = where.join(' AND ');
  const countRow = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM questions q
       LEFT JOIN user_question_stats uqs ON uqs.question_id = q.id AND uqs.user_id = ?
       WHERE ${whereSql}`
    )
    .get(...params) as { total: number };

  const rows = db
    .prepare(
      `SELECT q.*, c.title as chapter_title, t.name as topic_name,
              COALESCE(uqs.is_saved, 0) as is_saved,
              COALESCE(uqs.wrong_count, 0) as wrong_count,
              COALESCE(uqs.attempts_count, 0) as attempts_count,
              COALESCE(uqs.correct_count, 0) as correct_count,
              COALESCE(uqs.is_weak, 0) as is_weak
       FROM questions q
       LEFT JOIN chapters c ON q.chapter_id = c.id
       LEFT JOIN topics t ON q.topic_id = t.id
       LEFT JOIN user_question_stats uqs ON uqs.question_id = q.id AND uqs.user_id = ?
       WHERE ${whereSql}
       ORDER BY q.is_verified DESC, q.id ASC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as any[];

  const summary = db
    .prepare(
      `SELECT
         COUNT(*) as total_all,
         SUM(CASE WHEN origin_type = 'official' THEN 1 ELSE 0 END) as total_official,
         SUM(CASE WHEN origin_type = 'official' AND is_verified = 1 THEN 1 ELSE 0 END) as official_verified,
         SUM(CASE WHEN origin_type = 'official' AND needs_verification = 1 THEN 1 ELSE 0 END) as official_needs_verification,
         SUM(CASE WHEN origin_type = 'sample' THEN 1 ELSE 0 END) as total_sample
       FROM questions`
    )
    .get();

  const sourceFiles = db
    .prepare("SELECT source_file, origin_type, COUNT(*) as count, SUM(is_verified) as verified_count FROM questions GROUP BY source_file, origin_type ORDER BY origin_type ASC, count DESC")
    .all();

  res.json({
    questions: rows.map(formatQuestionRow),
    pagination: {
      page,
      limit,
      total: countRow.total,
      total_pages: Math.max(1, Math.ceil(countRow.total / limit)),
    },
    summary,
    source_files: sourceFiles,
  });
});

// Toggle Save/Bookmark Question
router.post('/:id/save', requireAuth, (req, res) => {
  const questionId = Number(req.params.id);
  const db = getDb();
  const exists = db.prepare('SELECT id FROM questions WHERE id = ?').get(questionId);
  if (!exists) {
    res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    return;
  }

  const row = db
    .prepare('SELECT is_saved FROM user_question_stats WHERE user_id = ? AND question_id = ?')
    .get(req.user!.id, questionId) as { is_saved: number } | undefined;

  const nextSaved = row ? (row.is_saved ? 0 : 1) : 1;
  db.prepare(
    `INSERT INTO user_question_stats (user_id, question_id, is_saved)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET is_saved = excluded.is_saved`
  ).run(req.user!.id, questionId, nextSaved);

  res.json({ is_saved: Boolean(nextSaved) });
});

// Admin: Create Question manually
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const schema = z.object({
    source_number: z.string().optional().default('Tự thêm'),
    source_file: z.string().optional().default('Nhập thủ công bởi Quản trị viên'),
    origin_type: z.enum(['official', 'sample']).optional().default('official'),
    chapter_id: z.number().int().nullable().optional(),
    topic_id: z.number().int().nullable().optional(),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('medium'),
    question_type: z.enum(['single_choice', 'multi_choice', 'short_answer']).optional().default('single_choice'),
    content: z.string().min(5, 'Nội dung câu hỏi quá ngắn.'),
    options: z.array(z.object({ key: z.string().min(1), text: z.string().min(1) })).default([]),
    correct_answer: z.string().nullable().optional(),
    explanation: z.string().optional().default(''),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu câu hỏi không hợp lệ.' });
    return;
  }

  const d = parsed.data;
  const db = getDb();
  const hash = computeQuestionHash(d.content, d.options);
  const dup = db.prepare('SELECT id, source_number FROM questions WHERE content_hash = ?').get(hash) as any;
  if (dup) {
    res.status(409).json({ error: `Câu hỏi này bị trùng lặp với câu hỏi hiện có (ID #${dup.id} - ${dup.source_number}).` });
    return;
  }

  let correctAnswer = d.correct_answer?.trim().toUpperCase() || null;
  if (d.question_type !== 'short_answer' && correctAnswer) {
    const validKeys = new Set(d.options.map((o) => o.key.toUpperCase()));
    const parts = correctAnswer.split(/[,;\s]+/).filter(Boolean);
    if (!parts.every((p) => validKeys.has(p))) {
      res.status(400).json({ error: 'Đáp án đúng phải khớp với một trong các lựa chọn đã nhập.' });
      return;
    }
    correctAnswer = parts.join(',');
  }

  const needsVerification = !correctAnswer ? 1 : 0;
  const isVerified = correctAnswer ? 1 : 0;

  const result = db
    .prepare(
      `INSERT INTO questions (
        source_number, source_file, origin_type, chapter_id, topic_id,
        difficulty, question_type, content, options_json, correct_answer,
        explanation, needs_verification, is_verified, content_hash, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.source_number,
      d.source_file,
      d.origin_type,
      d.chapter_id ?? null,
      d.topic_id ?? null,
      d.difficulty,
      d.question_type,
      d.content.trim(),
      JSON.stringify(d.options),
      correctAnswer,
      d.explanation,
      needsVerification,
      isVerified,
      hash,
      req.user!.id
    );

  const created = db
    .prepare(
      `SELECT q.*, c.title as chapter_title, t.name as topic_name
       FROM questions q LEFT JOIN chapters c ON q.chapter_id = c.id LEFT JOIN topics t ON q.topic_id = t.id
       WHERE q.id = ?`
    )
    .get(Number(result.lastInsertRowid));
  res.status(201).json({ question: formatQuestionRow(created) });
});

// Admin: Edit / Verify Question
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
    return;
  }

  const content = typeof req.body.content === 'string' && req.body.content.trim() ? req.body.content.trim() : existing.content;
  const options = Array.isArray(req.body.options) ? req.body.options : JSON.parse(existing.options_json || '[]');
  const chapterId = req.body.chapter_id !== undefined ? req.body.chapter_id : existing.chapter_id;
  const topicId = req.body.topic_id !== undefined ? req.body.topic_id : existing.topic_id;
  const difficulty = ['easy', 'medium', 'hard'].includes(req.body.difficulty) ? req.body.difficulty : existing.difficulty;
  const explanation = typeof req.body.explanation === 'string' ? req.body.explanation : existing.explanation;
  const originType = ['official', 'sample'].includes(req.body.origin_type) ? req.body.origin_type : existing.origin_type;

  let correctAnswer: string | null =
    req.body.correct_answer !== undefined ? (req.body.correct_answer ? String(req.body.correct_answer).trim() : null) : existing.correct_answer;

  if (existing.question_type !== 'short_answer' && correctAnswer) {
    correctAnswer = correctAnswer.toUpperCase();
    const validKeys = new Set(options.map((o: any) => String(o.key).toUpperCase()));
    const parts = correctAnswer.split(/[,;\s]+/).filter(Boolean);
    if (!parts.every((p) => validKeys.has(p))) {
      res.status(400).json({ error: 'Đáp án đúng không nằm trong danh sách các phương án lựa chọn.' });
      return;
    }
    correctAnswer = parts.join(',');
  }

  const isVerified = correctAnswer ? 1 : 0;
  const needsVerification = correctAnswer ? 0 : 1;
  const hash = computeQuestionHash(content, options);

  db.prepare(
    `UPDATE questions
     SET content = ?, options_json = ?, chapter_id = ?, topic_id = ?, difficulty = ?,
         correct_answer = ?, explanation = ?, origin_type = ?, is_verified = ?, needs_verification = ?,
         content_hash = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    content,
    JSON.stringify(options),
    chapterId,
    topicId,
    difficulty,
    correctAnswer,
    explanation,
    originType,
    isVerified,
    needsVerification,
    hash,
    id
  );

  const updated = db
    .prepare(
      `SELECT q.*, c.title as chapter_title, t.name as topic_name
       FROM questions q LEFT JOIN chapters c ON q.chapter_id = c.id LEFT JOIN topics t ON q.topic_id = t.id
       WHERE q.id = ?`
    )
    .get(id);
  res.json({ question: formatQuestionRow(updated) });
});

// Admin: Delete Question
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const resDel = db.prepare('DELETE FROM questions WHERE id = ?').run(id);
  if (resDel.changes === 0) {
    res.status(404).json({ error: 'Không tìm thấy câu hỏi cần xóa.' });
    return;
  }
  res.json({ message: 'Đã xóa câu hỏi thành công.' });
});

// Admin: Multi-format Question Importer (PDF, DOCX, XLSX, CSV, TXT, JSON)
router.post('/import', requireAuth, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Vui lòng chọn tệp câu hỏi để nhập (PDF, DOCX, XLSX, CSV, TXT, JSON).' });
      return;
    }
    // Fix UTF-8 Vietnamese filename from multipart
    const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    const originType = req.body.origin_type === 'sample' ? 'sample' : 'official';
    const dryRun = req.body.preview === 'true';

    const { fileType, drafts } = await parseUploadedFile(req.file.buffer, originalName);

    if (dryRun) {
      const db = getDb();
      const checkDup = db.prepare('SELECT id FROM questions WHERE content_hash = ? LIMIT 1');
      const previewItems = drafts.slice(0, 50).map((d) => ({
        ...d,
        is_duplicate: Boolean(checkDup.get(computeQuestionHash(d.content, d.options))),
      }));
      res.json({
        preview: true,
        filename: originalName,
        file_type: fileType,
        total_parsed: drafts.length,
        verified_count: drafts.filter((d) => d.is_verified).length,
        needs_verification_count: drafts.filter((d) => d.needs_verification).length,
        items: previewItems,
      });
      return;
    }

    const summary = commitParsedDrafts(drafts, originalName, fileType, originType, req.user!.id);
    res.status(201).json({ summary });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Không thể xử lý tệp tải lên.' });
  }
});

// Admin: Import History
router.get('/imports/history', requireAuth, requireAdmin, (_req, res) => {
  const db = getDb();
  const batches = db
    .prepare(
      `SELECT b.*, u.full_name as uploader_name
       FROM import_batches b LEFT JOIN users u ON b.uploaded_by = u.id
       ORDER BY b.created_at DESC LIMIT 30`
    )
    .all();
  res.json({ batches });
});

// Admin: Create/Edit Topic Classification
router.post('/topics', requireAuth, requireAdmin, (req, res) => {
  const schema = z.object({
    chapter_id: z.number().int(),
    name: z.string().min(2).max(120),
    description: z.string().optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Thông tin chủ đề không hợp lệ.' });
    return;
  }
  const db = getDb();
  const result = db
    .prepare('INSERT INTO topics (chapter_id, name, description) VALUES (?, ?, ?)')
    .run(parsed.data.chapter_id, parsed.data.name.trim(), parsed.data.description);
  res.status(201).json({ id: Number(result.lastInsertRowid), ...parsed.data });
});

export default router;
