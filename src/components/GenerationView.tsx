import { useState } from 'react';
import { Plus, Trash2, Copy, Check } from 'lucide-react';
import { DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import type { GenerationJobItem } from '../types/workspace';

/**
 * Clean text-only generation prompt workspace (no embedded media assets).
 * Allows staging generation prompts and tracking recent jobs locally.
 */
export function GenerationView() {
  const { generationJobs, addGenerationJob, deleteGenerationJob } = useWorkspaceStore();
  const [prompt, setPrompt] = useState('');
  const [format, setFormat] = useState<GenerationJobItem['format']>('تصميم');
  const [aspectRatio, setAspectRatio] = useState<GenerationJobItem['aspectRatio']>('16:9');
  const [modelId, setModelId] = useState('GPT Image 2');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setError('يرجى كتابة وصف التوليد قبل الإرسال.');
      return;
    }
    addGenerationJob({
      prompt: prompt.trim(),
      format,
      aspectRatio,
      modelId,
    });
    setPrompt('');
    setError('');
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="h-full overflow-y-auto px-4 pt-16 pb-8 sm:px-10 lg:pt-8">
      <div className="mx-auto max-w-[920px]">
        <header className="mb-8">
          <h1 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
            التوليد
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
            تنظيم أوصاف التوليد وإعدادات النماذج وسجل الطلبات دون إرفاق صور داخل الواجهة.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-5 space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
              وصف التوليد
            </label>
            <textarea
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (error) setError('');
              }}
              rows={3}
              placeholder="اكتب وصفاً واضحاً للمخرج المطلوب..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
            />
            {error && <p className="mt-1 text-[12px] text-red-600">{error}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-[12px] text-[var(--ink-muted)]">النموذج</label>
              <select
                dir="ltr"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              >
                {DEFAULT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] text-[var(--ink-muted)]">النوع</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as GenerationJobItem['format'])}
                className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              >
                <option value="تصميم">تصميم</option>
                <option value="صورة">صورة</option>
                <option value="مخطط">مخطط</option>
                <option value="فيديو">فيديو</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] text-[var(--ink-muted)]">الأبعاد</label>
              <select
                dir="ltr"
                value={aspectRatio}
                onChange={(e) =>
                  setAspectRatio(e.target.value as GenerationJobItem['aspectRatio'])
                }
                className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              >
                <option value="1:1">1:1</option>
                <option value="16:9">16:9</option>
                <option value="4:3">4:3</option>
                <option value="9:16">9:16</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF6700] px-5 text-[13px] font-medium text-white transition hover:bg-[#e85d00]"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة طلب</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
          {generationJobs.length === 0 ? (
            <div className="py-12 text-center text-[13.5px] text-[var(--ink-muted)]">
              لا توجد طلبات مسجلة حالياً.
            </div>
          ) : (
            generationJobs.map((job) => (
              <div
                key={job.id}
                className="flex items-start justify-between gap-4 px-1 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-relaxed text-[var(--ink-primary)]">
                    {job.prompt}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-muted)]">
                    <span>{job.format}</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono">
                      {job.modelId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono tabular-nums">
                      {job.aspectRatio}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{job.createdAt}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(job.id, job.prompt)}
                    aria-label="نسخ الوصف"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    {copiedId === job.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGenerationJob(job.id)}
                    aria-label="حذف الطلب"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
