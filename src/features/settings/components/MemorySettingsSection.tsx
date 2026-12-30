/**
 * @file src/features/settings/components/MemorySettingsSection.tsx
 * @description Memory preferences card (Enable memory toggle + Low/Medium/High Aggressiveness slider).
 */

import { useTranslation } from 'react-i18next';
import type { MemoryAggressiveness } from '../types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';
import { SettingsCard, SettingsRow, SettingsToggle } from './SettingsPrimitives';

const STEPS: MemoryAggressiveness[] = ['low', 'medium', 'high'];

export function MemorySettingsSection() {
  const { t } = useTranslation();
  const { settingsExtended, updateSettingsExtended } = useWorkspaceStore();
  const mem = settingsExtended.memoryPrefs;
  const stepIndex = Math.max(0, STEPS.indexOf(mem.aggressiveness));

  function patch(partial: Partial<typeof mem>) {
    updateSettingsExtended({
      memoryPrefs: { ...mem, ...partial },
    });
  }

  return (
    <SettingsCard title={t('settingsModule.memory.cardTitle')}>
      <SettingsRow
        label={t('settingsModule.memory.enableLabel')}
        description={t('settingsModule.memory.enableDesc')}
      >
        <SettingsToggle
          checked={mem.enabled}
          onChange={(enabled) => patch({ enabled })}
          ariaLabel={t('settingsModule.memory.enableLabel')}
        />
      </SettingsRow>

      <SettingsRow
        label={t('settingsModule.memory.aggressiveness')}
        description={t('settingsModule.memory.aggressivenessDesc')}
      >
        <div className="w-[220px] space-y-1.5">
          <input
            type="range"
            min={0}
            max={2}
            step={1}
            disabled={!mem.enabled}
            value={stepIndex}
            onChange={(e) =>
              patch({ aggressiveness: STEPS[Number(e.target.value)] ?? 'medium' })
            }
            aria-label={t('settingsModule.memory.aggressiveness')}
            className="w-full accent-[var(--ink-primary)] disabled:opacity-40"
          />
          <div className="flex justify-between text-[11.5px] font-medium">
            {STEPS.map((step) => (
              <button
                key={step}
                type="button"
                disabled={!mem.enabled}
                onClick={() => patch({ aggressiveness: step })}
                className={cn(
                  'transition',
                  mem.aggressiveness === step
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                )}
              >
                {t(`settingsModule.memory.${step}`)}
              </button>
            ))}
          </div>
        </div>
      </SettingsRow>
    </SettingsCard>
  );
}
