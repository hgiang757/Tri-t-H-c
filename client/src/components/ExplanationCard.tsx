import React from 'react';
import { BookOpen, Lightbulb, AlertCircle, CheckCircle2, FileText } from 'lucide-react';

export interface ExplanationDetail {
  verdict_summary: string;
  user_choice_analysis: string;
  concept_title: string;
  textbook_reference: string;
  textbook_points: string[];
  exam_tip: string;
  source_citation: string;
}

interface ExplanationCardProps {
  detail?: ExplanationDetail | null;
  fallbackText?: string;
  isCorrect?: boolean;
  compact?: boolean;
}

export default function ExplanationCard({ detail, fallbackText, isCorrect, compact = false }: ExplanationCardProps) {
  if (!detail) {
    if (!fallbackText) return null;
    return (
      <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
        {fallbackText}
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* 1. Phân tích trực tiếp câu trả lời */}
      <div className="space-y-1.5">
        <p className="text-slate-800 dark:text-slate-100 font-medium leading-relaxed">
          {detail.verdict_summary}
        </p>

        {detail.user_choice_analysis && (
          <div
            className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 leading-relaxed ${
              isCorrect
                ? 'bg-emerald-100/70 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-100/80 dark:bg-rose-900/35 text-rose-900 dark:text-rose-200'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <span>
              <strong>{isCorrect ? 'Phân tích lựa chọn của bạn: ' : 'Vì sao lựa chọn của bạn chưa đúng: '}</strong>
              {detail.user_choice_analysis}
            </span>
          </div>
        )}
      </div>

      {/* 2. Kiến thức nền tảng theo Giáo trình Triết học Mác - Lênin */}
      <div className="rounded-xl bg-white/90 dark:bg-slate-900/80 border border-indigo-200/80 dark:border-indigo-800/60 p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-indigo-700 dark:text-indigo-300">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Kiến thức Giáo trình: {detail.concept_title}</span>
          </div>
          <span className="inline-flex items-center rounded-md bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 text-[11px] font-medium">
            {detail.textbook_reference}
          </span>
        </div>

        <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 leading-relaxed">
          {detail.textbook_points.map((pt, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-indigo-500 font-bold mt-0.5">•</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 3. Mẹo ghi nhớ & Tránh bẫy thi */}
      {detail.exam_tip && (
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-3.5 py-2.5 text-amber-900 dark:text-amber-200 leading-relaxed">
          <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong>Mẹo ghi nhớ & Tránh bẫy thi: </strong>
            {detail.exam_tip}
          </div>
        </div>
      )}

      {/* 4. Nguồn câu hỏi gốc */}
      {detail.source_citation && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <FileText className="h-3 w-3 shrink-0" />
          <span>{detail.source_citation}</span>
        </div>
      )}
    </div>
  );
}
