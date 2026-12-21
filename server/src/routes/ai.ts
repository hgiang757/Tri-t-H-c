import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';
import { askPhilosophyTutor, isGeminiConfigured } from '../services/aiTutor.js';

const router = Router();

router.get('/status', requireAuth, (_req, res) => {
  const configured = isGeminiConfigured();
  res.json({
    gemini_configured: configured,
    model: configured ? process.env.GEMINI_MODEL || 'gemini-2.5-flash' : null,
    mode: configured ? 'gemini' : 'local_knowledge',
    message: configured
      ? 'Đã kết nối Gemini AI — kết hợp tra cứu trực tiếp Ngân hàng câu hỏi chính thức.'
      : 'Chưa cấu hình GEMINI_API_KEY. Hệ thống đang sử dụng Trợ lý Tra cứu Nội bộ (dựa trên Ngân hàng câu hỏi chính thức của bạn) — toàn bộ chức năng học tập vẫn hoạt động bình thường.',
  });
});

router.get('/conversations', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, title, created_at, updated_at
       FROM ai_conversations WHERE user_id = ?
       ORDER BY updated_at DESC LIMIT 20`
    )
    .all(req.user!.id);
  res.json({ conversations: rows });
});

router.get('/conversations/:id/messages', requireAuth, (req, res) => {
  const convId = Number(req.params.id);
  const db = getDb();
  const conv = db
    .prepare('SELECT * FROM ai_conversations WHERE id = ? AND user_id = ?')
    .get(convId, req.user!.id);
  if (!conv) {
    res.status(404).json({ error: 'Không tìm thấy cuộc trò chuyện.' });
    return;
  }
  const messages = db
    .prepare('SELECT * FROM ai_messages WHERE conversation_id = ? ORDER BY id ASC')
    .all(convId) as any[];

  res.json({
    conversation: conv,
    messages: messages.map((m) => ({
      ...m,
      sources: JSON.parse(m.sources_json || '[]'),
      is_ai_generated_questions: Boolean(m.is_ai_generated_questions),
    })),
  });
});

router.post('/chat', requireAuth, async (req, res) => {
  const schema = z.object({
    conversation_id: z.number().int().nullable().optional(),
    message: z.string().min(1, 'Vui lòng nhập câu hỏi hoặc nội dung cần giải thích.').max(3000),
    action_type: z
      .enum(['chat', 'explain_question', 'compare', 'summarize', 'generate_practice', 'mnemonic'])
      .optional()
      .default('chat'),
    question_id: z.number().int().nullable().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Yêu cầu không hợp lệ.' });
    return;
  }

  const db = getDb();
  const { message, action_type, question_id } = parsed.data;
  let convId = parsed.data.conversation_id ?? null;

  if (convId) {
    const owned = db
      .prepare('SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?')
      .get(convId, req.user!.id);
    if (!owned) convId = null;
  }

  if (!convId) {
    const title = message.trim().slice(0, 65) + (message.length > 65 ? '...' : '');
    const created = db
      .prepare('INSERT INTO ai_conversations (user_id, title) VALUES (?, ?)')
      .run(req.user!.id, title);
    convId = Number(created.lastInsertRowid);
  }

  const history = db
    .prepare('SELECT role, content FROM ai_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 6')
    .all(convId)
    .reverse() as Array<{ role: 'user' | 'assistant'; content: string }>;

  db.prepare("INSERT INTO ai_messages (conversation_id, role, content) VALUES (?, 'user', ?)").run(convId, message.trim());

  const aiResult = await askPhilosophyTutor({
    message: message.trim(),
    actionType: action_type,
    questionId: question_id ?? undefined,
    history,
  });

  const msgRes = db
    .prepare(
      `INSERT INTO ai_messages (conversation_id, role, content, sources_json, is_ai_generated_questions, provider)
       VALUES (?, 'assistant', ?, ?, ?, ?)`
    )
    .run(
      convId,
      aiResult.reply,
      JSON.stringify(aiResult.sources),
      aiResult.is_ai_generated_questions ? 1 : 0,
      aiResult.provider
    );

  db.prepare("UPDATE ai_conversations SET updated_at = datetime('now') WHERE id = ?").run(convId);

  res.json({
    conversation_id: convId,
    message: {
      id: Number(msgRes.lastInsertRowid),
      role: 'assistant',
      content: aiResult.reply,
      sources: aiResult.sources,
      is_ai_generated_questions: aiResult.is_ai_generated_questions,
      provider: aiResult.provider,
      disclaimer: aiResult.disclaimer,
      created_at: new Date().toISOString(),
    },
  });
});

export default router;
