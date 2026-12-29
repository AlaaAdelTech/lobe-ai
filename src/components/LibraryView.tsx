import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, ArrowUpLeft, Trash2, Copy, Check, X } from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import type { LibraryCategory } from '../types/workspace';
import { filterLibraryItems } from '../utils/workspaceLogic';
import { cn } from '../utils/cn';

const CATEGORIES: LibraryCategory[] = ['الكل', 'القوالب', 'المستندات', 'الأكواد', 'الأفكار'];

export function LibraryView() {
  const { library, folders, addLibraryItem, deleteLibraryItem, useLibraryPrompt } =
    useWorkspaceStore();

  const [category, setCategory] = useState<LibraryCategory>('الكل');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [itemCategory, setItemCategory] = useState<Exclude<LibraryCategory, 'الكل'>>('القوالب');
  const [content, setContent] = useState('');
  const [folderName, setFolderName] = useState(folders[0]?.name ?? 'المشروع الرئيسي');
  const [error, setError] = useState('');

  const filtered = filterLibraryItems(library, category, query);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('يرجى تعبئة العنوان والمحتوى قبل الحفظ.');
      return;
    }
    const cleanContent = content.trim();
    addLibraryItem({
      title: title.trim(),
      category: itemCategory,
      excerpt: cleanContent.length > 96 ? `${cleanContent.slice(0, 96)}…` : cleanContent,
      content: cleanContent,
      folderName,
    });
    setTitle('');
    setContent('');
    setError('');
    setShowForm(false);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="h-full overflow-y-auto px-4 pt-16 pb-8 sm:px-10 lg:pt-8">
      <div className="mx-auto max-w-[960px]">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
              المكتبة
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
              حفظ القوالب الجاهزة والمستندات المرجعية واستدعاؤها مباشرة داخل المحادثة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF6700] px-4 text-[13px] font-medium text-white transition hover:bg-[#e85d00] whitespace-nowrap"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showForm ? 'إلغاء' : 'عنصر جديد'}</span>
          </button>
        </header>

        <AnimatePresence>
          {showForm && (
            <motion.form
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleCreate}
              className="mb-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-5 space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    العنوان
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="مثال: قالب ملخص اجتماع أسبوعي"
                    className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                      التصنيف
                    </label>
                    <select
                      value={itemCategory}
                      onChange={(e) =>
                        setItemCategory(e.target.value as Exclude<LibraryCategory, 'الكل'>)
                      }
                      className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                    >
                      <option value="القوالب">القوالب</option>
                      <option value="المستندات">المستندات</option>
                      <option value="الأكواد">الأكواد</option>
                      <option value="الأفكار">الأفكار</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                      المجلد
                    </label>
                    <select
                      value={folderName}
                      onChange={(e) => setFolderName(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                    >
                      {folders.map((f) => (
                        <option key={f.id} value={f.name}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    المحتوى أو نص القالب
                  </label>
                  <textarea
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      if (error) setError('');
                    }}
                    rows={3}
                    placeholder="اكتب المحتوى الذي ترغب في حفظه وإعادة استخدامه..."
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                  />
                  {error && <p className="mt-1 text-[12px] text-red-600">{error}</p>}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="h-9 rounded-xl px-4 text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-xl bg-[#FF6700] px-5 text-[13px] font-medium text-white hover:bg-[#e85d00]"
                >
                  حفظ في المكتبة
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Controls */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap',
                  category === cat
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في المكتبة..."
              aria-label="بحث في المكتبة"
              className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] pr-9 pl-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] px-6 py-14 text-center">
            <p className="text-[14px] font-medium text-[var(--ink-primary)]">
              لا توجد عناصر في هذا التصنيف حالياً
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--border-strong)]"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
                    <span>
                      {item.category} · {item.folderName}
                    </span>
                    <span className="tabular-nums">{item.updatedAt}</span>
                  </div>
                  <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {item.excerpt}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                  <button
                    type="button"
                    onClick={() => useLibraryPrompt(item.content)}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#FF6700] transition hover:text-[#e85d00]"
                  >
                    <span>استخدام في المحادثة</span>
                    <ArrowUpLeft className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.content)}
                      aria-label={`نسخ ${item.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLibraryItem(item.id)}
                      aria-label={`حذف ${item.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
