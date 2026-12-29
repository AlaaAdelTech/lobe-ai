import { useMemo, useState } from 'react';
import { Check, Undo2 } from 'lucide-react';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import { ONBOARDING_AGENT_TEMPLATES } from '../data';
import { rankAgentTemplates } from '../onboardingLogic';
import type { OnboardingCopy } from '../i18n';
import type { EffectiveLocale, InterestId } from '../types';

interface AgentTemplatesStepProps {
  copy: OnboardingCopy;
  locale: EffectiveLocale;
  selectedInterests: InterestId[];
  selectedTemplateIds: string[];
  onToggleTemplate: (id: string) => void;
  onContinue: () => void;
  onSkip: () => void;
  onBack: () => void;
}

export function AgentTemplatesStep({
  copy,
  locale,
  selectedInterests,
  selectedTemplateIds,
  onToggleTemplate,
  onContinue,
  onSkip,
  onBack,
}: AgentTemplatesStepProps) {
  const ranked = useMemo(
    () => rankAgentTemplates(ONBOARDING_AGENT_TEMPLATES, selectedInterests),
    [selectedInterests]
  );

  const hasRecommendations = ranked.some((entry) => entry.recommended);
  const [filterMode, setFilterMode] = useState<'recommended' | 'all'>(
    hasRecommendations ? 'recommended' : 'all'
  );

  const visibleEntries =
    filterMode === 'recommended' && hasRecommendations
      ? ranked.filter((entry) => entry.recommended)
      : ranked;

  const selectedCount = selectedTemplateIds.length;

  return (
    <div className="mx-auto w-full max-w-[680px] py-8">
      <AxozLogo size="md" animated className="mb-6 h-14 w-14" />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-balance font-display text-[26px] font-bold leading-[1.3] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[30px]">
            {copy.templates.title}
          </h1>
          <p className="mt-2 text-[14px] text-[var(--ink-secondary)]">
            {copy.templates.subtitle}
          </p>
        </div>

        {hasRecommendations && (
          <div
            role="tablist"
            className="inline-flex rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-sidebar)] p-0.5 text-[12.5px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'recommended'}
              onClick={() => setFilterMode('recommended')}
              className={cn(
                'rounded-[8px] px-3 py-1.5 font-medium transition-colors',
                filterMode === 'recommended'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
              )}
            >
              {copy.templates.filterRecommended}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filterMode === 'all'}
              onClick={() => setFilterMode('all')}
              className={cn(
                'rounded-[8px] px-3 py-1.5 font-medium transition-colors',
                filterMode === 'all'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
              )}
            >
              {copy.templates.filterAll}
            </button>
          </div>
        )}
      </div>

      {/* Agent Template Grid */}
      {visibleEntries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-6 py-12 text-center">
          <p className="text-[14px] text-[var(--ink-secondary)]">
            {copy.templates.emptyRecommended}
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-canvas)] transition hover:opacity-90"
          >
            {copy.templates.showAllButton}
          </button>
        </div>
      ) : (
        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          {visibleEntries.map(({ template, recommended }) => {
            const selected = selectedTemplateIds.includes(template.id);
            const name = template.name[locale];
            return (
              <button
                key={template.id}
                type="button"
                aria-pressed={selected}
                aria-label={copy.templates.selectedAria(name, selected)}
                onClick={() => onToggleTemplate(template.id)}
                className={cn(
                  'group relative flex items-start gap-3.5 rounded-[14px] border p-4 text-start transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40 active:scale-[0.99]',
                  selected
                    ? 'border-[var(--ink-primary)] bg-[var(--surface-active)] shadow-[0_1px_2px_rgba(20,18,14,0.04)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]'
                )}
              >
                <AxozLogo color={template.color} size="md" className="mt-0.5 h-10 w-10" />

                <div className="min-w-0 flex-1 pe-6">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
                      {name}
                    </span>
                    <span className="text-[11.5px] text-[var(--ink-muted)]">
                      {template.role[locale]}
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {template.description[locale]}
                  </p>

                  {recommended && filterMode === 'all' && (
                    <span className="mt-2 inline-block text-[11px] font-medium text-[#FF6700]">
                      {copy.templates.recommendedTag}
                    </span>
                  )}
                </div>

                {/* Selection indicator */}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute end-3.5 top-3.5 inline-flex h-5 w-5 items-center justify-center rounded-md border transition-colors',
                    selected
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--surface-canvas)]'
                      : 'border-[var(--border-strong)] bg-[var(--surface-card)] group-hover:border-[var(--ink-secondary)]'
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Footer controls matching screenshot rhythm */}
      <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Undo2
            className={cn('h-3.5 w-3.5', locale === 'ar' && 'scale-x-[-1]')}
            strokeWidth={1.85}
          />
          <span>{copy.common.back}</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex h-10 items-center justify-center rounded-[10px] px-3.5 text-[13.5px] font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            {copy.common.skipForNow}
          </button>

          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={onContinue}
            className={cn(
              'inline-flex h-10 min-w-[126px] items-center justify-center rounded-[10px] px-5 text-[13.5px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50',
              selectedCount > 0
                ? 'bg-[var(--ink-primary)] text-[var(--surface-canvas)] hover:opacity-90 active:scale-[0.98]'
                : 'cursor-not-allowed bg-[var(--ink-muted)]/60 text-[var(--surface-canvas)] opacity-75'
            )}
          >
            {copy.common.continueCount(selectedCount)}
          </button>
        </div>
      </div>
    </div>
  );
}
