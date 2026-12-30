/**
 * @file src/features/settings/components/HotkeysSection.tsx
 * @description Keyboard shortcuts reference and clearable bindings grouped into Essential and Conversation.
 */

import { useTranslation } from 'react-i18next';
import { RotateCcw, X } from 'lucide-react';
import { DEFAULT_HOTKEY_MAP, HOTKEY_DEFINITIONS } from '../catalogData';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsCard } from './SettingsPrimitives';

export function HotkeysSection() {
  const { t } = useTranslation();
  const { settingsExtended, updateSettingsExtended } = useWorkspaceStore();

  const essential = HOTKEY_DEFINITIONS.filter((h) => h.section === 'essential');
  const conversation = HOTKEY_DEFINITIONS.filter((h) => h.section === 'conversation');

  function handleClear(id: string) {
    updateSettingsExtended({
      hotkeys: {
        ...settingsExtended.hotkeys,
        [id]: [],
      },
    });
  }

  function handleReset() {
    updateSettingsExtended({
      hotkeys: { ...DEFAULT_HOTKEY_MAP },
    });
  }

  function renderRows(items: typeof HOTKEY_DEFINITIONS) {
    return items.map((item) => {
      const boundKeys = settingsExtended.hotkeys[item.id] ?? item.keys;
      return (
        <div
          key={item.id}
          className="flex items-center justify-between gap-4 px-4 py-2.5"
        >
          <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t(item.labelKey)}
          </span>
          <div
            dir="ltr"
            className="flex h-8 w-[190px] shrink-0 items-center justify-between gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-2"
          >
            <div className="flex flex-wrap items-center gap-1">
              {boundKeys.length > 0 ? (
                boundKeys.map((k, idx) => (
                  <kbd
                    key={`${item.id}-${idx}`}
                    className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    {k}
                  </kbd>
                ))
              ) : (
                <span className="px-1 text-[11.5px] text-[var(--ink-muted)]">
                  {t('settingsModule.hotkeys.emptyKey')}
                </span>
              )}
            </div>
            {item.clearable && boundKeys.length > 0 && (
              <button
                type="button"
                onClick={() => handleClear(item.id)}
                aria-label={`${t('settingsModule.hotkeys.clearAria')} ${t(item.labelKey)}`}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      );
    });
  }

  return (
    <div className="space-y-5">
      <SettingsCard
        title={t('settingsModule.hotkeys.essentialCard')}
        headerAction={
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('settingsModule.hotkeys.resetDefaults')}</span>
          </button>
        }
      >
        {renderRows(essential)}
      </SettingsCard>

      <SettingsCard title={t('settingsModule.hotkeys.conversationCard')}>
        {renderRows(conversation)}
      </SettingsCard>
    </div>
  );
}
