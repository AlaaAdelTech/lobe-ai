/**
 * @file src/features/settings/components/AppearanceSection.tsx
 * @description Appearance settings with Theme visual cards, Language, Response animation,
 * Interface density, live Color palette wireframe preview, accent/neutral swatches, and font antialiasing.
 */

import { useTranslation } from 'react-i18next';
import { Ban, Check, Gauge, Rows3, Rows4, Sparkles } from 'lucide-react';
import { ACCENT_COLOR_PRESETS, NEUTRAL_COLOR_PRESETS } from '../catalogData';
import type { InterfaceDensityMode, ResponseAnimationMode } from '../types';
import type { LanguagePreference, ThemeMode } from '../../onboarding/types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';
import { SettingsCard, SettingsRow, SettingsToggle } from './SettingsPrimitives';

export function AppearanceSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  const {
    themeMode,
    preferredLanguage,
    settingsExtended,
    setThemeMode,
    setPreferredLanguage,
    updateSettingsExtended,
  } = useWorkspaceStore();

  const appearance = settingsExtended.appearance;
  const activeAccentHex =
    ACCENT_COLOR_PRESETS.find((c) => c.id === appearance.accentColor)?.hex ?? '#1a1917';
  const activeNeutral =
    NEUTRAL_COLOR_PRESETS.find((c) => c.id === appearance.neutralColor)?.hex ?? '#ffffff';

  function updateAppearance(partial: Partial<typeof appearance>) {
    updateSettingsExtended({
      appearance: { ...appearance, ...partial },
    });
  }

  const themeCards: Array<{ id: ThemeMode; label: string; bg: string; bar: string; card: string; split?: boolean }> = [
    { id: 'light', label: t('settingsModule.appearance.themeLight'), bg: '#f5f5f4', bar: '#e7e5e4', card: '#ffffff' },
    { id: 'dark', label: t('settingsModule.appearance.themeDark'), bg: '#18181b', bar: '#27272a', card: '#202024' },
    { id: 'system', label: t('settingsModule.appearance.themeAuto'), bg: '#f5f5f4', bar: '#18181b', card: '#ffffff', split: true },
  ];

  const animationOptions: Array<{ id: ResponseAnimationMode; label: string; icon: typeof Ban }> = [
    { id: 'off', label: t('settingsModule.appearance.animOff'), icon: Ban },
    { id: 'agile', label: t('settingsModule.appearance.animAgile'), icon: Gauge },
    { id: 'elegant', label: t('settingsModule.appearance.animElegant'), icon: Sparkles },
  ];

  const densityOptions: Array<{ id: InterfaceDensityMode; label: string; icon: typeof Rows3 }> = [
    { id: 'compact', label: t('settingsModule.appearance.densityCompact'), icon: Rows4 },
    { id: 'loose', label: t('settingsModule.appearance.densityLoose'), icon: Rows3 },
  ];

  return (
    <div className="space-y-5">
      {/* General settings */}
      <SettingsCard
        title={t('settingsModule.appearance.generalCard')}
        syncedLabel={t('settingsModule.syncedNote')}
      >
        <SettingsRow label={t('settingsModule.appearance.theme')} alignStart>
          <div className="flex flex-wrap gap-2.5">
            {themeCards.map((card) => {
              const active = themeMode === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setThemeMode(card.id)}
                  aria-pressed={active}
                  className="group flex flex-col items-center gap-1.5"
                >
                  <div
                    className={cn(
                      'relative flex h-[62px] w-[96px] overflow-hidden rounded-xl border-2 transition',
                      active
                        ? 'border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/10'
                        : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                    )}
                    style={{ backgroundColor: card.bg }}
                  >
                    {card.split ? (
                      <>
                        <div className="flex h-full w-1/2 flex-col gap-1 bg-[#f5f5f4] p-2">
                          <div className="h-2 w-6 rounded bg-[#d4d4d8]" />
                          <div className="h-6 rounded bg-white shadow-xs" />
                        </div>
                        <div className="flex h-full w-1/2 flex-col gap-1 bg-[#18181b] p-2">
                          <div className="h-2 w-6 rounded bg-[#3f3f46]" />
                          <div className="h-6 rounded bg-[#27272a]" />
                        </div>
                      </>
                    ) : (
                      <div className="flex h-full w-full p-1.5 gap-1.5">
                        <div
                          className="h-full w-5 rounded-md"
                          style={{ backgroundColor: card.bar }}
                        />
                        <div
                          className="flex flex-1 flex-col gap-1.5 rounded-md p-1.5"
                          style={{ backgroundColor: card.card }}
                        >
                          <div
                            className="h-1.5 w-10 rounded-full opacity-50"
                            style={{ backgroundColor: card.bar }}
                          />
                          <div
                            className="h-1.5 w-7 rounded-full opacity-35"
                            style={{ backgroundColor: card.bar }}
                          />
                        </div>
                      </div>
                    )}
                    {active && (
                      <span className="absolute bottom-1 end-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--ink-primary)] text-[var(--surface-card)]">
                        <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                      </span>
                    )}
                  </div>
                  <span
                    className={cn(
                      'text-[12px] font-medium',
                      active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                    )}
                  >
                    {card.label}
                  </span>
                </button>
              );
            })}
          </div>
        </SettingsRow>

        <SettingsRow label={t('settingsModule.appearance.language')}>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as LanguagePreference)}
            aria-label={t('settingsModule.appearance.language')}
            className="h-9 min-w-[160px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            <option value="auto">{t('settingsModule.appearance.langAuto')}</option>
            <option value="ar">{t('settingsModule.appearance.langAr')}</option>
            <option value="en">{t('settingsModule.appearance.langEn')}</option>
          </select>
        </SettingsRow>

        <SettingsRow label={t('settingsModule.appearance.responseAnimation')}>
          <div className="inline-flex rounded-lg bg-[var(--surface-hover)] p-0.5">
            {animationOptions.map((opt) => {
              const Icon = opt.icon;
              const active = appearance.responseAnimation === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateAppearance({ responseAnimation: opt.id })}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition',
                    active
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.appearance.density')}
          description={t('settingsModule.appearance.densityDesc')}
        >
          <div className="inline-flex rounded-lg bg-[var(--surface-hover)] p-0.5">
            {densityOptions.map((opt) => {
              const Icon = opt.icon;
              const active = appearance.interfaceDensity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateAppearance({ interfaceDensity: opt.id })}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition',
                    active
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </SettingsRow>
      </SettingsCard>

      {/* Application appearance */}
      <SettingsCard
        title={t('settingsModule.appearance.appAppearanceCard')}
        syncedLabel={t('settingsModule.syncedNote')}
      >
        <SettingsRow label={t('settingsModule.appearance.colorPalette')} alignStart>
          {/* Live wireframe preview */}
          <div
            className="flex h-[156px] w-full max-w-[296px] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] sm:w-[296px]"
            aria-hidden="true"
            style={{
              backgroundColor:
                appearance.neutralColor === 'default'
                  ? undefined
                  : `${activeNeutral}12`,
            }}
          >
            {/* Mini rail */}
            <div className="flex w-7 flex-col items-center gap-2 border-e border-[var(--border-hairline)] py-2.5">
              <span
                className="h-3.5 w-3.5 rounded-full border-2"
                style={{ borderColor: activeAccentHex }}
              />
              <span className="h-2.5 w-2.5 rounded bg-[var(--border-hairline)]" />
              <span className="h-2.5 w-2.5 rounded bg-[var(--border-hairline)]" />
              <span className="h-2.5 w-2.5 rounded bg-[var(--border-hairline)]" />
            </div>
            {/* Mini sidebar */}
            <div className="flex w-[72px] flex-col gap-2 border-e border-[var(--border-hairline)] p-2">
              <div className="h-2.5 w-10 rounded bg-[var(--border-hairline)]" />
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={cn(
                    'flex items-center gap-1.5 rounded p-1',
                    idx === 1 && 'bg-[var(--surface-active)]'
                  )}
                >
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--border-strong)]/60" />
                  <span className="h-1.5 flex-1 rounded bg-[var(--border-hairline)]" />
                </div>
              ))}
            </div>
            {/* Mini chat */}
            <div className="flex flex-1 flex-col justify-between p-2.5">
              <div className="space-y-2">
                <div className="ms-auto h-5 w-16 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1">
                  <div className="h-1 w-full rounded bg-[var(--border-strong)]/60" />
                </div>
                <div className="space-y-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2">
                  <div className="h-1 w-full rounded bg-[var(--border-strong)]/50" />
                  <div className="h-1 w-4/5 rounded bg-[var(--border-strong)]/50" />
                  <div className="h-1 w-3/5 rounded bg-[var(--border-strong)]/50" />
                </div>
                <div className="ms-auto h-4 w-14 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)]" />
              </div>
              <div className="flex justify-end border-t border-[var(--border-hairline)] pt-2">
                <span
                  className="h-3 w-7 rounded-sm"
                  style={{ backgroundColor: activeAccentHex }}
                />
              </div>
            </div>
          </div>
        </SettingsRow>

        <SettingsRow label={t('settingsModule.appearance.themeColor')}>
          <div className="flex flex-wrap items-center gap-1.5">
            {ACCENT_COLOR_PRESETS.map((preset) => {
              const active = appearance.accentColor === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={isRtl ? preset.labelAr : preset.labelEn}
                  aria-label={isRtl ? preset.labelAr : preset.labelEn}
                  aria-pressed={active}
                  onClick={() => updateAppearance({ accentColor: preset.id })}
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full border transition hover:scale-105',
                    active
                      ? 'border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20'
                      : 'border-black/10'
                  )}
                  style={{
                    backgroundColor:
                      preset.id === 'default' ? 'var(--surface-hover)' : preset.hex,
                  }}
                >
                  {active && (
                    <Check
                      className={cn(
                        'h-3 w-3',
                        preset.id === 'default' || preset.id === 'yellow'
                          ? 'text-[var(--ink-primary)]'
                          : 'text-white'
                      )}
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </SettingsRow>

        <SettingsRow label={t('settingsModule.appearance.neutralColor')}>
          <div className="flex flex-wrap items-center gap-1.5">
            {NEUTRAL_COLOR_PRESETS.map((preset) => {
              const active = appearance.neutralColor === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={isRtl ? preset.labelAr : preset.labelEn}
                  aria-label={isRtl ? preset.labelAr : preset.labelEn}
                  aria-pressed={active}
                  onClick={() => updateAppearance({ neutralColor: preset.id })}
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full border transition hover:scale-105',
                    active
                      ? 'border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20'
                      : 'border-black/10'
                  )}
                  style={{
                    backgroundColor:
                      preset.id === 'default' ? 'var(--surface-hover)' : preset.hex,
                  }}
                >
                  {active && (
                    <Check
                      className={cn(
                        'h-3 w-3',
                        preset.id === 'default' ? 'text-[var(--ink-primary)]' : 'text-white'
                      )}
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </SettingsRow>
      </SettingsCard>

      {/* Font */}
      <SettingsCard
        title={t('settingsModule.appearance.fontCard')}
        syncedLabel={t('settingsModule.syncedNote')}
      >
        <SettingsRow
          label={t('settingsModule.appearance.fontAntialiasing')}
          description={t('settingsModule.appearance.fontAntialiasingDesc')}
        >
          <SettingsToggle
            checked={appearance.fontAntialiasing}
            onChange={(val) => updateAppearance({ fontAntialiasing: val })}
            ariaLabel={t('settingsModule.appearance.fontAntialiasing')}
          />
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
