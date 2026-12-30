/**
 * @file src/features/memory/components/MemoryListView.tsx
 * @description Renders persisted Memory records in timeline, grid, or table/list view mode.
 */

import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MemoryItem } from '../../../types/workspace';
import {
  groupMemoriesByDate,
  resolveMemoryContextType,
  resolveMemoryLayer,
} from '../memoryLogic';
import type { MemoryViewMode } from '../types';

interface MemoryListViewProps {
  items: MemoryItem[];
  viewMode: MemoryViewMode;
  showLayerLabel?: boolean;
  onDelete: (id: string) => void;
}

export function MemoryListView({
  items,
  viewMode,
  showLayerLabel = false,
  onDelete,
}: MemoryListViewProps) {
  const { t } = useTranslation();

  function renderMeta(item: MemoryItem) {
    const layer = resolveMemoryLayer(item);
    const layerLabel = t(`memoryModule.nav.${layer}`);
    if (layer === 'contexts') {
      const ctxType = resolveMemoryContextType(item);
      const ctxLabel = t(`memoryModule.contextCategories.${ctxType}.title`);
      return showLayerLabel ? `${layerLabel} · ${ctxLabel}` : ctxLabel;
    }
    return showLayerLabel ? layerLabel : item.updatedAt;
  }

  if (viewMode === 'grid') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 transition hover:border-[var(--border-strong)]"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[14px] font-semibold leading-snug text-[var(--ink-primary)]">
                  {item.title}
                </h3>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`${t('memoryModule.delete')} ${item.title}`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-red-500/10 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
              <p className="mt-2 line-clamp-4 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {item.content}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
              <span>{renderMeta(item)}</span>
              <span className="tabular-nums">{item.updatedAt}</span>
            </div>
          </article>
        ))}
      </div>
    );
  }

  if (viewMode === 'table') {
    return (
      <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-4 py-3.5 text-start"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                  {item.title}
                </h3>
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {renderMeta(item)} · <span className="tabular-nums">{item.updatedAt}</span>
                </span>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {item.content}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label={`${t('memoryModule.delete')} ${item.title}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-red-500/10 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        ))}
      </div>
    );
  }

  // Timeline (grouped by date, newest first)
  const groups = groupMemoriesByDate(items);
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.date} className="space-y-2.5">
          <h3 className="text-[12px] font-medium tabular-nums text-[var(--ink-muted)]">
            {group.date}
          </h3>
          <div className="space-y-2.5">
            {group.items.map((item) => (
              <article
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 px-4 py-3.5 transition hover:border-[var(--border-strong)]"
              >
                <div className="min-w-0 flex-1 text-start">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <h4 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                      {item.title}
                    </h4>
                    <span className="text-[12px] text-[var(--ink-muted)]">
                      {renderMeta(item)}
                    </span>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {item.content}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label={`${t('memoryModule.delete')} ${item.title}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-red-500/10 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
