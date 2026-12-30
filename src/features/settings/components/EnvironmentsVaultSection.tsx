/**
 * @file src/features/settings/components/EnvironmentsVaultSection.tsx
 * @description Runtime Environments & local Vault secrets tabs with empty states and create modals.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Eye, EyeOff, KeyRound, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';
import { SettingsDialog } from './SettingsPrimitives';

export function EnvironmentsVaultSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { settingsExtended, updateSettingsExtended, showToast } = useWorkspaceStore();

  const [tab, setTab] = useState<'environments' | 'vault'>('environments');
  const [envModalOpen, setEnvModalOpen] = useState(false);
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);

  const [envName, setEnvName] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [setupCmd, setSetupCmd] = useState('');

  const [secretKey, setSecretKey] = useState('');
  const [secretVal, setSecretVal] = useState('');
  const [secretDesc, setSecretDesc] = useState('');

  function handleCreateEnv() {
    const clean = envName.trim();
    if (!clean) return;
    updateSettingsExtended({
      environments: [
        {
          id: `env-${Date.now()}`,
          name: clean,
          repoUrl: repoUrl.trim(),
          setupCommand: setupCmd.trim(),
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...settingsExtended.environments,
      ],
    });
    setEnvName('');
    setRepoUrl('');
    setSetupCmd('');
    setEnvModalOpen(false);
    showToast(t('settingsModule.environments.envCreated'));
  }

  function handleCreateSecret() {
    const k = secretKey.trim();
    const v = secretVal.trim();
    if (!k || !v) return;
    updateSettingsExtended({
      vaultSecrets: [
        {
          id: `sec-${Date.now()}`,
          key: k,
          value: v,
          description: secretDesc.trim(),
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        ...settingsExtended.vaultSecrets,
      ],
    });
    setSecretKey('');
    setSecretVal('');
    setSecretDesc('');
    setVaultModalOpen(false);
    showToast(t('settingsModule.environments.secretCreated'));
  }

  function toggleReveal(id: string) {
    setRevealedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-5">
      {/* Header tabs & primary action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[var(--surface-hover)] p-1">
          {(['environments', 'vault'] as const).map((id) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition',
                  active
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                {id === 'environments'
                  ? t('settingsModule.environments.tabEnvironments')
                  : t('settingsModule.environments.tabVault')}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              tab === 'environments' ? setEnvModalOpen(true) : setVaultModalOpen(true)
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            <span>
              {tab === 'environments'
                ? t('settingsModule.environments.newEnv')
                : t('settingsModule.environments.newSecret')}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {}}
            aria-label={t('settingsModule.refresh')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Tab content */}
      {tab === 'environments' ? (
        settingsExtended.environments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-16 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--ink-muted)]">
              <Box className="h-6 w-6" strokeWidth={1.6} />
            </div>
            <h2 className="mt-4 text-[16px] font-semibold text-[var(--ink-primary)]">
              {t('settingsModule.environments.emptyEnvTitle')}
            </h2>
            <p className="mt-2 max-w-[440px] text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
              {t('settingsModule.environments.emptyEnvDesc')}
            </p>
            <button
              type="button"
              onClick={() => setEnvModalOpen(true)}
              className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-card)] hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              <span>{t('settingsModule.environments.newEnv')}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
            {settingsExtended.environments.map((env) => (
              <div key={env.id} className="flex items-start justify-between gap-4 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                    {env.name}
                  </div>
                  {env.repoUrl && (
                    <div dir="ltr" className="mt-0.5 truncate font-mono text-[12px] text-[var(--ink-muted)]">
                      {env.repoUrl}
                    </div>
                  )}
                  {env.setupCommand && (
                    <div dir="ltr" className="mt-1 inline-block rounded bg-[var(--surface-hover)] px-2 py-0.5 font-mono text-[11.5px] text-[var(--ink-secondary)]">
                      {env.setupCommand}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateSettingsExtended({
                      environments: settingsExtended.environments.filter((e) => e.id !== env.id),
                    });
                    showToast(t('settingsModule.environments.deleted'));
                  }}
                  aria-label={t('settingsModule.delete')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )
      ) : settingsExtended.vaultSecrets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-16 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--ink-muted)]">
            <KeyRound className="h-6 w-6" strokeWidth={1.6} />
          </div>
          <h2 className="mt-4 text-[16px] font-semibold text-[var(--ink-primary)]">
            {t('settingsModule.environments.emptyVaultTitle')}
          </h2>
          <p className="mt-2 max-w-[440px] text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
            {t('settingsModule.environments.emptyVaultDesc')}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {settingsExtended.vaultSecrets.map((sec) => {
            const revealed = revealedIds.includes(sec.id);
            return (
              <div key={sec.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <div dir="ltr" className="font-mono text-[13px] font-semibold text-[var(--ink-primary)]">
                    {sec.key}
                  </div>
                  <div dir="ltr" className="mt-0.5 font-mono text-[12px] text-[var(--ink-muted)]">
                    {revealed ? sec.value : '••••••••••••'}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleReveal(sec.id)}
                    aria-label="Toggle secret visibility"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateSettingsExtended({
                        vaultSecrets: settingsExtended.vaultSecrets.filter((s) => s.id !== sec.id),
                      });
                      showToast(t('settingsModule.environments.deleted'));
                    }}
                    aria-label={t('settingsModule.delete')}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New environment modal */}
      <SettingsDialog
        open={envModalOpen}
        title={t('settingsModule.environments.newEnv')}
        onClose={() => setEnvModalOpen(false)}
        isRtl={isRtl}
      >
        <div className="space-y-3">
          <input
            type="text"
            value={envName}
            onChange={(e) => setEnvName(e.target.value)}
            placeholder={t('settingsModule.environments.envName')}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)]"
          />
          <input
            type="url"
            dir="ltr"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder={t('settingsModule.environments.repoUrl')}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)]"
          />
          <input
            type="text"
            dir="ltr"
            value={setupCmd}
            onChange={(e) => setSetupCmd(e.target.value)}
            placeholder={t('settingsModule.environments.setupCmd')}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEnvModalOpen(false)}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)]"
            >
              {t('settingsModule.cancel')}
            </button>
            <button
              type="button"
              onClick={handleCreateEnv}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-card)]"
            >
              {t('settingsModule.create')}
            </button>
          </div>
        </div>
      </SettingsDialog>

      {/* New vault secret modal */}
      <SettingsDialog
        open={vaultModalOpen}
        title={t('settingsModule.environments.newSecret')}
        onClose={() => setVaultModalOpen(false)}
        isRtl={isRtl}
      >
        <div className="space-y-3">
          <input
            type="text"
            dir="ltr"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            placeholder={t('settingsModule.environments.secretKey')}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[13px] text-[var(--ink-primary)]"
          />
          <input
            type="password"
            dir="ltr"
            value={secretVal}
            onChange={(e) => setSecretVal(e.target.value)}
            placeholder={t('settingsModule.environments.secretValue')}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[13px] text-[var(--ink-primary)]"
          />
          <input
            type="text"
            value={secretDesc}
            onChange={(e) => setSecretDesc(e.target.value)}
            placeholder={t('settingsModule.environments.secretDesc')}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVaultModalOpen(false)}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)]"
            >
              {t('settingsModule.cancel')}
            </button>
            <button
              type="button"
              onClick={handleCreateSecret}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-card)]"
            >
              {t('settingsModule.save')}
            </button>
          </div>
        </div>
      </SettingsDialog>
    </div>
  );
}
