import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, getDbPath } from '../db/db.js';
import { getJwtSecret } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface VaultAccountRecord {
  email: string;
  full_name: string;
  role: 'student' | 'admin';
  password_hash: string;
  avatar_color: string;
  theme: 'light' | 'dark';
  daily_goal: number;
  xp: number;
  current_streak: number;
  longest_streak: number;
  last_study_date: string | null;
  total_study_seconds: number;
  login_count: number;
  last_login_at: string | null;
  session_version: number;
  active_session_id: string | null;
  active_device_id: string | null;
  active_device_label: string | null;
  session_locked_at: string | null;
  session_last_seen_at: string | null;
  strict_device_lock: number;
  created_at: string;
  updated_at: string;
}

export interface MasterVaultDocument {
  format: 'triet-hoc-master-account-vault-v1';
  vault_id: string;
  vault_revision: number;
  updated_at: string;
  hmac_sha256: string;
  accounts: VaultAccountRecord[];
}

export interface EncryptedVaultEnvelope {
  format: 'pm-encrypted-vault-v1';
  iv: string;
  tag: string;
  ciphertext: string;
  updated_at: string;
}

export interface VaultStatusSummary {
  vault_active: boolean;
  vault_path: string;
  vault_revision: number;
  total_accounts: number;
  hmac_valid: boolean;
  cloud_sync_enabled: boolean;
  cloud_provider: string | null;
  is_ephemeral_render: boolean;
  last_cloud_sync_at: string | null;
  last_cloud_error: string | null;
  updated_at: string | null;
}

let customTestVaultPath: string | null = null;
let lastHmacValid = true;
let lastCloudSyncAt: string | null = null;
let lastCloudError: string | null = null;
let cloudPushTimer: ReturnType<typeof setTimeout> | null = null;
let cloudPushInFlight = false;
let cloudPushQueued = false;
let activeCloudPushPromise: Promise<boolean> | null = null;

export function resetVaultForTest(customPath?: string | null): void {
  if (cloudPushTimer) {
    clearTimeout(cloudPushTimer);
    cloudPushTimer = null;
  }
  cloudPushInFlight = false;
  cloudPushQueued = false;
  activeCloudPushPromise = null;
  lastHmacValid = true;
  lastCloudSyncAt = null;
  lastCloudError = null;
  if (customPath === undefined) {
    customTestVaultPath = path.join(
      os.tmpdir(),
      `pm-test-vault-${process.pid}-${crypto.randomUUID().slice(0, 8)}.json`
    );
  } else {
    customTestVaultPath = customPath;
  }
}

export function getMasterVaultPath(): string {
  if (customTestVaultPath) return customTestVaultPath;

  const configured = process.env.MASTER_ACCOUNTS_PATH?.trim();
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.resolve(__dirname, '../../', configured);
  }

  const dbPath = getDbPath();
  if (dbPath === ':memory:') {
    customTestVaultPath = path.join(os.tmpdir(), `pm-test-vault-${process.pid}.json`);
    return customTestVaultPath;
  }

  return path.join(path.dirname(dbPath), 'master_accounts_vault.json');
}

function getVaultSecret(): string {
  return process.env.VAULT_SECRET?.trim() || getJwtSecret();
}

function getAesKey(): Buffer {
  return crypto.createHash('sha256').update(getVaultSecret(), 'utf8').digest();
}

function canonicalPayload(revision: number, updatedAt: string, accounts: VaultAccountRecord[]): string {
  const sorted = [...accounts].sort((a, b) => a.email.localeCompare(b.email));
  return JSON.stringify({ vault_revision: revision, updated_at: updatedAt, accounts: sorted });
}

function computeVaultHmac(revision: number, updatedAt: string, accounts: VaultAccountRecord[]): string {
  return crypto
    .createHmac('sha256', getVaultSecret())
    .update(canonicalPayload(revision, updatedAt, accounts), 'utf8')
    .digest('hex');
}

export function verifyVaultDocumentHmac(doc: MasterVaultDocument): boolean {
  if (!doc || !Array.isArray(doc.accounts) || typeof doc.hmac_sha256 !== 'string') return false;
  const expected = computeVaultHmac(doc.vault_revision || 0, doc.updated_at || '', doc.accounts);
  try {
    return crypto.timingSafeEqual(Buffer.from(doc.hmac_sha256, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

function withVaultFileLock<T>(vaultPath: string, fn: () => T): T {
  const dir = path.dirname(vaultPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const lockPath = `${vaultPath}.lock`;
  let acquired = false;
  const start = Date.now();

  while (!acquired) {
    try {
      const fd = fs.openSync(lockPath, 'wx');
      fs.writeSync(fd, `${process.pid}:${Date.now()}`);
      fs.closeSync(fd);
      acquired = true;
    } catch (err: any) {
      if (err?.code !== 'EEXIST') throw err;
      try {
        const stat = fs.statSync(lockPath);
        if (Date.now() - stat.mtimeMs > 10_000) {
          fs.unlinkSync(lockPath);
          continue;
        }
      } catch {
        continue;
      }
      if (Date.now() - start > 5000) {
        throw new Error('Máy chủ đang đồng bộ bộ nhớ tài khoản. Vui lòng thử lại sau giây lát.');
      }
      // Short synchronous sleep using Atomics
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }

  try {
    return fn();
  } finally {
    try {
      fs.unlinkSync(lockPath);
    } catch {
      // ignore lock cleanup race
    }
  }
}

function readVaultDocumentUnlocked(vaultPath: string): MasterVaultDocument | null {
  if (!fs.existsSync(vaultPath)) return null;
  try {
    const raw = fs.readFileSync(vaultPath, 'utf8');
    const parsed = JSON.parse(raw) as MasterVaultDocument;
    if (!parsed || parsed.format !== 'triet-hoc-master-account-vault-v1' || !Array.isArray(parsed.accounts)) {
      return null;
    }
    const valid = verifyVaultDocumentHmac(parsed);
    lastHmacValid = valid;
    if (!valid) {
      console.warn('[AccountVault] Cảnh báo: Chữ ký HMAC của tệp master_accounts_vault.json không khớp (có thể khóa bí mật thay đổi hoặc tệp bị chỉnh sửa ngoài).');
    }
    return parsed;
  } catch (err) {
    console.error('[AccountVault] Lỗi đọc tệp bộ nhớ tài khoản:', err);
    return null;
  }
}

function writeVaultDocumentUnlocked(vaultPath: string, accounts: VaultAccountRecord[], prevDoc?: MasterVaultDocument | null): MasterVaultDocument {
  const updatedAt = new Date().toISOString();
  const nextRevision = (prevDoc?.vault_revision || 0) + 1;
  const sorted = [...accounts].sort((a, b) => a.email.localeCompare(b.email));
  const hmac = computeVaultHmac(nextRevision, updatedAt, sorted);

  const doc: MasterVaultDocument = {
    format: 'triet-hoc-master-account-vault-v1',
    vault_id: prevDoc?.vault_id || crypto.randomUUID(),
    vault_revision: nextRevision,
    updated_at: updatedAt,
    hmac_sha256: hmac,
    accounts: sorted,
  };

  const tmpPath = `${vaultPath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(doc, null, 2), 'utf8');
  fs.renameSync(tmpPath, vaultPath);
  lastHmacValid = true;
  return doc;
}

function dbRowToVaultRecord(row: any): VaultAccountRecord {
  return {
    email: String(row.email).trim().toLowerCase(),
    full_name: String(row.full_name),
    role: row.role === 'admin' ? 'admin' : 'student',
    password_hash: String(row.password_hash),
    avatar_color: String(row.avatar_color || '#4f46e5'),
    theme: row.theme === 'dark' ? 'dark' : 'light',
    daily_goal: Number(row.daily_goal || 20),
    xp: Number(row.xp || 0),
    current_streak: Number(row.current_streak || 0),
    longest_streak: Number(row.longest_streak || 0),
    last_study_date: row.last_study_date ?? null,
    total_study_seconds: Number(row.total_study_seconds || 0),
    login_count: Number(row.login_count || 0),
    last_login_at: row.last_login_at ?? null,
    session_version: Number(row.session_version || 1),
    active_session_id: row.active_session_id ?? null,
    active_device_id: row.active_device_id ?? null,
    active_device_label: row.active_device_label ?? null,
    session_locked_at: row.session_locked_at ?? null,
    session_last_seen_at: row.session_last_seen_at ?? null,
    strict_device_lock: row.strict_device_lock === 0 ? 0 : 1,
    created_at: String(row.created_at || new Date().toISOString()),
    updated_at: String(row.updated_at || new Date().toISOString()),
  };
}

function parseTimestampMs(ts?: string | null): number {
  if (!ts) return 0;
  const iso = ts.includes('T') ? ts : `${ts.replace(' ', 'T')}Z`;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function upsertVaultRecordIntoDb(rec: VaultAccountRecord): void {
  const db = getDb();
  const normalizedEmail = rec.email.trim().toLowerCase();
  const existing = db
    .prepare(
      `SELECT id, updated_at, xp, login_count, session_version
       FROM users WHERE email = ?`
    )
    .get(normalizedEmail) as any;

  if (!existing) {
    db.prepare(
      `INSERT INTO users (
        email, password_hash, full_name, role, avatar_color, theme, daily_goal,
        xp, current_streak, longest_streak, last_study_date, total_study_seconds,
        login_count, last_login_at, session_version, active_session_id,
        active_device_id, active_device_label, session_locked_at, session_last_seen_at,
        strict_device_lock, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      normalizedEmail,
      rec.password_hash,
      rec.full_name,
      rec.role,
      rec.avatar_color,
      rec.theme,
      rec.daily_goal,
      rec.xp,
      rec.current_streak,
      rec.longest_streak,
      rec.last_study_date,
      rec.total_study_seconds,
      rec.login_count,
      rec.last_login_at,
      rec.session_version || 1,
      rec.active_session_id,
      rec.active_device_id,
      rec.active_device_label,
      rec.session_locked_at,
      rec.session_last_seen_at,
      rec.strict_device_lock ?? 1,
      rec.created_at,
      rec.updated_at
    );
    return;
  }

  // Only overwrite existing SQLite row from vault if vault carries strictly newer updated_at or higher session_version/xp
  const vaultUpdated = parseTimestampMs(rec.updated_at);
  const dbUpdated = parseTimestampMs(existing.updated_at);
  if (
    vaultUpdated > dbUpdated ||
    (rec.session_version || 1) > (existing.session_version || 1) ||
    (rec.xp || 0) > (existing.xp || 0)
  ) {
    db.prepare(
      `UPDATE users
       SET password_hash = ?,
           full_name = ?,
           role = ?,
           avatar_color = ?,
           theme = ?,
           daily_goal = ?,
           xp = MAX(xp, ?),
           current_streak = MAX(current_streak, ?),
           longest_streak = MAX(longest_streak, ?),
           last_study_date = COALESCE(?, last_study_date),
           total_study_seconds = MAX(total_study_seconds, ?),
           login_count = MAX(login_count, ?),
           last_login_at = COALESCE(?, last_login_at),
           session_version = MAX(session_version, ?),
           active_session_id = ?,
           active_device_id = ?,
           active_device_label = ?,
           session_locked_at = ?,
           session_last_seen_at = ?,
           strict_device_lock = ?,
           updated_at = ?
       WHERE id = ?`
    ).run(
      rec.password_hash,
      rec.full_name,
      rec.role,
      rec.avatar_color,
      rec.theme,
      rec.daily_goal,
      rec.xp,
      rec.current_streak,
      rec.longest_streak,
      rec.last_study_date,
      rec.total_study_seconds,
      rec.login_count,
      rec.last_login_at,
      rec.session_version || 1,
      rec.active_session_id,
      rec.active_device_id,
      rec.active_device_label,
      rec.session_locked_at,
      rec.session_last_seen_at,
      rec.strict_device_lock ?? 1,
      rec.updated_at,
      existing.id
    );
  }
}

function getAllDbUsersAsRecords(): VaultAccountRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT email, password_hash, full_name, role, avatar_color, theme, daily_goal,
              xp, current_streak, longest_streak, last_study_date, total_study_seconds,
              login_count, last_login_at, session_version, active_session_id,
              active_device_id, active_device_label, session_locked_at, session_last_seen_at,
              strict_device_lock, created_at, updated_at
       FROM users
       ORDER BY id ASC`
    )
    .all() as any[];
  return rows.map(dbRowToVaultRecord);
}

/**
 * Merges DB <-> Master Vault atomically, restoring missing accounts into SQLite
 * and persisting all local/new accounts into master_accounts_vault.json.
 */
export function syncAllAccountsWithVault(): MasterVaultDocument {
  const vaultPath = getMasterVaultPath();
  return withVaultFileLock(vaultPath, () => {
    const doc = readVaultDocumentUnlocked(vaultPath);
    const dbRecords = getAllDbUsersAsRecords();
    const mergedMap = new Map<string, VaultAccountRecord>();

    if (doc && lastHmacValid) {
      for (const acc of doc.accounts) {
        mergedMap.set(acc.email.trim().toLowerCase(), acc);
        upsertVaultRecordIntoDb(acc);
      }
    }

    // Re-read fresh DB rows after vault->db upsert and update merged map cleanly
    const freshDb = getAllDbUsersAsRecords();
    for (const rec of freshDb) {
      const prev = mergedMap.get(rec.email);
      if (!prev || parseTimestampMs(rec.updated_at) >= parseTimestampMs(prev.updated_at) || rec.session_version >= prev.session_version) {
        mergedMap.set(rec.email, rec);
      }
    }

    // Avoid empty unnecessary writes if identical accounts and valid doc already exists
    const mergedList = Array.from(mergedMap.values());
    if (doc && lastHmacValid && mergedList.length === doc.accounts.length) {
      const same = canonicalPayload(doc.vault_revision, doc.updated_at, mergedList) ===
        canonicalPayload(doc.vault_revision, doc.updated_at, doc.accounts);
      if (same && dbRecords.length === mergedList.length) {
        return doc;
      }
    }

    return writeVaultDocumentUnlocked(vaultPath, mergedList, doc);
  });
}

/**
 * Synchronizes a single user's latest state from SQLite to the central Master Vault file,
 * and schedules remote encrypted Cloud Sync when configured.
 */
export function syncUserToVault(userId: number): void {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT email, password_hash, full_name, role, avatar_color, theme, daily_goal,
              xp, current_streak, longest_streak, last_study_date, total_study_seconds,
              login_count, last_login_at, session_version, active_session_id,
              active_device_id, active_device_label, session_locked_at, session_last_seen_at,
              strict_device_lock, created_at, updated_at
       FROM users WHERE id = ?`
    )
    .get(userId) as any;

  if (!row) return;
  const rec = dbRowToVaultRecord(row);
  const vaultPath = getMasterVaultPath();

  withVaultFileLock(vaultPath, () => {
    const doc = readVaultDocumentUnlocked(vaultPath);
    const map = new Map<string, VaultAccountRecord>();
    if (doc && lastHmacValid) {
      for (const acc of doc.accounts) {
        map.set(acc.email.trim().toLowerCase(), acc);
      }
    }
    map.set(rec.email, rec);
    writeVaultDocumentUnlocked(vaultPath, Array.from(map.values()), doc);
  });

  scheduleCloudPush();
}

/**
 * Permanently removes a deleted account from the central Master Vault
 * (so startup/sync hydration does not resurrect deleted users).
 */
export function removeUserFromVault(email: string): void {
  const normalized = email.trim().toLowerCase();
  const vaultPath = getMasterVaultPath();
  withVaultFileLock(vaultPath, () => {
    const doc = readVaultDocumentUnlocked(vaultPath);
    if (!doc || !lastHmacValid) return;
    const filtered = doc.accounts.filter((a) => a.email.trim().toLowerCase() !== normalized);
    if (filtered.length !== doc.accounts.length) {
      writeVaultDocumentUnlocked(vaultPath, filtered, doc);
    }
  });
  scheduleCloudPush();
}

/**
 * Checks whether an account exists in Master Vault (or remote Cloud Sync) and loads it into SQLite.
 */
export async function ensureAccountLoadedFromVaultOrCloud(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  const db = getDb();
  const inDb = db.prepare('SELECT id FROM users WHERE email = ?').get(normalized);
  if (inDb) return true;

  const vaultPath = getMasterVaultPath();
  let found = false;
  withVaultFileLock(vaultPath, () => {
    const doc = readVaultDocumentUnlocked(vaultPath);
    if (doc && lastHmacValid) {
      const target = doc.accounts.find((a) => a.email.trim().toLowerCase() === normalized);
      if (target) {
        upsertVaultRecordIntoDb(target);
        found = true;
      }
    }
  });

  if (found) return true;

  if (isCloudSyncConfigured()) {
    await pullCloudVaultAndMerge();
    const afterCloud = db.prepare('SELECT id FROM users WHERE email = ?').get(normalized);
    return Boolean(afterCloud);
  }

  return false;
}

/**
 * Hydrates SQLite on server startup from Master Vault (and optional Cloud Backup).
 */
export function hydrateUsersFromVaultOnStartup(): void {
  const vaultPath = getMasterVaultPath();
  withVaultFileLock(vaultPath, () => {
    const doc = readVaultDocumentUnlocked(vaultPath);
    if (doc && lastHmacValid && doc.accounts.length > 0) {
      for (const acc of doc.accounts) {
        upsertVaultRecordIntoDb(acc);
      }
    }
  });
}

// =====================================================================
// Permanent Encrypted Cloud Sync
// Supports: Upstash Redis REST, GitHub Repo File, GitHub Secret Gist, Webhook
// =====================================================================

interface CloudProviderConfig {
  provider: 'upstash_redis' | 'github_repo' | 'github_gist' | 'webhook' | null;
  upstashUrl?: string;
  upstashToken?: string;
  upstashKey?: string;
  githubRepo?: string;
  githubPath?: string;
  githubBranch?: string;
  gistId?: string;
  githubToken?: string;
  webhookUrl?: string;
  webhookApiKey?: string;
}

function getCloudProviderConfig(): CloudProviderConfig {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (upstashUrl && upstashToken) {
    return {
      provider: 'upstash_redis',
      upstashUrl,
      upstashToken,
      upstashKey: process.env.UPSTASH_REDIS_KEY?.trim() || 'triethocmaster:accounts_vault:v1',
    };
  }

  const githubRepo = process.env.CLOUD_SYNC_GITHUB_REPO?.trim();
  const githubToken = process.env.CLOUD_SYNC_GITHUB_TOKEN?.trim();
  if (githubRepo && githubToken) {
    return {
      provider: 'github_repo',
      githubRepo,
      githubToken,
      githubPath: process.env.CLOUD_SYNC_GITHUB_PATH?.trim() || 'vault/master_accounts_vault.enc.json',
      githubBranch: process.env.CLOUD_SYNC_GITHUB_BRANCH?.trim() || 'main',
    };
  }

  const gistId = process.env.CLOUD_SYNC_GIST_ID?.trim();
  if (gistId && githubToken) {
    return { provider: 'github_gist', gistId, githubToken };
  }

  const webhookUrl = process.env.CLOUD_SYNC_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    return { provider: 'webhook', webhookUrl, webhookApiKey: process.env.CLOUD_SYNC_API_KEY?.trim() };
  }
  return { provider: null };
}

export function isCloudSyncConfigured(): boolean {
  return getCloudProviderConfig().provider !== null;
}

export function encryptVaultForCloud(doc: MasterVaultDocument): EncryptedVaultEnvelope {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getAesKey(), iv);
  const plaintext = JSON.stringify(doc);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    format: 'pm-encrypted-vault-v1',
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
    updated_at: doc.updated_at,
  };
}

export function decryptVaultFromCloud(envelope: EncryptedVaultEnvelope): MasterVaultDocument | null {
  if (!envelope || envelope.format !== 'pm-encrypted-vault-v1') return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', getAesKey(), Buffer.from(envelope.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    const doc = JSON.parse(decrypted) as MasterVaultDocument;
    if (!verifyVaultDocumentHmac(doc)) {
      console.warn('[AccountVault] Chữ ký HMAC đám mây không hợp lệ — từ chối đồng bộ.');
      return null;
    }
    return doc;
  } catch (err) {
    console.error('[AccountVault] Giải mã bản sao lưu đám mây thất bại:', err);
    return null;
  }
}

export function exportEncryptedVaultBackup(): EncryptedVaultEnvelope {
  const doc = syncAllAccountsWithVault();
  return encryptVaultForCloud(doc);
}

export function importEncryptedVaultBackup(
  envelope: EncryptedVaultEnvelope
): { imported_count: number; total_accounts: number; vault_revision: number } {
  const cloudDoc = decryptVaultFromCloud(envelope);
  if (!cloudDoc) {
    throw new Error('Tệp sao lưu Vault không hợp lệ hoặc khóa mã hóa (VAULT_SECRET/JWT_SECRET) không khớp.');
  }

  const vaultPath = getMasterVaultPath();
  let finalDoc: MasterVaultDocument | null = null;
  withVaultFileLock(vaultPath, () => {
    const localDoc = readVaultDocumentUnlocked(vaultPath);
    const map = new Map<string, VaultAccountRecord>();
    if (localDoc && lastHmacValid) {
      for (const a of localDoc.accounts) map.set(a.email.trim().toLowerCase(), a);
    }
    for (const ca of cloudDoc.accounts) {
      const key = ca.email.trim().toLowerCase();
      upsertVaultRecordIntoDb(ca);
      const cur = map.get(key);
      if (!cur || parseTimestampMs(ca.updated_at) >= parseTimestampMs(cur.updated_at)) {
        map.set(key, ca);
      }
    }
    finalDoc = writeVaultDocumentUnlocked(vaultPath, Array.from(map.values()), localDoc);
  });

  scheduleCloudPush();
  return {
    imported_count: cloudDoc.accounts.length,
    total_accounts: finalDoc ? (finalDoc as MasterVaultDocument).accounts.length : cloudDoc.accounts.length,
    vault_revision: finalDoc ? (finalDoc as MasterVaultDocument).vault_revision : 1,
  };
}

export async function pullCloudVaultAndMerge(): Promise<boolean> {
  const cfg = getCloudProviderConfig();
  if (!cfg.provider) return false;

  try {
    let rawContent = '';
    if (cfg.provider === 'upstash_redis' && cfg.upstashUrl && cfg.upstashToken && cfg.upstashKey) {
      const resp = await fetch(`${cfg.upstashUrl}/get/${encodeURIComponent(cfg.upstashKey)}`, {
        headers: { Authorization: `Bearer ${cfg.upstashToken}` },
      });
      if (!resp.ok) throw new Error(`Upstash Redis HTTP ${resp.status}`);
      const data = (await resp.json()) as { result?: string | null };
      rawContent = typeof data.result === 'string' ? data.result : '';
    } else if (cfg.provider === 'github_repo' && cfg.githubRepo && cfg.githubToken && cfg.githubPath) {
      const url = `https://api.github.com/repos/${cfg.githubRepo}/contents/${cfg.githubPath}?ref=${encodeURIComponent(
        cfg.githubBranch || 'main'
      )}`;
      const resp = await fetch(url, {
        headers: {
          Authorization: `Bearer ${cfg.githubToken}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'TrietHocMaster-CloudVault',
        },
      });
      if (resp.status === 404) {
        return false; // First run, file not created yet
      }
      if (!resp.ok) throw new Error(`GitHub Repo HTTP ${resp.status}`);
      const data = (await resp.json()) as { content?: string; encoding?: string };
      if (data.content && data.encoding === 'base64') {
        rawContent = Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
      }
    } else if (cfg.provider === 'github_gist') {
      const resp = await fetch(`https://api.github.com/gists/${cfg.gistId}`, {
        headers: {
          Authorization: `Bearer ${cfg.githubToken}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'TrietHocMaster-CloudVault',
        },
      });
      if (!resp.ok) throw new Error(`GitHub Gist HTTP ${resp.status}`);
      const data = (await resp.json()) as any;
      rawContent = data?.files?.['master_accounts_vault.enc.json']?.content || '';
    } else if (cfg.provider === 'webhook' && cfg.webhookUrl) {
      const resp = await fetch(cfg.webhookUrl, {
        headers: cfg.webhookApiKey ? { Authorization: `Bearer ${cfg.webhookApiKey}` } : {},
      });
      if (!resp.ok) throw new Error(`Cloud Webhook HTTP ${resp.status}`);
      rawContent = await resp.text();
    }

    if (!rawContent) return false;
    const envelope = JSON.parse(rawContent) as EncryptedVaultEnvelope;
    const cloudDoc = decryptVaultFromCloud(envelope);
    if (!cloudDoc) return false;

    const vaultPath = getMasterVaultPath();
    withVaultFileLock(vaultPath, () => {
      const localDoc = readVaultDocumentUnlocked(vaultPath);
      const map = new Map<string, VaultAccountRecord>();
      if (localDoc && lastHmacValid) {
        for (const a of localDoc.accounts) map.set(a.email, a);
      }
      for (const ca of cloudDoc.accounts) {
        upsertVaultRecordIntoDb(ca);
        const cur = map.get(ca.email);
        if (!cur || parseTimestampMs(ca.updated_at) > parseTimestampMs(cur.updated_at)) {
          map.set(ca.email, ca);
        }
      }
      writeVaultDocumentUnlocked(vaultPath, Array.from(map.values()), localDoc);
    });

    lastCloudSyncAt = new Date().toISOString();
    lastCloudError = null;
    return true;
  } catch (err: any) {
    lastCloudError = err?.message || 'Không thể kéo dữ liệu từ đám mây';
    return false;
  }
}

async function executeCloudPushOnce(): Promise<boolean> {
  const cfg = getCloudProviderConfig();
  if (!cfg.provider) return false;

  const doc = syncAllAccountsWithVault();
  const envelope = encryptVaultForCloud(doc);
  const serialized = JSON.stringify(envelope, null, 2);

  if (cfg.provider === 'upstash_redis' && cfg.upstashUrl && cfg.upstashToken && cfg.upstashKey) {
    const resp = await fetch(`${cfg.upstashUrl}/set/${encodeURIComponent(cfg.upstashKey)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.upstashToken}`,
        'Content-Type': 'text/plain; charset=utf-8',
      },
      body: serialized,
    });
    if (!resp.ok) throw new Error(`Upstash Redis HTTP ${resp.status}`);
  } else if (cfg.provider === 'github_repo' && cfg.githubRepo && cfg.githubToken && cfg.githubPath) {
    const baseUrl = `https://api.github.com/repos/${cfg.githubRepo}/contents/${cfg.githubPath}`;
    let existingSha: string | undefined;
    const headResp = await fetch(`${baseUrl}?ref=${encodeURIComponent(cfg.githubBranch || 'main')}`, {
      headers: {
        Authorization: `Bearer ${cfg.githubToken}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'TrietHocMaster-CloudVault',
      },
    });
    if (headResp.ok) {
      const existing = (await headResp.json()) as { sha?: string };
      existingSha = existing.sha;
    }

    const putResp = await fetch(baseUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${cfg.githubToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'TrietHocMaster-CloudVault',
      },
      body: JSON.stringify({
        message: `chore(vault): sync encrypted account vault rev ${doc.vault_revision}`,
        content: Buffer.from(serialized, 'utf8').toString('base64'),
        branch: cfg.githubBranch || 'main',
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });
    if (!putResp.ok) throw new Error(`GitHub Repo PUT HTTP ${putResp.status}`);
  } else if (cfg.provider === 'github_gist') {
    const resp = await fetch(`https://api.github.com/gists/${cfg.gistId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${cfg.githubToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'TrietHocMaster-CloudVault',
      },
      body: JSON.stringify({
        files: {
          'master_accounts_vault.enc.json': { content: serialized },
        },
      }),
    });
    if (!resp.ok) throw new Error(`GitHub Gist HTTP ${resp.status}`);
  } else if (cfg.provider === 'webhook' && cfg.webhookUrl) {
    const resp = await fetch(cfg.webhookUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.webhookApiKey ? { Authorization: `Bearer ${cfg.webhookApiKey}` } : {}),
      },
      body: serialized,
    });
    if (!resp.ok) throw new Error(`Cloud Webhook HTTP ${resp.status}`);
  }

  lastCloudSyncAt = new Date().toISOString();
  lastCloudError = null;
  return true;
}

export async function pushCloudVaultSnapshot(): Promise<boolean> {
  if (!isCloudSyncConfigured()) return false;
  if (cloudPushInFlight) {
    cloudPushQueued = true;
    return activeCloudPushPromise ?? false;
  }

  cloudPushInFlight = true;
  activeCloudPushPromise = (async () => {
    let lastOk = false;
    try {
      do {
        cloudPushQueued = false;
        lastOk = await executeCloudPushOnce();
      } while (cloudPushQueued);
      return lastOk;
    } catch (err: any) {
      lastCloudError = err?.message || 'Lỗi đẩy bản sao lưu đám mây';
      return false;
    } finally {
      cloudPushInFlight = false;
      activeCloudPushPromise = null;
    }
  })();

  return activeCloudPushPromise;
}

/**
 * Immediately flushes any pending debounced cloud push and awaits completion.
 * Used after critical account mutations (register, password change, admin create/delete)
 * so Render container restarts never drop newly created accounts.
 */
export async function flushCloudVaultPush(): Promise<boolean> {
  if (!isCloudSyncConfigured()) return false;
  if (cloudPushTimer) {
    clearTimeout(cloudPushTimer);
    cloudPushTimer = null;
  }
  return pushCloudVaultSnapshot();
}

function scheduleCloudPush(): void {
  if (!isCloudSyncConfigured()) return;
  if (cloudPushTimer) clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => {
    cloudPushTimer = null;
    pushCloudVaultSnapshot().catch(() => {});
  }, 400);
}

export function getVaultStatus(): VaultStatusSummary {
  const vaultPath = getMasterVaultPath();
  let revision = 0;
  let total = 0;
  let updatedAt: string | null = null;
  let hmacValid = lastHmacValid;

  if (fs.existsSync(vaultPath)) {
    const doc = readVaultDocumentUnlocked(vaultPath);
    if (doc) {
      revision = doc.vault_revision;
      total = doc.accounts.length;
      updatedAt = doc.updated_at;
      hmacValid = verifyVaultDocumentHmac(doc);
    }
  } else {
    const db = getDb();
    total = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
  }

  const cfg = getCloudProviderConfig();
  const isEphemeralRender = Boolean(
    process.env.RENDER && cfg.provider === null && process.env.RENDER_PERSISTENT_DISK !== 'true'
  );

  return {
    vault_active: true,
    vault_path: vaultPath,
    vault_revision: revision,
    total_accounts: total,
    hmac_valid: hmacValid,
    cloud_sync_enabled: cfg.provider !== null,
    cloud_provider: cfg.provider,
    is_ephemeral_render: isEphemeralRender,
    last_cloud_sync_at: lastCloudSyncAt,
    last_cloud_error: lastCloudError,
    updated_at: updatedAt,
  };
}
