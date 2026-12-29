/**
 * @file src/features/library/components/WorksView.tsx
 * @description Works showcase gallery with segmented category tabs, agent filter chips,
 * warm paper-grid preview cards, Canvas empty state, and Artifacts retryable state.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, CheckSquare, FileText, RefreshCw, AlertCircle } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { AxozLogo } from '../../../components/BrandMarks';
import { filterWorks } from '../libraryLogic';
import { DEFAULT_WORKS_ITEMS } from '../seed';
import type { WorkArtifactItem, WorksTab } from '../types';

export function WorksView() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<WorksTab>('all');
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [artifactsLoading, setArtifactsLoading] = useState(false);

  const tabs: Array<{ id: WorksTab; label: string }> = [
    { id: 'all', label: t('libraryModule.works.all') },
    { id: 'tasks', label: t('libraryModule.works.tasks') },
    { id: 'documents', label: t('libraryModule.works.documents') },
    { id: 'canvas', label: t('libraryModule.works.canvas') },
    { id: 'artifacts', label: t('libraryModule.works.artifacts') },
  ];

  const uniqueAgents = Array.from(
    new Map(
      DEFAULT_WORKS_ITEMS.map((item) => [
        item.agentId,
        { id: item.agentId, name: item.agentName, color: item.agentColor },
      ])
    ).values()
  );

  const items: WorkArtifactItem[] = filterWorks(DEFAULT_WORKS_ITEMS, tab, agentFilter);

  const triggerArtifactsRetry = () => {
    setArtifactsLoading(true);
    setTimeout(() => setArtifactsLoading(false), 650);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-0.5 rounded-xl bg-[var(--surface-sidebar)] p-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
                tab === item.id
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'artifacts' && (
          <button
            type="button"
            onClick={triggerArtifactsRetry}
            aria-label={t('libraryModule.common.retry')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <RefreshCw className={cn('h-4 w-4', artifactsLoading && 'animate-spin')} />
          </button>
        )}
      </div>

      {/* Agent Filter Chips */}
      {tab !== 'canvas' && tab !== 'artifacts' && (
        <div className="flex flex-wrap items-center gap-1.5 px-6 pt-4 pb-1">
          <button
            type="button"
            onClick={() => setAgentFilter('all')}
            className={cn(
              'rounded-lg px-3 py-1 text-[12px] font-medium transition',
              agentFilter === 'all'
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            {t('libraryModule.works.all')}
          </button>
          {uniqueAgents.map((ag) => (
            <button
              key={ag.id}
              type="button"
              onClick={() => setAgentFilter(ag.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium transition',
                agentFilter === ag.id
                  ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              )}
            >
              <AxozLogo color={ag.color} size="xs" className="h-4 w-4" />
              <span>{ag.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {tab === 'artifacts' ? (
          <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
            {artifactsLoading ? (
              <div className="flex flex-col items-center gap-2 text-[var(--ink-muted)]">
                <RefreshCw className="h-6 w-6 animate-spin text-[#FF6700]" />
              </div>
            ) : (
              <>
                <AlertCircle className="mb-3 h-9 w-9 text-rose-500/80" strokeWidth={1.6} />
                <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {t('libraryModule.works.artifactsFailed')}
                </p>
                <button
                  type="button"
                  onClick={triggerArtifactsRetry}
                  className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {t('libraryModule.common.retry')}
                </button>
              </>
            )}
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
            <Box className="mb-3 h-9 w-9 text-[var(--ink-muted)]/70" strokeWidth={1.6} />
            <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
              {t('libraryModule.works.emptyTitle')}
            </h2>
            <p className="mt-1 max-w-sm text-[12.5px] text-[var(--ink-muted)]">
              {t('libraryModule.works.emptyDesc')}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] transition hover:border-[var(--border-strong)] hover:shadow-sm"
              >
                {/* Warm paper-grid preview box */}
                <div className="relative h-32 overflow-hidden border-b border-[var(--border-hairline)]/70 bg-[var(--surface-subtle)] p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)]">
                      {item.kind === 'task' ? (
                        <CheckSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                      ) : (
                        <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                    </span>
                    {item.status && (
                      <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[10.5px] font-medium capitalize text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
                        {item.status}
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-3 text-[11.5px] leading-relaxed text-[var(--ink-muted)]">
                    {item.bodyPreview}
                  </p>
                </div>

                {/* Metadata Footer */}
                <div className="p-3.5">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    {item.keyLabel}
                  </div>
                  <h3 className="mt-0.5 line-clamp-1 text-[13.5px] font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </h3>
                  <div className="mt-2.5 flex items-center gap-2 text-[11.5px] text-[var(--ink-muted)]">
                    <AxozLogo color={item.agentColor} size="xs" className="h-4 w-4" />
                    <span className="font-medium text-[var(--ink-secondary)]">{item.agentName}</span>
                    <span>·</span>
                    <span className="tabular-nums">{item.tokensLabel}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                    <span className="truncate">{item.excerpt}</span>
                    <span className="shrink-0 tabular-nums ms-2">
                      {t('libraryModule.works.createdLabel', { date: item.createdAt })}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
