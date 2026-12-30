/**
 * @file src/features/settings/components/TrashSection.tsx
 * @description 30-day retention Trash view with filters, Empty trash confirm dialog, restore, and delete.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw, Trash2 } from 'lucide-react';
import { filterTrashItems } from '../settingsLogic';
import type { TrashRecordItem } from '../types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';
import { SettingsDialog } from './SettingsPrimitives';

export function TrashSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { settingsExtended, updateSettingsExtended, showToast } = useWorkspaceStore();

  const [kindFilter, setKindFilter] = useState<'all' | TrashRecordItem['kind']>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const projects = Array.from(
    new Set(settingsExtended.trashItems.map((i) => i.projectName).filter(Boolean) as string[])
  );
  const filtered = filterTrashItems(settingsExtended.trashItems, kindFilter, projectFilter);

  function handleRemove(id: string) {
    updateSettingsExtended({
      trashItems: settingsExtended.trashItems.filter((item) => item.id !== id),
    });
  }

  function handleRestore(id: string) {
    handleRemove(id);
    showToast(t('settingsModule.trash.restoredToast'));
  }

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[var(--ink-muted)]">
        {t('settingsModule.trash.notice')}
      </p>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[var(--surface-hover)] p-0.5">
            {(
              [
                { id: 'all', label: t('settingsModule.trash.filterAll') },
                { id: 'topic', label: t('settingsModule.trash.filterTopic') },
                { id: 'agent', label: t('settingsModule.trash.filterAgent') },
                { id: 'message', label: t('settingsModule.trash.filterMessage') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setKindFilter(opt.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[12px] font-medium transition',
                  kindFilter === opt.id
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label={t('settingsModule.trash.allProjects')}
            className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)]"
          >
            <option value="all">{t('settingsModule.trash.allProjects')}</option>
            {projects.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={settingsExtended.trashItems.length === 0}
          onClick={() => setConfirmEmpty(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-300/80 bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-red-500 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>{t('settingsModule.trash.emptyBtn')}</span>
        </button>
      </div>

      {/* Empty state or list */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--ink-muted)]">
              <Trash2 className="h-6 w-6" strokeWidth={1.6} />
            </div>
            <h2 className="mt-4 text-[16px] font-semibold text-[var(--ink-primary)]">
              {t('settingsModule.trash.emptyTitle')}
            </h2>
            <p className="mt-2 max-w-[420px] text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
              {t('settingsModule.trash.emptyDesc')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {filtered.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                    {item.kind} · {item.deletedAt}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRestore(item.id)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{t('settingsModule.trash.restore')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    className="inline-flex h-7 items-center rounded-md px-2 text-[12px] font-medium text-red-500 hover:bg-red-500/10"
                  >
                    {t('settingsModule.trash.deleteForever')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SettingsDialog
        open={confirmEmpty}
        title={t('settingsModule.trash.emptyConfirmTitle')}
        onClose={() => setConfirmEmpty(false)}
        isRtl={isRtl}
      >
        <p className="text-[13px] text-[var(--ink-secondary)]">
          {t('settingsModule.trash.emptyConfirmDesc')}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmEmpty(false)}
            className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)]"
          >
            {t('settingsModule.cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              updateSettingsExtended({ trashItems: [] });
              setConfirmEmpty(false);
              showToast(t('settingsModule.trash.emptiedToast'));
            }}
            className="inline-flex h-8 items-center rounded-lg bg-red-600 px-3.5 text-[12.5px] font-medium text-white hover:bg-red-700"
          >
            {t('settingsModule.trash.emptyBtn')}
          </button>
        </div>
      </SettingsDialog>
    </div>
  );
}
