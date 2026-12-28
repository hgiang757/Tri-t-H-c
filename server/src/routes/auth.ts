import { Router, type Request } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import { requireAuth, requireAdmin, signToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự.'),
  full_name: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự.').max(100),
  remember_account: z.boolean().optional().default(true),
});

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
  remember_account: z.boolean().optional().default(true),
});

const quickLoginSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
  remember_token: z.string().min(16, 'Mã ghi nhớ thiết bị không hợp lệ.'),
});

const AVATAR_COLORS = ['#4f46e5', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#0284c7', '#059669'];

const USER_PUBLIC_COLUMNS = `id, email, full_name, role, avatar_color, theme, daily_goal, xp, current_streak, longest_streak, total_study_seconds, login_count, last_login_at`;

function hashDeviceToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function extractClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : req.ip || '';
  return raw.replace(/^::ffff:/, '').trim().slice(0, 64);
}

function parseDeviceLabel(ua: string): string {
  if (!ua) return 'Trình duyệt web';
  let os = 'Thiết bị khác';
  if (/windows/i.test(ua)) os = 'Windows';
  else if (/iphone/i.test(ua)) os = 'iPhone';
  else if (/ipad/i.test(ua)) os = 'iPad';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'Trình duyệt';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\//i.test(ua)) browser = 'Opera';
  else if (/firefox/i.test(ua)) browser = 'Firefox';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua)) browser = 'Safari';
  else if (/supertest|node/i.test(ua)) browser = 'API Client';

  return `${browser} trên ${os}`;
}

function recordLoginEvent(
  req: Request,
  user: { id: number; email: string; full_name: string; role: string },
  method: 'password' | 'register' | 'quick_login',
  issueRememberToken: boolean
): string | null {
  const db = getDb();
  const ua = String(req.headers['user-agent'] || '').slice(0, 250);
  const ip = extractClientIp(req);
  const deviceLabel = parseDeviceLabel(ua);

  db.prepare(
    `UPDATE users
     SET login_count = COALESCE(login_count, 0) + 1,
         last_login_at = datetime('now'),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(user.id);

  db.prepare(
    `INSERT INTO login_history (user_id, email, full_name, role, login_method, device_label, user_agent, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(user.id, user.email, user.full_name, user.role, method, deviceLabel, ua, ip);

  if (!issueRememberToken) return null;

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashDeviceToken(rawToken);
  db.prepare(
    `INSERT INTO remembered_devices (user_id, token_hash, device_label, expires_at)
     VALUES (?, ?, ?, datetime('now', '+90 days'))`
  ).run(user.id, tokenHash, deviceLabel);

  // Keep at most 12 remembered device tokens per user
  db.prepare(
    `DELETE FROM remembered_devices
     WHERE user_id = ? AND id NOT IN (
       SELECT id FROM remembered_devices WHERE user_id = ? ORDER BY last_used_at DESC LIMIT 12
     )`
  ).run(user.id, user.id);

  return rawToken;
}

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu đăng ký không hợp lệ.' });
    return;
  }
  const { email, password, full_name, remember_account } = parsed.data;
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
  const initialUser = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(userId) as any;

  const rememberToken = recordLoginEvent(req, initialUser, 'register', remember_account);
  const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(userId) as any;

  const token = signToken(user.id, user.role);
  res.cookie('pm_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.status(201).json({ token, user, remember_token: rememberToken });
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Vui lòng nhập email và mật khẩu.' });
    return;
  }
  const { email, password, remember_account } = parsed.data;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT ${USER_PUBLIC_COLUMNS}, password_hash
       FROM users WHERE email = ?`
    )
    .get(email.trim().toLowerCase()) as any;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
    return;
  }

  const rememberToken = recordLoginEvent(req, row, 'password', remember_account);
  const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(row.id) as any;

  const token = signToken(user.id, user.role);
  res.cookie('pm_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ token, user, remember_token: rememberToken });
});

// 1-click quick login for a previously logged-in account on a remembered browser
router.post('/quick-login', (req, res) => {
  const parsed = quickLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Thông tin đăng nhập nhanh không hợp lệ.' });
    return;
  }

  const db = getDb();
  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const tokenHash = hashDeviceToken(parsed.data.remember_token);

  const match = db
    .prepare(
      `SELECT rd.id as device_id, u.id as id, u.email, u.full_name, u.role
       FROM remembered_devices rd
       JOIN users u ON u.id = rd.user_id
       WHERE u.email = ? AND rd.token_hash = ? AND datetime(rd.expires_at) > datetime('now')`
    )
    .get(normalizedEmail, tokenHash) as any;

  if (!match) {
    res.status(401).json({ error: 'Phiên ghi nhớ đã hết hạn hoặc bị thu hồi. Vui lòng nhập mật khẩu để đăng nhập lại.' });
    return;
  }

  db.prepare("UPDATE remembered_devices SET last_used_at = datetime('now') WHERE id = ?").run(match.device_id);
  recordLoginEvent(req, match, 'quick_login', false);

  const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(match.id) as any;
  const token = signToken(user.id, user.role);
  res.cookie('pm_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ token, user });
});

// Forget a remembered device token cleanly
router.post('/forget-device', (req, res) => {
  const rememberToken = typeof req.body?.remember_token === 'string' ? req.body.remember_token.trim() : '';
  if (rememberToken) {
    const db = getDb();
    db.prepare('DELETE FROM remembered_devices WHERE token_hash = ?').run(hashDeviceToken(rememberToken));
  }
  res.json({ message: 'Đã xóa ghi nhớ thiết bị.' });
});

// Login Memory & Audit History (personal for Students, full site-wide memory for Admins)
router.get('/login-history', requireAuth, (req, res) => {
  const db = getDb();
  const myHistory = db
    .prepare(
      `SELECT id, login_method, device_label, ip_address, logged_in_at
       FROM login_history
       WHERE user_id = ?
       ORDER BY logged_in_at DESC, id DESC
       LIMIT 20`
    )
    .all(req.user!.id);

  const savedDevicesCount = (
    db
      .prepare(
        `SELECT COUNT(*) as cnt FROM remembered_devices
         WHERE user_id = ? AND datetime(expires_at) > datetime('now')`
      )
      .get(req.user!.id) as { cnt: number }
  ).cnt;

  if (req.user!.role !== 'admin') {
    res.json({ my_history: myHistory, saved_devices_count: savedDevicesCount });
    return;
  }

  const accountMemory = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.role, u.avatar_color, u.xp, u.current_streak,
              u.login_count, u.last_login_at, u.created_at,
              (SELECT lh.device_label FROM login_history lh WHERE lh.user_id = u.id ORDER BY lh.logged_in_at DESC, lh.id DESC LIMIT 1) as last_device
       FROM users u
       ORDER BY COALESCE(u.last_login_at, u.created_at) DESC`
    )
    .all();

  const systemLogins = db
    .prepare(
      `SELECT lh.id, lh.user_id, lh.email, lh.full_name, lh.role, lh.login_method, lh.device_label, lh.ip_address, lh.logged_in_at
       FROM login_history lh
       ORDER BY lh.logged_in_at DESC, lh.id DESC
       LIMIT 50`
    )
    .all();

  res.json({
    my_history: myHistory,
    saved_devices_count: savedDevicesCount,
    account_memory: accountMemory,
    system_logins: systemLogins,
  });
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

  const updated = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(req.user!.id);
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
      `SELECT id, email, full_name, role, avatar_color, xp, current_streak, total_study_seconds, login_count, last_login_at, created_at
       FROM users ORDER BY COALESCE(last_login_at, created_at) DESC, id ASC`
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
