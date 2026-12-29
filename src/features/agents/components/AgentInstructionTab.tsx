import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Code2,
  ListChecks,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Type,
  Wand2,
  X,
} from 'lucide-react';
import type { Agent } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  AGENT_BUILDER_SUGGESTIONS,
  applyInstructionSlashCommand,
  detectSlashCommandTrigger,
  INSTRUCTION_SLASH_COMMANDS,
} from '../agentsLogic';
import type { AgentMentionMatch } from '../types';

interface AgentInstructionTabProps {
  agent: Agent;
  isAr: boolean;
  builderOpen: boolean;
  onCloseBuilder: () => void;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onNotify: (message: string) => void;
}

const SLASH_ICONS: Record<string, typeof ScrollText> = {
  role: Sparkles,
  responsibilities: ListChecks,
  method: ScrollText,
  boundaries: ShieldCheck,
  style: Type,
  checklist: Check,
};

/**
 * Core system prompt editor tab matching 04-agents/04-instruction-tab:
 * large clean editor card with Rich/Markdown mode toggle, keyboard-navigable
 * slash (/) command menu for structured sections, and an optional Agent builder
 * helper drawer with one-click instruction refinements.
 */
export function AgentInstructionTab({
  agent,
  isAr,
  builderOpen,
  onCloseBuilder,
  onUpdateAgent,
  onNotify,
}: AgentInstructionTabProps) {
  const [mode, setMode] = useState<'rich' | 'code'>('rich');
  const [slashMatch, setSlashMatch] = useState<AgentMentionMatch | null>(null);
  const [activeSlashIdx, setActiveSlashIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filteredCommands = useMemo(() => {
    if (!slashMatch) return [];
    const q = slashMatch.query.trim().toLowerCase();
    if (!q) return INSTRUCTION_SLASH_COMMANDS;
    return INSTRUCTION_SLASH_COMMANDS.filter(
      (cmd) =>
        cmd.id.includes(q) ||
        cmd.labelEn.toLowerCase().includes(q) ||
        cmd.labelAr.includes(q)
    );
  }, [slashMatch]);

  useEffect(() => {
    setActiveSlashIdx(0);
  }, [slashMatch?.query]);

  const syncSlashTrigger = (value: string, cursor: number) => {
    const match = detectSlashCommandTrigger(value, cursor);
    setSlashMatch(match);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = e.target.value;
    onUpdateAgent(agent.id, { instructions: nextValue });
    syncSlashTrigger(nextValue, e.target.selectionStart ?? nextValue.length);
  };

  const insertCommand = (commandId: string) => {
    if (!slashMatch) return;
    const cmd = INSTRUCTION_SLASH_COMMANDS.find((c) => c.id === commandId);
    if (!cmd) return;
    const template = isAr ? cmd.templateAr : cmd.templateEn;
    const applied = applyInstructionSlashCommand(
      agent.instructions,
      slashMatch,
      template
    );
    onUpdateAgent(agent.id, { instructions: applied.value });
    setSlashMatch(null);
    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(
          applied.cursorPosition,
          applied.cursorPosition
        );
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!slashMatch || filteredCommands.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSlashIdx((prev) => (prev + 1) % filteredCommands.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSlashIdx(
        (prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length
      );
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      insertCommand(filteredCommands[activeSlashIdx].id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSlashMatch(null);
    }
  };

  const applySuggestion = (id: string) => {
    const suggestion = AGENT_BUILDER_SUGGESTIONS.find((s) => s.id === id);
    if (!suggestion) return;
    const snippet = isAr ? suggestion.snippetAr : suggestion.snippetEn;
    const current = agent.instructions.trim();
    const next = current ? `${current}\n\n${snippet}` : snippet;
    onUpdateAgent(agent.id, { instructions: next });
    onNotify(
      isAr
        ? `تمت إضافة «${suggestion.titleAr}» إلى التعليمات`
        : `Added "${suggestion.titleEn}" to instructions`
    );
  };

  return (
    <div className="mx-auto max-w-[880px] space-y-5 pt-2 pb-12">
      {/* Header Row with Mode Switcher */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[24px]">
            {isAr ? 'التعليمات' : 'Instruction'}
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
            {isAr
              ? 'حدّد هوية الوكيل ومسؤولياته ومنهجية عمله وأسلوب رده. تُطبَّق هذه التعليمات في كل محادثة.'
              : "Define the agent's identity, responsibilities, working methods, and response style. These instructions apply in every conversation."}
          </p>
        </div>

        <div
          role="group"
          aria-label={isAr ? 'وضع المحرر' : 'Editor mode'}
          className="flex shrink-0 items-center gap-0.5 pt-0.5"
        >
          <button
            type="button"
            onClick={() => setMode('rich')}
            aria-label={isAr ? 'وضع النص المنسق' : 'Rich editor mode'}
            aria-pressed={mode === 'rich'}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-[7px] transition-colors',
              mode === 'rich'
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <Type className="h-[15px] w-[15px]" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setMode('code')}
            aria-label={isAr ? 'وضع كود Markdown' : 'Markdown source mode'}
            aria-pressed={mode === 'code'}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-[7px] transition-colors',
              mode === 'code'
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <Code2 className="h-[15px] w-[15px]" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Main Editor Card + Slash Command Popover */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          dir="auto"
          aria-label={isAr ? 'تعليمات الوكيل الأساسية' : 'Core agent instructions'}
          value={agent.instructions}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onClick={(e) =>
            syncSlashTrigger(
              e.currentTarget.value,
              e.currentTarget.selectionStart ?? e.currentTarget.value.length
            )
          }
          onBlur={() => {
            window.setTimeout(() => setSlashMatch(null), 150);
          }}
          placeholder={
            isAr
              ? 'أدخل التعليمات الأساسية، واضغط / لفتح قائمة الأوامر'
              : 'Enter core instructions, press / to open the slash menu'
          }
          className={cn(
            'min-h-[340px] w-full resize-y rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-4 text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:border-[var(--border-strong)] focus:outline-none',
            mode === 'code'
              ? 'font-mono text-[13px] leading-[1.65]'
              : 'text-[14px] leading-[1.7]'
          )}
        />

        <AnimatePresence>
          {slashMatch && filteredCommands.length > 0 && (
            <motion.div
              role="listbox"
              aria-label={isAr ? 'قائمة أوامر التعليمات' : 'Instruction slash commands'}
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.12 }}
              className="popover-surface absolute start-4 top-12 z-30 w-[290px] overflow-hidden rounded-[14px] p-1.5"
            >
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                {isAr ? 'إدراج قسم جاهز' : 'Insert structured block'}
              </div>
              <div className="max-h-[260px] overflow-y-auto space-y-0.5">
                {filteredCommands.map((cmd, idx) => {
                  const Icon = SLASH_ICONS[cmd.id] ?? ScrollText;
                  const active = idx === activeSlashIdx;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        insertCommand(cmd.id);
                      }}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-[9px] px-2.5 py-2 text-start transition-colors',
                        active
                          ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-[var(--ink-primary)]">
                          {isAr ? cmd.labelAr : cmd.labelEn}
                        </div>
                        <div className="truncate text-[11.5px] text-[var(--ink-muted)]">
                          {isAr ? cmd.descAr : cmd.descEn}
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

      {/* Agent Builder Slide-Over Drawer */}
      <AnimatePresence>
        {builderOpen && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/15 backdrop-blur-[1px]">
            <div className="flex-1" onClick={onCloseBuilder} />
            <motion.aside
              role="dialog"
              aria-label={isAr ? 'مساعد بناء الوكيل' : 'Agent builder'}
              initial={{ x: isAr ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? '-100%' : '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-full w-full max-w-[340px] flex-col border-s border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl"
            >
              <div className="flex h-[52px] items-center justify-between border-b border-[var(--border-hairline)] px-4">
                <div className="flex items-center gap-2 font-display text-[14px] font-semibold text-[var(--ink-primary)]">
                  <Sparkles className="h-4 w-4 text-[#FF6700]" />
                  <span>{isAr ? 'مساعد بناء الوكيل' : 'Agent builder'}</span>
                </div>
                <button
                  type="button"
                  onClick={onCloseBuilder}
                  aria-label={isAr ? 'إغلاق المساعد' : 'Close Agent builder'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {isAr
                    ? `اختر أحد المقترحات لإضافة قسم منظم مباشرة إلى تعليمات ${agent.name}.`
                    : `Pick a suggestion to insert a clean structured section into ${agent.name}'s instructions.`}
                </p>

                <div className="space-y-2">
                  {AGENT_BUILDER_SUGGESTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => applySuggestion(item.id)}
                      className="group flex w-full items-start gap-2.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3 text-start transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
                    >
                      <Wand2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] group-hover:text-[#FF6700]" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--ink-primary)]">
                          {isAr ? item.titleAr : item.titleEn}
                        </div>
                        <div className="mt-0.5 text-[12px] leading-snug text-[var(--ink-muted)]">
                          {isAr ? item.descAr : item.descEn}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
