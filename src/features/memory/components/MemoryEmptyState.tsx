/**
 * @file src/features/memory/components/MemoryEmptyState.tsx
 * @description Clean empty state used across Memory Home, Identities, Preferences, and Activities.
 */

import { Brain, CalendarPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface MemoryEmptyStateProps {
  title: string;
  description: string;
  showAction?: boolean;
  onRequestAnalysis?: () => void;
}

export function MemoryEmptyState({
  title,
  description,
  showAction = true,
  onRequestAnalysis,
}: MemoryEmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div className="flex max-w-[460px] items-start gap-4">
      <div className="mt-0.5 shrink-0 text-[var(--ink-muted)]/75" aria-hidden="true">
        <Brain className="h-9 w-9" strokeWidth={1.35} />
      </div>
      <div className="min-w-0 flex-1 text-start">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
          {title}
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
          {description}
        </p>
        {showAction && onRequestAnalysis && (
          <button
            type="button"
            onClick={onRequestAnalysis}
            className="mt-5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink-primary)]/25 sm:w-auto sm:min-w-[260px]"
          >
            <CalendarPlus className="h-4 w-4" strokeWidth={1.8} />
            <span>{t('memoryModule.requestAnalysis')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
