/**
 * @file src/features/settings/components/StorageSection.tsx
 * @description Storage & advanced operations: real JSON settings import and Reset all settings modal.
 */

import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseSettingsBackupJson } from '../settingsLogic';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsCard, SettingsDialog, SettingsRow } from './SettingsPrimitives';

export function StorageSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const { updateSettingsExtended, resetSettingsOnly, showToast } = useWorkspaceStore();

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseSettingsBackupJson(String(reader.result ?? ''));
      if (!result.ok || !result.data) {
        showToast(t('settingsModule.storage.importError'));
      } else {
        updateSettingsExtended(result.data);
        showToast(t('settingsModule.storage.importSuccess'));
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-5">
      <SettingsCard title={t('settingsModule.storage.advancedCard')}>
        <SettingsRow
          label={t('settingsModule.storage.importTitle')}
          description={t('settingsModule.storage.importDesc')}
        >
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              {t('settingsModule.storage.importBtn')}
            </button>
          </div>
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.storage.resetTitle')}
          description={t('settingsModule.storage.resetDesc')}
        >
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex h-8 items-center rounded-lg bg-red-600 px-3.5 text-[12.5px] font-medium text-white transition hover:bg-red-700"
          >
            {t('settingsModule.storage.resetBtn')}
          </button>
        </SettingsRow>
      </SettingsCard>

      <SettingsDialog
        open={confirmReset}
        title={t('settingsModule.storage.resetConfirmTitle')}
        onClose={() => setConfirmReset(false)}
        isRtl={isRtl}
      >
        <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
          {t('settingsModule.storage.resetConfirmDesc')}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)]"
          >
            {t('settingsModule.cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              resetSettingsOnly();
              setConfirmReset(false);
              showToast(t('settingsModule.storage.resetDone'));
            }}
            className="inline-flex h-8 items-center rounded-lg bg-red-600 px-3.5 text-[12.5px] font-medium text-white hover:bg-red-700"
          >
            {t('settingsModule.storage.resetBtn')}
          </button>
        </div>
      </SettingsDialog>
    </div>
  );
}
