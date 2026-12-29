import { Router, type Request } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { getDb } from '../db/db.js';
import {
  extractClientIp,
  extractDeviceId,
  extractToken,
  getJwtSecret,
  logSecurityEvent,
  parseDeviceLabel,
  requireAdmin,
  requireAuth,
  signToken,
} from '../middleware/auth.js';
import {
  ensureAccountLoadedFromVaultOrCloud,
  exportEncryptedVaultBackup,
  flushCloudVaultPush,
  getVaultStatus,
  importEncryptedVaultBackup,
  isCloudSyncConfigured,
  pullCloudVaultAndMerge,
  pushCloudVaultSnapshot,
  removeUserFromVault,
  syncAllAccountsWithVault,
  syncUserToVault,
} from '../services/accountVault.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email('Email không hợp lệ.'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự.'),
  full_name: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự.').max(100),
  remember_account: z.boolean().optional().default(true),
});

const loginSchema = z.object({
  email: z.string().trim().min(2, 'Vui lòng nhập email hoặc tên đăng nhập.').max(120),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
  remember_account: z.boolean().optional().default(true),
  force_takeover: z.boolean().optional().default(false),
});

const quickLoginSchema = z.object({
  email: z.string().trim().min(2, 'Tên tài khoản ghi nhớ không hợp lệ.').max(120),
  remember_token: z.string().min(16, 'Mã ghi nhớ thiết bị không hợp lệ.'),
  force_takeover: z.boolean().optional().default(false),
});

const AVATAR_COLORS = ['#4f46e5', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#0284c7', '#059669'];
const ACTIVE_SESSION_WINDOW_MS = 15 * 60 * 1000;

const USER_PUBLIC_COLUMNS = `id, email, full_name, role, avatar_color, theme, daily_goal, xp, current_streak, longest_streak, total_study_seconds, login_count, last_login_at, session_version, active_device_id, active_device_label, session_locked_at, session_last_seen_at, strict_device_lock`;

function hashDeviceToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseSqliteTimeMs(ts: string | null | undefined): number {
  if (!ts) return 0;
  const iso = ts.includes('T') ? ts : `${ts.replace(' ', 'T')}Z`;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

interface ConflictCheckRow {
  id: number;
  email: string;
  active_session_id?: string | null;
  session_version?: number | null;
  active_device_id?: string | null;
  active_device_label?: string | null;
  session_last_seen_at?: string | null;
  strict_device_lock?: number | null;
}

function detectActiveDeviceConflict(
  row: ConflictCheckRow,
  reqDeviceId: string,
  forceTakeover: boolean
): { device_label: string; last_seen_at: string | null; in_exam: boolean } | null {
  const strictLock = (row.strict_device_lock ?? 1) !== 0;
  if (!strictLock || forceTakeover) return null;
  if (!row.active_session_id || !row.active_device_id) return null;
  if (row.active_device_id === 'api-anonymous') return null;
  if (row.active_device_id === reqDeviceId) return null;

  const db = getDb();
  const activeExam = db
    .prepare(
      `SELECT id FROM exam_sessions
       WHERE user_id = ? AND status = 'in_progress' AND datetime(started_at) > datetime('now', '-3 hours')
       LIMIT 1`
    )
    .get(row.id) as { id: number } | undefined;

  const lastSeenMs = parseSqliteTimeMs(row.session_last_seen_at);
  const recentlyActive = lastSeenMs > 0 && Date.now() - lastSeenMs < ACTIVE_SESSION_WINDOW_MS;

  if (!recentlyActive && !activeExam) {
    return null;
  }

  return {
    device_label: row.active_device_label || 'Thiết bị khác',
    last_seen_at: row.session_last_seen_at || null,
    in_exam: Boolean(activeExam),
  };
}

function issueDeviceSession(
  req: Request,
  user: ConflictCheckRow,
  forceTakeover: boolean
): { sid: string; ver: number; did: string; label: string; tookOver: boolean } {
  const db = getDb();
  const reqDeviceId = extractDeviceId(req);
  const deviceLabel = parseDeviceLabel(String(req.headers['user-agent'] || '').slice(0, 250));

  // Keep existing stateless API token chain compatible when anonymous callers don't pass X-Device-Id
  if (
    !forceTakeover &&
    reqDeviceId === 'api-anonymous' &&
    user.active_session_id &&
    user.active_device_id === 'api-anonymous'
  ) {
    const ver = user.session_version ?? 1;
    db.prepare(
      `UPDATE users SET session_last_seen_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
    ).run(user.id);
    return { sid: user.active_session_id, ver, did: reqDeviceId, label: deviceLabel, tookOver: false };
  }

  const prevVer = user.session_version ?? 1;
  const tookOver = Boolean(
    user.active_session_id &&
      ((user.active_device_id && user.active_device_id !== reqDeviceId) || forceTakeover)
  );
  const nextVer = tookOver ? prevVer + 1 : prevVer;
  const nextSid = crypto.randomUUID();

  db.prepare(
    `UPDATE users
     SET active_session_id = ?,
         session_version = ?,
         active_device_id = ?,
         active_device_label = ?,
         session_locked_at = COALESCE(session_locked_at, datetime('now')),
         session_last_seen_at = datetime('now'),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextSid, nextVer, reqDeviceId, deviceLabel, user.id);

  if (tookOver) {
    db.prepare("UPDATE users SET session_locked_at = datetime('now') WHERE id = ?").run(user.id);
    logSecurityEvent(
      req,
      user,
      'SESSION_TAKEOVER',
      `Chiếm quyền phiên từ thiết bị "${user.active_device_label || user.active_device_id || 'cũ'}" sang "${deviceLabel}" (v${nextVer})`
    );
  } else {
    logSecurityEvent(req, user, 'DEVICE_SESSION_STARTED', `Bắt đầu phiên trên ${deviceLabel}`);
  }

  return { sid: nextSid, ver: nextVer, did: reqDeviceId, label: deviceLabel, tookOver };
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

router.get('/vault-status', (_req, res) => {
  const status = getVaultStatus();
  res.json({
    vault_active: status.vault_active,
    vault_revision: status.vault_revision,
    total_accounts: status.total_accounts,
    hmac_valid: status.hmac_valid,
    cloud_sync_enabled: status.cloud_sync_enabled,
    cloud_provider: status.cloud_provider,
    is_ephemeral_render: status.is_ephemeral_render,
    updated_at: status.updated_at,
    single_device_lock_default: true,
  });
});

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu đăng ký không hợp lệ.' });
      return;
    }
    const { email, password, full_name, remember_account } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();

    // Hydrate from central Master Vault / remote Cloud Sync before duplicate check
    await ensureAccountLoadedFromVaultOrCloud(normalizedEmail);

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'Email này đã được đăng ký tài khoản trên máy chủ chính.' });
      return;
    }

    const hash = bcrypt.hashSync(password, 10);
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const reqDeviceId = extractDeviceId(req);
    const deviceLabel = parseDeviceLabel(String(req.headers['user-agent'] || '').slice(0, 250));
    const initialSid = crypto.randomUUID();

    const result = db
      .prepare(
        `INSERT INTO users (
           email, password_hash, full_name, role, avatar_color,
           active_session_id, session_version, active_device_id, active_device_label,
           session_locked_at, session_last_seen_at, strict_device_lock
         )
         VALUES (?, ?, ?, 'student', ?, ?, 1, ?, ?, datetime('now'), datetime('now'), 1)`
      )
      .run(normalizedEmail, hash, full_name.trim(), color, initialSid, reqDeviceId, deviceLabel);

    const userId = Number(result.lastInsertRowid);
    const initialUser = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(userId) as any;

    const rememberToken = recordLoginEvent(req, initialUser, 'register', remember_account);
    logSecurityEvent(req, initialUser, 'DEVICE_SESSION_STARTED', `Tạo tài khoản mới và lưu vào Master Vault (${deviceLabel})`);

    syncUserToVault(userId);
    await flushCloudVaultPush().catch(() => false);
    const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(userId) as any;

    const token = signToken(user.id, user.role, { sid: initialSid, ver: 1, did: reqDeviceId });
    res.cookie('pm_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.status(201).json({ token, user, remember_token: rememberToken });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Vui lòng nhập email và mật khẩu.' });
      return;
    }
    const { email, password, remember_account, force_takeover } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();

    // Recover account automatically from central Master Vault / Cloud Backup if absent in local SQLite
    await ensureAccountLoadedFromVaultOrCloud(normalizedEmail);

    const db = getDb();
    const row = db
      .prepare(
        `SELECT ${USER_PUBLIC_COLUMNS}, password_hash, active_session_id
         FROM users WHERE email = ?`
      )
      .get(normalizedEmail) as any;

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
      return;
    }

    const reqDeviceId = extractDeviceId(req);
    const conflict = detectActiveDeviceConflict(row, reqDeviceId, force_takeover);
    if (conflict) {
      logSecurityEvent(
        req,
        row,
        'LOGIN_BLOCKED_ACTIVE_DEVICE',
        `Từ chối đăng nhập từ ${reqDeviceId} vì ${conflict.device_label} đang hoạt động`
      );
      res.status(409).json({
        code: 'DEVICE_IN_USE',
        error: `Tài khoản đang hoạt động trên thiết bị "${conflict.device_label}"${
          conflict.in_exam ? ' (đang làm bài thi)' : ''
        }. Để chống đa thiết bị can thiệp, hãy xác nhận ngắt phiên thiết bị cũ nếu chính bạn muốn chuyển sang máy này.`,
        active_device: conflict,
      });
      return;
    }

    const rememberToken = recordLoginEvent(req, row, 'password', remember_account);
    const session = issueDeviceSession(req, row, force_takeover);
    syncUserToVault(row.id);

    const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(row.id) as any;
    const token = signToken(user.id, user.role, { sid: session.sid, ver: session.ver, did: session.did });
    res.cookie('pm_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ token, user, remember_token: rememberToken, session_took_over: session.tookOver });
  } catch (err) {
    next(err);
  }
});

// 1-click quick login for a previously logged-in account on a remembered browser
router.post('/quick-login', async (req, res, next) => {
  try {
    const parsed = quickLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Thông tin đăng nhập nhanh không hợp lệ.' });
      return;
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    await ensureAccountLoadedFromVaultOrCloud(normalizedEmail);

    const db = getDb();
    const tokenHash = hashDeviceToken(parsed.data.remember_token);

    const match = db
      .prepare(
        `SELECT rd.id as device_id, u.id as id, u.email, u.full_name, u.role,
                u.active_session_id, u.session_version, u.active_device_id,
                u.active_device_label, u.session_last_seen_at, u.strict_device_lock
         FROM remembered_devices rd
         JOIN users u ON u.id = rd.user_id
         WHERE u.email = ? AND rd.token_hash = ? AND datetime(rd.expires_at) > datetime('now')`
      )
      .get(normalizedEmail, tokenHash) as any;

    if (!match) {
      res.status(401).json({ error: 'Phiên ghi nhớ đã hết hạn hoặc bị thu hồi. Vui lòng nhập mật khẩu để đăng nhập lại.' });
      return;
    }

    const reqDeviceId = extractDeviceId(req);
    const conflict = detectActiveDeviceConflict(match, reqDeviceId, parsed.data.force_takeover);
    if (conflict) {
      logSecurityEvent(
        req,
        match,
        'LOGIN_BLOCKED_ACTIVE_DEVICE',
        `Từ chối quick-login từ ${reqDeviceId} vì ${conflict.device_label} đang hoạt động`
      );
      res.status(409).json({
        code: 'DEVICE_IN_USE',
        error: `Tài khoản đang hoạt động trên thiết bị "${conflict.device_label}". Xác nhận ngắt phiên thiết bị cũ để tiếp tục trên máy này.`,
        active_device: conflict,
      });
      return;
    }

    db.prepare("UPDATE remembered_devices SET last_used_at = datetime('now') WHERE id = ?").run(match.device_id);
    recordLoginEvent(req, match, 'quick_login', false);
    const session = issueDeviceSession(req, match, parsed.data.force_takeover);
    syncUserToVault(match.id);

    const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(match.id) as any;
    const token = signToken(user.id, user.role, { sid: session.sid, ver: session.ver, did: session.did });
    res.cookie('pm_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ token, user, session_took_over: session.tookOver });
  } catch (err) {
    next(err);
  }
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

  const securityEvents = db
    .prepare(
      `SELECT id, event_type, device_id, device_label, ip_address, details, created_at
       FROM security_events
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 20`
    )
    .all(req.user!.id);

  const activeSession = {
    device_label: req.user!.active_device_label || null,
    locked_at: req.user!.session_locked_at || null,
    last_seen_at: req.user!.session_last_seen_at || null,
    strict_device_lock: (req.user!.strict_device_lock ?? 1) !== 0,
    session_version: req.user!.session_version ?? 1,
  };

  if (req.user!.role !== 'admin') {
    res.json({
      my_history: myHistory,
      saved_devices_count: savedDevicesCount,
      security_events: securityEvents,
      active_session: activeSession,
    });
    return;
  }

  const accountMemory = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.role, u.avatar_color, u.xp, u.current_streak,
              u.login_count, u.last_login_at, u.created_at, u.active_device_label,
              u.session_locked_at, u.session_last_seen_at, u.strict_device_lock, u.session_version,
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

  const systemSecurityEvents = db
    .prepare(
      `SELECT id, user_id, email, event_type, device_id, device_label, ip_address, details, created_at
       FROM security_events
       ORDER BY created_at DESC, id DESC
       LIMIT 50`
    )
    .all();

  res.json({
    my_history: myHistory,
    saved_devices_count: savedDevicesCount,
    security_events: securityEvents,
    active_session: activeSession,
    account_memory: accountMemory,
    system_logins: systemLogins,
    system_security_events: systemSecurityEvents,
  });
});

router.post('/logout', (req, res) => {
  const token = extractToken(req);
  if (token) {
    try {
      const payload = jwt.verify(token, getJwtSecret()) as unknown as {
        sub: number;
        sid?: string;
        did?: string;
      };
      const userId = Number(payload.sub);
      const db = getDb();
      const row = db
        .prepare('SELECT id, email, active_session_id, active_device_id FROM users WHERE id = ?')
        .get(userId) as { id: number; email: string; active_session_id?: string | null; active_device_id?: string | null } | undefined;

      if (row) {
        const reqDeviceId = extractDeviceId(req);
        const ownsSession =
          !row.active_session_id ||
          (payload.sid && row.active_session_id === payload.sid) ||
          (row.active_device_id && row.active_device_id === reqDeviceId);

        if (ownsSession) {
          db.prepare(
            `UPDATE users
             SET active_session_id = NULL,
                 active_device_id = NULL,
                 active_device_label = NULL,
                 session_locked_at = NULL,
                 session_version = COALESCE(session_version, 1) + 1,
                 updated_at = datetime('now')
             WHERE id = ?`
          ).run(userId);
          logSecurityEvent(req, row, 'LOGOUT_RELEASE_DEVICE', 'Đăng xuất và giải phóng khóa thiết bị');
          syncUserToVault(userId);
        }
      }
    } catch {
      // ignore invalid/expired token on logout
    }
  }
  res.clearCookie('pm_token');
  res.json({ message: 'Đã đăng xuất và giải phóng phiên thiết bị thành công.' });
});

router.get('/session-heartbeat', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare("UPDATE users SET session_last_seen_at = datetime('now') WHERE id = ?").run(req.user!.id);
  res.json({
    ok: true,
    session_version: req.user!.session_version ?? 1,
    active_device_label: req.user!.active_device_label || null,
    strict_device_lock: (req.user!.strict_device_lock ?? 1) !== 0,
    session_last_seen_at: new Date().toISOString(),
  });
});

router.post('/revoke-other-sessions', requireAuth, (req, res) => {
  const db = getDb();
  const reqDeviceId = extractDeviceId(req);
  const deviceLabel = parseDeviceLabel(String(req.headers['user-agent'] || '').slice(0, 250));
  const nextVer = (req.user!.session_version ?? 1) + 1;
  const nextSid = crypto.randomUUID();

  db.prepare(
    `UPDATE users
     SET active_session_id = ?,
         session_version = ?,
         active_device_id = ?,
         active_device_label = ?,
         session_locked_at = datetime('now'),
         session_last_seen_at = datetime('now'),
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextSid, nextVer, reqDeviceId, deviceLabel, req.user!.id);

  logSecurityEvent(
    req,
    req.user!,
    'REVOKE_OTHER_DEVICES',
    `Khóa khẩn cấp mọi thiết bị khác, chỉ giữ lại ${deviceLabel} (v${nextVer})`
  );
  syncUserToVault(req.user!.id);

  const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(req.user!.id) as any;
  const newToken = signToken(user.id, user.role, { sid: nextSid, ver: nextVer, did: reqDeviceId });
  res.cookie('pm_token', newToken, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    message: 'Đã khóa và đăng xuất toàn bộ thiết bị khác khỏi tài khoản của bạn.',
    token: newToken,
    user,
  });
});

router.patch('/device-lock', requireAuth, (req, res) => {
  const strict = Boolean(req.body?.strict_device_lock);
  const db = getDb();
  db.prepare("UPDATE users SET strict_device_lock = ?, updated_at = datetime('now') WHERE id = ?").run(
    strict ? 1 : 0,
    req.user!.id
  );
  logSecurityEvent(
    req,
    req.user!,
    'DEVICE_LOCK_TOGGLED',
    strict ? 'Bật khóa đơn thiết bị (chống đa thiết bị can thiệp)' : 'Tạm tắt khóa đơn thiết bị'
  );
  syncUserToVault(req.user!.id);
  const user = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(req.user!.id);
  res.json({ user, message: strict ? 'Đã bật chế độ chống đa thiết bị can thiệp.' : 'Đã tắt khóa đơn thiết bị.' });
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

  syncUserToVault(req.user!.id);
  const updated = db.prepare(`SELECT ${USER_PUBLIC_COLUMNS} FROM users WHERE id = ?`).get(req.user!.id);
  res.json({ user: updated });
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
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
    syncUserToVault(req.user!.id);
    await flushCloudVaultPush().catch(() => false);
    res.json({ message: 'Đã đổi mật khẩu và đồng bộ vào bộ nhớ máy chủ chính thành công.' });
  } catch (err) {
    next(err);
  }
});

// Admin: Manage Users & Master Cloud Vault
router.get('/users', requireAuth, requireAdmin, (_req, res) => {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_color, daily_goal, xp, current_streak, longest_streak,
              total_study_seconds, login_count, last_login_at, active_device_label, session_locked_at,
              session_last_seen_at, strict_device_lock, session_version, created_at, updated_at
       FROM users ORDER BY COALESCE(last_login_at, created_at) DESC, id ASC`
    )
    .all();
  res.json({ users });
});

router.post('/users', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().trim().min(3, 'Tên đăng nhập / Email phải có ít nhất 3 ký tự.').max(120),
      full_name: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự.').max(100),
      password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự.'),
      role: z.enum(['student', 'admin']).optional().default('student'),
      daily_goal: z.number().int().min(5).max(200).optional().default(20),
      strict_device_lock: z.boolean().optional().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu tạo tài khoản không hợp lệ.' });
      return;
    }

    const identifier = parsed.data.email.trim().toLowerCase();
    if (/\s/.test(identifier)) {
      res.status(400).json({ error: 'Tên đăng nhập hoặc email không được chứa khoảng trắng.' });
      return;
    }

    await ensureAccountLoadedFromVaultOrCloud(identifier);
    const db = getDb();
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(identifier);
    if (exists) {
      res.status(409).json({ error: 'Tài khoản hoặc email này đã tồn tại trên hệ thống.' });
      return;
    }

    const hash = bcrypt.hashSync(parsed.data.password, 10);
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const result = db
      .prepare(
        `INSERT INTO users (email, password_hash, full_name, role, avatar_color, daily_goal, strict_device_lock)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        identifier,
        hash,
        parsed.data.full_name.trim(),
        parsed.data.role,
        color,
        parsed.data.daily_goal,
        parsed.data.strict_device_lock ? 1 : 0
      );

    const newUserId = Number(result.lastInsertRowid);
    logSecurityEvent(
      req,
      req.user!,
      'ADMIN_CREATE_USER',
      `Quản lý ${req.user!.email} tạo tài khoản ${identifier} (${parsed.data.role})`
    );
    syncUserToVault(newUserId);
    await flushCloudVaultPush().catch(() => false);

    const created = db
      .prepare(
        `SELECT id, email, full_name, role, avatar_color, daily_goal, xp, current_streak, longest_streak,
                total_study_seconds, login_count, last_login_at, active_device_label, session_locked_at,
                session_last_seen_at, strict_device_lock, session_version, created_at, updated_at
         FROM users WHERE id = ?`
      )
      .get(newUserId);

    res.status(201).json({
      user: created,
      message: `Đã tạo tài khoản "${identifier}" và lưu vào Bộ nhớ Máy chủ Chính.`,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const schema = z.object({
      full_name: z.string().trim().min(2).max(100).optional(),
      role: z.enum(['student', 'admin']).optional(),
      daily_goal: z.number().int().min(5).max(200).optional(),
      strict_device_lock: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu cập nhật không hợp lệ.' });
      return;
    }

    const db = getDb();
    const target = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(targetId) as
      | { id: number; email: string; role: string }
      | undefined;
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }
    if (targetId === req.user!.id && parsed.data.role && parsed.data.role !== 'admin') {
      res.status(400).json({ error: 'Không thể tự hạ quyền quản trị của chính bạn.' });
      return;
    }

    db.prepare(
      `UPDATE users
       SET full_name = COALESCE(?, full_name),
           role = COALESCE(?, role),
           daily_goal = COALESCE(?, daily_goal),
           strict_device_lock = COALESCE(?, strict_device_lock),
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      parsed.data.full_name ?? null,
      parsed.data.role ?? null,
      parsed.data.daily_goal ?? null,
      parsed.data.strict_device_lock === undefined ? null : parsed.data.strict_device_lock ? 1 : 0,
      targetId
    );

    logSecurityEvent(req, target, 'ADMIN_UPDATE_USER', `Quản lý ${req.user!.email} cập nhật thông tin tài khoản`);
    syncUserToVault(targetId);
    await flushCloudVaultPush().catch(() => false);

    const updated = db
      .prepare(
        `SELECT id, email, full_name, role, avatar_color, daily_goal, xp, current_streak, longest_streak,
                total_study_seconds, login_count, last_login_at, active_device_label, session_locked_at,
                session_last_seen_at, strict_device_lock, session_version, created_at, updated_at
         FROM users WHERE id = ?`
      )
      .get(targetId);
    res.json({ user: updated, message: `Đã cập nhật tài khoản ${target.email}.` });
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/reset-password', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const schema = z.object({
      new_password: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự.'),
      revoke_sessions: z.boolean().optional().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Mật khẩu mới không hợp lệ.' });
      return;
    }

    const db = getDb();
    const target = db.prepare('SELECT id, email FROM users WHERE id = ?').get(targetId) as
      | { id: number; email: string }
      | undefined;
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }

    const hash = bcrypt.hashSync(parsed.data.new_password, 10);
    if (parsed.data.revoke_sessions) {
      db.prepare(
        `UPDATE users
         SET password_hash = ?,
             active_session_id = NULL,
             active_device_id = NULL,
             active_device_label = NULL,
             session_locked_at = NULL,
             session_version = COALESCE(session_version, 1) + 1,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(hash, targetId);
      db.prepare('DELETE FROM remembered_devices WHERE user_id = ?').run(targetId);
    } else {
      db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, targetId);
    }

    logSecurityEvent(req, target, 'ADMIN_RESET_PASSWORD', `Quản lý ${req.user!.email} đặt lại mật khẩu`);
    syncUserToVault(targetId);
    await flushCloudVaultPush().catch(() => false);
    res.json({ message: `Đã đặt lại mật khẩu cho "${target.email}" và đồng bộ Vault thành công.` });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user!.id) {
      res.status(400).json({ error: 'Không thể tự xóa tài khoản quản lý đang đăng nhập.' });
      return;
    }

    const db = getDb();
    const target = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(targetId) as
      | { id: number; email: string; role: string }
      | undefined;
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản để xóa.' });
      return;
    }

    if (target.role === 'admin') {
      const adminCount = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'").get() as { cnt: number }).cnt;
      if (adminCount <= 1) {
        res.status(400).json({ error: 'Không thể xóa tài khoản quản trị viên duy nhất còn lại.' });
        return;
      }
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
    logSecurityEvent(req, req.user!, 'ADMIN_DELETE_USER', `Quản lý ${req.user!.email} xóa tài khoản ${target.email}`);
    removeUserFromVault(target.email);
    await flushCloudVaultPush().catch(() => false);
    res.json({ message: `Đã xóa vĩnh viễn tài khoản "${target.email}" khỏi máy chủ và Master Vault.` });
  } catch (err) {
    next(err);
  }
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
  syncUserToVault(targetId);
  res.json({ message: 'Đã cập nhật vai trò người dùng.' });
});

router.post('/users/:id/revoke-session', requireAuth, requireAdmin, (req, res) => {
  const targetId = Number(req.params.id);
  const db = getDb();
  const target = db.prepare('SELECT id, email FROM users WHERE id = ?').get(targetId) as { id: number; email: string } | undefined;
  if (!target) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return;
  }
  db.prepare(
    `UPDATE users
     SET active_session_id = NULL,
         active_device_id = NULL,
         active_device_label = NULL,
         session_locked_at = NULL,
         session_version = COALESCE(session_version, 1) + 1,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(targetId);
  logSecurityEvent(req, target, 'ADMIN_REVOKE_SESSION', `Quản trị viên ${req.user!.email} ngắt phiên thiết bị`);
  syncUserToVault(targetId);
  res.json({ message: `Đã ngắt toàn bộ phiên đang hoạt động của ${target.email}.` });
});

router.get('/admin/vault', requireAuth, requireAdmin, (_req, res) => {
  const status = getVaultStatus();
  const db = getDb();
  const accounts = db
    .prepare(
      `SELECT id, email, full_name, role, xp, current_streak, login_count, last_login_at,
              active_device_label, session_locked_at, session_last_seen_at, strict_device_lock,
              session_version, created_at, updated_at
       FROM users
       ORDER BY COALESCE(last_login_at, created_at) DESC, id ASC`
    )
    .all();

  const recentEvents = db
    .prepare(
      `SELECT id, user_id, email, event_type, device_id, device_label, ip_address, details, created_at
       FROM security_events
       ORDER BY created_at DESC, id DESC
       LIMIT 30`
    )
    .all();

  res.json({ status, accounts, security_events: recentEvents });
});

router.post('/admin/vault-sync', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    let pulledCloud = false;
    let pushedCloud = false;
    if (isCloudSyncConfigured()) {
      pulledCloud = await pullCloudVaultAndMerge();
    }
    const doc = syncAllAccountsWithVault();
    if (isCloudSyncConfigured()) {
      pushedCloud = await pushCloudVaultSnapshot();
    }
    logSecurityEvent(
      req,
      req.user!,
      'ADMIN_VAULT_SYNC',
      `Đồng bộ Master Vault thủ công (${doc.accounts.length} tài khoản${isCloudSyncConfigured() ? ', Cloud Sync bật' : ''})`
    );
    res.json({
      message: isCloudSyncConfigured()
        ? `Đã đồng bộ ${doc.accounts.length} tài khoản giữa SQLite, File Vault và Đám mây.`
        : `Đã đồng bộ ${doc.accounts.length} tài khoản vào File Vault máy chủ chính.`,
      status: getVaultStatus(),
      pulled_cloud: pulledCloud,
      pushed_cloud: pushedCloud,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/vault-export', requireAuth, requireAdmin, (req, res) => {
  const envelope = exportEncryptedVaultBackup();
  logSecurityEvent(req, req.user!, 'ADMIN_VAULT_EXPORT', `Quản lý ${req.user!.email} xuất bản sao lưu Vault mã hóa AES-256`);
  res.setHeader('Content-Disposition', 'attachment; filename="triet-hoc-master-vault-backup.json"');
  res.json(envelope);
});

router.post('/admin/vault-import', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const envelope = req.body;
    const summary = importEncryptedVaultBackup(envelope);
    await flushCloudVaultPush().catch(() => false);
    logSecurityEvent(
      req,
      req.user!,
      'ADMIN_VAULT_IMPORT',
      `Khôi phục ${summary.imported_count} tài khoản từ tệp sao lưu Vault (tổng ${summary.total_accounts})`
    );
    res.json({
      message: `Đã khôi phục thành công ${summary.imported_count} tài khoản vào máy chủ (tổng hiện có ${summary.total_accounts} tài khoản).`,
      summary,
      status: getVaultStatus(),
    });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Không thể khôi phục tệp sao lưu Vault.' });
  }
});

export default router;
