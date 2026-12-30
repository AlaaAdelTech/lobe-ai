/**
 * @file src/features/settings/components/ServiceModelSection.tsx
 * @description Service model assignment cards (Main, Flash, Acceptance, Memory/File embeddings, Voice, Default image count).
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { FLASH_MODEL_TASKS, MAIN_MODEL_TASKS, SERVICE_MODEL_OPTIONS } from '../catalogData';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsCard, SettingsRow } from './SettingsPrimitives';

export function ServiceModelSection() {
  const { t } = useTranslation();
  const { settingsExtended, updateSettingsExtended } = useWorkspaceStore();
  const sm = settingsExtended.serviceModels;

  const [mainExpanded, setMainExpanded] = useState(false);
  const [flashExpanded, setFlashExpanded] = useState(false);

  function patch(partial: Partial<typeof sm>) {
    updateSettingsExtended({
      serviceModels: { ...sm, ...partial },
    });
  }

  return (
    <div className="space-y-5">
      {/* Main model */}
      <SettingsCard
        title={t('settingsModule.serviceModel.mainTitle')}
        description={t('settingsModule.serviceModel.mainDesc')}
      >
        <SettingsRow label={t('settingsModule.serviceModel.modelLabel')}>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sm.mainModel}
              onChange={(e) => patch({ mainModel: e.target.value })}
              aria-label={t('settingsModule.serviceModel.mainTitle')}
              className="h-9 min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              {SERVICE_MODEL_OPTIONS.main.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              {t('settingsModule.serviceModel.systemRecommended')}
            </span>
          </div>
        </SettingsRow>
        <div className="px-4 py-2.5">
          <button
            type="button"
            onClick={() => setMainExpanded((v) => !v)}
            className="flex w-full items-center justify-between text-[12.5px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <span>{t('settingsModule.serviceModel.mainAdvanced')}</span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)]">
              {mainExpanded
                ? t('settingsModule.serviceModel.collapse')
                : t('settingsModule.serviceModel.expand')}
              {mainExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>
          {mainExpanded && (
            <div className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3">
              {MAIN_MODEL_TASKS.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] text-[var(--ink-secondary)]">
                    {t(task.labelKey)}
                  </span>
                  <select
                    value={sm.mainOverrides[task.id] ?? ''}
                    onChange={(e) =>
                      patch({
                        mainOverrides: { ...sm.mainOverrides, [task.id]: e.target.value },
                      })
                    }
                    className="h-8 min-w-[175px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] text-[var(--ink-primary)]"
                  >
                    <option value="">{t('settingsModule.serviceModel.followDefault')}</option>
                    {SERVICE_MODEL_OPTIONS.main.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </SettingsCard>

      {/* Flash model */}
      <SettingsCard
        title={t('settingsModule.serviceModel.flashTitle')}
        description={t('settingsModule.serviceModel.flashDesc')}
      >
        <SettingsRow label={t('settingsModule.serviceModel.modelLabel')}>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sm.flashModel}
              onChange={(e) => patch({ flashModel: e.target.value })}
              aria-label={t('settingsModule.serviceModel.flashTitle')}
              className="h-9 min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              {SERVICE_MODEL_OPTIONS.flash.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              {t('settingsModule.serviceModel.systemRecommended')}
            </span>
          </div>
        </SettingsRow>
        <div className="px-4 py-2.5">
          <button
            type="button"
            onClick={() => setFlashExpanded((v) => !v)}
            className="flex w-full items-center justify-between text-[12.5px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <span>{t('settingsModule.serviceModel.flashAdvanced')}</span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)]">
              {flashExpanded
                ? t('settingsModule.serviceModel.collapse')
                : t('settingsModule.serviceModel.expand')}
              {flashExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>
          {flashExpanded && (
            <div className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3">
              {FLASH_MODEL_TASKS.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] text-[var(--ink-secondary)]">
                    {t(task.labelKey)}
                  </span>
                  <select
                    value={sm.flashOverrides[task.id] ?? ''}
                    onChange={(e) =>
                      patch({
                        flashOverrides: { ...sm.flashOverrides, [task.id]: e.target.value },
                      })
                    }
                    className="h-8 min-w-[175px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] text-[var(--ink-primary)]"
                  >
                    <option value="">{t('settingsModule.serviceModel.followDefault')}</option>
                    {SERVICE_MODEL_OPTIONS.flash.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </SettingsCard>

      {/* Acceptance model */}
      <SettingsCard
        title={t('settingsModule.serviceModel.acceptanceTitle')}
        description={t('settingsModule.serviceModel.acceptanceDesc')}
      >
        <SettingsRow label={t('settingsModule.serviceModel.modelLabel')}>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sm.acceptanceModel}
              onChange={(e) => patch({ acceptanceModel: e.target.value })}
              className="h-9 min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)]"
            >
              {SERVICE_MODEL_OPTIONS.acceptance.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              {t('settingsModule.serviceModel.systemRecommended')}
            </span>
          </div>
        </SettingsRow>
      </SettingsCard>

      {/* Memory embedding */}
      <SettingsCard
        title={t('settingsModule.serviceModel.memoryEmbedTitle')}
        description={t('settingsModule.serviceModel.memoryEmbedDesc')}
      >
        <SettingsRow label={t('settingsModule.serviceModel.modelLabel')}>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sm.memoryEmbeddingModel}
              onChange={(e) => patch({ memoryEmbeddingModel: e.target.value })}
              className="h-9 min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)]"
            >
              {SERVICE_MODEL_OPTIONS.embedding.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              {t('settingsModule.serviceModel.systemRecommended')}
            </span>
          </div>
        </SettingsRow>
      </SettingsCard>

      {/* File & KB embedding */}
      <SettingsCard
        title={t('settingsModule.serviceModel.fileEmbedTitle')}
        description={t('settingsModule.serviceModel.fileEmbedDesc')}
      >
        <SettingsRow
          label={t('settingsModule.serviceModel.modelLabel')}
          description={t('settingsModule.serviceModel.fileEmbedNote')}
        >
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sm.fileEmbeddingModel}
              onChange={(e) => patch({ fileEmbeddingModel: e.target.value })}
              className="h-9 min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)]"
            >
              {SERVICE_MODEL_OPTIONS.embedding.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              {t('settingsModule.serviceModel.systemRecommended')}
            </span>
          </div>
        </SettingsRow>
      </SettingsCard>

      {/* Voice */}
      <SettingsCard
        title={t('settingsModule.serviceModel.voiceTitle')}
        description={t('settingsModule.serviceModel.voiceDesc')}
      >
        <SettingsRow label={t('settingsModule.serviceModel.modelLabel')}>
          <select
            value={sm.voiceModel}
            onChange={(e) => patch({ voiceModel: e.target.value })}
            className="h-9 min-w-[210px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)]"
          >
            {SERVICE_MODEL_OPTIONS.voice.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </SettingsRow>
      </SettingsCard>

      {/* Image generation default count (model setting only; standalone Image page stays deleted) */}
      <SettingsCard
        title={t('settingsModule.serviceModel.imageGenTitle')}
        description={t('settingsModule.serviceModel.imageGenDesc')}
      >
        <SettingsRow label={t('settingsModule.serviceModel.defaultImageCount')}>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1}
              max={8}
              value={sm.defaultImageCount}
              onChange={(e) => patch({ defaultImageCount: Number(e.target.value) })}
              className="w-32 accent-[var(--ink-primary)]"
            />
            <input
              type="number"
              min={1}
              max={8}
              value={sm.defaultImageCount}
              onChange={(e) =>
                patch({ defaultImageCount: Math.max(1, Math.min(8, Number(e.target.value) || 1)) })
              }
              className="h-8 w-14 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-center text-[13px] font-medium text-[var(--ink-primary)] tabular-nums"
            />
          </div>
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
