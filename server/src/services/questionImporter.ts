import fs from 'node:fs';
import path from 'node:path';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { parse as parseCsv } from 'csv-parse/sync';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { normalizeVietnameseText } from './vietnameseEncoding.js';
import {
  classifyPhilosophyQuestion,
  computeQuestionHash,
  buildReferenceExplanation,
} from './classifier.js';
import { getDb } from '../db/db.js';

export interface ParsedQuestionDraft {
  source_number: string;
  source_file: string;
  content: string;
  options: Array<{ key: string; text: string }>;
  correct_answer: string | null;
  explanation: string;
  chapter_hint?: string;
  topic_hint?: string;
  difficulty_hint?: 'easy' | 'medium' | 'hard';
  question_type: 'single_choice' | 'multi_choice' | 'short_answer';
  needs_verification: boolean;
  is_verified: boolean;
  validation_notes: string[];
}

export interface ImportSummary {
  batch_id: number;
  filename: string;
  file_type: string;
  origin_type: 'official' | 'sample';
  total_parsed: number;
  imported_count: number;
  duplicate_count: number;
  needs_verification_count: number;
  verified_count: number;
  warnings: string[];
}

function validateDraft(draft: ParsedQuestionDraft): ParsedQuestionDraft {
  const notes: string[] = [...draft.validation_notes];
  const validKeys = new Set(draft.options.map((o) => o.key.toUpperCase()));

  if (draft.question_type !== 'short_answer') {
    if (draft.options.length < 2) {
      notes.push('Thiếu phương án trả lời (cần ít nhất 2 lựa chọn).');
      draft.needs_verification = true;
      draft.is_verified = false;
    }

    if (!draft.correct_answer || draft.correct_answer.trim() === '') {
      // CRITICAL: Never silently guess missing correct answers!
      draft.correct_answer = null;
      draft.needs_verification = true;
      draft.is_verified = false;
      notes.push('Chưa có đáp án đúng trong tệp nguồn — cần quản trị viên xác minh thủ công.');
    } else {
      const cleanedKeys = draft.correct_answer
        .toUpperCase()
        .split(/[,;\s]+/)
        .map((k) => k.replace(/[^A-Z]/g, ''))
        .filter(Boolean);

      const allValid = cleanedKeys.length > 0 && cleanedKeys.every((k) => validKeys.has(k));
      if (!allValid) {
        notes.push(
          `Đáp án gốc "${draft.correct_answer}" không khớp với danh sách lựa chọn (${Array.from(validKeys).join(', ')}) — cần xác minh.`
        );
        draft.correct_answer = null;
        draft.needs_verification = true;
        draft.is_verified = false;
      } else {
        draft.correct_answer = cleanedKeys.join(',');
        if (cleanedKeys.length > 1) draft.question_type = 'multi_choice';
        draft.needs_verification = false;
        draft.is_verified = true;
      }
    }
  } else {
    if (!draft.correct_answer) {
      draft.needs_verification = true;
      draft.is_verified = false;
    }
  }

  draft.validation_notes = notes;
  return draft;
}

export function parsePlainTextQuestions(rawText: string, sourceFile: string): ParsedQuestionDraft[] {
  const text = normalizeVietnameseText(rawText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const drafts: ParsedQuestionDraft[] = [];

  let currentChapter = '';
  let current: {
    num: string;
    stem: string[];
    options: Array<{ key: string; text: string[] }>;
    answer: string | null;
    explanation: string[];
    chapter: string;
  } | null = null;

  const flush = () => {
    if (!current) return;
    const content = current.stem.join(' ').replace(/\s+/g, ' ').trim();
    const options = current.options.map((o) => ({
      key: o.key.toUpperCase(),
      text: o.text.join(' ').replace(/\s+/g, ' ').trim(),
    }));
    if (content && options.length >= 2) {
      drafts.push(
        validateDraft({
          source_number: current.num,
          source_file: sourceFile,
          content,
          options,
          correct_answer: current.answer,
          explanation: current.explanation.join(' ').trim(),
          chapter_hint: current.chapter || undefined,
          question_type: 'single_choice',
          needs_verification: !current.answer,
          is_verified: Boolean(current.answer),
          validation_notes: [],
        })
      );
    }
    current = null;
  };

  for (const line of lines) {
    if (/^Chương\s+\d+/i.test(line)) {
      currentChapter = line;
      continue;
    }

    const qMatch = line.match(/^(?:Câu\s*)?(\d+\*?)\s*[:.]\s+(.+)$/i);
    if (qMatch) {
      flush();
      current = {
        num: `Câu ${qMatch[1]}`,
        stem: [qMatch[2]],
        options: [],
        answer: null,
        explanation: [],
        chapter: currentChapter,
      };
      continue;
    }

    if (!current) continue;

    const ansMatch = line.match(/^(?:Đáp án|ĐA|Answer|Key)\s*[:.-]\s*([A-Ea-e](?:\s*,\s*[A-Ea-e])*)/i);
    if (ansMatch) {
      current.answer = ansMatch[1].toUpperCase().replace(/\s+/g, '');
      continue;
    }

    const expMatch = line.match(/^(?:Giải thích|Explanation|Ghi chú)\s*[:.-]\s*(.+)$/i);
    if (expMatch) {
      current.explanation.push(expMatch[1]);
      continue;
    }

    const optMatch = line.match(/^(\*?)([A-Ea-e])\s*[.):]\s*(.+)$/);
    if (optMatch) {
      const isMarkedCorrect = optMatch[1] === '*';
      const key = optMatch[2].toUpperCase();
      current.options.push({ key, text: [optMatch[3].trim()] });
      if (isMarkedCorrect) {
        current.answer = key;
      }
      continue;
    }

    if (current.explanation.length > 0) {
      current.explanation.push(line);
    } else if (current.options.length > 0) {
      current.options[current.options.length - 1].text.push(line);
    } else {
      current.stem.push(line);
    }
  }
  flush();
  return drafts;
}

export async function parsePdfBuffer(buffer: Buffer, sourceFile: string): Promise<ParsedQuestionDraft[]> {
  const data = new Uint8Array(buffer);
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;
  let fullText = '';
  const detectedBoldItalicByLine: Array<{ text: string; isBoldItalic: boolean }> = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    await page.getOperatorList();
    const tc = await page.getTextContent();

    const fontMeta: Record<string, { bold: boolean; italic: boolean }> = {};
    for (const item of tc.items as any[]) {
      if (item.fontName && !fontMeta[item.fontName]) {
        let name = item.fontName;
        try {
          const obj = page.commonObjs.get(item.fontName);
          if (obj && obj.name) name = obj.name;
        } catch {
          // ignore
        }
        const lower = String(name).toLowerCase();
        fontMeta[item.fontName] = {
          bold: lower.includes('bold') || lower.includes('bd') || lower.includes('black'),
          italic: lower.includes('italic') || lower.includes('oblique') || lower.includes('bi') || lower.includes('it'),
        };
      }
    }

    const rows: Array<{ y: number; items: Array<{ str: string; x: number; width: number; bi: boolean }> }> = [];
    for (const raw of tc.items as any[]) {
      if (typeof raw.str !== 'string' || !raw.str) continue;
      const x = raw.transform[4];
      const y = raw.transform[5];
      const width = typeof raw.width === 'number' ? raw.width : raw.str.length * 4.5;
      const meta = fontMeta[raw.fontName] || { bold: false, italic: false };
      let row = rows.find((r) => Math.abs(r.y - y) <= 3.5);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ str: raw.str, x, width, bi: meta.bold && meta.italic });
    }
    rows.sort((a, b) => b.y - a.y);

    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      let joined = '';
      let prevEnd: number | null = null;
      let biChars = 0;
      let totalChars = 0;
      for (const it of row.items) {
        if (prevEnd !== null && it.x - prevEnd > 2.2 && !joined.endsWith(' ') && !it.str.startsWith(' ')) {
          joined += ' ';
        }
        joined += it.str;
        prevEnd = it.x + it.width;
        const len = it.str.trim().length;
        totalChars += len;
        if (it.bi) biChars += len;
      }
      const normalized = normalizeVietnameseText(joined).replace(/\s+/g, ' ').trim();
      if (normalized) {
        const isBI = totalChars > 0 && biChars / totalChars >= 0.45;
        const optPrefix = normalized.match(/^([A-Ea-e])\s*[.)]\s*(.+)$/);
        if (optPrefix && isBI) {
          fullText += `*${optPrefix[1].toUpperCase()}. ${optPrefix[2]}\n`;
        } else {
          fullText += `${normalized}\n`;
        }
        detectedBoldItalicByLine.push({ text: normalized, isBoldItalic: isBI });
      }
    }
  }

  return parsePlainTextQuestions(fullText, sourceFile);
}

export async function parseDocxBuffer(buffer: Buffer, sourceFile: string): Promise<ParsedQuestionDraft[]> {
  // Convert to HTML first so we can detect bold/underlined answer choices!
  const htmlResult = await mammoth.convertToHtml({ buffer });
  const html = htmlResult.value;
  // Convert paragraphs to lines; mark options wrapped in <u> or <strong><em> as *A.
  const paraMatches = html.match(/<(?:p|li)[^>]*>[\s\S]*?<\/(?:p|li)>/gi) || [];
  const lines: string[] = [];

  for (const p of paraMatches) {
    const plain = p.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim();
    if (!plain) continue;
    const hasAnswerEmphasis =
      /<u>\s*[A-Ea-e]\s*[.)]?<\/u>/i.test(p) ||
      /<strong>\s*<em>/i.test(p) ||
      /<em>\s*<strong>/i.test(p);

    const optMatch = plain.match(/^([A-Ea-e])\s*[.):]\s*(.+)$/);
    if (optMatch && hasAnswerEmphasis) {
      lines.push(`*${optMatch[1].toUpperCase()}. ${optMatch[2]}`);
    } else {
      lines.push(plain);
    }
  }

  if (lines.length === 0) {
    const raw = await mammoth.extractRawText({ buffer });
    return parsePlainTextQuestions(raw.value, sourceFile);
  }
  return parsePlainTextQuestions(lines.join('\n'), sourceFile);
}

function parseTabularRows(rows: Record<string, any>[], sourceFile: string): ParsedQuestionDraft[] {
  const drafts: ParsedQuestionDraft[] = [];

  for (let idx = 0; idx < rows.length; idx++) {
    const row = rows[idx];
    const lowerMap: Record<string, string> = {};
    for (const [k, v] of Object.entries(row)) {
      lowerMap[k.trim().toLowerCase()] = String(v ?? '').trim();
    }

    const pick = (...keys: string[]) => {
      for (const k of keys) {
        if (lowerMap[k] !== undefined && lowerMap[k] !== '') return lowerMap[k];
      }
      return '';
    };

    const content = normalizeVietnameseText(
      pick('question', 'content', 'câu hỏi', 'cau hoi', 'nội dung', 'noi dung', 'đề bài')
    );
    if (!content) continue;

    const options: Array<{ key: string; text: string }> = [];
    const optCols: Array<[string, string[]]> = [
      ['A', ['a', 'option_a', 'đáp án a', 'dap an a', 'lựa chọn a', 'lua chon a']],
      ['B', ['b', 'option_b', 'đáp án b', 'dap an b', 'lựa chọn b', 'lua chon b']],
      ['C', ['c', 'option_c', 'đáp án c', 'dap an c', 'lựa chọn c', 'lua chon c']],
      ['D', ['d', 'option_d', 'đáp án d', 'dap an d', 'lựa chọn d', 'lua chon d']],
      ['E', ['e', 'option_e', 'đáp án e', 'dap an e', 'lựa chọn e', 'lua chon e']],
    ];
    for (const [key, cols] of optCols) {
      const val = normalizeVietnameseText(pick(...cols));
      if (val) options.push({ key, text: val });
    }

    const rawAns = pick('correct_answer', 'answer', 'key', 'đáp án', 'dap an', 'đáp án đúng', 'dap an dung');
    const explanation = normalizeVietnameseText(pick('explanation', 'giải thích', 'giai thich', 'note', 'ghi chú'));
    const chapterHint = normalizeVietnameseText(pick('chapter', 'chương', 'chuong'));
    const topicHint = normalizeVietnameseText(pick('topic', 'chủ đề', 'chu de'));
    const diffRaw = pick('difficulty', 'độ khó', 'do kho').toLowerCase();
    const diffHint: 'easy' | 'medium' | 'hard' | undefined =
      diffRaw === 'easy' || diffRaw === 'dễ'
        ? 'easy'
        : diffRaw === 'hard' || diffRaw === 'khó'
          ? 'hard'
          : diffRaw === 'medium' || diffRaw === 'trung bình'
            ? 'medium'
            : undefined;
    const sourceNum = pick('source_number', 'stt', 'số câu', 'ma cau', 'id') || `Dòng ${idx + 2}`;

    drafts.push(
      validateDraft({
        source_number: sourceNum,
        source_file: sourceFile,
        content,
        options,
        correct_answer: rawAns || null,
        explanation,
        chapter_hint: chapterHint || undefined,
        topic_hint: topicHint || undefined,
        difficulty_hint: diffHint,
        question_type: options.length >= 2 ? 'single_choice' : 'short_answer',
        needs_verification: !rawAns,
        is_verified: Boolean(rawAns),
        validation_notes: [],
      })
    );
  }
  return drafts;
}

export function parseExcelBuffer(buffer: Buffer, sourceFile: string): ParsedQuestionDraft[] {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[sheetName], { defval: '' });
  return parseTabularRows(rows, sourceFile);
}

export function parseCsvBuffer(buffer: Buffer, sourceFile: string): ParsedQuestionDraft[] {
  const text = buffer.toString('utf-8').replace(/^\uFEFF/, '');
  const rows = parseCsv(text, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  }) as Record<string, any>[];
  return parseTabularRows(rows, sourceFile);
}

export function parseJsonBuffer(buffer: Buffer, sourceFile: string): ParsedQuestionDraft[] {
  const raw = JSON.parse(buffer.toString('utf-8').replace(/^\uFEFF/, ''));
  const items: any[] = Array.isArray(raw) ? raw : Array.isArray(raw?.questions) ? raw.questions : [];
  const drafts: ParsedQuestionDraft[] = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const content = normalizeVietnameseText(String(it.content || it.question || it['câu_hỏi'] || '')).trim();
    if (!content) continue;

    let options: Array<{ key: string; text: string }> = [];
    if (Array.isArray(it.options)) {
      options = it.options
        .map((o: any, idx: number) =>
          typeof o === 'string'
            ? { key: String.fromCharCode(65 + idx), text: normalizeVietnameseText(o).trim() }
            : {
                key: String(o.key || String.fromCharCode(65 + idx)).toUpperCase(),
                text: normalizeVietnameseText(String(o.text || o.value || '')).trim(),
              }
        )
        .filter((o: any) => o.text);
    } else if (it.options && typeof it.options === 'object') {
      options = Object.entries(it.options)
        .map(([k, v]) => ({ key: k.toUpperCase(), text: normalizeVietnameseText(String(v)).trim() }))
        .filter((o) => o.text);
    }

    const ans = it.correct_answer ?? it.answer ?? null;
    drafts.push(
      validateDraft({
        source_number: String(it.source_number || `Câu ${i + 1}`),
        source_file: String(it.source_file || sourceFile),
        content,
        options,
        correct_answer: ans ? String(ans).trim() : null,
        explanation: normalizeVietnameseText(String(it.explanation || '')).trim(),
        chapter_hint: it.chapter ? String(it.chapter) : undefined,
        topic_hint: it.topic ? String(it.topic) : undefined,
        difficulty_hint: ['easy', 'medium', 'hard'].includes(it.difficulty) ? it.difficulty : undefined,
        question_type:
          it.question_type === 'short_answer' || options.length === 0
            ? 'short_answer'
            : it.question_type === 'multi_choice'
              ? 'multi_choice'
              : 'single_choice',
        needs_verification: Boolean(it.needs_verification || !ans),
        is_verified: Boolean(it.is_verified && ans),
        validation_notes: [],
      })
    );
  }
  return drafts;
}

export async function parseUploadedFile(
  buffer: Buffer,
  filename: string
): Promise<{ fileType: string; drafts: ParsedQuestionDraft[] }> {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case '.pdf':
      return { fileType: 'pdf', drafts: await parsePdfBuffer(buffer, filename) };
    case '.docx':
      return { fileType: 'docx', drafts: await parseDocxBuffer(buffer, filename) };
    case '.xlsx':
    case '.xls':
      return { fileType: 'xlsx', drafts: parseExcelBuffer(buffer, filename) };
    case '.csv':
      return { fileType: 'csv', drafts: parseCsvBuffer(buffer, filename) };
    case '.json':
      return { fileType: 'json', drafts: parseJsonBuffer(buffer, filename) };
    case '.txt':
    case '.md':
      return { fileType: 'txt', drafts: parsePlainTextQuestions(buffer.toString('utf-8'), filename) };
    default:
      throw new Error(`Định dạng tệp "${ext}" chưa được hỗ trợ. Hỗ trợ: PDF, DOCX, XLSX, CSV, TXT, JSON.`);
  }
}

export function commitParsedDrafts(
  drafts: ParsedQuestionDraft[],
  filename: string,
  fileType: string,
  originType: 'official' | 'sample',
  uploadedBy: number | null
): ImportSummary {
  const db = getDb();
  const chapters = db.prepare('SELECT id, code FROM chapters').all() as Array<{ id: number; code: string }>;
  const topics = db.prepare('SELECT id, chapter_id, name FROM topics').all() as Array<{
    id: number;
    chapter_id: number;
    name: string;
  }>;

  const chapterMap = new Map(chapters.map((c) => [c.code, c.id]));
  const topicMap = new Map(topics.map((t) => [`${t.chapter_id}::${t.name}`, t.id]));

  const batchResult = db
    .prepare(
      `INSERT INTO import_batches (filename, file_type, origin_type, total_parsed, uploaded_by)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(filename, fileType, originType, drafts.length, uploadedBy);
  const batchId = Number(batchResult.lastInsertRowid);

  const checkDupStmt = db.prepare('SELECT id, is_verified, origin_type FROM questions WHERE content_hash = ? LIMIT 1');
  const upgradeUnverifiedStmt = db.prepare(
    `UPDATE questions SET correct_answer = ?, explanation = ?, is_verified = 1, needs_verification = 0, updated_at = datetime('now')
     WHERE id = ?`
  );
  const insertStmt = db.prepare(
    `INSERT INTO questions (
      source_number, source_file, origin_type, import_batch_id, chapter_id, topic_id,
      difficulty, question_type, content, options_json, correct_answer, explanation,
      needs_verification, is_verified, content_hash, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  let importedCount = 0;
  let duplicateCount = 0;
  let needsVerificationCount = 0;
  let verifiedCount = 0;
  const warnings: string[] = [];

  for (const draft of drafts) {
    const hash = computeQuestionHash(draft.content, draft.options);
    const existing = checkDupStmt.get(hash) as
      | { id: number; is_verified: number; origin_type: string }
      | undefined;

    if (existing) {
      // If existing question was unverified and new import HAS a verified answer key, upgrade it cleanly!
      if (!existing.is_verified && draft.is_verified && draft.correct_answer && existing.origin_type === originType) {
        const cls = classifyPhilosophyQuestion(draft.content, draft.options, draft.chapter_hint, draft.topic_hint);
        const exp =
          draft.explanation ||
          buildReferenceExplanation(draft.content, draft.options, draft.correct_answer, cls.topicName, draft.source_file);
        upgradeUnverifiedStmt.run(draft.correct_answer, exp, existing.id);
        verifiedCount++;
      } else {
        duplicateCount++;
      }
      continue;
    }

    const cls = classifyPhilosophyQuestion(draft.content, draft.options, draft.chapter_hint, draft.topic_hint);
    const chapterId = chapterMap.get(cls.chapterCode) ?? chapters[0]?.id ?? null;
    const topicId = chapterId ? topicMap.get(`${chapterId}::${cls.topicName}`) ?? null : null;
    const difficulty = draft.difficulty_hint ?? cls.difficulty;
    const explanation =
      draft.explanation ||
      (draft.is_verified
        ? buildReferenceExplanation(draft.content, draft.options, draft.correct_answer, cls.topicName, draft.source_file)
        : '');

    insertStmt.run(
      draft.source_number,
      draft.source_file,
      originType,
      batchId,
      chapterId,
      topicId,
      difficulty,
      draft.question_type,
      draft.content,
      JSON.stringify(draft.options),
      draft.correct_answer,
      explanation,
      draft.needs_verification ? 1 : 0,
      draft.is_verified ? 1 : 0,
      hash,
      uploadedBy
    );

    importedCount++;
    if (draft.needs_verification) {
      needsVerificationCount++;
    } else if (draft.is_verified) {
      verifiedCount++;
    }
  }

  db.prepare(
    `UPDATE import_batches
     SET imported_count = ?, duplicate_count = ?, needs_verification_count = ?
     WHERE id = ?`
  ).run(importedCount, duplicateCount, needsVerificationCount, batchId);

  if (drafts.length === 0) {
    warnings.push('Không trích xuất được câu hỏi nào từ tệp. Vui lòng kiểm tra định dạng hoặc xem tệp có phải bản scan ảnh không.');
  }
  if (needsVerificationCount > 0) {
    warnings.push(
      `Có ${needsVerificationCount} câu hỏi chưa có đáp án xác thực và đã được đưa vào hàng đợi "Cần xác minh đáp án" (hệ thống không tự ý đoán đáp án).`
    );
  }

  return {
    batch_id: batchId,
    filename,
    file_type: fileType,
    origin_type: originType,
    total_parsed: drafts.length,
    imported_count: importedCount,
    duplicate_count: duplicateCount,
    needs_verification_count: needsVerificationCount,
    verified_count: verifiedCount,
    warnings,
  };
}
