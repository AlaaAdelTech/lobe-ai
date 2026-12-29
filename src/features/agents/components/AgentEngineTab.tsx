import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import type { Agent, ReasoningEffort } from '../../../types/workspace';
import { DEFAULT_MODELS } from '../../../data/seedData';
import { AxozLogo, ModelGlyph } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  ENGINE_CATALOG,
  getEngineMeta,
  resolveAgentEngineId,
  type EngineCatalogItem,
} from '../agentsLogic';

interface AgentEngineTabProps {
  agent: Agent;
  isAr: boolean;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onNotify: (message: string) => void;
}

const EFFORT_OPTIONS: ReadonlyArray<{
  id: ReasoningEffort;
  ar: string;
  en: string;
}> = [
  { id: 'off', ar: 'معطّل', en: 'Off' },
  { id: 'low', ar: 'منخفض', en: 'Low' },
  { id: 'medium', ar: 'متوسط', en: 'Medium' },
  { id: 'high', ar: 'مرتفع', en: 'High' },
];

/**
 * Agent Engine settings tab matching 04-agents/06-engine-tab:
 * Built-in Axoz engine, 5-column local CLI engines grid, external agent tiles,
 * and dynamic settings card (Model & Reasoning effort for Axoz; command/working dir
 * for CLI engines; endpoint URL for external agents).
 */
export function AgentEngineTab({
  agent,
  isAr,
  onUpdateAgent,
  onNotify,
}: AgentEngineTabProps) {
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [effortMenuOpen, setEffortMenuOpen] = useState(false);

  const modelMenuRef = useRef<HTMLDivElement>(null);
  const effortMenuRef = useRef<HTMLDivElement>(null);

  const selectedEngineId = resolveAgentEngineId(agent);
  const selectedEngine = getEngineMeta(selectedEngineId);
  const currentModel =
    DEFAULT_MODELS.find((m) => m.id === agent.defaultModelId) ?? DEFAULT_MODELS[0];
  const currentEffort: ReasoningEffort = agent.reasoningEffort ?? 'high';
  const effortMeta =
    EFFORT_OPTIONS.find((item) => item.id === currentEffort) ?? EFFORT_OPTIONS[3];

  const builtinEngines = ENGINE_CATALOG.filter((e) => e.category === 'builtin');
  const cliEngines = ENGINE_CATALOG.filter((e) => e.category === 'cli');
  const externalEngines = ENGINE_CATALOG.filter((e) => e.category === 'external');

  useEffect(() => {
    if (!modelMenuOpen && !effortMenuOpen) return;
    function onOutside(e: MouseEvent) {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
      if (effortMenuRef.current && !effortMenuRef.current.contains(e.target as Node)) {
        setEffortMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [modelMenuOpen, effortMenuOpen]);

  const selectEngine = (engine: EngineCatalogItem) => {
    const legacyCli =
      engine.id === 'claude-code' ||
      engine.id === 'codex' ||
      engine.id === 'gemini-cli' ||
      engine.id === 'opencode'
        ? engine.id
        : undefined;

    onUpdateAgent(agent.id, {
      cliEngine: legacyCli,
      engineConfig: {
        engineId: engine.id,
        cliCommand:
          engine.category === 'cli'
            ? agent.engineConfig?.cliCommand ?? engine.defaultCommand
            : undefined,
        workingDir:
          engine.category === 'cli' ? agent.engineConfig?.workingDir : undefined,
        endpointUrl:
          engine.category === 'external'
            ? agent.engineConfig?.endpointUrl
            : undefined,
      },
    });
    onNotify(
      isAr ? `تم اختيار محرك ${engine.name}` : `Switched engine to ${engine.name}`
    );
  };

  const renderTile = (item: EngineCatalogItem) => {
    const active = item.id === selectedEngineId;
    return (
      <button
        key={item.id}
        type="button"
        aria-pressed={active}
        onClick={() => selectEngine(item)}
        className={cn(
          'flex h-[44px] w-full items-center gap-2.5 rounded-[11px] border px-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
          active
            ? 'border-[var(--border-hairline)] bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
            : 'border-[var(--border-hairline)]/85 bg-[var(--surface-card)] font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
        )}
      >
        {item.id === 'axoz' ? (
          <AxozLogo color={agent.color} size="xs" className="h-[22px] w-[22px] shrink-0" />
        ) : (
          <span
            className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ backgroundColor: item.badgeBg }}
            aria-hidden="true"
          >
            {item.glyph}
          </span>
        )}
        <span className="truncate text-[13px]">{item.name}</span>
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-6 pt-2 pb-12">
      {/* Header */}
      <div>
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[24px]">
          {isAr ? 'المحرك والنموذج' : 'Engine'}
        </h1>
        <p className="mt-1.5 text-[13.5px] text-[var(--ink-secondary)]">
          {isAr ? selectedEngine.subtitleAr : selectedEngine.subtitleEn}
        </p>
      </div>

      {/* Group 1: Built-in */}
      <div className="space-y-2.5">
        <div className="text-[12px] font-medium text-[var(--ink-muted)]">
          {isAr ? 'مدمج' : 'Built-in'}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {builtinEngines.map(renderTile)}
        </div>
      </div>

      {/* Group 2: Heterogeneous agent · local CLI */}
      <div className="space-y-2.5">
        <div className="text-[12px] font-medium text-[var(--ink-muted)]">
          {isAr
            ? 'وكيل خارجي · سطر أوامر محلي'
            : 'Heterogeneous agent · local CLI'}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {cliEngines.map(renderTile)}
        </div>
      </div>

      {/* Group 3: External agent */}
      <div className="space-y-2.5">
        <div className="text-[12px] font-medium text-[var(--ink-muted)]">
          {isAr ? 'وكيل خارجي' : 'External agent'}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {externalEngines.map(renderTile)}
        </div>
      </div>

      {/* Dynamic Settings Card */}
      <section className="rounded-[16px] bg-[var(--surface-subtle)]/80 p-1">
        <div className="px-3.5 pt-3 pb-2.5">
          <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
            {isAr
              ? `إعدادات ${selectedEngine.name}`
              : `${selectedEngine.name} settings`}
          </h2>
        </div>

        <div className="rounded-[13px] border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {selectedEngine.category === 'builtin' ? (
            <>
              {/* Model Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'النموذج' : 'Model'}
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'النموذج الذي يجيب به الوكيل.'
                      : 'The model it answers with.'}
                  </p>
                </div>

                <div className="relative" ref={modelMenuRef}>
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={modelMenuOpen}
                    onClick={() => {
                      setEffortMenuOpen(false);
                      setModelMenuOpen((open) => !open);
                    }}
                    className="inline-flex h-[34px] items-center gap-2 rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <ModelGlyph glyph={currentModel.glyph} className="h-4 w-4 shrink-0" />
                    <span dir="ltr">{currentModel.label}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  </button>

                  <AnimatePresence>
                    {modelMenuOpen && (
                      <motion.div
                        role="listbox"
                        aria-label={isAr ? 'اختيار النموذج' : 'Select model'}
                        initial={{ opacity: 0, y: 4, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.12 }}
                        className="popover-surface absolute end-0 bottom-10 z-40 max-h-[260px] w-[260px] overflow-y-auto rounded-[12px] p-1"
                      >
                        {DEFAULT_MODELS.map((model) => {
                          const isSelected = model.id === currentModel.id;
                          return (
                            <button
                              key={model.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                onUpdateAgent(agent.id, { defaultModelId: model.id });
                                setModelMenuOpen(false);
                                onNotify(
                                  isAr
                                    ? `تم تعيين النموذج: ${model.label}`
                                    : `Model set to ${model.label}`
                                );
                              }}
                              className={cn(
                                'flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-start text-[12.5px] transition-colors',
                                isSelected
                                  ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <ModelGlyph glyph={model.glyph} className="h-3.5 w-3.5 shrink-0" />
                                <span dir="ltr" className="truncate">
                                  {model.label}
                                </span>
                              </span>
                              {isSelected && (
                                <Check className="h-3.5 w-3.5 shrink-0 text-[var(--ink-primary)]" />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Reasoning Effort Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-4 py-3.5">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'مستوى الاستدلال' : 'Reasoning effort'}
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'التفكير الأطول يعطي دقة أعلى، لكنه أبطأ وأكثر استهلاكاً.'
                      : 'Thinking longer is more accurate, but slower and costlier.'}
                  </p>
                </div>

                <div className="relative" ref={effortMenuRef}>
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={effortMenuOpen}
                    onClick={() => {
                      setModelMenuOpen(false);
                      setEffortMenuOpen((open) => !open);
                    }}
                    className="inline-flex h-[34px] items-center gap-2 rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <span>{isAr ? effortMeta.ar : effortMeta.en}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  </button>

                  <AnimatePresence>
                    {effortMenuOpen && (
                      <motion.div
                        role="listbox"
                        aria-label={isAr ? 'اختيار مستوى الاستدلال' : 'Reasoning effort'}
                        initial={{ opacity: 0, y: 4, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.12 }}
                        className="popover-surface absolute end-0 bottom-10 z-40 w-[144px] rounded-[12px] p-1"
                      >
                        {EFFORT_OPTIONS.map((opt) => {
                          const isSelected = opt.id === currentEffort;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                onUpdateAgent(agent.id, { reasoningEffort: opt.id });
                                setEffortMenuOpen(false);
                              }}
                              className={cn(
                                'flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px]',
                                isSelected
                                  ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                              )}
                            >
                              <span>{isAr ? opt.ar : opt.en}</span>
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </>
          ) : selectedEngine.category === 'cli' ? (
            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'أمر التشغيل' : 'Executable command'}
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'اسم الأداة أو مسارها الكامل على جهازك.'
                      : 'CLI binary name or full path installed locally.'}
                  </p>
                </div>
                <input
                  dir="ltr"
                  type="text"
                  value={agent.engineConfig?.cliCommand ?? selectedEngine.defaultCommand ?? ''}
                  onChange={(e) =>
                    onUpdateAgent(agent.id, {
                      engineConfig: {
                        ...agent.engineConfig,
                        engineId: selectedEngine.id,
                        cliCommand: e.target.value,
                      },
                    })
                  }
                  className="h-[34px] w-full rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none sm:w-[260px]"
                />
              </div>

              <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'مجلد العمل' : 'Working directory'}
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'اختياري: المسار الافتراضي عند تشغيل الوكيل.'
                      : 'Optional default path used when invoking this CLI.'}
                  </p>
                </div>
                <input
                  dir="ltr"
                  type="text"
                  placeholder="~/projects/workspace"
                  value={agent.engineConfig?.workingDir ?? ''}
                  onChange={(e) =>
                    onUpdateAgent(agent.id, {
                      engineConfig: {
                        ...agent.engineConfig,
                        engineId: selectedEngine.id,
                        workingDir: e.target.value,
                      },
                    })
                  }
                  className="h-[34px] w-full rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/70 focus:border-[var(--border-strong)] focus:outline-none sm:w-[260px]"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {isAr ? 'عنوان نقطة النهاية (Endpoint)' : 'Endpoint URL'}
                </div>
                <p className="mt-0.5 text-[12.5px] text-[var(--ink-muted)]">
                  {isAr
                    ? 'الرابط الذي تُرسل إليه الطلبات لهذا الوكيل الخارجي.'
                    : 'HTTPS endpoint used to communicate with this external agent.'}
                </p>
              </div>
              <input
                dir="ltr"
                type="url"
                placeholder="https://agent.example.com/v1"
                value={agent.engineConfig?.endpointUrl ?? ''}
                onChange={(e) =>
                  onUpdateAgent(agent.id, {
                    engineConfig: {
                      ...agent.engineConfig,
                      engineId: selectedEngine.id,
                      endpointUrl: e.target.value,
                    },
                  })
                }
                className="h-[34px] w-full rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/70 focus:border-[var(--border-strong)] focus:outline-none sm:w-[280px]"
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
