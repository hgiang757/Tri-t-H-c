import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Database,
  Upload,
  Plus,
  Search,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  BookOpen,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ExplanationCard from '../components/ExplanationCard';

export const QuestionBankPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<'all' | 'verify' | 'import'>(
    searchParams.get('tab') === 'verify' ? 'verify' : 'all'
  );
  const [questions, setQuestions] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [sourceFiles, setSourceFiles] = useState<any[]>([]);
  const [chapters, setChapters] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 1 });

  // Filters
  const [origin, setOrigin] = useState<'official' | 'sample' | 'all'>('official');
  const [chapterId, setChapterId] = useState('');
  const [sourceFile, setSourceFile] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Import state
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importOrigin, setImportOrigin] = useState<'official' | 'sample'>('official');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [importError, setImportError] = useState('');

  // Add/Edit Modal state
  const [editingQ, setEditingQ] = useState<any | null>(null);
  const [isCreateModal, setIsCreateModal] = useState(false);
  const [expandedExplanations, setExpandedExplanations] = useState<Record<number, boolean>>({});

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('limit', '15');
      qs.set('origin', origin);
      if (tab === 'verify') qs.set('needs_verification', 'true');
      if (chapterId) qs.set('chapter_id', chapterId);
      if (sourceFile) qs.set('source_file', sourceFile);
      if (search.trim()) qs.set('search', search.trim());

      const data = await apiRequest(`/questions?${qs.toString()}`);
      setQuestions(data.questions || []);
      setPagination(data.pagination || { page: 1, total: 0, total_pages: 1 });
      setSummary(data.summary || {});
      setSourceFiles(data.source_files || []);
    } finally {
      setLoading(false);
    }
  }, [page, origin, tab, chapterId, sourceFile, search]);

  useEffect(() => {
    apiRequest<{ chapters: any[] }>('/questions/chapters').then((d) => setChapters(d.chapters || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    if (tab === 'import' && isAdmin) {
      apiRequest<{ batches: any[] }>('/questions/imports/history')
        .then((d) => setBatches(d.batches || []))
        .catch(() => {});
    }
  }, [tab, isAdmin]);

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    setImportError('');
    setImportResult(null);
    try {
      const fd = new FormData();
      fd.append('file', importFile);
      fd.append('origin_type', importOrigin);
      const data = await apiRequest('/questions/import', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setImportResult(data.summary);
      setImportFile(null);
      loadQuestions();
      apiRequest<{ batches: any[] }>('/questions/imports/history')
        .then((d) => setBatches(d.batches || []))
        .catch(() => {});
    } catch (err: any) {
      setImportError(err.message);
    } finally {
      setImporting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bạn có chắc muốn xóa vĩnh viễn câu hỏi này khỏi ngân hàng?')) return;
    await apiRequest(`/questions/${id}`, { method: 'DELETE' });
    loadQuestions();
  };

  const openCreateModal = () => {
    setIsCreateModal(true);
    setEditingQ({
      source_number: 'Tự thêm',
      source_file: 'Nhập thủ công bởi Quản trị viên',
      origin_type: 'official',
      chapter_id: chapters[0]?.id || '',
      topic_id: chapters[0]?.topics?.[0]?.id || '',
      difficulty: 'medium',
      content: '',
      options: [
        { key: 'A', text: '' },
        { key: 'B', text: '' },
        { key: 'C', text: '' },
        { key: 'D', text: '' },
      ],
      correct_answer: '',
      explanation: '',
    });
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQ) return;
    const cleanOptions = editingQ.options.filter((o: any) => o.text.trim());
    const payload = {
      source_number: editingQ.source_number,
      source_file: editingQ.source_file,
      origin_type: editingQ.origin_type,
      chapter_id: editingQ.chapter_id ? Number(editingQ.chapter_id) : null,
      topic_id: editingQ.topic_id ? Number(editingQ.topic_id) : null,
      difficulty: editingQ.difficulty,
      content: editingQ.content,
      options: cleanOptions,
      correct_answer: editingQ.correct_answer || null,
      explanation: editingQ.explanation || '',
    };

    try {
      if (isCreateModal) {
        await apiRequest('/questions', { method: 'POST', body: payload });
      } else {
        await apiRequest(`/questions/${editingQ.id}`, { method: 'PUT', body: payload });
      }
      setEditingQ(null);
      setIsCreateModal(false);
      loadQuestions();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const selectedModalChapter = chapters.find((c) => Number(c.id) === Number(editingQ?.chapter_id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Database className="h-6 w-6 text-indigo-600" />
            Quản lý Ngân hàng Câu hỏi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Bảo toàn nguyên văn câu hỏi gốc, phát hiện trùng lặp, kiểm duyệt đáp án thủ công và nhập đa định dạng (PDF, DOCX, XLSX, CSV, TXT, JSON).
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('import')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 shadow-sm transition cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Nhập tệp câu hỏi
            </button>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 shadow-sm transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Thêm câu hỏi
            </button>
          </div>
        )}
      </div>

      {!isAdmin && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Bạn đang xem ở chế độ Sinh viên (chỉ đọc). Đăng nhập bằng tài khoản Quản trị viên để nhập tệp câu hỏi, chỉnh sửa, xóa hoặc xác minh đáp án.
        </div>
      )}

      {/* Bank Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500">Tổng câu hỏi chính thức</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{summary.total_official || 0}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/60 p-4">
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Đã xác minh đáp án</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">{summary.official_verified || 0}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60 p-4">
          <div className="text-xs text-amber-600 dark:text-amber-400 font-semibold">Cần xác minh thủ công</div>
          <div className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-300">{summary.official_needs_verification || 0}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800/60 p-4">
          <div className="text-xs text-sky-600 dark:text-sky-400 font-semibold">Ngân hàng mẫu (tách biệt)</div>
          <div className="mt-1 text-2xl font-bold text-sky-700 dark:text-sky-300">{summary.total_sample || 0}</div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { k: 'all', label: `Danh sách câu hỏi (${summary.total_all || 0})` },
          { k: 'verify', label: `Hàng đợi cần xác minh (${summary.official_needs_verification || 0})` },
          ...(isAdmin ? [{ k: 'import', label: 'Nhập tệp đa định dạng (PDF/DOCX/XLSX/CSV/TXT/JSON)' }] : []),
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => {
              setTab(t.k as any);
              setPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === t.k
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* IMPORT TAB */}
      {tab === 'import' && isAdmin ? (
        <div className="grid lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleImportSubmit}
            className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              Nhập câu hỏi từ tệp tài liệu
            </h2>

            <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 p-8 text-center space-y-3">
              <Upload className="h-10 w-10 text-indigo-500 mx-auto" />
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {importFile ? `Đã chọn: ${importFile.name} (${Math.round(importFile.size / 1024)} KB)` : 'Chọn tệp câu hỏi để tự động trích xuất'}
              </div>
              <p className="text-xs text-slate-500">
                Hỗ trợ: <strong>.pdf, .docx, .xlsx, .csv, .txt, .json</strong> — Tự động chuyển mã TCVN3/VNI sang Unicode, phát hiện trùng lặp & kiểm định đáp án.
              </p>
              <label className="inline-block rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 cursor-pointer transition">
                Chọn tệp từ máy tính
                <input
                  type="file"
                  accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.json"
                  className="hidden"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Phân loại ngân hàng:</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={importOrigin === 'official'}
                    onChange={() => setImportOrigin('official')}
                  />
                  Ngân hàng chính thức
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={importOrigin === 'sample'}
                    onChange={() => setImportOrigin('sample')}
                  />
                  Ngân hàng mẫu (kiểm thử)
                </label>
              </div>

              <button
                type="submit"
                disabled={!importFile || importing}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold px-6 py-2.5 cursor-pointer"
              >
                {importing ? 'Đang trích xuất & nhập...' : 'Bắt đầu nhập vào cơ sở dữ liệu'}
              </button>
            </div>

            {importError && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3.5 text-xs text-rose-700 dark:text-rose-300">
                {importError}
              </div>
            )}

            {importResult && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-4 space-y-2 text-xs">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 text-sm">
                  ✅ Nhập thành công tệp: {importResult.filename}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div>Phân tích được: <strong>{importResult.total_parsed}</strong></div>
                  <div>Đã nhập mới: <strong className="text-emerald-600">{importResult.imported_count}</strong></div>
                  <div>Trùng lặp bỏ qua: <strong>{importResult.duplicate_count}</strong></div>
                  <div>Cần xác minh: <strong className="text-amber-600">{importResult.needs_verification_count}</strong></div>
                </div>
                {importResult.warnings?.map((w: string, i: number) => (
                  <div key={i} className="text-amber-700 dark:text-amber-300">⚠️ {w}</div>
                ))}
              </div>
            )}
          </form>

          {/* Import Batches History */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Lịch sử nhập tài liệu</h3>
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {batches.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 text-xs space-y-1">
                  <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{b.filename}</div>
                  <div className="text-slate-500">
                    Nhập: <strong>{b.imported_count}</strong> • Trùng: {b.duplicate_count} • Chờ duyệt: {b.needs_verification_count}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase">
                    {b.file_type} • {b.origin_type === 'official' ? 'Chính thức' : 'Mẫu'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* QUESTION TABLE + VERIFICATION QUEUE */
        <div className="space-y-4">
          {/* Search & Filter Row */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo nội dung câu hỏi, đáp án, số câu..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-9 pr-3 py-1.5 text-xs outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={origin}
              onChange={(e) => {
                setOrigin(e.target.value as any);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs outline-none"
            >
              <option value="official">Ngân hàng chính thức</option>
              <option value="sample">Ngân hàng mẫu (kiểm thử)</option>
              <option value="all">Tất cả nguồn</option>
            </select>

            <select
              value={chapterId}
              onChange={(e) => {
                setChapterId(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs outline-none"
            >
              <option value="">Tất cả chương</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>{c.code}</option>
              ))}
            </select>

            <select
              value={sourceFile}
              onChange={(e) => {
                setSourceFile(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-xs max-w-[240px] outline-none"
            >
              <option value="">Mọi tệp nguồn</option>
              {sourceFiles.map((sf) => (
                <option key={sf.source_file} value={sf.source_file}>
                  {sf.source_file} ({sf.count})
                </option>
              ))}
            </select>
          </div>

          {/* Questions List */}
          {loading ? (
            <div className="h-72 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        #{q.id} • {q.source_number}
                      </span>
                      {q.is_verified ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[11px] font-bold">
                          <CheckCircle2 className="h-3 w-3" /> Đáp án: {q.correct_answer}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2 py-0.5 text-[11px] font-bold">
                          <AlertTriangle className="h-3 w-3" /> Cần xác minh đáp án
                        </span>
                      )}
                      <span className="rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 text-[11px]">
                        {q.topic_name || 'Chưa phân loại'}
                      </span>
                      <span className="text-[11px] text-slate-400">Nguồn: {q.source_file}</span>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setIsCreateModal(false);
                            setEditingQ(JSON.parse(JSON.stringify(q)));
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-indigo-500" />
                          {q.needs_verification ? 'Xác minh / Sửa' : 'Sửa'}
                        </button>
                        <button
                          onClick={() => handleDelete(q.id)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-400 p-1.5 text-rose-500 cursor-pointer"
                          title="Xóa câu hỏi"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{q.content}</div>

                  {q.options?.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
                      {q.options.map((o: any) => (
                        <div
                          key={o.key}
                          className={`rounded-lg px-3 py-1.5 border ${
                            q.correct_answer === o.key
                              ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 font-semibold text-emerald-800 dark:text-emerald-200'
                              : 'border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <strong>{o.key}.</strong> {o.text}
                        </div>
                      ))}
                    </div>
                  )}

                  {q.is_verified && (q.explanation_detail || q.explanation) && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExplanations((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        {expandedExplanations[q.id] ? 'Thu gọn giải thích giáo trình' : 'Xem giải thích chuẩn Giáo trình'}
                      </button>

                      {expandedExplanations[q.id] && (
                        <div className="mt-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 p-3.5">
                          <ExplanationCard
                            detail={q.explanation_detail}
                            fallbackText={q.explanation}
                            isCorrect
                            compact
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              Trang <strong>{pagination.page}</strong> / {pagination.total_pages} (Tổng {pagination.total} câu)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" /> Trước
              </button>
              <button
                disabled={page >= pagination.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Sau <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit / Verify Modal */}
      {editingQ && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                {isCreateModal ? 'Thêm câu hỏi mới' : `Chỉnh sửa & Xác minh câu hỏi #${editingQ.id}`}
              </h3>
              <button onClick={() => setEditingQ(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Nội dung câu hỏi</label>
                <textarea
                  required
                  rows={3}
                  value={editingQ.content}
                  onChange={(e) => setEditingQ({ ...editingQ, content: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Các phương án lựa chọn (chọn radio để đánh dấu đáp án đúng đã xác minh)
                </label>
                {(editingQ.options || []).map((opt: any, i: number) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct_answer"
                      checked={editingQ.correct_answer === opt.key}
                      onChange={() => setEditingQ({ ...editingQ, correct_answer: opt.key })}
                      className="h-4 w-4 text-emerald-600"
                    />
                    <span className="w-6 text-xs font-bold text-slate-600 dark:text-slate-300">{opt.key}.</span>
                    <input
                      value={opt.text}
                      onChange={(e) => {
                        const next = [...editingQ.options];
                        next[i] = { ...next[i], text: e.target.value };
                        setEditingQ({ ...editingQ, options: next });
                      }}
                      className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Chương</label>
                  <select
                    value={editingQ.chapter_id || ''}
                    onChange={(e) => setEditingQ({ ...editingQ, chapter_id: e.target.value, topic_id: '' })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
                  >
                    <option value="">Chọn chương</option>
                    {chapters.map((c) => (
                      <option key={c.id} value={c.id}>{c.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Chủ đề</label>
                  <select
                    value={editingQ.topic_id || ''}
                    onChange={(e) => setEditingQ({ ...editingQ, topic_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
                  >
                    <option value="">Chọn chủ đề</option>
                    {(selectedModalChapter?.topics || []).map((t: any) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Độ khó</label>
                  <select
                    value={editingQ.difficulty}
                    onChange={(e) => setEditingQ({ ...editingQ, difficulty: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Giải thích chi tiết</label>
                <textarea
                  rows={2}
                  value={editingQ.explanation || ''}
                  onChange={(e) => setEditingQ({ ...editingQ, explanation: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingQ(null)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
