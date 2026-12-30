/**
 * @file src/features/settings/components/LabsSection.tsx
 * @description Experimental Labs feature toggles (all OFF by default with Alpha badges).
 */

import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsCard, SettingsRow, SettingsToggle } from './SettingsPrimitives';

export function LabsSection() {
  const { t } = useTranslation();
  const { settingsExtended, updateSettingsExtended } = useWorkspaceStore();
  const labs = settingsExtended.labs;

  function patch(partial: Partial<typeof labs>) {
    updateSettingsExtended({
      labs: { ...labs, ...partial },
    });
  }

  function renderAlphaTitle(title: string) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <span>{title}</span>
        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
          {t('settingsModule.labs.alpha')}
        </span>
      </span>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 text-[13px] leading-[1.5] text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t('settingsModule.labs.banner')}</span>
      </div>

      <SettingsCard title={t('settingsModule.labs.generalCard')}>
        <SettingsRow
          label={renderAlphaTitle(t('settingsModule.labs.graphTitle'))}
          description={t('settingsModule.labs.graphDesc')}
        >
          <SettingsToggle
            checked={labs.agentGraphRuntime}
            onChange={(v) => patch({ agentGraphRuntime: v })}
            ariaLabel={t('settingsModule.labs.graphTitle')}
          />
        </SettingsRow>

        <SettingsRow
          label={renderAlphaTitle(t('settingsModule.labs.selfEvolvingTitle'))}
          description={t('settingsModule.labs.selfEvolvingDesc')}
        >
          <SettingsToggle
            checked={labs.selfEvolving}
            onChange={(v) => patch({ selfEvolving: v })}
            ariaLabel={t('settingsModule.labs.selfEvolvingTitle')}
          />
        </SettingsRow>

        <SettingsRow
          label={renderAlphaTitle(t('settingsModule.labs.codexTitle'))}
          description={t('settingsModule.labs.codexDesc')}
        >
          <SettingsToggle
            checked={labs.codexAppServer}
            onChange={(v) => patch({ codexAppServer: v })}
            ariaLabel={t('settingsModule.labs.codexTitle')}
          />
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
