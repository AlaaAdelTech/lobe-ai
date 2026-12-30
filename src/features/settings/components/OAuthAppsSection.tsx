/**
 * @file src/features/settings/components/OAuthAppsSection.tsx
 * @description OAuth apps management screen with empty hero state and create/revoke dialogs.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppWindow, Plus, Trash2 } from 'lucide-react';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsDialog } from './SettingsPrimitives';

export function OAuthAppsSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { settingsExtended, updateSettingsExtended, showToast } = useWorkspaceStore();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [redirectUri, setRedirectUri] = useState('https://');
  const [description, setDescription] = useState('');

  function handleCreate() {
    const clean = name.trim();
    if (!clean) return;
    const randomSuffix = Math.random().toString(36).slice(2, 10);
    updateSettingsExtended({
      oauthApps: [
        {
          id: `oauth-${Date.now()}`,
          name: clean,
          clientId: `znk_${randomSuffix}`,
          redirectUri: redirectUri.trim() || 'http://localhost:3000/callback',
          description: description.trim(),
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...settingsExtended.oauthApps,
      ],
    });
    setName('');
    setRedirectUri('https://');
    setDescription('');
    setOpen(false);
    showToast(t('settingsModule.oauth.createdToast'));
  }

  function handleRevoke(id: string) {
    updateSettingsExtended({
      oauthApps: settingsExtended.oauthApps.filter((a) => a.id !== id),
    });
    showToast(t('settingsModule.oauth.revokedToast'));
  }

  return (
    <div className="space-y-4">
      {settingsExtended.oauthApps.length === 0 ? (
        <div className="flex min-h-[420px] flex-col items-center justify-center px-4 py-16 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--ink-muted)]">
            <AppWindow className="h-6 w-6" strokeWidth={1.6} />
          </div>
          <h2 className="mt-4 text-[16px] font-semibold text-[var(--ink-primary)]">
            {t('settingsModule.oauth.emptyTitle')}
          </h2>
          <p className="mt-2 max-w-[400px] text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
            {t('settingsModule.oauth.emptyDesc')}
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
          >
            {t('settingsModule.oauth.createBtn')}
          </button>
        </div>
      ) : (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-card)] hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              <span>{t('settingsModule.oauth.createBtn')}</span>
            </button>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
            {settingsExtended.oauthApps.map((app) => (
              <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                    {app.name}
                  </div>
                  <div dir="ltr" className="mt-0.5 font-mono text-[12px] text-[var(--ink-muted)]">
                    {t('settingsModule.oauth.clientId')}: {app.clientId}
                  </div>
                  <div dir="ltr" className="mt-0.5 truncate text-[12px] text-[var(--ink-secondary)]">
                    {app.redirectUri}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevoke(app.id)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-300/80 px-3 text-[12px] font-medium text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t('settingsModule.oauth.revoke')}</span>
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <SettingsDialog
        open={open}
        title={t('settingsModule.oauth.modalTitle')}
        onClose={() => setOpen(false)}
        isRtl={isRtl}
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.oauth.appName')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.oauth.redirectUri')}
            </label>
            <input
              type="url"
              dir="ltr"
              value={redirectUri}
              onChange={(e) => setRedirectUri(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.oauth.appDesc')}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)]"
            >
              {t('settingsModule.cancel')}
            </button>
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-card)]"
            >
              {t('settingsModule.create')}
            </button>
          </div>
        </div>
      </SettingsDialog>
    </div>
  );
}
