import { getDb } from '../db/db.js';
import { syncUserToVault } from '../services/accountVault.js';

export interface EarnedBadge {
  badge_code: string;
  title: string;
  description: string;
  icon: string;
}

const BADGE_CATALOG: Record<string, { title: string; description: string; icon: string }> = {
  first_step: {
    title: 'Bước Khởi Đầu Biện Chứng',
    description: 'Hoàn thành câu hỏi luyện tập Triết học đầu tiên.',
    icon: 'sparkles',
  },
  sharp_mind_20: {
    title: 'Tư Duy Sắc Bén',
    description: 'Trả lời đúng ít nhất 20 câu hỏi chính thức.',
    icon: 'brain',
  },
  century_100: {
    title: 'Bậc Thầy Triết Học',
    description: 'Hoàn thành 100 lượt trả lời câu hỏi.',
    icon: 'trophy',
  },
  streak_3: {
    title: 'Kiên Trì 3 Ngày',
    description: 'Duy trì chuỗi học tập liên tiếp 3 ngày.',
    icon: 'flame',
  },
  streak_7: {
    title: 'Ngọn Lửa Tri Thức 7 Ngày',
    description: 'Duy trì chuỗi học tập liên tiếp 7 ngày.',
    icon: 'flame',
  },
  exam_pass: {
    title: 'Vượt Vũ Môn Thi Thử',
    description: 'Hoàn thành một bài thi mô phỏng đạt từ 70% trở lên.',
    icon: 'award',
  },
  exam_excellence: {
    title: 'Xuất Sắc Toàn Diện',
    description: 'Đạt từ 90% trở lên trong bài thi thử mô phỏng.',
    icon: 'crown',
  },
  combo_5: {
    title: 'Chuỗi Liên Hoàn x5',
    description: 'Đạt chuỗi 5 câu trả lời đúng liên tiếp trong Thử thách Ngẫu nhiên.',
    icon: 'zap',
  },
  mistake_master: {
    title: 'Chinh Phục Lỗi Sai',
    description: 'Khắc phục và xóa thành công ít nhất 1 câu hỏi khỏi danh sách câu yếu.',
    icon: 'shield-check',
  },
  flashcard_10: {
    title: 'Trí Nhớ Siêu Phàm',
    description: 'Ôn tập ít nhất 10 lượt thẻ ghi nhớ (Flashcards).',
    icon: 'layers',
  },
};

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function awardBadge(userId: number, badgeCode: string): EarnedBadge | null {
  const def = BADGE_CATALOG[badgeCode];
  if (!def) return null;
  const db = getDb();
  const res = db
    .prepare(
      `INSERT OR IGNORE INTO user_badges (user_id, badge_code, title, description, icon)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(userId, badgeCode, def.title, def.description, def.icon);

  if (res.changes > 0) {
    return { badge_code: badgeCode, ...def };
  }
  return null;
}

export function recordStudyActivity(
  userId: number,
  delta: {
    questions?: number;
    correct?: number;
    exams?: number;
    flashcards?: number;
    seconds?: number;
    xp?: number;
  }
): EarnedBadge[] {
  const db = getDb();
  const today = getTodayDateStr();

  // 1. Upsert daily_activity
  db.prepare(
    `INSERT INTO daily_activity (user_id, activity_date, questions_answered, correct_answers, exams_completed, flashcards_reviewed, study_seconds, xp_earned)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, activity_date) DO UPDATE SET
       questions_answered = questions_answered + excluded.questions_answered,
       correct_answers = correct_answers + excluded.correct_answers,
       exams_completed = exams_completed + excluded.exams_completed,
       flashcards_reviewed = flashcards_reviewed + excluded.flashcards_reviewed,
       study_seconds = study_seconds + excluded.study_seconds,
       xp_earned = xp_earned + excluded.xp_earned`
  ).run(
    userId,
    today,
    delta.questions ?? 0,
    delta.correct ?? 0,
    delta.exams ?? 0,
    delta.flashcards ?? 0,
    Math.min(Math.max(delta.seconds ?? 0, 0), 7200),
    delta.xp ?? 0
  );

  // 2. Update user streak, XP, study time
  const user = db
    .prepare('SELECT current_streak, longest_streak, last_study_date FROM users WHERE id = ?')
    .get(userId) as { current_streak: number; longest_streak: number; last_study_date: string | null };

  let currentStreak = user.current_streak || 0;
  let longestStreak = user.longest_streak || 0;

  if (user.last_study_date !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    if (user.last_study_date === yStr) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
    if (currentStreak > longestStreak) longestStreak = currentStreak;
  }

  db.prepare(
    `UPDATE users
     SET xp = xp + ?,
         total_study_seconds = total_study_seconds + ?,
         current_streak = ?,
         longest_streak = ?,
         last_study_date = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    delta.xp ?? 0,
    Math.min(Math.max(delta.seconds ?? 0, 0), 7200),
    currentStreak,
    longestStreak,
    today,
    userId
  );

  // 3. Check badge unlocks
  const unlocked: EarnedBadge[] = [];
  const tryUnlock = (code: string) => {
    const b = awardBadge(userId, code);
    if (b) unlocked.push(b);
  };

  if (currentStreak >= 3) tryUnlock('streak_3');
  if (currentStreak >= 7) tryUnlock('streak_7');

  const totals = db
    .prepare(
      `SELECT COALESCE(SUM(questions_answered), 0) as q, COALESCE(SUM(correct_answers), 0) as c, COALESCE(SUM(flashcards_reviewed), 0) as f
       FROM daily_activity WHERE user_id = ?`
    )
    .get(userId) as { q: number; c: number; f: number };

  if (totals.q >= 1) tryUnlock('first_step');
  if (totals.c >= 20) tryUnlock('sharp_mind_20');
  if (totals.q >= 100) tryUnlock('century_100');
  if (totals.f >= 10) tryUnlock('flashcard_10');

  try {
    syncUserToVault(userId);
  } catch (err) {
    console.warn('⚠️ Không thể đồng bộ XP/Streak vào Master Vault:', err);
  }

  return unlocked;
}
