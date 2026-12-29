import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Settings, X, Check } from 'lucide-react';
import { DEFAULT_MODELS } from '../data/seedData';
import type { ModelOption, ReasoningEffort } from '../types/workspace';
import { ModelGlyph, ProviderRailGlyph, type ProviderFilterId } from './BrandMarks';
import { cn } from '../utils/cn';

const MODEL_DISPLAY_NAMES: Record<string, string> = {
  'deepseek-v4.1-flash:free': 'DeepSeek V4.1 Flash',
};

const CURATED_ORDER = [
  'nano-banana-2-lite',
  'grok-4.7',
  'grok-4.6',
  'glm-5.3',
  'glm-5.3-flash',
  'kimi-k3',
  'Kimi K2.7 Code',
  'deepseek-v4.1-flash:free',
  'qwen3.8-max',
  'qwen3.8-max-0902',
  'mimo-v2.6-pro',
  'mimo-v2.6-flash',
  'GLM-5.2',
  'GPT Image 2',
  'gpt-5',
  'Seedance 2.0',
  'gemini-2.5-flash',
  'claude-sonnet-4',
];

const PROVIDER_RAIL: Array<{ id: ProviderFilterId; labelEn: string; labelAr: string }> = [
  { id: 'all', labelEn: 'All models', labelAr: 'جميع النماذج' },
  { id: 'Anthropic', labelEn: 'Anthropic', labelAr: 'Anthropic' },
  { id: 'Google', labelEn: 'Google', labelAr: 'Google' },
  { id: 'OpenAI', labelEn: 'OpenAI', labelAr: 'OpenAI' },
  { id: 'DeepSeek', labelEn: 'DeepSeek', labelAr: 'DeepSeek' },
];

export const REASONING_STEPS: Array<{ id: ReasoningEffort; ar: string; en: string }> = [
  { id: 'off', ar: 'إيقاف', en: 'Off' },
  { id: 'low', ar: 'منخفض', en: 'Low' },
  { id: 'medium', ar: 'متوسط', en: 'Medium' },
  { id: 'high', ar: 'عالي', en: 'High' },
];

export function getModelDisplayName(model: ModelOption): string {
  return MODEL_DISPLAY_NAMES[model.id] ?? model.label;
}

interface ModelPickerPopoverProps {
  isAr: boolean;
  selectedModelId: string;
  reasoningEffort: ReasoningEffort;
  onSelectModel: (modelId: string) => void;
  onChangeEffort: (effort: ReasoningEffort) => void;
  onOpenSettings: () => void;
}

/**
 * 03-home/03-model-picker popover matching the two-column provider rail,
 * searchable model list, New/effort tags, and bottom Reasoning effort slider.
 */
export function ModelPickerPopover({
  isAr,
  selectedModelId,
  reasoningEffort,
  onSelectModel,
  onChangeEffort,
  onOpenSettings,
}: ModelPickerPopoverProps) {
  const [activeProvider, setActiveProvider] = useState<ProviderFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const orderedModels = useMemo(() => {
    const rank = new Map(CURATED_ORDER.map((id, i) => [id, i]));
    return [...DEFAULT_MODELS].sort((a, b) => (rank.get(a.id) ?? 999) - (rank.get(b.id) ?? 999));
  }, []);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orderedModels.filter((model) => {
      if (activeProvider !== 'all' && model.provider !== activeProvider) return false;
      if (!q) return true;
      const displayName = getModelDisplayName(model).toLowerCase();
      return (
        displayName.includes(q) ||
        model.label.toLowerCase().includes(q) ||
        model.provider.toLowerCase().includes(q) ||
        model.category.toLowerCase().includes(q)
      );
    });
  }, [orderedModels, activeProvider, searchQuery]);

  const effortIndex = Math.max(
    0,
    REASONING_STEPS.findIndex((step) => step.id === reasoningEffort)
  );
  const activeStep = REASONING_STEPS[effortIndex] ?? REASONING_STEPS[3];
  const progressPct = (effortIndex / (REASONING_STEPS.length - 1)) * 100;

  return (
    <motion.div
      role="dialog"
      aria-label={isAr ? 'منتقي النموذج ومستوى الاستدلال' : 'Model picker'}
      initial={{ opacity: 0, y: 6, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.985 }}
      transition={{ duration: 0.14 }}
      className="popover-surface absolute bottom-10 end-0 z-40 flex w-[364px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[16px]"
    >
      {/* Top two-column area: provider rail | search + list */}
      <div className="flex h-[328px] min-h-0">
        {/* Narrow Provider Rail */}
        <div
          aria-label={isAr ? 'مزوّدو النماذج' : 'Model providers'}
          className="flex w-[44px] shrink-0 flex-col items-center justify-between border-e border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55 py-2"
        >
          <div className="flex flex-col items-center gap-1.5">
            {PROVIDER_RAIL.map((item) => {
              const active = activeProvider === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveProvider(item.id)}
                  title={isAr ? item.labelAr : item.labelEn}
                  aria-label={isAr ? item.labelAr : item.labelEn}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-[9px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                    active
                      ? 'bg-[var(--surface-card)] shadow-[0_1px_2px_rgba(0,0,0,0.08)] ring-1 ring-[var(--border-hairline)]'
                      : 'opacity-70 hover:bg-[var(--surface-hover)] hover:opacity-100'
                  )}
                >
                  <ProviderRailGlyph provider={item.id} />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            title={isAr ? 'إدارة النماذج والمزوّدين' : 'Manage models and providers'}
            aria-label={isAr ? 'إدارة النماذج والمزوّدين' : 'Manage models and providers'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Main Column: Search + Scrollable Models */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Search Input */}
          <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-3 py-2.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.9} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث عن نموذج...' : 'Search models...'}
              aria-label={isAr ? 'بحث في النماذج' : 'Search models'}
              className="w-full bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                className="rounded p-0.5 text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Model Rows */}
          <div className="min-h-0 flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {filteredModels.length === 0 ? (
              <div className="px-3 py-8 text-center text-[12.5px] text-[var(--ink-muted)]">
                {isAr ? 'لا توجد نماذج مطابقة لبحثك' : 'No models match your search'}
              </div>
            ) : (
              filteredModels.map((model) => {
                const active = model.id === selectedModelId;
                const displayName = getModelDisplayName(model);
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => onSelectModel(model.id)}
                    aria-pressed={active}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-[7px] text-start transition-colors',
                      active
                        ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <ModelGlyph glyph={model.glyph} className="h-[18px] w-[18px] shrink-0" />
                      <span dir="ltr" className="truncate text-[12.5px] font-medium">
                        {displayName}
                      </span>
                      {model.effortTag && (
                        <span
                          dir="ltr"
                          className="shrink-0 text-[11.5px] font-normal text-[var(--ink-muted)]"
                        >
                          {model.effortTag}
                        </span>
                      )}
                      {model.isNew && (
                        <span className="inline-flex shrink-0 items-center rounded bg-emerald-500/12 px-1 py-0.5 text-[10px] font-semibold leading-none text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                          {isAr ? 'جديد' : 'New'}
                        </span>
                      )}
                    </span>
                    {active && activeProvider !== 'all' && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6700]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Reasoning Effort Slider Bar */}
      <div className="flex items-center gap-3 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2.5">
        <div className="flex shrink-0 items-center gap-1.5 text-[12px]">
          <span className="text-[var(--ink-muted)]">
            {isAr ? 'مستوى الاستدلال' : 'Reasoning effort'}
          </span>
          <span className="font-semibold text-[var(--ink-primary)] min-w-[46px]">
            {isAr ? activeStep.ar : activeStep.en}
          </span>
        </div>

        {/* Accessible 4-stop range slider styled cleanly */}
        <div dir="ltr" className="relative flex flex-1 items-center py-1">
          <div className="h-[3px] w-full rounded-full bg-[var(--border-hairline)]" />
          <div
            className="absolute start-0 h-[3px] rounded-full bg-[#18181B] dark:bg-zinc-200 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
          <div className="pointer-events-none absolute inset-x-0 flex items-center justify-between">
            {REASONING_STEPS.map((step, idx) => (
              <span
                key={step.id}
                className={cn(
                  'h-[4px] w-[4px] rounded-full',
                  idx <= effortIndex
                    ? 'bg-[#18181B] dark:bg-zinc-200'
                    : 'bg-[var(--border-strong)]/60'
                )}
              />
            ))}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-[14px] w-[14px] -translate-x-1/2 rounded-full border border-[var(--border-strong)]/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.18)] transition-all duration-150"
            style={{ left: `${progressPct}%` }}
          />
          <input
            type="range"
            min={0}
            max={REASONING_STEPS.length - 1}
            step={1}
            value={effortIndex}
            onChange={(e) => {
              const nextIdx = Number(e.target.value);
              const nextStep = REASONING_STEPS[nextIdx];
              if (nextStep) onChangeEffort(nextStep.id);
            }}
            aria-label={isAr ? 'مستوى الاستدلال' : 'Reasoning effort'}
            aria-valuetext={isAr ? activeStep.ar : activeStep.en}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
      </div>
    </motion.div>
  );
}
