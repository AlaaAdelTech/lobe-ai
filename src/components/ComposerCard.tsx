import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  ChevronDown,
  Send,
  X,
  Check,
  Paperclip,
  FileUp,
  Target,
  Type,
  Bold,
  Italic,
  Code,
  List,
  Heading2,
} from 'lucide-react';
import { DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import { createId } from '../utils/workspaceLogic';
import { ModelGlyph } from './BrandMarks';
import {
  ModelPickerPopover,
  REASONING_STEPS,
  getModelDisplayName,
} from './ModelPickerPopover';
import { cn } from '../utils/cn';

type OpenMenu = 'attach' | 'model' | null;

/**
 * Central Home Composer Card:
 * prompt input, + context menu (Upload file or image, Goal, Formatting tool),
 * model & reasoning effort picker, Axoz orange send button, and New quick-model strip.
 */
export function ComposerCard({ compact = false }: { compact?: boolean }) {
  const {
    composerDraft,
    composerAttachments,
    selectedModelId,
    reasoningEffort,
    settings,
    preferredLanguage,
    isGenerating,
    setComposerDraft,
    addAttachment,
    removeAttachment,
    setSelectedModelId,
    setReasoningEffort,
    sendMessage,
    updateSettings,
    setModal,
    showToast,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [formattingOpen, setFormattingOpen] = useState(false);
  const [goalMode, setGoalMode] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedModel =
    DEFAULT_MODELS.find((m) => m.id === selectedModelId) ?? DEFAULT_MODELS[0];
  const selectedModelShort = getModelDisplayName(selectedModel);
  const activeEffort =
    REASONING_STEPS.find((opt) => opt.id === reasoningEffort) ?? REASONING_STEPS[3];
  const newStripModels = DEFAULT_MODELS.filter((m) => m.featuredInNewStrip);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenMenu(null);
    }
    if (openMenu) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, compact ? 54 : 84), 220);
    el.style.height = `${nextHeight}px`;
  }, [composerDraft, compact]);

  const handleSubmit = () => {
    const raw = composerDraft.trim();
    if (!raw || isGenerating) return;
    if (goalMode) {
      const prefix = isAr ? '[هدف] ' : '[Goal] ';
      sendMessage(raw.startsWith(prefix) ? raw : `${prefix}${raw}`);
      setGoalMode(false);
      return;
    }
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

  const insertFormatting = (prefix: string, suffix = '') => {
    const el = textareaRef.current;
    if (!el) {
      setComposerDraft(`${composerDraft}${prefix}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? composerDraft.length;
    const end = el.selectionEnd ?? composerDraft.length;
    const selected = composerDraft.slice(start, end);
    const next =
      composerDraft.slice(0, start) + prefix + selected + suffix + composerDraft.slice(end);
    setComposerDraft(next);
    window.setTimeout(() => {
      el.focus();
      const cursor = start + prefix.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    }, 20);
  };

  return (
    <div ref={containerRef} dir={isAr ? 'rtl' : 'ltr'} className="relative z-20 w-full">
      <div className="composer-surface rounded-[18px] transition-shadow duration-200 focus-within:border-[var(--border-strong)]">
        {/* Inline Goal badge + Attachments strip */}
        {(composerAttachments.length > 0 || goalMode) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] px-4 pt-3 pb-2">
            {goalMode && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6700]/10 px-2.5 py-1 text-[12px] font-medium text-[#FF6700]">
                <Target className="h-3.5 w-3.5" />
                <span>{isAr ? 'وضع الهدف' : 'Goal mode'}</span>
                <button
                  type="button"
                  onClick={() => setGoalMode(false)}
                  aria-label={isAr ? 'إلغاء وضع الهدف' : 'Remove goal mode'}
                  className="ms-0.5 rounded hover:text-[#cc5200]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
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
                  aria-label={isAr ? `إزالة المرفق ${att.name}` : `Remove ${att.name}`}
                  className="ms-0.5 rounded hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Optional Inline Formatting Toolbar toggled from + menu */}
        <AnimatePresence initial={false}>
          {formattingOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.14 }}
              className="overflow-hidden border-b border-[var(--border-hairline)]"
            >
              <div className="flex items-center gap-1 px-3 py-1.5">
                <button
                  type="button"
                  onClick={() => insertFormatting('**', '**')}
                  title={isAr ? 'عريض' : 'Bold'}
                  aria-label={isAr ? 'تنسيق عريض' : 'Bold'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('*', '*')}
                  title={isAr ? 'مائل' : 'Italic'}
                  aria-label={isAr ? 'تنسيق مائل' : 'Italic'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('`', '`')}
                  title={isAr ? 'شيفرة' : 'Code'}
                  aria-label={isAr ? 'شيفرة مضمّنة' : 'Inline code'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Code className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('## ')}
                  title={isAr ? 'عنوان' : 'Heading'}
                  aria-label={isAr ? 'عنوان فرعي' : 'Heading'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Heading2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('- ')}
                  title={isAr ? 'قائمة نقطية' : 'List'}
                  aria-label={isAr ? 'قائمة نقطية' : 'Bullet list'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFilePicked}
          aria-hidden="true"
        />

        {/* (2) Prompt Input */}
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
          placeholder={isAr ? 'اسأل، أنشئ، أو ابدأ مهمة' : 'Ask, create, or start a task'}
          aria-label={isAr ? 'حقل إدخال الرسالة أو المهمة' : 'Prompt input'}
          rows={compact ? 2 : 3}
          className={cn(
            'block w-full resize-none bg-transparent px-4 pt-4 pb-2 text-[14.5px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none',
            settings.fontSize === 'comfortable' && 'text-[15.5px]'
          )}
        />

        {/* Composer Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          {/* Start side: (3) + Context button + (4) Execution Target selector */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {/* (3) + Context Menu Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'attach' ? null : 'attach')}
                aria-label={isAr ? 'إضافة سياق أو مرفق' : 'Add context'}
                aria-expanded={openMenu === 'attach'}
                aria-haspopup="menu"
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                  openMenu === 'attach'
                    ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Plus className="h-[17px] w-[17px]" strokeWidth={1.85} />
              </button>

              {/* 01-composer-plus popover opening cleanly below + */}
              <AnimatePresence>
                {openMenu === 'attach' && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.13 }}
                    className={cn(
                      'popover-surface absolute start-0 z-40 w-[224px] rounded-[14px] p-1.5',
                      compact ? 'bottom-10' : 'top-10'
                    )}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <FileUp className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                      <span>{isAr ? 'رفع ملف أو صورة' : 'Upload file or image'}</span>
                    </button>

                    <div className="my-1 border-t border-[var(--border-hairline)]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setGoalMode((prev) => !prev);
                        setOpenMenu(null);
                        textareaRef.current?.focus();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Target className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                        <span>{isAr ? 'هدف' : 'Goal'}</span>
                      </span>
                      {goalMode && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                    </button>

                    <button
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={formattingOpen}
                      onClick={() => setFormattingOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Type className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                        <span>{isAr ? 'أداة التنسيق' : 'Formatting tool'}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'relative inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full transition-colors',
                          formattingOpen ? 'bg-[#FF6700]' : 'bg-[var(--border-strong)]/60'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform',
                            formattingOpen
                              ? isAr
                                ? '-translate-x-3.5'
                                : 'translate-x-3.5'
                              : isAr
                                ? '-translate-x-0.5'
                                : 'translate-x-0.5'
                          )}
                        />
                      </span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* End side: (5) Model & reasoning effort + (6) Orange send button */}
          <div className="flex items-center gap-2">
            {/* (5) Model + Reasoning Effort Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'model' ? null : 'model')}
                aria-expanded={openMenu === 'model'}
                aria-haspopup="dialog"
                aria-label={
                  isAr
                    ? `اختيار النموذج، النموذج الحالي ${selectedModelShort}`
                    : `Select model, current ${selectedModelShort} ${activeEffort.en}`
                }
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] text-[var(--ink-primary)] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                  openMenu === 'model'
                    ? 'bg-[var(--surface-active)]'
                    : 'hover:bg-[var(--surface-hover)]'
                )}
              >
                <span dir="ltr" className="max-w-[140px] truncate font-medium sm:max-w-none">
                  {selectedModelShort}
                </span>
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {isAr ? activeEffort.ar : activeEffort.en}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              </button>

              <AnimatePresence>
                {openMenu === 'model' && (
                  <ModelPickerPopover
                    isAr={isAr}
                    selectedModelId={selectedModelId}
                    reasoningEffort={reasoningEffort}
                    onSelectModel={(modelId) => {
                      setSelectedModelId(modelId);
                      setOpenMenu(null);
                    }}
                    onChangeEffort={(effort) => setReasoningEffort(effort)}
                    onOpenSettings={() => {
                      setOpenMenu(null);
                      setModal('settings', true);
                    }}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* (6) Orange Circular Send Button (Axoz identity) */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isGenerating}
              aria-label={isAr ? 'إرسال الرسالة' : 'Send message'}
              className={cn(
                'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF6700] text-white transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50 focus-visible:ring-offset-2',
                composerDraft.trim() && !isGenerating
                  ? 'shadow-[0_2px_8px_rgba(255,103,0,0.3)] hover:scale-[1.04] hover:bg-[#e85d00] active:scale-[0.96]'
                  : 'opacity-90 hover:opacity-100'
              )}
            >
              <Send
                className={cn('h-3.5 w-3.5', isAr ? '-rotate-90' : '')}
                strokeWidth={2.2}
              />
            </button>
          </div>
        </div>

        {/* (7) Bottom "New" Quick Model Strip with dismiss × */}
        {!compact && settings.showNewStrip && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-b-[18px] border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="text-[11.5px] font-medium text-[var(--ink-muted)]">
                {isAr ? 'جديد' : 'New'}
              </span>
              {newStripModels.map((model) => {
                const isSelected = selectedModelId === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => {
                      setSelectedModelId(model.id);
                      if (!composerDraft.trim() && model.suggestedPrompt && isAr) {
                        setComposerDraft(model.suggestedPrompt);
                      }
                      showToast(
                        isAr
                          ? `تم اختيار نموذج ${model.label}`
                          : `Selected ${model.label}`
                      );
                      textareaRef.current?.focus();
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-[12px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                      isSelected
                        ? 'font-semibold text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <ModelGlyph glyph={model.glyph} className="h-4 w-4" />
                    <span dir="ltr" className="font-sans tracking-[-0.01em]">
                      {model.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => updateSettings({ showNewStrip: false })}
              aria-label={isAr ? 'إخفاء شريط النماذج الجديدة' : 'Hide new models strip'}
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
