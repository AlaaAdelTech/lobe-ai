import { useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import type { MemoryItem } from '../types/workspace';

/**
 * Clean workspace memory manager for storing persistent preferences,
 * project facts, and recurring context per workspace.
 */
export function MemoryView() {
  const { memories, addMemory, deleteMemory } = useWorkspaceStore();
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<MemoryItem['category']>('سياق');
  const [error, setError] = useState('');

  const filtered = memories.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q) ||
      item.category.includes(q)
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('يرجى إدخال العنوان والمحتوى.');
      return;
    }
    addMemory({ title: title.trim(), content: content.trim(), category });
    setTitle('');
    setContent('');
    setError('');
  };

  return (
    <div className="h-full overflow-y-auto px-4 pt-16 pb-8 sm:px-10 lg:pt-8">
      <div className="mx-auto max-w-[920px]">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
              الذاكرة
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
              حفظ التفضيلات والسياق الدائم الذي يسترجعه الوكلاء داخل مساحة العمل.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في الذاكرة..."
              aria-label="بحث في الذاكرة"
              className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] pr-9 pl-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </header>

        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-5 space-y-3.5"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="عنوان الذاكرة..."
              className="h-10 sm:col-span-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MemoryItem['category'])}
              className="h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
            >
              <option value="سياق">سياق</option>
              <option value="تفضيل">تفضيل</option>
              <option value="مشروع">مشروع</option>
              <option value="ملاحظة">ملاحظة</option>
            </select>
          </div>
          <textarea
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            rows={2}
            placeholder="التفاصيل التي ترغب أن يتذكرها الوكيل..."
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
          />
          {error && <p className="text-[12px] text-red-600">{error}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF6700] px-5 text-[13px] font-medium text-white transition hover:bg-[#e85d00]"
            >
              <Plus className="h-4 w-4" />
              <span>حفظ في الذاكرة</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-[13.5px] text-[var(--ink-muted)]">
              لا توجد عناصر مطابقة في الذاكرة.
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 px-1 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                      {item.title}
                    </h2>
                    <span className="text-[12px] text-[var(--ink-muted)]">
                      {item.category} · <span className="tabular-nums">{item.updatedAt}</span>
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {item.content}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMemory(item.id)}
                  aria-label={`حذف ${item.title}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
