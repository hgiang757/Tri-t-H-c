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

export function signToken(userId: number, role: string): string {
  return jwt.sign({ sub: userId, role }, getJwtSecret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'],
  });
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.pm_token) {
    return req.cookies.pm_token;
  }
  return null;
}

function loadUser(userId: number): AuthUser | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_color, theme, daily_goal, xp, current_streak, longest_streak, total_study_seconds, login_count, last_login_at
       FROM users WHERE id = ?`
    )
    .get(userId) as AuthUser | undefined;
  return row ?? null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
    return;
  }
  try {
    const payload = jwt.verify(token, getJwtSecret()) as unknown as { sub: number };
    const user = loadUser(Number(payload.sub));
    if (!user) {
      res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ hoặc tài khoản không tồn tại.' });
      return;
    }
    req.user = user;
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
