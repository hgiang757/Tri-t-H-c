import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Send,
  BookOpen,
  Scale,
  FileText,
  Lightbulb,
  HelpCircle,
  Plus,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { loadPageCache, savePageCache } from '../lib/pageCache';

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="rounded bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.5 text-xs font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMarkdown({ content, isUser }: { content: string; isUser?: boolean }) {
  if (isUser) {
    return <div className="text-sm leading-relaxed whitespace-pre-line">{content}</div>;
  }
  const lines = content.split('\n');
  return (
    <div className="text-sm leading-relaxed space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (/^---+$/.test(trimmed)) {
          return <hr key={i} className="my-2 border-slate-200 dark:border-slate-700" />;
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={i} className="text-sm font-bold text-indigo-700 dark:text-indigo-300 pt-1">
              {renderInlineMarkdown(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={i} className="text-base font-bold text-slate-900 dark:text-white pt-1.5">
              {renderInlineMarkdown(trimmed.slice(3))}
            </h3>
          );
        }
        if (/^[-•]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-indigo-500 font-bold shrink-0">•</span>
              <span className="flex-1">{renderInlineMarkdown(trimmed.replace(/^[-•]\s+/, ''))}</span>
            </div>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="border-l-2 border-indigo-400 pl-3 py-0.5 text-xs text-slate-600 dark:text-slate-300 italic"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </blockquote>
          );
        }
        return <p key={i}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

const QUICK_PROMPTS = [
  {
    label: 'Giải thích Vật chất (Lênin)',
    action: 'chat' as const,
    prompt: 'Hãy giải thích dễ hiểu định nghĩa Vật chất của V.I.Lênin và các điểm bẫy hay gặp khi thi trắc nghiệm.',
    icon: BookOpen,
  },
  {
    label: 'So sánh Duy vật & Duy tâm',
    action: 'compare' as const,
    prompt: 'Hãy so sánh rõ ràng Chủ nghĩa duy vật và Chủ nghĩa duy tâm, Biện chứng và Siêu hình kèm ví dụ dễ nhớ.',
    icon: Scale,
  },
  {
    label: 'Tóm tắt 3 Chương trọng tâm',
    action: 'summarize' as const,
    prompt: 'Tóm tắt ngắn gọn cấu trúc 3 chương môn Triết học Mác - Lênin để ôn thi nhanh.',
    icon: FileText,
  },
  {
    label: 'Mẹo ghi nhớ 3 Quy luật',
    action: 'mnemonic' as const,
    prompt: 'Cho tôi mẹo ghi nhớ nhanh 3 quy luật cơ bản của phép biện chứng duy vật và 5 hình thức vận động.',
    icon: Lightbulb,
  },
  {
    label: 'Tạo câu hỏi luyện tập bổ sung',
    action: 'generate_practice' as const,
    prompt: 'Tạo câu hỏi luyện tập bổ sung về chủ đề Cơ sở hạ tầng và Kiến trúc thượng tầng dựa trên ngân hàng chính thức.',
    icon: HelpCircle,
  },
];

export const AiTutorPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const cached = loadPageCache<any>('ai_tutor', user?.id);

  const [status, setStatus] = useState<any>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(cached?.activeConvId ?? null);
  const [messages, setMessages] = useState<any[]>(cached?.messages || []);
  const [input, setInput] = useState<string>(cached?.input || '');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    savePageCache('ai_tutor', user?.id, {
      activeConvId,
      messages,
      input,
    });
  }, [user?.id, activeConvId, messages, input]);

  useEffect(() => {
    apiRequest('/ai/status').then(setStatus).catch(() => {});
    apiRequest<{ conversations: any[] }>('/ai/conversations')
      .then((d) => setConversations(d.conversations || []))
      .catch(() => {});
  }, []);

  const sendMessage = async (
    text: string,
    actionType: 'chat' | 'explain_question' | 'compare' | 'summarize' | 'generate_practice' | 'mnemonic' = 'chat',
    questionId?: number
  ) => {
    if (!text.trim() || sending) return;
    setSending(true);
    const optimisticUser = { id: Date.now(), role: 'user', content: text.trim() };
    setMessages((prev) => [...prev, optimisticUser]);
    setInput('');

    try {
      const data = await apiRequest('/ai/chat', {
        method: 'POST',
        body: {
          conversation_id: activeConvId,
          message: text.trim(),
          action_type: actionType,
          question_id: questionId ?? null,
        },
      });
      setActiveConvId(data.conversation_id);
      setMessages((prev) => [...prev, data.message]);
      apiRequest<{ conversations: any[] }>('/ai/conversations')
        .then((d) => setConversations(d.conversations || []))
        .catch(() => {});
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'assistant', content: `Lỗi: ${err.message}`, sources: [] },
      ]);
    } finally {
      setSending(false);
    }
  };

  // Handle deep-link from Practice/Exam/Mistakes: /ai-tutor?question_id=123
  useEffect(() => {
    const qId = searchParams.get('question_id');
    if (qId) {
      searchParams.delete('question_id');
      setSearchParams(searchParams, { replace: true });
      sendMessage(
        `Hãy phân tích chi tiết câu hỏi ID #${qId} trong ngân hàng chính thức, giải thích vì sao đáp án đó đúng và các đáp án khác sai.`,
        'explain_question',
        Number(qId)
      );
    }
  }, [searchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const openConversation = async (id: number) => {
    setActiveConvId(id);
    const data = await apiRequest(`/ai/conversations/${id}/messages`);
    setMessages(data.messages || []);
  };

  return (
    <div className="space-y-4">
      {/* Header + Provider Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Sparkles className="h-6 w-6 text-violet-600" />
            Trợ lý Học tập Triết học AI
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Tra cứu trực tiếp từ Ngân hàng câu hỏi chính thức của bạn, giải thích dễ hiểu và phân biệt rõ nội dung AI tạo bổ sung.
          </p>
        </div>

        {status && (
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              status.gemini_configured
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300'
            }`}
          >
            <Info className="h-4 w-4 shrink-0" />
            {status.gemini_configured
              ? `Gemini AI (${status.model}) đã sẵn sàng`
              : 'Chế độ Trợ lý Tra cứu Nội bộ (Không cần API Key)'}
          </div>
        )}
      </div>

      {/* Main Chat Container */}
      <div className="grid lg:grid-cols-4 gap-4 min-h-[600px]">
        {/* Conversation History Sidebar */}
        <div className="lg:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col gap-3">
          <button
            onClick={() => {
              setActiveConvId(null);
              setMessages([]);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-3 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Cuộc trò chuyện mới
          </button>

          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
            Lịch sử hỏi đáp ({conversations.length})
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 max-h-[480px]">
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-400 px-1">Chưa có lịch sử trò chuyện.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => openConversation(c.id)}
                  className={`w-full text-left rounded-xl px-3 py-2 text-xs font-medium truncate transition cursor-pointer ${
                    activeConvId === c.id
                      ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.title}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
          {/* Messages Viewport */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 max-h-[520px]">
            {messages.length === 0 ? (
              <div className="py-8 text-center space-y-5">
                <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="space-y-1.5 max-w-lg mx-auto">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Bạn cần giải thích khái niệm Triết học nào hôm nay?
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mọi câu trả lời đều tự động đối chiếu với Ngân hàng câu hỏi chính thức của bạn và gắn nhãn nguồn rõ ràng.
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto pt-2">
                  {QUICK_PROMPTS.map((qp) => {
                    const Icon = qp.icon;
                    return (
                      <button
                        key={qp.label}
                        onClick={() => sendMessage(qp.prompt, qp.action)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-indigo-400 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                      >
                        <Icon className="h-3.5 w-3.5 text-indigo-500" />
                        {qp.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl p-4 space-y-3 ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {m.role === 'assistant' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 px-2 py-0.5 text-[10px] font-bold">
                          <Sparkles className="h-3 w-3" />
                          {m.provider === 'gemini' ? 'Gemini AI' : 'Trợ lý Tra cứu Nội bộ'}
                        </span>
                        {m.is_ai_generated_questions && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 text-[10px] font-bold">
                            <ShieldAlert className="h-3 w-3" />
                            Câu hỏi bổ sung AI tạo — KHÔNG thay thế đáp án chính thức
                          </span>
                        )}
                      </div>
                    )}

                    <FormattedMarkdown content={m.content} isUser={m.role === 'user'} />

                    {/* Grounded Official Source Citations */}
                    {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          Nguồn tham chiếu từ Ngân hàng câu hỏi chính thức ({m.sources.length}):
                        </div>
                        <div className="grid sm:grid-cols-2 gap-1.5">
                          {m.sources.slice(0, 4).map((s: any) => (
                            <div
                              key={s.id}
                              className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 text-[11px]"
                            >
                              <div className="flex items-center justify-between gap-1 font-bold text-indigo-600 dark:text-indigo-400">
                                <span>{s.source_number}</span>
                                {s.is_verified ? (
                                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                                    <CheckCircle2 className="h-3 w-3" /> ĐA: {s.correct_answer}
                                  </span>
                                ) : (
                                  <span className="text-amber-600">Chờ xác minh</span>
                                )}
                              </div>
                              <div className="text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">{s.content}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Đang đối chiếu ngân hàng câu hỏi chính thức và phân tích...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="border-t border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-2.5 bg-slate-50/70 dark:bg-slate-950/40"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi Triết học, khái niệm cần so sánh hoặc yêu cầu tóm tắt chương..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 transition cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Gửi
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
