/**
 * @file src/features/settings/components/ProviderSection.tsx
 * @description Three-pane Provider catalog matching 11-settings/06-provider with search,
 * add custom provider dialog, Enabled/Disabled lists with green status dots, card grid, and detail API config.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LayoutList, Plus, Search } from 'lucide-react';
import { partitionProviders } from '../settingsLogic';
import type { ProviderEntry } from '../types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';
import { SettingsCard, SettingsDialog, SettingsRow, SettingsToggle } from './SettingsPrimitives';

export function ProviderSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { settingsExtended, updateSettingsExtended, showToast } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('all');
  const [showKey, setShowKey] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newBaseUrl, setNewBaseUrl] = useState('');

  const { enabled, disabled } = partitionProviders(settingsExtended.providers, query);
  const selectedProvider =
    selectedId !== 'all'
      ? settingsExtended.providers.find((p) => p.id === selectedId) ?? null
      : null;

  function toggleProvider(id: string, next: boolean) {
    updateSettingsExtended({
      providers: settingsExtended.providers.map((p) =>
        p.id === id ? { ...p, enabled: next } : p
      ),
    });
  }

  function patchProvider(id: string, partial: Partial<ProviderEntry>) {
    updateSettingsExtended({
      providers: settingsExtended.providers.map((p) =>
        p.id === id ? { ...p, ...partial } : p
      ),
    });
  }

  function handleAddCustom() {
    const cleanName = newName.trim();
    if (!cleanName) return;
    const id = `custom-${Date.now()}`;
    const entry: ProviderEntry = {
      id,
      name: cleanName,
      description: {
        ar: newDesc.trim() || 'مزوّد نماذج مخصص عبر واجهة OpenAI متوافقة.',
        en: newDesc.trim() || 'Custom OpenAI-compatible model provider.',
      },
      enabled: true,
      markBg: '#FF6700',
      markText: '#ffffff',
      markLabel: cleanName.slice(0, 2).toUpperCase(),
      baseUrl: newBaseUrl.trim() || 'https://api.example.com/v1',
      isCustom: true,
    };
    updateSettingsExtended({
      providers: [entry, ...settingsExtended.providers],
    });
    setNewName('');
    setNewDesc('');
    setNewBaseUrl('');
    setAddOpen(false);
    setSelectedId(id);
    showToast(t('settingsModule.provider.customCreated'));
  }

  function renderProviderCard(provider: ProviderEntry) {
    return (
      <div
        key={provider.id}
        className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 transition hover:border-[var(--border-strong)]"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSelectedId(provider.id)}
              className="flex min-w-0 items-center gap-2.5 text-start"
            >
              <span
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                style={{ backgroundColor: provider.markBg, color: provider.markText }}
              >
                {provider.markLabel}
              </span>
              <span className="truncate text-[14px] font-semibold text-[var(--ink-primary)] hover:underline">
                {provider.name}
              </span>
            </button>
            {provider.badge && (
              <span className="shrink-0 rounded-md border border-blue-200/80 bg-blue-50/70 px-1.5 py-0.5 text-[10.5px] font-medium text-blue-600 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300">
                {provider.badge}
              </span>
            )}
          </div>
          <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-[1.45] text-[var(--ink-secondary)]">
            {isRtl ? provider.description.ar : provider.description.en}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-end border-t border-[var(--border-hairline)] pt-3">
          <SettingsToggle
            checked={provider.enabled}
            onChange={(next) => toggleProvider(provider.id, next)}
            ariaLabel={`${provider.name} toggle`}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      {/* Inner provider navigation column */}
      <aside className="flex w-full shrink-0 flex-col border-b border-[var(--border-hairline)] bg-[var(--surface-card)] md:w-[220px] md:border-b-0 md:border-e">
        <div className="flex items-center gap-1.5 p-2.5">
          <div className="relative flex-1">
            <Search
              className={cn(
                'pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]',
                isRtl ? 'right-2.5' : 'left-2.5'
              )}
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('settingsModule.provider.searchPlaceholder')}
              aria-label={t('settingsModule.provider.searchPlaceholder')}
              className={cn(
                'h-8 w-full rounded-lg bg-[var(--surface-hover)]/80 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none',
                isRtl ? 'pr-8 pl-2' : 'pl-8 pr-2'
              )}
            />
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            aria-label={t('settingsModule.provider.addCustom')}
            title={t('settingsModule.provider.addCustom')}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-1 md:flex-col md:overflow-y-auto md:overflow-x-hidden">
          <button
            type="button"
            onClick={() => setSelectedId('all')}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition md:w-full',
              selectedId === 'all'
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <LayoutList className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{t('settingsModule.provider.all')}</span>
          </button>

          {enabled.length > 0 && (
            <div className="hidden md:block">
              <div className="px-2.5 pt-2.5 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
                {t('settingsModule.provider.enabled')}
              </div>
              <div className="space-y-0.5">
                {enabled.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition',
                      selectedId === p.id
                        ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[9.5px] font-bold"
                        style={{ backgroundColor: p.markBg, color: p.markText }}
                      >
                        {p.markLabel}
                      </span>
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {disabled.length > 0 && (
            <div className="hidden md:block">
              <div className="px-2.5 pt-3 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
                {t('settingsModule.provider.disabled')}
              </div>
              <div className="space-y-0.5">
                {disabled.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition',
                      selectedId === p.id
                        ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <span
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[9.5px] font-bold"
                      style={{ backgroundColor: p.markBg, color: p.markText }}
                    >
                      {p.markLabel}
                    </span>
                    <span className="truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main provider content */}
      <div className="min-w-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
        {selectedProvider ? (
          <div className="mx-auto max-w-[760px] space-y-5">
            <button
              type="button"
              onClick={() => setSelectedId('all')}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            >
              {isRtl ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
              <span>{t('settingsModule.provider.backToAll')}</span>
            </button>

            <SettingsCard
              title={selectedProvider.name}
              description={isRtl ? selectedProvider.description.ar : selectedProvider.description.en}
              headerAction={
                <SettingsToggle
                  checked={selectedProvider.enabled}
                  onChange={(next) => toggleProvider(selectedProvider.id, next)}
                  ariaLabel={`${selectedProvider.name} enable`}
                />
              }
            >
              <SettingsRow
                label={t('settingsModule.provider.apiKey')}
                description={t('settingsModule.provider.localHint')}
              >
                <div className="relative flex w-full items-center sm:w-[290px]">
                  <input
                    type={showKey ? 'text' : 'password'}
                    dir="ltr"
                    value={selectedProvider.apiKey ?? ''}
                    onChange={(e) => patchProvider(selectedProvider.id, { apiKey: e.target.value })}
                    placeholder={t('settingsModule.provider.apiKeyPlaceholder')}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] pe-9 ps-3 text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label="Toggle visibility"
                    className="absolute end-2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </SettingsRow>

              <SettingsRow label={t('settingsModule.provider.baseUrl')}>
                <input
                  type="url"
                  dir="ltr"
                  value={selectedProvider.baseUrl ?? ''}
                  onChange={(e) => patchProvider(selectedProvider.id, { baseUrl: e.target.value })}
                  placeholder={t('settingsModule.provider.baseUrlPlaceholder')}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none sm:w-[290px]"
                />
              </SettingsRow>

              <div className="flex justify-end px-4 py-3">
                <button
                  type="button"
                  onClick={() => showToast(t('settingsModule.provider.saved'))}
                  className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-4 text-[12.5px] font-medium text-[var(--surface-card)] hover:opacity-90"
                >
                  {t('settingsModule.save')}
                </button>
              </div>
            </SettingsCard>
          </div>
        ) : (
          <div className="mx-auto max-w-[960px] space-y-6">
            {enabled.length === 0 && disabled.length === 0 && (
              <div className="py-16 text-center text-[13.5px] text-[var(--ink-muted)]">
                {t('settingsModule.provider.noMatches')}
              </div>
            )}

            {enabled.length > 0 && (
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                    {t('settingsModule.provider.enabled')}
                  </h2>
                  <span className="rounded-md bg-[var(--surface-hover)] px-1.5 py-0.5 text-[11.5px] font-medium text-[var(--ink-secondary)] tabular-nums">
                    {enabled.length}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {enabled.map(renderProviderCard)}
                </div>
              </section>
            )}

            {disabled.length > 0 && (
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                    {t('settingsModule.provider.disabled')}
                  </h2>
                  <span className="rounded-md bg-[var(--surface-hover)] px-1.5 py-0.5 text-[11.5px] font-medium text-[var(--ink-secondary)] tabular-nums">
                    {disabled.length}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {disabled.map(renderProviderCard)}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Add custom provider modal */}
      <SettingsDialog
        open={addOpen}
        title={t('settingsModule.provider.addCustom')}
        onClose={() => setAddOpen(false)}
        isRtl={isRtl}
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.provider.providerName')}
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="OpenAI Compatible"
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.provider.baseUrl')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={newBaseUrl}
              onChange={(e) => setNewBaseUrl(e.target.value)}
              placeholder="https://api.example.com/v1"
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.provider.providerDesc')}
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              {t('settingsModule.cancel')}
            </button>
            <button
              type="button"
              onClick={handleAddCustom}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-card)] hover:opacity-90"
            >
              {t('settingsModule.create')}
            </button>
          </div>
        </div>
      </SettingsDialog>
    </div>
  );
}
