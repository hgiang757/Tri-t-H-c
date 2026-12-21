import { Router } from 'express';
import { getDb } from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', requireAuth, (req, res) => {
  const db = getDb();
  const userId = req.user!.id;

  // 1. Bank Overview
  const bankStats = db
    .prepare(
      `SELECT
         COUNT(*) as total_questions,
         SUM(CASE WHEN origin_type = 'official' THEN 1 ELSE 0 END) as official_total,
         SUM(CASE WHEN origin_type = 'official' AND is_verified = 1 THEN 1 ELSE 0 END) as official_verified,
         SUM(CASE WHEN origin_type = 'official' AND needs_verification = 1 THEN 1 ELSE 0 END) as needs_verification,
         SUM(CASE WHEN origin_type = 'sample' THEN 1 ELSE 0 END) as sample_total
       FROM questions`
    )
    .get() as any;

  // 2. User Progress Overview
  const progress = db
    .prepare(
      `SELECT
         COUNT(CASE WHEN attempts_count > 0 THEN 1 END) as completed_unique_questions,
         COALESCE(SUM(attempts_count), 0) as total_attempts,
         COALESCE(SUM(correct_count), 0) as total_correct,
         COALESCE(SUM(wrong_count), 0) as total_wrong,
         COUNT(CASE WHEN is_weak = 1 THEN 1 END) as weak_questions_count,
         COUNT(CASE WHEN is_saved = 1 THEN 1 END) as saved_questions_count
       FROM user_question_stats
       WHERE user_id = ?`
    )
    .get(userId) as any;

  const accuracy =
    progress.total_attempts > 0 ? Math.round((progress.total_correct / progress.total_attempts) * 1000) / 10 : 0;

  // 3. Exam Summary
  const examStats = db
    .prepare(
      `SELECT
         COUNT(*) as total_exams,
         COALESCE(ROUND(AVG(score), 2), 0) as avg_score,
         COALESCE(ROUND(AVG(percentage), 1), 0) as avg_percentage,
         COALESCE(MAX(score), 0) as best_score
       FROM exam_sessions
       WHERE user_id = ? AND status = 'completed'`
    )
    .get(userId) as any;

  // 4. Daily activity (last 14 days)
  const dailyRows = db
    .prepare(
      `SELECT activity_date, questions_answered, correct_answers, exams_completed, flashcards_reviewed, study_seconds, xp_earned
       FROM daily_activity
       WHERE user_id = ? AND activity_date >= date('now', '-13 days')
       ORDER BY activity_date ASC`
    )
    .all(userId) as any[];

  const dailyMap = new Map(dailyRows.map((r) => [r.activity_date, r]));
  const dailySeries: any[] = [];
  for (let i = 13; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const label = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const row = dailyMap.get(key);
    dailySeries.push({
      date: key,
      label,
      questions: row?.questions_answered ?? 0,
      correct: row?.correct_answers ?? 0,
      exams: row?.exams_completed ?? 0,
      flashcards: row?.flashcards_reviewed ?? 0,
      minutes: Math.round((row?.study_seconds ?? 0) / 60),
      xp: row?.xp_earned ?? 0,
    });
  }

  // Weekly rollup (last 7 days)
  const weekly = dailySeries.slice(-7).reduce(
    (acc, d) => ({
      questions: acc.questions + d.questions,
      correct: acc.correct + d.correct,
      exams: acc.exams + d.exams,
      flashcards: acc.flashcards + d.flashcards,
      minutes: acc.minutes + d.minutes,
      xp: acc.xp + d.xp,
    }),
    { questions: 0, correct: 0, exams: 0, flashcards: 0, minutes: 0, xp: 0 }
  );

  // 5. Topic Performance (Weakest & Strongest Topics)
  const topicPerf = db
    .prepare(
      `SELECT t.id, t.name, c.id as chapter_id, c.code as chapter_code, c.title as chapter_title,
              COUNT(DISTINCT q.id) as total_verified_questions,
              COALESCE(SUM(uqs.attempts_count), 0) as attempts,
              COALESCE(SUM(uqs.correct_count), 0) as correct,
              COALESCE(SUM(uqs.wrong_count), 0) as wrong
       FROM topics t
       JOIN chapters c ON c.id = t.chapter_id
       LEFT JOIN questions q ON q.topic_id = t.id AND q.origin_type = 'official' AND q.is_verified = 1
       LEFT JOIN user_question_stats uqs ON uqs.question_id = q.id AND uqs.user_id = ?
       GROUP BY t.id
       ORDER BY c.sort_order ASC, t.sort_order ASC`
    )
    .all(userId) as any[];

  const enrichedTopics = topicPerf.map((t) => ({
    ...t,
    accuracy: t.attempts > 0 ? Math.round((t.correct / t.attempts) * 100) : null,
  }));

  const attemptedTopics = enrichedTopics.filter((t) => t.attempts > 0);
  const weakestTopics = [...attemptedTopics]
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0) || b.wrong - a.wrong)
    .slice(0, 5);
  const strongestTopics = [...attemptedTopics]
    .sort((a, b) => (b.accuracy ?? 0) - (a.accuracy ?? 0) || b.correct - a.correct)
    .slice(0, 5);

  // 6. Chapter Mastery Breakdown
  const chapterPerf = db
    .prepare(
      `SELECT c.id, c.code, c.title,
              COUNT(DISTINCT CASE WHEN q.is_verified = 1 THEN q.id END) as verified_questions,
              COUNT(DISTINCT CASE WHEN uqs.attempts_count > 0 THEN q.id END) as completed_questions,
              COALESCE(SUM(uqs.attempts_count), 0) as attempts,
              COALESCE(SUM(uqs.correct_count), 0) as correct
       FROM chapters c
       LEFT JOIN questions q ON q.chapter_id = c.id AND q.origin_type = 'official'
       LEFT JOIN user_question_stats uqs ON uqs.question_id = q.id AND uqs.user_id = ?
       GROUP BY c.id
       ORDER BY c.sort_order ASC`
    )
    .all(userId) as any[];

  const chaptersSummary = chapterPerf.map((c) => ({
    ...c,
    accuracy: c.attempts > 0 ? Math.round((c.correct / c.attempts) * 100) : 0,
    completion_rate:
      c.verified_questions > 0 ? Math.round((c.completed_questions / c.verified_questions) * 100) : 0,
  }));

  // 7. Personalized Recommendations
  const recommendations: Array<{
    type: 'weak_topic' | 'mistakes' | 'unexplored' | 'exam' | 'flashcard';
    title: string;
    description: string;
    action_label: string;
    route: string;
    priority: 'high' | 'medium' | 'low';
  }> = [];

  if (progress.weak_questions_count > 0) {
    recommendations.push({
      type: 'mistakes',
      title: `Ôn tập ngay ${progress.weak_questions_count} câu hỏi từng làm sai`,
      description: 'Trả lời đúng 2 lần liên tiếp để tự động loại bỏ câu hỏi khỏi danh sách điểm yếu.',
      action_label: 'Ôn câu sai',
      route: '/review-mistakes',
      priority: 'high',
    });
  }

  for (const wt of weakestTopics.filter((t) => (t.accuracy ?? 100) < 75).slice(0, 2)) {
    recommendations.push({
      type: 'weak_topic',
      title: `Củng cố chủ đề yếu: ${wt.name}`,
      description: `Độ chính xác hiện tại ${wt.accuracy}% (${wt.correct}/${wt.attempts} lượt). Nên luyện thêm các câu chính thức thuộc ${wt.chapter_code}.`,
      action_label: 'Luyện chủ đề này',
      route: `/practice?topic_id=${wt.id}`,
      priority: 'high',
    });
  }

  const unexplored = enrichedTopics.find((t) => t.attempts === 0 && t.total_verified_questions > 0);
  if (unexplored) {
    recommendations.push({
      type: 'unexplored',
      title: `Khám phá chủ đề mới: ${unexplored.name}`,
      description: `Bạn chưa luyện câu nào trong ${unexplored.total_verified_questions} câu chính thức của chủ đề này.`,
      action_label: 'Bắt đầu luyện',
      route: `/practice?topic_id=${unexplored.id}`,
      priority: 'medium',
    });
  }

  if (examStats.total_exams === 0) {
    recommendations.push({
      type: 'exam',
      title: 'Thử sức với bài Thi thử Mô phỏng đầu tiên',
      description: 'Làm bài thi 20 câu trong 15 phút để đánh giá năng lực tổng quát trước kỳ thi.',
      action_label: 'Thi thử ngay',
      route: '/exam',
      priority: 'medium',
    });
  }

  // 8. Badges & Recent Exams
  const badges = db
    .prepare('SELECT badge_code, title, description, icon, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC')
    .all(userId);

  const recentExams = db
    .prepare(
      `SELECT id, title, mode, score, percentage, correct_count, total_questions, completed_at
       FROM exam_sessions WHERE user_id = ? AND status = 'completed'
       ORDER BY completed_at DESC LIMIT 5`
    )
    .all(userId);

  const todayStats = dailySeries[dailySeries.length - 1];

  res.json({
    user: {
      xp: req.user!.xp,
      current_streak: req.user!.current_streak,
      longest_streak: req.user!.longest_streak,
      daily_goal: req.user!.daily_goal,
      total_study_seconds: req.user!.total_study_seconds,
      today_questions: todayStats?.questions ?? 0,
    },
    bank: bankStats,
    progress: {
      ...progress,
      accuracy,
    },
    exams: examStats,
    daily_activity: dailySeries,
    weekly_summary: weekly,
    chapters: chaptersSummary,
    weakest_topics: weakestTopics,
    strongest_topics: strongestTopics,
    all_topics: enrichedTopics,
    recommendations,
    badges,
    recent_exams: recentExams,
  });
});

export default router;
