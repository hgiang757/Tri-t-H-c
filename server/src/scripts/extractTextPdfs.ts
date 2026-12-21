import fs from 'node:fs';
import path from 'node:path';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { normalizeVietnameseText } from '../services/vietnameseEncoding.js';

export interface ExtractedQuestion {
  source_number: string;
  source_file: string;
  content: string;
  options: Array<{ key: string; text: string }>;
  correct_answer: string | null;
  explanation: string;
  question_type: 'single_choice' | 'multi_choice' | 'short_answer';
  needs_verification: boolean;
  is_verified: boolean;
}

interface LineSpan {
  text: string;
  fontName: string;
  isBoldItalic: boolean;
  isBold: boolean;
  x: number;
  y: number;
  width: number;
}

interface TextLine {
  y: number;
  text: string;
  spans: LineSpan[];
  hasBoldItalic: boolean;
  majorityBoldItalic: boolean;
}

async function getLinesFromPdf(filePath: string, forcedEncoding: 'vni' | 'tcvn3') {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;
  const allLines: Array<{ page: number; line: TextLine }> = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    await page.getOperatorList();
    const tc = await page.getTextContent();

    const fontMeta: Record<string, { name: string; bold: boolean; italic: boolean }> = {};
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
          name,
          bold: lower.includes('bold') || lower.includes('bd') || lower.includes('black') || lower.includes('medi'),
          italic: lower.includes('italic') || lower.includes('oblique') || lower.includes('bi') || lower.includes('it') || lower.includes('slant'),
        };
      }
    }

    // Group items by Y coordinate (within 3.5pt tolerance)
    const rows: Array<{ y: number; items: LineSpan[] }> = [];
    for (const raw of tc.items as any[]) {
      if (typeof raw.str !== 'string') continue;
      const str = raw.str;
      if (str === '' && !raw.hasEOL) continue;
      const x = raw.transform[4];
      const y = raw.transform[5];
      const width = typeof raw.width === 'number' ? raw.width : str.length * 4.5;
      const meta = fontMeta[raw.fontName] || { name: raw.fontName || '', bold: false, italic: false };
      const span: LineSpan = {
        text: str,
        fontName: meta.name,
        isBold: meta.bold,
        isBoldItalic: meta.bold && meta.italic,
        x,
        y,
        width,
      };

      let row = rows.find((r) => Math.abs(r.y - y) <= 3.5);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push(span);
    }

    rows.sort((a, b) => b.y - a.y);

    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      let joined = '';
      let prevEndX: number | null = null;
      let boldItalicChars = 0;
      let totalAlphaChars = 0;

      for (const sp of row.items) {
        const t = sp.text;
        if (!t) continue;
        if (prevEndX !== null && sp.x - prevEndX > 2.2 && !joined.endsWith(' ') && !t.startsWith(' ')) {
          joined += ' ';
        }
        joined += t;
        prevEndX = sp.x + sp.width;
        const trimmedLen = t.trim().length;
        if (trimmedLen > 0) {
          totalAlphaChars += trimmedLen;
          if (sp.isBoldItalic) boldItalicChars += trimmedLen;
        }
      }

      const unicodeText = normalizeVietnameseText(joined, forcedEncoding)
        .replace(/\s+/g, ' ')
        .trim();

      if (!unicodeText) continue;
      allLines.push({
        page: p,
        line: {
          y: row.y,
          text: unicodeText,
          spans: row.items,
          hasBoldItalic: boldItalicChars > 0,
          majorityBoldItalic: totalAlphaChars > 0 && boldItalicChars / totalAlphaChars >= 0.45,
        },
      });
    }
  }
  return allLines;
}

export async function extractPdf141(filePath: string): Promise<ExtractedQuestion[]> {
  const lines = await getLinesFromPdf(filePath, 'vni');
  const sourceFile = 'Trắc nghiệm Triết học Mác - Lênin (141 câu có đáp án).pdf';
  const questions: ExtractedQuestion[] = [];

  let currentQ: {
    num: string;
    stemParts: string[];
    options: Array<{ key: string; textParts: string[]; isCorrect: boolean }>;
  } | null = null;

  const flush = () => {
    if (!currentQ) return;
    const stem = currentQ.stemParts.join(' ').replace(/\s+/g, ' ').trim();
    const opts = currentQ.options.map((o, idx) => ({
      key: o.key || String.fromCharCode(65 + idx),
      text: o.textParts.join(' ').replace(/\s+/g, ' ').trim(),
      isCorrect: o.isCorrect,
    }));
    const correctOpts = opts.filter((o) => o.isCorrect);
    const correctAnswer = correctOpts.length === 1 ? correctOpts[0].key : null;

    if (stem && opts.length >= 2) {
      questions.push({
        source_number: `Câu ${currentQ.num}`,
        source_file: sourceFile,
        content: stem,
        options: opts.map(({ key, text }) => ({ key, text })),
        correct_answer: correctAnswer,
        explanation: '',
        question_type: 'single_choice',
        needs_verification: !correctAnswer,
        is_verified: Boolean(correctAnswer),
      });
    }
    currentQ = null;
  };

  for (const { line } of lines) {
    const txt = line.text;
    if (/^Trang\s+\d+$/i.test(txt)) continue;
    if (/^CÂU HỎI TRẮC NGHIỆM$/i.test(txt) || /^MÔN TRIẾT HỌC MÁC\s*-\s*LÊNIN$/i.test(txt)) continue;
    if (/^_+\*+_+$/.test(txt)) continue;

    const qMatch = txt.match(/^Câu\s*(\d+)\s*[:.]\s*(.*)$/i);
    if (qMatch) {
      flush();
      currentQ = {
        num: qMatch[1],
        stemParts: qMatch[2] ? [qMatch[2]] : [],
        options: [],
      };
      continue;
    }

    if (!currentQ) continue;

    // Explicit lettered option: a) b) c) d)
    const optMatch = txt.match(/^([a-e])\s*[).]\s*(.*)$/i);
    if (optMatch) {
      currentQ.options.push({
        key: optMatch[1].toUpperCase(),
        textParts: [optMatch[2]],
        isCorrect: line.majorityBoldItalic,
      });
      continue;
    }

    // Some questions in PDF 3 (e.g. Câu 1, 4, 5, 7) have unlettered options indented at x >= 100!
    const firstX = line.spans.find((s) => s.text.trim())?.x ?? 0;
    if (firstX >= 98) {
      // Check if it's a continuation of previous option (smaller vertical gap or wrapped line)
      // In PDF 3, unlettered options each start with a capital letter after stem, or continuation if indented differently
      const lastOpt = currentQ.options[currentQ.options.length - 1];
      const startsNewUnletteredOption =
        currentQ.options.length === 0 ||
        (lastOpt &&
          lastOpt.isCorrect !== line.majorityBoldItalic) ||
        (lastOpt &&
          !currentQ.options[0].textParts[0]?.startsWith('a)') &&
          /^[A-ZÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/.test(txt) &&
          firstX >= 105 &&
          firstX <= 120 &&
          !txt.startsWith('Của '));

      // Wait: if previous option was lettered (e.g. a), b), c)), then this indented line is a wrapped continuation of that option!
      const isLetteredMode = currentQ.options.length > 0 && currentQ.options.some((o) => o.key !== '');
      if (isLetteredMode && lastOpt) {
        lastOpt.textParts.push(txt);
        if (line.majorityBoldItalic) lastOpt.isCorrect = true;
      } else if (!isLetteredMode && currentQ.options.length > 0 && lastOpt) {
        // Unlettered mode (Câu 1, 4, 5, 7): check vertical gap vs font change
        // If same bold-italic flag AND doesn't look like a brand-new standalone sentence, append
        if (lastOpt.isCorrect === line.majorityBoldItalic && !/^(Nguồn gốc|Quan hệ|Duy vật|Duy tâm|Nhị nguyên)/.test(txt)) {
          lastOpt.textParts.push(txt);
        } else {
          currentQ.options.push({
            key: '',
            textParts: [txt],
            isCorrect: line.majorityBoldItalic,
          });
        }
      } else {
        currentQ.options.push({
          key: '',
          textParts: [txt],
          isCorrect: line.majorityBoldItalic,
        });
      }
    } else if (currentQ.options.length === 0) {
      currentQ.stemParts.push(txt);
    } else {
      // Continuation of last option
      const lastOpt = currentQ.options[currentQ.options.length - 1];
      lastOpt.textParts.push(txt);
      if (line.majorityBoldItalic) lastOpt.isCorrect = true;
    }
  }
  flush();
  return questions;
}

export async function extractPdf868(filePath: string): Promise<ExtractedQuestion[]> {
  const lines = await getLinesFromPdf(filePath, 'tcvn3');
  const sourceFile = '868 Câu hỏi Triết học Mác - Lênin (Bản gốc).pdf';
  const questions: ExtractedQuestion[] = [];

  let currentQ: {
    num: string;
    stemParts: string[];
    options: Array<{ key: string; textParts: string[] }>;
    explicitAnswer: string | null;
    shortAnswer: string;
  } | null = null;

  const flush = () => {
    if (!currentQ) return;
    const stem = currentQ.stemParts.join(' ').replace(/\s+/g, ' ').trim();
    const opts = currentQ.options.map((o) => ({
      key: o.key,
      text: o.textParts.join(' ').replace(/\s+/g, ' ').trim(),
    }));

    if (stem && opts.length >= 2) {
      // Verify explicit answer matches an option key
      let validAns: string | null = null;
      if (currentQ.explicitAnswer) {
        const normalizedKey = currentQ.explicitAnswer.toUpperCase();
        if (opts.some((o) => o.key === normalizedKey)) {
          validAns = normalizedKey;
        }
      }
      questions.push({
        source_number: `Câu ${currentQ.num}`,
        source_file: sourceFile,
        content: stem,
        options: opts,
        correct_answer: validAns,
        explanation: '',
        question_type: 'single_choice',
        needs_verification: !validAns,
        is_verified: Boolean(validAns),
      });
    } else if (stem && currentQ.shortAnswer) {
      questions.push({
        source_number: `Câu ${currentQ.num}`,
        source_file: sourceFile,
        content: stem,
        options: [],
        correct_answer: currentQ.shortAnswer.trim(),
        explanation: currentQ.shortAnswer.trim(),
        question_type: 'short_answer',
        needs_verification: false,
        is_verified: true,
      });
    }
    currentQ = null;
  };

  for (const { line } of lines) {
    const txt = line.text;
    if (/^\d{1,3}$/.test(txt)) continue; // Page number
    if (/^Câu hỏi triết học Mác\s*-\s*Lênin$/i.test(txt)) continue;
    if (/^[.,\s]+$/.test(txt)) continue;
    // Ignore corrupted answer fragments like ", b, c." or ", b." (never guess!)
    if (/^,\s*[a-e](\s*,\s*[a-e])*\s*\.?$/i.test(txt)) continue;

    const qMatch = txt.match(/^Câu\s*(\d+\*?)\s*[:.]?\s+(.*)$/i);
    if (qMatch) {
      flush();
      currentQ = {
        num: qMatch[1],
        stemParts: [qMatch[2]],
        options: [],
        explicitAnswer: null,
        shortAnswer: '',
      };
      continue;
    }

    if (!currentQ) continue;

    // Check explicit "Đáp án: ..."
    const ansMatch = txt.match(/^Đáp án\s*[:.]\s*(.+)$/i);
    if (ansMatch) {
      const val = ansMatch[1].trim();
      const singleLetter = val.match(/^([a-e])\.?$/i);
      if (singleLetter) {
        currentQ.explicitAnswer = singleLetter[1].toUpperCase();
      } else {
        currentQ.shortAnswer = (currentQ.shortAnswer ? currentQ.shortAnswer + ' ' : '') + val;
      }
      continue;
    }

    if (currentQ.shortAnswer) {
      currentQ.shortAnswer += ' ' + txt;
      continue;
    }

    // Handle two options on the same line, e.g. "a. Italia b. Đức" or "a) Đức; b) Pháp; c) Balan; d) Italia"
    const multiOptParts = txt.split(/(?=(?:^|\s)[a-g][.)]\s+)/i).filter((s) => s.trim());
    const startsWithOption = /^[a-g]\s*[.)]\s*/i.test(txt) || /^[a-g]\s+Thời kỳ/i.test(txt);

    if (startsWithOption) {
      if (multiOptParts.length > 1 && multiOptParts.every((p) => /^[a-g][.)]\s*/i.test(p.trim()))) {
        for (const part of multiOptParts) {
          const m = part.trim().match(/^([a-g])[.)]\s*(.*)$/i);
          if (m) {
            let key = m[1].toUpperCase();
            if (key === 'G') key = 'E';
            currentQ.options.push({ key, textParts: [m[2].replace(/;$/, '').trim()] });
          }
        }
      } else {
        const m = txt.match(/^([a-g])(?:[.)]|\s+)\s*(.*)$/i);
        if (m) {
          let key = m[1].toUpperCase();
          if (key === 'G') key = 'E';
          currentQ.options.push({ key, textParts: [m[2].trim()] });
        }
      }
      continue;
    }

    if (currentQ.options.length === 0) {
      currentQ.stemParts.push(txt);
    } else {
      currentQ.options[currentQ.options.length - 1].textParts.push(txt);
    }
  }
  flush();
  return questions;
}

// Run standalone when invoked directly
if (process.argv[1] && process.argv[1].includes('extractTextPdfs')) {
  const uploadDir = 'C:/Users/Admin/.gemini/antigravity/brain/d9e054b1-083a-4030-88cf-773f2143090b/.user_uploaded';
  const outDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(outDir, { recursive: true });

  const q141 = await extractPdf141(path.join(uploadDir, 'media_1797824505318_7382980f.pdf'));
  const verified141 = q141.filter((q) => q.is_verified).length;
  console.log(`PDF 141: Extracted ${q141.length} questions, ${verified141} verified with exact bold-italic answers!`);
  const unverified141 = q141.filter((q) => !q.is_verified);
  if (unverified141.length > 0) {
    console.log('Unverified in PDF 141:', unverified141.map((q) => q.source_number));
  }
  console.log('Sample Q1:', JSON.stringify(q141[0], null, 2));
  console.log('Sample Q141:', JSON.stringify(q141[q141.length - 1], null, 2));
  fs.writeFileSync(path.join(outDir, 'official_pdf_141.json'), JSON.stringify(q141, null, 2), 'utf-8');

  const q868 = await extractPdf868(path.join(uploadDir, 'media_1797824505318_8480d147.pdf'));
  const verified868 = q868.filter((q) => q.is_verified).length;
  console.log(`PDF 868: Extracted ${q868.length} questions (${verified868} verified, ${q868.length - verified868} marked needs_verification)`);
  console.log('Sample 868 Q1:', JSON.stringify(q868[0], null, 2));
  console.log('Sample 868 Q8:', JSON.stringify(q868[7], null, 2));
  fs.writeFileSync(path.join(outDir, 'official_pdf_868.json'), JSON.stringify(q868, null, 2), 'utf-8');
}
