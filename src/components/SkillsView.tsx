import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, ArrowUpLeft, Trash2, X } from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { filterSkills } from '../utils/workspaceLogic';
import { cn } from '../utils/cn';

export function SkillsView() {
  const { skills, toggleSkill, addSkill, deleteSkill, useSkillInComposer } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [onlyEnabled, setOnlyEnabled] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('إنتاجية');
  const [description, setDescription] = useState('');
  const [promptTemplate, setPromptTemplate] = useState('');
  const [error, setError] = useState('');

  const filtered = filterSkills(skills, query, onlyEnabled);
  const enabledCount = skills.filter((s) => s.enabled).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !promptTemplate.trim()) {
      setError('يرجى إدخال اسم المهارة وصيغة الأمر الخاصة بها.');
      return;
    }
    addSkill({
      name: name.trim(),
      category,
      description: description.trim() || 'مهارة مخصصة لتسريع المهام المتكررة.',
      promptTemplate: promptTemplate.trim(),
      enabled: true,
    });
    setName('');
    setDescription('');
    setPromptTemplate('');
    setError('');
    setShowForm(false);
  };

  return (
    <div className="h-full overflow-y-auto px-4 pt-16 pb-8 sm:px-10 lg:pt-8">
      <div className="mx-auto max-w-[920px]">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
              Skills
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
              مهارات قابلة لإعادة الاستخدام تظهر تلقائياً داخل قائمة الإرفاق في المحادثة ({enabledCount} مفعّلة).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF6700] px-4 text-[13px] font-medium text-white transition hover:bg-[#e85d00] whitespace-nowrap"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showForm ? 'إلغاء' : 'مهارة جديدة'}</span>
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
                    اسم المهارة
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="مثال: محلل العقود"
                    className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    المجال
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                  >
                    <option value="إنتاجية">إنتاجية</option>
                    <option value="برمجة">برمجة</option>
                    <option value="كتابة">كتابة</option>
                    <option value="تحليل">تحليل</option>
                    <option value="تصميم">تصميم</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    وصف مختصر
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="ما الذي تساعد هذه المهارة في إنجازه؟"
                    className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    قالب الأمر
                  </label>
                  <textarea
                    value={promptTemplate}
                    onChange={(e) => {
                      setPromptTemplate(e.target.value);
                      if (error) setError('');
                    }}
                    rows={2}
                    placeholder="طبّق المهارة التالية على المحتوى أدناه..."
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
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
                  إضافة المهارة
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Filter bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1">
            <button
              type="button"
              onClick={() => setOnlyEnabled(false)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                !onlyEnabled
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)]'
              )}
            >
              جميع المهارات
            </button>
            <button
              type="button"
              onClick={() => setOnlyEnabled(true)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                onlyEnabled
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)]'
              )}
            >
              المفعّلة فقط ({enabledCount})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في المهارات..."
              aria-label="بحث في المهارات"
              className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] pr-9 pl-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        {/* Clean divider list */}
        <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
          {filtered.map((skill) => (
            <div
              key={skill.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4 px-1"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                    {skill.name}
                  </h2>
                  <span className="text-[12px] text-[var(--ink-muted)]">
                    {skill.category} · استُخدمت{' '}
                    <span className="tabular-nums">{skill.usageCount}</span> مرة
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">{skill.description}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => useSkillInComposer(skill)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[#FF6700]"
                >
                  <span>تجربة</span>
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={skill.enabled}
                  aria-label={`تفعيل مهارة ${skill.name}`}
                  onClick={() => toggleSkill(skill.id)}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                    skill.enabled ? 'bg-[#FF6700]' : 'bg-[var(--border-strong)]'
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-150',
                      skill.enabled ? '-translate-x-5.5' : '-translate-x-1'
                    )}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => deleteSkill(skill.id)}
                  aria-label={`حذف مهارة ${skill.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
