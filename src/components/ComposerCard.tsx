import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  ChevronDown,
  Send,
  X,
  Check,
  Paperclip,
  Layers,
  BookOpen,
} from 'lucide-react';
import { DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { createId } from '../utils/workspaceLogic';
import { ModelGlyph } from './BrandMarks';
import { cn } from '../utils/cn';

type OpenMenu = 'attach' | 'model' | null;

export function ComposerCard({ compact = false }: { compact?: boolean }) {
  const {
    composerDraft,
    composerAttachments,
    selectedModelId,
    skills,
    library,
    settings,
    isGenerating,
    setComposerDraft,
    addAttachment,
    removeAttachment,
    setSelectedModelId,
    sendMessage,
    updateSettings,
    showToast,
  } = useWorkspaceStore();

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [modelFilter, setModelFilter] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedModel =
    DEFAULT_MODELS.find((m) => m.id === selectedModelId) ?? DEFAULT_MODELS[0];
  const newStripModels = DEFAULT_MODELS.filter((m) => m.featuredInNewStrip);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    if (openMenu) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, compact ? 54 : 84), 220);
    el.style.height = `${nextHeight}px`;
  }, [composerDraft, compact]);

  const handleSubmit = () => {
    if (!composerDraft.trim() || isGenerating) return;
    sendMessage();
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    addAttachment({
      id: createId('att'),
      name: file.name,
      sizeLabel: `${kb} KB`,
      kind: file.type.startsWith('image/') ? 'image' : 'file',
    });
    setOpenMenu(null);
    e.target.value = '';
  };

  const filteredModels = DEFAULT_MODELS.filter(
    (m) =>
      !modelFilter.trim() ||
      m.label.toLowerCase().includes(modelFilter.toLowerCase()) ||
      m.provider.toLowerCase().includes(modelFilter.toLowerCase()) ||
      m.category.includes(modelFilter)
  );

  return (
    <div ref={containerRef} className="relative z-10 w-full">
      <div className="composer-surface rounded-[18px] transition-shadow duration-200 focus-within:border-[var(--border-strong)]">
        {/* Attachments strip if user added files/skills */}
        {composerAttachments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] px-4 pt-3 pb-2">
            {composerAttachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-2.5 py-1 text-[12px] text-[var(--ink-primary)]"
              >
                <Paperclip className="h-3 w-3 text-[var(--ink-muted)]" />
                <span className="max-w-[160px] truncate">{att.name}</span>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {att.sizeLabel}
                </span>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  aria-label={`إزالة المرفق ${att.name}`}
                  className="mr-0.5 rounded hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFilePicked}
          aria-hidden="true"
        />

        {/* Prompt Input */}
        <textarea
          ref={textareaRef}
          value={composerDraft}
          onChange={(e) => setComposerDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && settings.enterToSend) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder="اسأل، أنشئ، أو ابدأ مهمة"
          aria-label="حقل إدخال الرسالة أو المهمة"
          rows={compact ? 2 : 3}
          className={cn(
            'block w-full resize-none bg-transparent px-4 pt-4 pb-2 text-[14.5px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none',
            settings.fontSize === 'comfortable' && 'text-[15.5px]'
          )}
        />

        {/* Composer Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          {/* Start (Right in RTL): Attach, Computer, Folder */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {/* + Attach Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'attach' ? null : 'attach')}
                aria-label="إضافة مرفق أو مهارة"
                aria-expanded={openMenu === 'attach'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
              >
                <Plus className="h-[17px] w-[17px]" strokeWidth={1.8} />
              </button>

              <AnimatePresence>
                {openMenu === 'attach' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="popover-surface absolute bottom-10 right-0 z-40 w-64 rounded-xl p-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Paperclip className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span>رفع ملف من الجهاز</span>
                    </button>

                    <div className="my-1 border-t border-[var(--border-hairline)]" />
                    <div className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      إدراج مهارة مفعّلة
                    </div>
                    {skills
                      .filter((s) => s.enabled)
                      .slice(0, 3)
                      .map((skill) => (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => {
                            setComposerDraft(
                              composerDraft
                                ? `${composerDraft}\n${skill.promptTemplate}`
                                : `${skill.promptTemplate} `
                            );
                            setOpenMenu(null);
                            textareaRef.current?.focus();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <Layers className="h-3.5 w-3.5 text-[#FF6700]" />
                          <span className="truncate">{skill.name}</span>
                        </button>
                      ))}

                    <div className="my-1 border-t border-[var(--border-hairline)]" />
                    <button
                      type="button"
                      onClick={() => {
                        const first = library[0];
                        if (first) {
                          setComposerDraft(first.content);
                          showToast(`تم إدراج قالب «${first.title}»`);
                        }
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      <span>إدراج قالب من المكتبة</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* End (Left in RTL): Model selector + Orange send button */}
          <div className="flex items-center gap-2 mr-auto sm:mr-0">
            {/* Model Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'model' ? null : 'model')}
                aria-expanded={openMenu === 'model'}
                aria-label={`اختيار النموذج، النموذج الحالي ${selectedModel.label}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
              >
                <span dir="ltr" className="font-mono max-w-[155px] truncate sm:max-w-none">
                  {selectedModel.label}
                </span>
                <ChevronDown className="h-3.5 w-3.5 opacity-60 shrink-0" />
              </button>

              <AnimatePresence>
                {openMenu === 'model' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="popover-surface absolute bottom-10 left-0 z-40 w-[300px] max-w-[calc(100vw-2rem)] rounded-xl p-2"
                  >
                    <input
                      type="text"
                      value={modelFilter}
                      onChange={(e) => setModelFilter(e.target.value)}
                      placeholder="ابحث عن نموذج..."
                      className="mb-1.5 h-8 w-full rounded-lg bg-[var(--surface-subtle)] px-2.5 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-1 focus:ring-[#FF6700]/40"
                    />
                    <div className="max-h-64 overflow-y-auto space-y-0.5">
                      {filteredModels.map((model) => {
                        const active = model.id === selectedModelId;
                        return (
                          <button
                            key={model.id}
                            type="button"
                            onClick={() => {
                              setSelectedModelId(model.id);
                              setOpenMenu(null);
                              setModelFilter('');
                            }}
                            className={cn(
                              'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-right transition-colors',
                              active ? 'bg-[var(--surface-active)]' : 'hover:bg-[var(--surface-hover)]'
                            )}
                          >
                            <ModelGlyph glyph={model.glyph} className="mt-0.5 h-5 w-5" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  dir="ltr"
                                  className="truncate font-mono text-[12.5px] font-medium text-[var(--ink-primary)]"
                                >
                                  {model.label}
                                </span>
                                {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6700]" />}
                              </div>
                              <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                                {model.category} · {model.contextWindow}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Orange Circular Send Button matching screenshot */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isGenerating}
              aria-label="إرسال الرسالة"
              className={cn(
                'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF6700] text-white transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50 focus-visible:ring-offset-2',
                composerDraft.trim() && !isGenerating
                  ? 'hover:bg-[#e85d00] hover:scale-[1.04] active:scale-[0.96] shadow-[0_2px_8px_rgba(255,103,0,0.3)]'
                  : 'opacity-90 hover:opacity-100'
              )}
            >
              <Send className="h-3.5 w-3.5 -rotate-90" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Bottom "جديد" Quick Model Strip matching screenshot */}
        {!compact && settings.showNewStrip && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-b-[18px] border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="text-[11.5px] font-medium text-[var(--ink-muted)]">جديد</span>
              {newStripModels.map((model) => {
                const isSelected = selectedModelId === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => {
                      setSelectedModelId(model.id);
                      if (!composerDraft.trim() && model.suggestedPrompt) {
                        setComposerDraft(model.suggestedPrompt);
                      }
                      showToast(`تم اختيار نموذج ${model.label}`);
                      textareaRef.current?.focus();
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-[12px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                      isSelected
                        ? 'text-[var(--ink-primary)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <span dir="ltr" className="font-sans tracking-[-0.01em]">
                      {model.label}
                    </span>
                    <ModelGlyph glyph={model.glyph} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => updateSettings({ showNewStrip: false })}
              aria-label="إخفاء شريط النماذج الجديدة"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
