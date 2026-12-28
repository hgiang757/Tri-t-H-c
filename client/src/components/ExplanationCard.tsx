import React, { useState } from 'react';
import { BookOpen, Lightbulb, AlertCircle, CheckCircle2, FileText, ListChecks, ChevronDown, ChevronUp, XCircle } from 'lucide-react';

export interface OptionAnalysisItem {
  key: string;
  text: string;
  is_correct: boolean;
  is_selected: boolean;
  analysis: string;
}

export interface ExplanationDetail {
  verdict_summary: string;
  user_choice_analysis: string;
  option_analyses?: OptionAnalysisItem[];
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

function renderBoldText(text: string): React.ReactNode[] {
  const parts = (text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-800 dark:text-slate-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function ExplanationCard({ detail, fallbackText, isCorrect, compact = false }: ExplanationCardProps) {
  const [showAllOptions, setShowAllOptions] = useState(!compact);

  if (!detail) {
    if (!fallbackText) return null;
    return (
      <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
        {fallbackText}
      </div>
    );
  }

  const options = detail.option_analyses || [];

  return (
    <div className={`space-y-3 ${compact ? 'text-xs' : 'text-sm'}`}>
      {/* 1. Giải thích trọng tâm câu hỏi */}
      <div className="space-y-2">
        <p className="text-slate-800 dark:text-slate-100 font-medium leading-relaxed">
          {renderBoldText(detail.verdict_summary)}
        </p>

        {detail.user_choice_analysis && (
          <div
            className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 leading-relaxed ${
              isCorrect
                ? 'bg-emerald-100/75 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200'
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
              {renderBoldText(detail.user_choice_analysis)}
            </span>
          </div>
        )}
      </div>

      {/* 2. Phân tích từng phương án A, B, C, D */}
      {options.length > 0 && (
        <div className="rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/70 p-3.5 space-y-2">
          <button
            type="button"
            onClick={() => setShowAllOptions((s) => !s)}
            className="w-full flex items-center justify-between text-left font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              Đối chiếu từng phương án ({options.length} lựa chọn)
            </span>
            {showAllOptions ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
          </button>

          {showAllOptions && (
            <div className="space-y-1.5 pt-1">
              {options.map((opt) => (
                <div
                  key={opt.key}
                  className={`rounded-lg px-3 py-2 border leading-relaxed ${
                    opt.is_correct
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200/90 dark:border-emerald-800/70'
                      : opt.is_selected
                        ? 'bg-rose-50/80 dark:bg-rose-950/35 border-rose-200/90 dark:border-rose-800/70'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="shrink-0 mt-0.5">
                      {opt.is_correct ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-500/80 dark:text-rose-400/80" />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        <span>{opt.key}. {opt.text}</span>
                        {opt.is_selected && !opt.is_correct && (
                          <span className="ml-2 inline-block rounded bg-rose-200/80 dark:bg-rose-800/70 text-rose-900 dark:text-rose-100 px-1.5 py-0.5 text-[10px] font-bold">
                            Bạn đã chọn
                          </span>
                        )}
                        {opt.is_correct && (
                          <span className="ml-2 inline-block rounded bg-emerald-200/80 dark:bg-emerald-800/70 text-emerald-900 dark:text-emerald-100 px-1.5 py-0.5 text-[10px] font-bold">
                            Đáp án đúng
                          </span>
                        )}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 mt-0.5">{renderBoldText(opt.analysis)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Kiến thức nền tảng theo Giáo trình Triết học Mác - Lênin */}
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
              <span>{renderBoldText(pt)}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 4. Mẹo ghi nhớ & Tránh bẫy thi */}
      {detail.exam_tip && (
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 px-3.5 py-2.5 text-amber-900 dark:text-amber-200 leading-relaxed">
          <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong>Mẹo ghi nhớ & Tránh bẫy thi: </strong>
            {renderBoldText(detail.exam_tip)}
          </div>
        </div>
      )}

      {/* 5. Nguồn câu hỏi gốc */}
      {detail.source_citation && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <FileText className="h-3 w-3 shrink-0" />
          <span>{detail.source_citation}</span>
        </div>
      )}
    </div>
  );
}
