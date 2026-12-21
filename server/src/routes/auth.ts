import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import { requireAuth, requireAdmin, signToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự.'),
  full_name: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự.').max(100),
});

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

const AVATAR_COLORS = ['#4f46e5', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#0284c7', '#059669'];

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu đăng ký không hợp lệ.' });
    return;
  }
  const { email, password, full_name } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'Email này đã được đăng ký tài khoản.' });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const result = db
    .prepare(
      `INSERT INTO users (email, password_hash, full_name, role, avatar_color)
       VALUES (?, ?, ?, 'student', ?)`
    )
    .run(normalizedEmail, hash, full_name.trim(), color);

  const userId = Number(result.lastInsertRowid);
  const user = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_color, theme, daily_goal, xp, current_streak, longest_streak, total_study_seconds
       FROM users WHERE id = ?`
    )
    .get(userId) as any;

  const token = signToken(user.id, user.role);
  res.cookie('pm_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Vui lòng nhập email và mật khẩu.' });
    return;
  }
  const { email, password } = parsed.data;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, password_hash, full_name, role, avatar_color, theme, daily_goal, xp, current_streak, longest_streak, total_study_seconds
       FROM users WHERE email = ?`
    )
    .get(email.trim().toLowerCase()) as any;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
    return;
  }

  const { password_hash: _, ...user } = row;
  const token = signToken(user.id, user.role);
  res.cookie('pm_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ token, user });
});

router.post('/logout', (_req, res) => {
  res.clearCookie('pm_token');
  res.json({ message: 'Đã đăng xuất thành công.' });
});

router.get('/me', requireAuth, (req, res) => {
  const db = getDb();
  const badges = db
    .prepare('SELECT badge_code, title, description, icon, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC')
    .all(req.user!.id);
  res.json({ user: req.user, badges });
});

router.patch('/profile', requireAuth, (req, res) => {
  const schema = z.object({
    full_name: z.string().min(2).max(100).optional(),
    theme: z.enum(['light', 'dark']).optional(),
    daily_goal: z.number().int().min(5).max(200).optional(),
    avatar_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dữ liệu cập nhật hồ sơ không hợp lệ.' });
    return;
  }
  const db = getDb();
  const d = parsed.data;
  db.prepare(
    `UPDATE users
     SET full_name = COALESCE(?, full_name),
         theme = COALESCE(?, theme),
         daily_goal = COALESCE(?, daily_goal),
         avatar_color = COALESCE(?, avatar_color),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(d.full_name ?? null, d.theme ?? null, d.daily_goal ?? null, d.avatar_color ?? null, req.user!.id);

  const updated = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_color, theme, daily_goal, xp, current_streak, longest_streak, total_study_seconds
       FROM users WHERE id = ?`
    )
    .get(req.user!.id);
  res.json({ user: updated });
});

router.post('/change-password', requireAuth, (req, res) => {
  const schema = z.object({
    current_password: z.string().min(1),
    new_password: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ.' });
    return;
  }
  const db = getDb();
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as { password_hash: string };
  if (!bcrypt.compareSync(parsed.data.current_password, row.password_hash)) {
    res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
    return;
  }
  const newHash = bcrypt.hashSync(parsed.data.new_password, 10);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(newHash, req.user!.id);
  res.json({ message: 'Đã đổi mật khẩu thành công.' });
});

// Admin: Manage Users
router.get('/users', requireAuth, requireAdmin, (_req, res) => {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_color, xp, current_streak, total_study_seconds, created_at
       FROM users ORDER BY id ASC`
    )
    .all();
  res.json({ users });
});

router.patch('/users/:id/role', requireAuth, requireAdmin, (req, res) => {
  const targetId = Number(req.params.id);
  const role = req.body?.role;
  if (!['student', 'admin'].includes(role)) {
    res.status(400).json({ error: 'Vai trò không hợp lệ.' });
    return;
  }
  if (targetId === req.user!.id && role !== 'admin') {
    res.status(400).json({ error: 'Không thể tự hạ quyền quản trị của chính bạn.' });
    return;
  }
  const db = getDb();
  db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(role, targetId);
  res.json({ message: 'Đã cập nhật vai trò người dùng.' });
});

export default router;
