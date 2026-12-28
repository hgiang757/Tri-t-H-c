import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/db.js';

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  role: 'student' | 'admin';
  avatar_color: string;
  theme: 'light' | 'dark';
  daily_goal: number;
  xp: number;
  current_streak: number;
  longest_streak: number;
  total_study_seconds: number;
  login_count?: number;
  last_login_at?: string | null;
  session_version?: number;
  active_device_id?: string | null;
  active_device_label?: string | null;
  session_locked_at?: string | null;
  session_last_seen_at?: string | null;
  strict_device_lock?: number;
}

interface InternalAuthUser extends AuthUser {
  active_session_id?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'triet-hoc-master-dev-secret-change-in-production';
}

export function signToken(
  userId: number,
  role: string,
  meta?: { sid?: string; ver?: number; did?: string }
): string {
  const payload: Record<string, unknown> = { sub: userId, role };
  if (meta?.sid) payload.sid = meta.sid;
  if (typeof meta?.ver === 'number') payload.ver = meta.ver;
  if (meta?.did) payload.did = meta.did;
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'],
  });
}

export function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.pm_token) {
    return req.cookies.pm_token;
  }
  return null;
}

export function extractDeviceId(req: Request): string {
  const raw = req.headers['x-device-id'];
  const val = (Array.isArray(raw) ? raw[0] : raw || '').trim();
  if (!val) return 'api-anonymous';
  const sanitized = val.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return sanitized || 'api-anonymous';
}

export function extractClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : req.ip || '';
  return raw.replace(/^::ffff:/, '').trim().slice(0, 64);
}

export function parseDeviceLabel(ua: string): string {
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

export function logSecurityEvent(
  req: Request,
  user: { id?: number | null; email?: string } | null,
  eventType: string,
  details: string,
  overrideDeviceId?: string
): void {
  try {
    const db = getDb();
    const deviceId = overrideDeviceId ?? extractDeviceId(req);
    const deviceLabel = parseDeviceLabel(String(req.headers['user-agent'] || '').slice(0, 250));
    const ip = extractClientIp(req);
    db.prepare(
      `INSERT INTO security_events (user_id, email, event_type, device_id, device_label, ip_address, details)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(user?.id ?? null, user?.email ?? '', eventType, deviceId, deviceLabel, ip, details.slice(0, 400));
  } catch {
    // Non-fatal audit log failure
  }
}

function loadUser(userId: number): InternalAuthUser | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_color, theme, daily_goal, xp,
              current_streak, longest_streak, total_study_seconds, login_count, last_login_at,
              active_session_id, session_version, active_device_id, active_device_label,
              session_locked_at, session_last_seen_at, strict_device_lock
       FROM users WHERE id = ?`
    )
    .get(userId) as InternalAuthUser | undefined;
  return row ?? null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
    return;
  }
  try {
    const payload = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      sid?: string;
      ver?: number;
      did?: string;
    };
    const userRow = loadUser(Number(payload.sub));
    if (!userRow) {
      res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ hoặc tài khoản không tồn tại.' });
      return;
    }

    const strictLock = (userRow.strict_device_lock ?? 1) !== 0;
    const reqDeviceId = extractDeviceId(req);

    if (strictLock) {
      // 1. Check Session Version (detects session takeover, revoke-all, or admin kick)
      if (typeof payload.ver === 'number' && typeof userRow.session_version === 'number' && payload.ver !== userRow.session_version) {
        logSecurityEvent(req, userRow, 'SESSION_CONFLICT_KICKED', `Từ chối phiên cũ (token v${payload.ver} != v${userRow.session_version})`);
        res.status(401).json({
          code: 'SESSION_CONFLICT_KICKED',
          error: 'Tài khoản vừa đăng nhập hoặc thu hồi phiên trên thiết bị khác. Phiên trên máy này đã tự động ngắt để chống đa thiết bị can thiệp.',
          active_device_label: userRow.active_device_label || null,
        });
        return;
      }

      // 2. Check Active Session ID
      if (payload.sid && userRow.active_session_id && payload.sid !== userRow.active_session_id) {
        logSecurityEvent(req, userRow, 'SESSION_CONFLICT_KICKED', 'Token không khớp active_session_id hiện tại');
        res.status(401).json({
          code: 'SESSION_CONFLICT_KICKED',
          error: 'Tài khoản đang hoạt động ở một thiết bị khác. Phiên này đã bị ngắt để bảo vệ dữ liệu học tập.',
          active_device_label: userRow.active_device_label || null,
        });
        return;
      }

      // 3. Anti-Token-Hijacking: verify device fingerprint binding
      const boundDevice = payload.did || userRow.active_device_id;
      if (boundDevice && boundDevice !== 'api-anonymous' && reqDeviceId !== boundDevice) {
        logSecurityEvent(req, userRow, 'DEVICE_MISMATCH', `Phát hiện dùng token của ${boundDevice} từ thiết bị lạ ${reqDeviceId}`);
        res.status(401).json({
          code: 'DEVICE_MISMATCH',
          error: 'Phiên đăng nhập này thuộc về thiết bị khác (chống sao chép phiên đa thiết bị). Vui lòng đăng nhập lại trên máy này.',
        });
        return;
      }
      if (
        reqDeviceId !== 'api-anonymous' &&
        userRow.active_device_id &&
        userRow.active_device_id !== 'api-anonymous' &&
        reqDeviceId !== userRow.active_device_id
      ) {
        logSecurityEvent(req, userRow, 'DEVICE_MISMATCH', `Thiết bị ${reqDeviceId} gửi request dù khóa đang thuộc ${userRow.active_device_id}`);
        res.status(401).json({
          code: 'DEVICE_MISMATCH',
          error: 'Phiên hiện tại không khớp với thiết bị đang giữ khóa tài khoản.',
        });
        return;
      }
    }

    // Throttle active heartbeat timestamp updates (every >=15s)
    const lastSeenRaw = userRow.session_last_seen_at;
    const lastSeenMs = lastSeenRaw ? Date.parse(lastSeenRaw.includes('T') ? lastSeenRaw : `${lastSeenRaw.replace(' ', 'T')}Z`) : 0;
    if (!lastSeenMs || Number.isNaN(lastSeenMs) || Date.now() - lastSeenMs > 15_000) {
      try {
        getDb()
          .prepare("UPDATE users SET session_last_seen_at = datetime('now') WHERE id = ?")
          .run(userRow.id);
      } catch {
        // non-fatal
      }
    }

    const { active_session_id: _sid, ...publicUser } = userRow;
    req.user = publicUser;
    next();
  } catch {
    res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Vui lòng đăng nhập.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Chỉ quản trị viên mới có quyền thực hiện thao tác này.' });
    return;
  }
  next();
}
