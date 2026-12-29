import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  FileUp,
  GitBranch,
  Paperclip,
  Plus,
  Send,
  Target,
  X,
} from 'lucide-react';
import { DEFAULT_MODELS } from '../../../data/seedData';
import type {
  Agent,
  ChatAttachment,
  ReasoningEffort,
} from '../../../types/workspace';
import { createId } from '../../../utils/workspaceLogic';
import { AxozLogo } from '../../../components/BrandMarks';
import {
  getModelDisplayName,
  ModelPickerPopover,
  REASONING_STEPS,
} from '../../../components/ModelPickerPopover';
import { cn } from '../../../utils/cn';
import {
  detectMentionTrigger,
  filterAgentsForSwitcher,
  getExecutionEnvLabel,
  getExecutionModeLabel,
  insertAgentMention,
} from '../agentsLogic';
import type {
  AgentEnvironmentId,
  AgentExecutionMode,
  AgentMentionMatch,
} from '../types';

interface AgentComposerProps {
  isAr: boolean;
  agents: Agent[];
  draft: string;
  attachments: ChatAttachment[];
  selectedModelId: string;
  reasoningEffort: ReasoningEffort;
  environment: AgentEnvironmentId;
  executionMode: AgentExecutionMode;
  isGenerating: boolean;
  enterToSend: boolean;
  onDraftChange: (value: string) => void;
  onAddAttachment: (attachment: ChatAttachment) => void;
  onRemoveAttachment: (id: string) => void;
  onSelectModel: (modelId: string) => void;
  onChangeEffort: (effort: ReasoningEffort) => void;
  onChangeEnvironment: (env: AgentEnvironmentId) => void;
  onChangeMode: (mode: AgentExecutionMode) => void;
  onOpenSettings: () => void;
  onSend: (customPrompt?: string) => void;
  focusKey?: number;
}

type OpenMenu = 'attach' | 'model' | 'env' | 'mode' | null;

const ENV_OPTIONS: AgentEnvironmentId[] = ['auto', 'local', 'cloud', 'sandbox'];
const MODE_OPTIONS: AgentExecutionMode[] = ['manual', 'supervised', 'auto'];

/**
 * Agent workspace prompt composer (markers 7 & 8 in 04-agents/00-overview):
 * includes @agent mention autocomplete, model picker, attachment menu,
 * execution environment selector, and approval mode selector.
 */
export function AgentComposer({
  isAr,
  agents,
  draft,
  attachments,
  selectedModelId,
  reasoningEffort,
  environment,
  executionMode,
  isGenerating,
  enterToSend,
  onDraftChange,
  onAddAttachment,
  onRemoveAttachment,
  onSelectModel,
  onChangeEffort,
  onChangeEnvironment,
  onChangeMode,
  onOpenSettings,
  onSend,
  focusKey = 0,
}: AgentComposerProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [goalMode, setGoalMode] = useState(false);
  const [mentionMatch, setMentionMatch] = useState<AgentMentionMatch | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedModel =
    DEFAULT_MODELS.find((m) => m.id === selectedModelId) ?? DEFAULT_MODELS[0];
  const selectedModelShort = getModelDisplayName(selectedModel);
  const activeEffort =
    REASONING_STEPS.find((opt) => opt.id === reasoningEffort) ?? REASONING_STEPS[3];

  const mentionCandidates = mentionMatch
    ? filterAgentsForSwitcher(agents, mentionMatch.query)
    : [];

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 64), 200)}px`;
  }, [draft]);

  useEffect(() => {
    if (!focusKey) return;
    const frame = window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusKey]);

  useEffect(() => {
    if (!openMenu) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenMenu(null);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (!trimmed || isGenerating) return;
    if (goalMode) {
      const prefix = isAr ? '[هدف] ' : '[Goal] ';
      onSend(trimmed.startsWith(prefix) ? trimmed : `${prefix}${trimmed}`);
      setGoalMode(false);
    } else {
      onSend();
    }
    setMentionMatch(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const cursor = e.target.selectionStart ?? value.length;
    onDraftChange(value);
    setMentionMatch(detectMentionTrigger(value, cursor));
  };

  const handlePickMention = (agentName: string) => {
    if (!mentionMatch) return;
    const next = insertAgentMention(draft, mentionMatch, agentName);
    onDraftChange(next.value);
    setMentionMatch(null);
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(next.cursorPosition, next.cursorPosition);
      }
    }, 15);
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onAddAttachment({
      id: createId('att'),
      name: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      kind: file.type.startsWith('image/') ? 'image' : 'file',
    });
    setOpenMenu(null);
    e.target.value = '';
  };

  return (
    <div ref={containerRef} dir={isAr ? 'rtl' : 'ltr'} className="relative w-full">
      {/* @mention Popover */}
      <AnimatePresence>
        {mentionMatch && mentionCandidates.length > 0 && (
          <motion.div
            role="listbox"
            aria-label={isAr ? 'إسناد إلى وكيل' : 'Assign to agent'}
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="popover-surface absolute bottom-full start-0 z-40 mb-2 w-[240px] overflow-hidden rounded-[14px] p-1.5"
          >
            <div className="px-2 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
              {isAr ? 'إسناد مهمة إلى وكيل' : 'Assign task to agent'}
            </div>
            {mentionCandidates.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => handlePickMention(item.name)}
                className="flex w-full items-center gap-2 rounded-[9px] px-2 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                <AxozLogo color={item.color} size="xs" />
                <span className="truncate font-medium">{item.name}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Composer Card (marker 7) */}
      <div className="composer-surface rounded-[18px] transition-shadow duration-200 focus-within:border-[var(--border-strong)]">
        {(attachments.length > 0 || goalMode) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] px-4 pt-3 pb-2">
            {goalMode && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6700]/10 px-2.5 py-1 text-[12px] font-medium text-[#FF6700]">
                <Target className="h-3.5 w-3.5" />
                <span>{isAr ? 'وضع الهدف' : 'Goal mode'}</span>
                <button
                  type="button"
                  onClick={() => setGoalMode(false)}
                  aria-label={isAr ? 'إلغاء وضع الهدف' : 'Remove goal mode'}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-2.5 py-1 text-[12px] text-[var(--ink-primary)]"
              >
                <Paperclip className="h-3 w-3 text-[var(--ink-muted)]" />
                <span className="max-w-[160px] truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.id)}
                  aria-label={isAr ? `إزالة المرفق ${att.name}` : `Remove ${att.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFilePicked}
          aria-hidden="true"
        />

        <textarea
          ref={textareaRef}
          dir="auto"
          value={draft}
          onChange={handleInputChange}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && mentionMatch) {
              e.preventDefault();
              setMentionMatch(null);
              return;
            }
            if (e.key === 'Enter' && !e.shiftKey && enterToSend) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={
            isAr
              ? 'اسأل، أنشئ، أو ابدأ مهمة. اكتب @ لإسناد المهام لوكلاء آخرين.'
              : 'Ask, create, or start a task. @ to assign tasks to other agents.'
          }
          aria-label={isAr ? 'حقل رسالة الوكيل' : 'Agent prompt input'}
          rows={2}
          className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-1.5 text-[14px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
        />

        {/* Composer Inner Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'attach' ? null : 'attach')}
              aria-label={isAr ? 'إضافة سياق أو مرفق' : 'Add context'}
              aria-expanded={openMenu === 'attach'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
            >
              <Plus className="h-[17px] w-[17px]" strokeWidth={1.85} />
            </button>

            <AnimatePresence>
              {openMenu === 'attach' && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: 4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.12 }}
                  className="popover-surface absolute bottom-10 start-0 z-40 w-[212px] rounded-[14px] p-1.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <FileUp className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                    <span>{isAr ? 'رفع ملف أو صورة' : 'Upload file or image'}</span>
                  </button>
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
                      <Target className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                      <span>{isAr ? 'هدف' : 'Goal'}</span>
                    </span>
                    {goalMode && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-2">
            {/* Model & Reasoning Picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'model' ? null : 'model')}
                aria-expanded={openMenu === 'model'}
                aria-label={isAr ? `النموذج الحالي ${selectedModelShort}` : `Model ${selectedModelShort}`}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] text-[var(--ink-primary)] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                  openMenu === 'model' ? 'bg-[var(--surface-active)]' : 'hover:bg-[var(--surface-hover)]'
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
                      onSelectModel(modelId);
                      setOpenMenu(null);
                    }}
                    onChangeEffort={onChangeEffort}
                    onOpenSettings={() => {
                      setOpenMenu(null);
                      onOpenSettings();
                    }}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Orange Circular Send Button (Axoz identity) */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isGenerating}
              aria-label={isAr ? 'إرسال الرسالة' : 'Send message'}
              className={cn(
                'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF6700] text-white transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50 focus-visible:ring-offset-2',
                draft.trim() && !isGenerating
                  ? 'shadow-[0_2px_8px_rgba(255,103,0,0.3)] hover:scale-[1.04] hover:bg-[#e85d00]'
                  : 'opacity-65 hover:opacity-90'
              )}
            >
              <Send className={cn('h-3.5 w-3.5', isAr && '-rotate-90')} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Execution Environment & Mode Bar (marker 8) */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
        {/* Environment Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'env' ? null : 'env')}
            aria-expanded={openMenu === 'env'}
            aria-label={isAr ? 'اختيار بيئة التنفيذ' : 'Select execution environment'}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[12px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <GitBranch className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>{getExecutionEnvLabel(environment, isAr ? 'ar' : 'en')}</span>
            <ChevronDown className="h-3 w-3 shrink-0" />
          </button>

          <AnimatePresence>
            {openMenu === 'env' && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.12 }}
                className="popover-surface absolute bottom-8 start-0 z-40 w-[236px] rounded-[12px] p-1"
              >
                {ENV_OPTIONS.map((envId) => (
                  <button
                    key={envId}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onChangeEnvironment(envId);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] transition-colors',
                      environment === envId
                        ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    <span>{getExecutionEnvLabel(envId, isAr ? 'ar' : 'en')}</span>
                    {environment === envId && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Approval Mode Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'mode' ? null : 'mode')}
            aria-expanded={openMenu === 'mode'}
            aria-label={isAr ? 'وضع التشغيل' : 'Execution mode'}
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <span>{getExecutionModeLabel(executionMode, isAr ? 'ar' : 'en')}</span>
            <ChevronDown className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
          </button>

          <AnimatePresence>
            {openMenu === 'mode' && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.12 }}
                className="popover-surface absolute bottom-8 end-0 z-40 w-[160px] rounded-[12px] p-1"
              >
                {MODE_OPTIONS.map((modeId) => (
                  <button
                    key={modeId}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onChangeMode(modeId);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] transition-colors',
                      executionMode === modeId
                        ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    <span>{getExecutionModeLabel(modeId, isAr ? 'ar' : 'en')}</span>
                    {executionMode === modeId && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
