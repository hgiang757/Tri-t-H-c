import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from './app.js';
import { resetDbForTest, getDb } from './db/db.js';
import { PHILOSOPHY_CURRICULUM } from './services/classifier.js';
import {
  resetVaultForTest,
  getMasterVaultPath,
  hydrateUsersFromVaultOnStartup,
} from './services/accountVault.js';

function seedTestCurriculum(db: DatabaseSync) {
  const insCh = db.prepare('INSERT OR IGNORE INTO chapters (code, title, description, sort_order) VALUES (?, ?, ?, ?)');
  const getCh = db.prepare('SELECT id FROM chapters WHERE code = ?');
  const insTp = db.prepare('INSERT OR IGNORE INTO topics (chapter_id, name, description, sort_order) VALUES (?, ?, ?, ?)');
  for (const ch of PHILOSOPHY_CURRICULUM) {
    insCh.run(ch.code, ch.title, ch.description, ch.sort_order);
    const chRow = getCh.get(ch.code) as { id: number };
    ch.topics.forEach((tp, idx) => {
      insTp.run(chRow.id, tp.name, tp.description, idx + 1);
    });
  }
}

describe('Triết Học Master — Full-Stack API & Core Logic Verification', () => {
  const app = createApp();
  let adminToken = '';
  let studentToken = '';
  let verifiedQuestionIds: number[] = [];
  let unverifiedQuestionId = 0;

  beforeAll(() => {
    // Ensure GEMINI_API_KEY is unset during fallback testing
    delete process.env.GEMINI_API_KEY;
    resetVaultForTest();
    const db = resetDbForTest(':memory:');
    seedTestCurriculum(db);

    // Seed an Admin account directly for RBAC testing
    const hash = bcrypt.hashSync('AdminTest@123', 10);
    db.prepare(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ('admin.test@triethoc.vn', ?, 'Quản Trị Kiểm Thử', 'admin')`
    ).run(hash);
  });

  it('1. Health endpoint returns ok status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.app).toBe('Triết Học Master');
  });

  it('2. Auth: register student, reject duplicate email, login admin & student, update profile & password', async () => {
    // Register student
    const reg = await request(app).post('/api/auth/register').send({
      email: 'student.test@triethoc.vn',
      password: 'Password123',
      full_name: 'Nguyễn Văn Sinh Viên',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.role).toBe('student');
    studentToken = reg.body.token;

    // Duplicate email rejected
    const dup = await request(app).post('/api/auth/register').send({
      email: 'student.test@triethoc.vn',
      password: 'Password123',
      full_name: 'Trùng Email',
    });
    expect(dup.status).toBe(409);

    // Login admin
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin.test@triethoc.vn',
      password: 'AdminTest@123',
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('admin');
    adminToken = adminLogin.body.token;

    // Profile update
    const prof = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ full_name: 'Nguyễn Triết Học', theme: 'dark', daily_goal: 35 });
    expect(prof.status).toBe(200);
    expect(prof.body.user.full_name).toBe('Nguyễn Triết Học');
    expect(prof.body.user.theme).toBe('dark');
    expect(prof.body.user.daily_goal).toBe(35);

    // Change password & verify login with new password
    const chg = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ current_password: 'Password123', new_password: 'NewPassword456' });
    expect(chg.status).toBe(200);

    const relogin = await request(app).post('/api/auth/login').send({
      email: 'student.test@triethoc.vn',
      password: 'NewPassword456',
      remember_account: true,
    });
    expect(relogin.status).toBe(200);
    expect(relogin.body.remember_token).toBeTruthy();

    // 1-click Quick Login using remembered device token (without password)
    const quick = await request(app).post('/api/auth/quick-login').send({
      email: 'student.test@triethoc.vn',
      remember_token: relogin.body.remember_token,
    });
    expect(quick.status).toBe(200);
    expect(quick.body.token).toBeTruthy();
    expect(quick.body.user.login_count).toBeGreaterThanOrEqual(3);

    // Personal Login History Memory
    const histRes = await request(app)
      .get('/api/auth/login-history')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.my_history.length).toBeGreaterThanOrEqual(3);
    expect(histRes.body.account_memory).toBeUndefined(); // Students don't see site-wide account memory

    // Admin sees full site-wide Login Memory
    const adminHist = await request(app)
      .get('/api/auth/login-history')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminHist.status).toBe(200);
    expect(adminHist.body.account_memory.length).toBeGreaterThanOrEqual(2);
    expect(adminHist.body.system_logins.length).toBeGreaterThanOrEqual(4);

    // Forget remembered device revokes quick-login token
    const forgetRes = await request(app).post('/api/auth/forget-device').send({
      remember_token: relogin.body.remember_token,
    });
    expect(forgetRes.status).toBe(200);

    const revokedQuick = await request(app).post('/api/auth/quick-login').send({
      email: 'student.test@triethoc.vn',
      remember_token: relogin.body.remember_token,
    });
    expect(revokedQuick.status).toBe(401);

    // RBAC: student cannot access admin users list
    const forbidden = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(forbidden.status).toBe(403);

    const adminUsers = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminUsers.status).toBe(200);
    expect(adminUsers.body.users.length).toBeGreaterThanOrEqual(2);
  });

  it('3. Question Importer: JSON, CSV, TXT, XLSX + Vietnamese preservation + duplicate detection + never guess missing answers', async () => {
    // 3a. JSON import (3 official verified + 1 official WITHOUT answer key)
    const jsonPayload = JSON.stringify([
      {
        source_number: 'Câu 1',
        content: 'Vấn đề cơ bản của triết học là mối quan hệ giữa yếu tố nào?',
        options: [
          { key: 'A', text: 'Vật chất và ý thức' },
          { key: 'B', text: 'Kinh tế và chính trị' },
          { key: 'C', text: 'Tự nhiên và xã hội' },
          { key: 'D', text: 'Lý luận và thực tiễn' },
        ],
        correct_answer: 'A',
        explanation: 'Theo Ph. Ăngghen, vấn đề cơ bản lớn của mọi triết học là mối quan hệ giữa tư duy và tồn tại (ý thức và vật chất).',
      },
      {
        source_number: 'Câu 2',
        content: 'Theo triết học Mác - Lênin, nguồn gốc tự nhiên của ý thức bao gồm những yếu tố nào?',
        options: [
          { key: 'A', text: 'Bộ óc người và thế giới khách quan tác động lên bộ óc' },
          { key: 'B', text: 'Lao động và ngôn ngữ' },
          { key: 'C', text: 'Cảm giác và tri giác' },
          { key: 'D', text: 'Thực tiễn và lý luận' },
        ],
        correct_answer: 'A',
      },
      {
        source_number: 'Câu 3',
        content: 'Cơ sở hạ tầng của một hình thái kinh tế - xã hội là gì?',
        options: [
          { key: 'A', text: 'Hệ thống đường sá, cầu cống, điện lực' },
          { key: 'B', text: 'Toàn bộ những quan hệ sản xuất hợp thành cơ cấu kinh tế của xã hội' },
          { key: 'C', text: 'Toàn bộ lực lượng sản xuất của xã hội' },
          { key: 'D', text: 'Nhà nước và pháp luật' },
        ],
        correct_answer: 'B',
      },
      {
        source_number: 'Câu 4 (Chưa có đáp án)',
        content: 'Phạm trù nào dùng để chỉ mối liên hệ bản chất, tất nhiên, phổ biến và lặp đi lặp lại?',
        options: [
          { key: 'A', text: 'Quy luật' },
          { key: 'B', text: 'Bản chất' },
          { key: 'C', text: 'Hiện tượng' },
          { key: 'D', text: 'Nguyên nhân' },
        ],
        correct_answer: null,
      },
    ]);

    const impJson = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('origin_type', 'official')
      .attach('file', Buffer.from(jsonPayload, 'utf-8'), 'bo_de_chinh_thuc.json');

    expect(impJson.status).toBe(201);
    expect(impJson.body.summary.imported_count).toBe(4);
    expect(impJson.body.summary.verified_count).toBe(3);
    expect(impJson.body.summary.needs_verification_count).toBe(1);
    expect(impJson.body.summary.duplicate_count).toBe(0);

    // 3b. Re-importing exact same JSON detects 4 duplicates and imports 0
    const impDup = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('origin_type', 'official')
      .attach('file', Buffer.from(jsonPayload, 'utf-8'), 'bo_de_trung.json');
    expect(impDup.status).toBe(201);
    expect(impDup.body.summary.imported_count).toBe(0);
    expect(impDup.body.summary.duplicate_count).toBe(4);

    // 3c. CSV import (sample origin_type clearly separated)
    const csvContent = [
      'content,A,B,C,D,correct_answer,explanation',
      '"Quy luật lượng - chất chỉ ra điều gì của sự phát triển?","Cách thức của sự phát triển","Nguồn gốc của sự phát triển","Khuynh hướng của sự phát triển","Động lực của sự phát triển","A","Quy luật lượng - chất chỉ ra cách thức vận động, phát triển."',
    ].join('\n');

    const impCsv = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('origin_type', 'sample')
      .attach('file', Buffer.from(csvContent, 'utf-8'), 'sample_test.csv');
    expect(impCsv.status).toBe(201);
    expect(impCsv.body.summary.imported_count).toBe(1);
    expect(impCsv.body.summary.verified_count).toBe(1);

    // 3d. TXT import (1 verified with Đáp án: and 1 unkeyed -> must NOT guess)
    const txtContent = `Câu 10: Triết học ra đời vào khoảng thời gian nào?
A. Thế kỷ VIII - VI TCN
B. Thế kỷ II - I TCN
C. Thế kỷ V SCN
D. Thế kỷ XV SCN
Đáp án: A

Câu 11: Trong phép biện chứng duy vật, phủ định biện chứng có đặc điểm gì?
A. Tính khách quan và tính kế thừa
B. Xóa bỏ hoàn toàn cái cũ
C. Mang tính chủ quan
D. Không liên quan đến cái cũ`;

    const impTxt = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('origin_type', 'official')
      .attach('file', Buffer.from(txtContent, 'utf-8'), 'on_tap.txt');
    expect(impTxt.status).toBe(201);
    expect(impTxt.body.summary.imported_count).toBe(2);
    expect(impTxt.body.summary.verified_count).toBe(1);
    expect(impTxt.body.summary.needs_verification_count).toBe(1);

    // 3e. XLSX import
    const ws = XLSX.utils.json_to_sheet([
      {
        content: 'Nhân tố quyết định nhất trong lực lượng sản xuất là gì?',
        A: 'Người lao động',
        B: 'Công cụ lao động',
        C: 'Đối tượng lao động',
        D: 'Tư liệu sản xuất',
        correct_answer: 'A',
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

    const impXlsx = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('origin_type', 'official')
      .attach('file', xlsxBuf, 'excel_triet.xlsx');
    expect(impXlsx.status).toBe(201);
    expect(impXlsx.body.summary.imported_count).toBe(1);
    expect(impXlsx.body.summary.verified_count).toBe(1);

    // Verify official vs sample separation & verification queue
    const officialList = await request(app)
      .get('/api/questions?origin=official&limit=50')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(officialList.status).toBe(200);
    expect(officialList.body.summary.total_official).toBe(7);
    expect(officialList.body.summary.official_verified).toBe(5);
    expect(officialList.body.summary.official_needs_verification).toBe(2);
    expect(officialList.body.summary.total_sample).toBe(1);

    verifiedQuestionIds = officialList.body.questions
      .filter((q: any) => q.is_verified)
      .map((q: any) => q.id);
    const unverified = officialList.body.questions.find((q: any) => q.needs_verification);
    expect(unverified).toBeTruthy();
    expect(unverified.correct_answer).toBeNull();
    unverifiedQuestionId = unverified.id;

    // Admin validates invalid answer key rejection when editing
    const badEdit = await request(app)
      .put(`/api/questions/${unverifiedQuestionId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ correct_answer: 'Z' });
    expect(badEdit.status).toBe(400);
  });

  it('4. Practice Mode & Review Mistakes Mode: auto-grading, block unverified grading, auto-remove after 2 consecutive correct answers', async () => {
    // Unverified question cannot be auto-graded
    const unvRes = await request(app)
      .post('/api/practice/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ question_id: unverifiedQuestionId, selected_answer: 'A' });
    expect(unvRes.status).toBe(400);

    const qId = verifiedQuestionIds[0];
    // Look up actual correct answer via admin list
    const qList = await request(app)
      .get('/api/questions?origin=official&verified=true&limit=50')
      .set('Authorization', `Bearer ${adminToken}`);
    const targetQ = qList.body.questions.find((q: any) => q.id === qId);
    const wrongAns = targetQ.correct_answer === 'A' ? 'B' : 'A';

    // Submit WRONG answer -> becomes weak question
    const wrongSub = await request(app)
      .post('/api/practice/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ question_id: qId, selected_answer: wrongAns, mode: 'practice', time_spent_seconds: 20 });
    expect(wrongSub.status).toBe(200);
    expect(wrongSub.body.is_correct).toBe(false);
    expect(wrongSub.body.correct_answer).toBe(targetQ.correct_answer);
    expect(wrongSub.body.is_weak).toBe(true);
    expect(wrongSub.body.explanation_detail).toBeTruthy();
    expect(wrongSub.body.explanation_detail.option_analyses.length).toBeGreaterThanOrEqual(2);
    expect(wrongSub.body.explanation_detail.user_choice_analysis).toContain(wrongAns);
    expect(wrongSub.body.explanation_detail.textbook_points.length).toBeGreaterThan(0);

    // Check Review Mistakes list contains it with wrong_count = 1
    const mistakes1 = await request(app)
      .get('/api/practice/mistakes')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(mistakes1.status).toBe(200);
    expect(mistakes1.body.total_weak).toBe(1);
    expect(mistakes1.body.mistakes[0].id).toBe(qId);
    expect(mistakes1.body.mistakes[0].wrong_count).toBe(1);

    // Submit 1st CORRECT answer -> consecutive_correct = 1, still weak
    const corr1 = await request(app)
      .post('/api/practice/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ question_id: qId, selected_answer: targetQ.correct_answer, mode: 'review_mistakes' });
    expect(corr1.status).toBe(200);
    expect(corr1.body.is_correct).toBe(true);
    expect(corr1.body.consecutive_correct).toBe(1);
    expect(corr1.body.is_weak).toBe(true);
    expect(corr1.body.graduated_from_weak).toBe(false);

    // Submit 2nd consecutive CORRECT answer -> automatically graduated from weak list!
    const corr2 = await request(app)
      .post('/api/practice/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ question_id: qId, selected_answer: targetQ.correct_answer, mode: 'review_mistakes' });
    expect(corr2.status).toBe(200);
    expect(corr2.body.is_correct).toBe(true);
    expect(corr2.body.consecutive_correct).toBe(2);
    expect(corr2.body.is_weak).toBe(false);
    expect(corr2.body.graduated_from_weak).toBe(true);

    const mistakes2 = await request(app)
      .get('/api/practice/mistakes')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(mistakes2.body.total_weak).toBe(0);
    expect(mistakes2.body.graduated_count).toBe(1);

    // Bookmark / Save question toggle
    const saveRes = await request(app)
      .post(`/api/questions/${qId}/save`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.is_saved).toBe(true);
  });

  it('5. Exam Simulation Mode: randomized generation, timer, option shuffling, flagging, auto-grading & review', async () => {
    const startRes = await request(app)
      .post('/api/exams/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        mode: 'simulation',
        question_count: 5,
        time_limit_minutes: 15,
        origin: 'official',
        shuffle_options: true,
      });

    expect(startRes.status).toBe(201);
    expect(startRes.body.exam.total_questions).toBe(5);
    expect(startRes.body.exam.time_limit_seconds).toBe(900);
    expect(startRes.body.questions.length).toBe(5);

    const examId = startRes.body.exam.id;
    const answers: Record<string, string> = {};
    for (const q of startRes.body.questions) {
      answers[String(q.question_id)] = 'A';
    }
    const flagged = [startRes.body.questions[0].question_id];

    const subRes = await request(app)
      .post(`/api/exams/${examId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers, flagged, time_spent_seconds: 120 });

    expect(subRes.status).toBe(200);
    expect(subRes.body.result.total_questions).toBe(5);
    expect(subRes.body.result.correct_count + subRes.body.result.wrong_count).toBe(5);
    expect(subRes.body.result.percentage).toBeGreaterThanOrEqual(0);
    expect(subRes.body.result.percentage).toBeLessThanOrEqual(100);
    expect(subRes.body.review.length).toBe(5);
    expect(subRes.body.review[0].is_flagged).toBe(true);
    expect(subRes.body.review[0].explanation).toBeTruthy();

    // Check exam history
    const hist = await request(app)
      .get('/api/exams/history')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(hist.status).toBe(200);
    expect(hist.body.exams.length).toBe(1);
    expect(hist.body.exams[0].id).toBe(examId);
  });

  it('6. Flashcard Mode: create card & SM-2 spaced repetition review', async () => {
    const createFc = await request(app)
      .post('/api/flashcards')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        front: 'Phạm trù Vật chất theo định nghĩa của V.I. Lênin là gì?',
        back: 'Là phạm trù triết học dùng để chỉ thực tại khách quan được đem lại cho con người trong cảm giác.',
        hint: 'Chương 2 — Chủ nghĩa duy vật biện chứng',
      });
    expect(createFc.status).toBe(201);
    const cardId = createFc.body.flashcard.id;

    const listFc = await request(app)
      .get('/api/flashcards')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(listFc.status).toBe(200);
    expect(listFc.body.total).toBeGreaterThanOrEqual(1);

    // Rate "Tốt" (3) twice to confirm SM-2 interval increases 1 -> 3 days
    const rev1 = await request(app)
      .post(`/api/flashcards/${cardId}/review`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 3 });
    expect(rev1.status).toBe(200);
    expect(rev1.body.repetitions).toBe(1);
    expect(rev1.body.interval_days).toBe(1);

    const rev2 = await request(app)
      .post(`/api/flashcards/${cardId}/review`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ rating: 4 });
    expect(rev2.status).toBe(200);
    expect(rev2.body.repetitions).toBe(2);
    expect(rev2.body.interval_days).toBe(3);
  });

  it('7. AI Philosophy Tutor: works cleanly without GEMINI_API_KEY and distinguishes AI-generated vs official questions', async () => {
    const statusRes = await request(app)
      .get('/api/ai/status')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.gemini_configured).toBe(false);
    expect(statusRes.body.mode).toBe('local_knowledge');

    // Ask about official concept -> finds grounded official sources
    const chatRes = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        message: 'Giải thích vấn đề cơ bản của triết học về vật chất và ý thức',
        action_type: 'chat',
      });
    expect(chatRes.status).toBe(200);
    expect(chatRes.body.conversation_id).toBeTruthy();
    expect(chatRes.body.message.provider).toBe('local_knowledge');
    expect(chatRes.body.message.sources.length).toBeGreaterThan(0);
    expect(chatRes.body.message.is_ai_generated_questions).toBe(false);

    // Request supplementary practice questions -> explicitly flagged as AI-generated with disclaimer
    const genRes = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        conversation_id: chatRes.body.conversation_id,
        message: 'Tạo thêm câu hỏi luyện tập bổ trợ về vật chất và ý thức',
        action_type: 'generate_practice',
      });
    expect(genRes.status).toBe(200);
    expect(genRes.body.message.is_ai_generated_questions).toBe(true);
    expect(genRes.body.message.disclaimer).toContain('KHÔNG thay thế đáp án chính thức');
  });

  it('8. Learning Analytics Dashboard: aggregates bank stats, accuracy, exams, streaks & recommendations', async () => {
    const dash = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.bank.official_total).toBe(7);
    expect(dash.body.bank.sample_total).toBe(1);
    expect(dash.body.progress.total_attempts).toBeGreaterThanOrEqual(8);
    expect(dash.body.exams.total_exams).toBe(1);
    expect(dash.body.daily_activity.length).toBe(14);
    expect(dash.body.chapters.length).toBe(3);
    expect(Array.isArray(dash.body.recommendations)).toBe(true);
  });

  it('9. Database Persistence: file-backed SQLite preserves data across reconnects & seeded production DB integrity', () => {
    const tmpFile = path.join(os.tmpdir(), `philosophy_master_persist_${Date.now()}.db`);
    try {
      const db1 = resetDbForTest(tmpFile);
      seedTestCurriculum(db1);
      db1.prepare("INSERT INTO users (email, password_hash, full_name, role) VALUES ('persist@test.vn', 'hash', 'Persist User', 'student')").run();
      db1.close();

      // Reopen directly to prove data persisted to disk
      const db2 = new DatabaseSync(tmpFile);
      const user = db2.prepare("SELECT email, full_name FROM users WHERE email = 'persist@test.vn'").get() as any;
      expect(user).toBeTruthy();
      expect(user.full_name).toBe('Persist User');
      db2.close();
    } finally {
      for (const suffix of ['', '-wal', '-shm']) {
        const p = tmpFile + suffix;
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
    }

    // Verify actual seeded production database contains all imported official PDFs without guessing missing answers
    const prodDbPath = path.resolve(process.cwd(), 'data/philosophy_master.db');
    if (fs.existsSync(prodDbPath)) {
      const prodDb = new DatabaseSync(prodDbPath, { open: true });
      const stats = prodDb
        .prepare(
          `SELECT
             SUM(CASE WHEN origin_type = 'official' THEN 1 ELSE 0 END) as official_total,
             SUM(CASE WHEN origin_type = 'official' AND is_verified = 1 THEN 1 ELSE 0 END) as official_verified,
             SUM(CASE WHEN origin_type = 'official' AND needs_verification = 1 THEN 1 ELSE 0 END) as official_unverified,
             SUM(CASE WHEN origin_type = 'sample' THEN 1 ELSE 0 END) as sample_total
           FROM questions`
        )
        .get() as any;
      expect(stats.official_total).toBeGreaterThanOrEqual(1300);
      expect(stats.official_verified).toBe(stats.official_total);
      expect(stats.official_unverified).toBe(0);
      expect(stats.sample_total).toBeGreaterThanOrEqual(5);

      // Ensure ZERO unverified questions have a silently guessed correct_answer
      const guessed = prodDb
        .prepare('SELECT COUNT(*) as cnt FROM questions WHERE needs_verification = 1 AND correct_answer IS NOT NULL')
        .get() as { cnt: number };
      expect(guessed.cnt).toBe(0);
      prodDb.close();
    }
  });

  it('10. Explanation Engine accuracy: avoids Chapter-1 hijack on Chapter 2 & 3 questions and contrasts distractors', async () => {
    const { generateDetailedExplanation } = await import('./services/explanationEngine.js');
    const detailCh2 = generateDetailedExplanation({
      content: '“Khoảng giới hạn mà ở đó sự thay đổi về lượng chưa làm thay đổi căn bản về chất của sự vật” được gọi là gì?',
      options: [
        { key: 'A', text: 'Bước nhảy' },
        { key: 'B', text: 'Điểm nút' },
        { key: 'C', text: 'Độ' },
        { key: 'D', text: 'Lượng' },
      ],
      correctAnswer: 'C',
      selectedAnswer: 'A',
      isCorrect: false,
      chapterTitle: 'Chương 2: Chủ nghĩa duy vật biện chứng',
      topicName: 'Ba quy luật cơ bản của Phép biện chứng',
    });

    expect(detailCh2.concept_title).toContain('Lượng – Chất');
    expect(detailCh2.option_analyses.length).toBe(4);
    expect(detailCh2.option_analyses.find((o) => o.key === 'C')?.is_correct).toBe(true);
    expect(detailCh2.option_analyses.find((o) => o.key === 'A')?.analysis).toContain('Bước nhảy');
    expect(detailCh2.user_choice_analysis).toContain('Bước nhảy');
  });

  it('11. Master Server Account Vault persists accounts across DB deletion/reset and restores on login', async () => {
    const freshDb = resetDbForTest(':memory:');
    seedTestCurriculum(freshDb);
    resetVaultForTest();

    const regRes = await request(app)
      .post('/api/auth/register')
      .set('X-Device-Id', 'dev-laptop-alpha')
      .send({
        email: 'vault.user@triethoc.vn',
        password: 'VaultPassword123',
        full_name: 'Trần Đám Mây',
      });
    expect(regRes.status).toBe(201);

    const vaultPath = getMasterVaultPath();
    expect(fs.existsSync(vaultPath)).toBe(true);
    const vaultRaw = fs.readFileSync(vaultPath, 'utf8');
    expect(vaultRaw).toContain('vault.user@triethoc.vn');

    const statusRes = await request(app).get('/api/auth/vault-status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.hmac_valid).toBe(true);
    expect(statusRes.body.total_accounts).toBeGreaterThanOrEqual(1);

    // Simulate another server node / ephemeral restart where local SQLite lost the user record
    const db = getDb();
    db.prepare("DELETE FROM users WHERE email = 'vault.user@triethoc.vn'").run();
    const gone = db.prepare("SELECT id FROM users WHERE email = 'vault.user@triethoc.vn'").get();
    expect(gone).toBeUndefined();

    // Login from another device hydrates automatically from Master Vault
    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', 'dev-phone-beta')
      .send({
        email: 'vault.user@triethoc.vn',
        password: 'VaultPassword123',
        force_takeover: true,
      });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('vault.user@triethoc.vn');
    expect(loginRes.body.user.full_name).toBe('Trần Đám Mây');

    // Direct startup hydration test
    db.prepare("DELETE FROM users WHERE email = 'vault.user@triethoc.vn'").run();
    hydrateUsersFromVaultOnStartup();
    const restored = db.prepare("SELECT email, full_name FROM users WHERE email = 'vault.user@triethoc.vn'").get() as any;
    expect(restored?.full_name).toBe('Trần Đám Mây');
  });

  it('12. Anti-Multi-Device Protection blocks cloned tokens, rejects concurrent logins without takeover, and kicks old session', async () => {
    const devA = 'dev-browser-one-111';
    const devB = 'dev-browser-two-222';
    const devC = 'dev-browser-three-333';

    const reg = await request(app)
      .post('/api/auth/register')
      .set('X-Device-Id', devA)
      .send({
        email: 'single.device@triethoc.vn',
        password: 'DeviceLock123',
        full_name: 'Phạm Đơn Thiết Bị',
      });
    expect(reg.status).toBe(201);
    const tokenA = reg.body.token;

    // Cloned tokenA used from Device B -> immediately blocked with DEVICE_MISMATCH
    const clonedOnB = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('X-Device-Id', devB);
    expect(clonedOnB.status).toBe(401);
    expect(clonedOnB.body.code).toBe('DEVICE_MISMATCH');

    // Cloned tokenA stripped of X-Device-Id -> immediately blocked
    const strippedHeader = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(strippedHeader.status).toBe(401);
    expect(strippedHeader.body.code).toBe('DEVICE_MISMATCH');

    // Device B login attempt while Device A is active without force_takeover -> blocked 409 DEVICE_IN_USE
    const blockedB = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', devB)
      .send({
        email: 'single.device@triethoc.vn',
        password: 'DeviceLock123',
      });
    expect(blockedB.status).toBe(409);
    expect(blockedB.body.code).toBe('DEVICE_IN_USE');
    expect(blockedB.body.active_device?.device_label).toBeTruthy();

    // Device B login WITH force_takeover -> succeeds and kicks Device A
    const takeoverB = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', devB)
      .send({
        email: 'single.device@triethoc.vn',
        password: 'DeviceLock123',
        force_takeover: true,
      });
    expect(takeoverB.status).toBe(200);
    expect(takeoverB.body.session_took_over).toBe(true);
    const tokenB = takeoverB.body.token;

    // Device B works
    const okB = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenB}`)
      .set('X-Device-Id', devB);
    expect(okB.status).toBe(200);

    // Device A old token is now kicked with SESSION_CONFLICT_KICKED
    const kickedA = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('X-Device-Id', devA);
    expect(kickedA.status).toBe(401);
    expect(kickedA.body.code).toBe('SESSION_CONFLICT_KICKED');

    // Revoke other sessions upgrades token on Device B and invalidates old tokenB
    const revokeRes = await request(app)
      .post('/api/auth/revoke-other-sessions')
      .set('Authorization', `Bearer ${tokenB}`)
      .set('X-Device-Id', devB);
    expect(revokeRes.status).toBe(200);
    const refreshedTokenB = revokeRes.body.token;

    const staleB = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenB}`)
      .set('X-Device-Id', devB);
    expect(staleB.status).toBe(401);

    const validRefreshedB = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${refreshedTokenB}`)
      .set('X-Device-Id', devB);
    expect(validRefreshedB.status).toBe(200);

    // Logout on Device B releases lock cleanly so Device C logs in without conflict
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${refreshedTokenB}`)
      .set('X-Device-Id', devB);
    expect(logoutRes.status).toBe(200);

    const cleanC = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', devC)
      .send({
        email: 'single.device@triethoc.vn',
        password: 'DeviceLock123',
      });
    expect(cleanC.status).toBe(200);
  });

  it('13. Dedicated Manager Account (gianghaha123) login & User Management CRUD (create, edit, reset password, delete from DB & Vault)', async () => {
    const db = getDb();
    const mgrHash = bcrypt.hashSync('gianghaha123', 10);
    db.prepare(
      `INSERT OR IGNORE INTO users (email, password_hash, full_name, role, avatar_color, daily_goal)
       VALUES ('gianghaha123', ?, 'Quản lý Hệ thống (gianghaha123)', 'admin', '#7c3aed', 30)`
    ).run(mgrHash);

    const mgrLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', 'dev-mgr-portal-1')
      .send({
        email: 'gianghaha123',
        password: 'gianghaha123',
      });
    expect(mgrLogin.status).toBe(200);
    expect(mgrLogin.body.user.role).toBe('admin');
    const mgrToken = mgrLogin.body.token;

    // Create new user (with username without @)
    const createRes = await request(app)
      .post('/api/auth/users')
      .set('Authorization', `Bearer ${mgrToken}`)
      .set('X-Device-Id', 'dev-mgr-portal-1')
      .send({
        email: 'hocvien_moi',
        full_name: 'Học Viên Mới',
        password: 'UserPass123',
        role: 'student',
        daily_goal: 25,
      });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.user.id;
    expect(createRes.body.user.email).toBe('hocvien_moi');

    // Edit user
    const editRes = await request(app)
      .patch(`/api/auth/users/${createdId}`)
      .set('Authorization', `Bearer ${mgrToken}`)
      .set('X-Device-Id', 'dev-mgr-portal-1')
      .send({ full_name: 'Học Viên Đã Sửa', role: 'admin', daily_goal: 40 });
    expect(editRes.status).toBe(200);
    expect(editRes.body.user.full_name).toBe('Học Viên Đã Sửa');
    expect(editRes.body.user.role).toBe('admin');

    // Reset password and verify login with new password
    const resetRes = await request(app)
      .post(`/api/auth/users/${createdId}/reset-password`)
      .set('Authorization', `Bearer ${mgrToken}`)
      .set('X-Device-Id', 'dev-mgr-portal-1')
      .send({ new_password: 'ResetPass456', revoke_sessions: true });
    expect(resetRes.status).toBe(200);

    const newUserLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', 'dev-user-fresh-1')
      .send({ email: 'hocvien_moi', password: 'ResetPass456' });
    expect(newUserLogin.status).toBe(200);

    // Delete user & confirm removed from both SQLite and Master Vault (no zombie restore)
    const delRes = await request(app)
      .delete(`/api/auth/users/${createdId}`)
      .set('Authorization', `Bearer ${mgrToken}`)
      .set('X-Device-Id', 'dev-mgr-portal-1');
    expect(delRes.status).toBe(200);

    const vaultContent = fs.readFileSync(getMasterVaultPath(), 'utf8');
    expect(vaultContent).not.toContain('hocvien_moi');

    hydrateUsersFromVaultOnStartup();
    const shouldBeGone = db.prepare("SELECT id FROM users WHERE email = 'hocvien_moi'").get();
    expect(shouldBeGone).toBeUndefined();
  });

  it('14. Encrypted Vault Export/Import survives full Render container wipe & supports concurrent multi-user multi-device logins', async () => {
    const db1 = resetDbForTest(':memory:');
    seedTestCurriculum(db1);
    resetVaultForTest();

    // Seed manager account
    const bcryptMod = await import('bcryptjs');
    db1.prepare(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ('gianghaha123', ?, 'Quản lý Hệ thống', 'admin')`
    ).run(bcryptMod.default.hashSync('gianghaha123', 10));

    // Multiple different students register & log in simultaneously from different devices
    const userAReg = await request(app)
      .post('/api/auth/register')
      .set('X-Device-Id', 'iphone-student-a')
      .send({ email: 'student.a@triethoc.vn', password: 'PasswordA123', full_name: 'Sinh Viên A' });
    expect(userAReg.status).toBe(201);

    const userBReg = await request(app)
      .post('/api/auth/register')
      .set('X-Device-Id', 'laptop-student-b')
      .send({ email: 'student.b@triethoc.vn', password: 'PasswordB123', full_name: 'Sinh Viên B' });
    expect(userBReg.status).toBe(201);

    // Both students can use their tokens concurrently from different devices
    const [meA, meB] = await Promise.all([
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${userAReg.body.token}`).set('X-Device-Id', 'iphone-student-a'),
      request(app).get('/api/auth/me').set('Authorization', `Bearer ${userBReg.body.token}`).set('X-Device-Id', 'laptop-student-b'),
    ]);
    expect(meA.status).toBe(200);
    expect(meB.status).toBe(200);

    // Manager exports AES-256-GCM encrypted vault backup
    const mgrLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', 'mgr-browser-1')
      .send({ email: 'gianghaha123', password: 'gianghaha123' });
    expect(mgrLogin.status).toBe(200);

    const exportRes = await request(app)
      .get('/api/auth/admin/vault-export')
      .set('Authorization', `Bearer ${mgrLogin.body.token}`)
      .set('X-Device-Id', 'mgr-browser-1');
    expect(exportRes.status).toBe(200);
    expect(exportRes.body.format).toBe('pm-encrypted-vault-v1');
    const encryptedBackup = exportRes.body;

    // Simulate COMPLETE Render Free container wipe (brand new empty SQLite DB + brand new empty Vault path)
    const db2 = resetDbForTest(':memory:');
    seedTestCurriculum(db2);
    resetVaultForTest();
    db2.prepare(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ('gianghaha123', ?, 'Quản lý Hệ thống', 'admin')`
    ).run(bcryptMod.default.hashSync('gianghaha123', 10));

    const mgrLoginAfterWipe = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', 'mgr-browser-2')
      .send({ email: 'gianghaha123', password: 'gianghaha123' });
    expect(mgrLoginAfterWipe.status).toBe(200);

    // Restore encrypted backup
    const importRes = await request(app)
      .post('/api/auth/admin/vault-import')
      .set('Authorization', `Bearer ${mgrLoginAfterWipe.body.token}`)
      .set('X-Device-Id', 'mgr-browser-2')
      .send(encryptedBackup);
    expect(importRes.status).toBe(200);
    expect(importRes.body.summary.imported_count).toBeGreaterThanOrEqual(3);

    // Both students can immediately log in after container wipe!
    const loginAAfterWipe = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', 'android-student-a-new')
      .send({ email: 'student.a@triethoc.vn', password: 'PasswordA123', force_takeover: true });
    expect(loginAAfterWipe.status).toBe(200);
    expect(loginAAfterWipe.body.user.full_name).toBe('Sinh Viên A');

    const loginBAfterWipe = await request(app)
      .post('/api/auth/login')
      .set('X-Device-Id', 'ipad-student-b-new')
      .send({ email: 'student.b@triethoc.vn', password: 'PasswordB123', force_takeover: true });
    expect(loginBAfterWipe.status).toBe(200);
    expect(loginBAfterWipe.body.user.full_name).toBe('Sinh Viên B');
  });

  afterAll(() => {
    const testVault = getMasterVaultPath();
    try {
      if (fs.existsSync(testVault)) fs.unlinkSync(testVault);
      if (fs.existsSync(`${testVault}.lock`)) fs.unlinkSync(`${testVault}.lock`);
    } catch {
      // ignore
    }
    resetVaultForTest(null);
    try {
      getDb().close();
    } catch {
      // ignore
    }
  });
});
