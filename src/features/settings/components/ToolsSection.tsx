/**
 * @file src/features/settings/components/ToolsSection.tsx
 * @description Reorderable Search engines and Web reader lists with enable/disable switches.
 */

import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react';
import { moveToolWithinCategory } from '../settingsLogic';
import type { ToolServiceItem } from '../types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsCard, SettingsToggle } from './SettingsPrimitives';

export function ToolsSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { settingsExtended, updateSettingsExtended } = useWorkspaceStore();

  const searchTools = settingsExtended.tools.filter((item) => item.category === 'search');
  const readerTools = settingsExtended.tools.filter((item) => item.category === 'reader');

  function toggleTool(id: string, next: boolean) {
    updateSettingsExtended({
      tools: settingsExtended.tools.map((item) =>
        item.id === id ? { ...item, enabled: next } : item
      ),
    });
  }

  function moveTool(id: string, direction: -1 | 1) {
    updateSettingsExtended({
      tools: moveToolWithinCategory(settingsExtended.tools, id, direction),
    });
  }

  function renderList(items: ToolServiceItem[]) {
    return items.map((tool, index) => (
      <div
        key={tool.id}
        className="flex items-center justify-between gap-3 px-4 py-3"
      >
        <div className="flex min-w-0 items-center gap-3">
          <GripVertical className="h-4 w-4 shrink-0 text-[var(--ink-muted)]/60" />
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--surface-hover)] text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                {tool.name}
              </span>
              {tool.requiresKey && (
                <span className="rounded bg-[var(--surface-hover)] px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)]">
                  {t('settingsModule.tools.requiresKey')}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[12px] text-[var(--ink-muted)]">
              {isRtl ? tool.description.ar : tool.description.en}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {items.length > 1 && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => moveTool(tool.id, -1)}
                aria-label={`${t('settingsModule.tools.moveUp')} ${tool.name}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={index === items.length - 1}
                onClick={() => moveTool(tool.id, 1)}
                aria-label={`${t('settingsModule.tools.moveDown')} ${tool.name}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <SettingsToggle
            checked={tool.enabled}
            onChange={(next) => toggleTool(tool.id, next)}
            ariaLabel={`${tool.name} toggle`}
          />
        </div>
      </div>
    ));
  }

  return (
    <div className="space-y-5">
      <SettingsCard title={t('settingsModule.tools.searchEngines')}>
        {renderList(searchTools)}
      </SettingsCard>
      <SettingsCard title={t('settingsModule.tools.webReader')}>
        {renderList(readerTools)}
      </SettingsCard>
    </div>
  );
}
