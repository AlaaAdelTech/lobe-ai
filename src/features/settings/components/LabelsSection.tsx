/**
 * @file src/features/settings/components/LabelsSection.tsx
 * @description Agent labels & Task labels manager with segmented tabs, filter, empty state, and CRUD modal.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { filterWorkspaceLabels } from '../settingsLogic';
import type { WorkspaceLabelItem, WorkspaceLabelScope } from '../types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';
import { SettingsDialog } from './SettingsPrimitives';

const LABEL_SWATCHES = ['#2563eb', '#ff6700', '#059669', '#e11d48', '#7c3aed', '#d97706', '#0891b2', '#52525b'];

export function LabelsSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { settingsExtended, updateSettingsExtended, addTaskLabel, showToast } =
    useWorkspaceStore();

  const [scope, setScope] = useState<WorkspaceLabelScope>('agent');
  const [query, setQuery] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkspaceLabelItem | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftColor, setDraftColor] = useState(LABEL_SWATCHES[0]);

  const items = filterWorkspaceLabels(settingsExtended.labels, scope, query);

  function openCreate() {
    setEditingItem(null);
    setDraftName('');
    setDraftColor(LABEL_SWATCHES[0]);
    setDialogOpen(true);
  }

  function openEdit(item: WorkspaceLabelItem) {
    setEditingItem(item);
    setDraftName(item.name);
    setDraftColor(item.color);
    setDialogOpen(true);
  }

  function handleSave() {
    const clean = draftName.trim();
    if (!clean) return;
    if (editingItem) {
      updateSettingsExtended({
        labels: settingsExtended.labels.map((l) =>
          l.id === editingItem.id ? { ...l, name: clean, color: draftColor } : l
        ),
      });
      showToast(t('settingsModule.labels.updatedToast'));
    } else {
      const next: WorkspaceLabelItem = {
        id: `lbl-${Date.now()}`,
        name: clean,
        color: draftColor,
        scope,
      };
      updateSettingsExtended({
        labels: [next, ...settingsExtended.labels],
      });
      if (scope === 'task') addTaskLabel(clean);
      showToast(t('settingsModule.labels.createdToast'));
    }
    setDialogOpen(false);
  }

  function handleDelete(id: string) {
    updateSettingsExtended({
      labels: settingsExtended.labels.filter((l) => l.id !== id),
    });
    showToast(t('settingsModule.labels.deletedToast'));
  }

  return (
    <div className="space-y-4">
      {/* Segmented tabs */}
      <div className="inline-flex rounded-xl bg-[var(--surface-hover)] p-1">
        {(['agent', 'task'] as const).map((tab) => {
          const active = scope === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setScope(tab)}
              className={cn(
                'rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition',
                active
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              )}
            >
              {tab === 'agent'
                ? t('settingsModule.labels.agentLabels')
                : t('settingsModule.labels.taskLabels')}
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] max-w-[300px] flex-1">
            <Search
              className={cn(
                'pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]',
                isRtl ? 'right-3' : 'left-3'
              )}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('settingsModule.labels.filterPlaceholder')}
              className={cn(
                'h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none',
                isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
              )}
            />
          </div>
          <span className="inline-flex h-9 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-secondary)]">
            {t('settingsModule.labels.personal')}
          </span>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          <span>{t('settingsModule.labels.newLabel')}</span>
        </button>
      </div>

      {/* List or Empty state */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <Tag className="h-6 w-6 text-[var(--ink-muted)]/60" strokeWidth={1.6} />
            <p className="mt-3 text-[13.5px] text-[var(--ink-secondary)]">
              {scope === 'agent'
                ? t('settingsModule.labels.emptyAgent')
                : t('settingsModule.labels.emptyTask')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`${t('settingsModule.edit')} ${item.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`${t('settingsModule.delete')} ${item.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SettingsDialog
        open={dialogOpen}
        title={
          editingItem
            ? t('settingsModule.labels.modalEditTitle')
            : t('settingsModule.labels.modalCreateTitle')
        }
        onClose={() => setDialogOpen(false)}
        isRtl={isRtl}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.labels.nameLabel')}
            </label>
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder={t('settingsModule.labels.namePlaceholder')}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.labels.colorLabel')}
            </div>
            <div className="flex flex-wrap gap-2">
              {LABEL_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setDraftColor(swatch)}
                  aria-label={swatch}
                  className={cn(
                    'h-7 w-7 rounded-full border-2 transition',
                    draftColor === swatch
                      ? 'border-[var(--ink-primary)] scale-105'
                      : 'border-transparent'
                  )}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              {t('settingsModule.cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-card)] hover:opacity-90"
            >
              {editingItem ? t('settingsModule.save') : t('settingsModule.create')}
            </button>
          </div>
        </div>
      </SettingsDialog>
    </div>
  );
}
