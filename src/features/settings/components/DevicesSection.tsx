/**
 * @file src/features/settings/components/DevicesSection.tsx
 * @description My devices page with empty hero card, desktop/CLI options, capability cards, and connect modal.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderCog,
  Gauge,
  LaptopMinimal,
  RefreshCw,
  Terminal,
  Zap,
} from 'lucide-react';
import { SettingsDialog } from './SettingsPrimitives';

export function DevicesSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const [connectOpen, setConnectOpen] = useState(false);
  const [mode, setMode] = useState<'desktop' | 'cli'>('desktop');
  const [copied, setCopied] = useState(false);

  const cliSnippet = 'npx @zinok/cli connect';

  function handleCopy() {
    void navigator.clipboard?.writeText(cliSnippet).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const Arrow = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('desktop');
            setConnectOpen(true);
          }}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
        >
          <LaptopMinimal className="h-4 w-4" strokeWidth={1.75} />
          <span>{t('settingsModule.devices.connectBtn')}</span>
        </button>
        <button
          type="button"
          onClick={() => {}}
          aria-label={t('settingsModule.refresh')}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Empty hero card */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--ink-primary)]">
            <LaptopMinimal className="h-6 w-6" strokeWidth={1.65} />
          </div>
          <h2 className="mt-4 text-[18px] font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
            {t('settingsModule.devices.heroTitle')}
          </h2>
          <p className="mt-2 max-w-[460px] text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
            {t('settingsModule.devices.heroDesc')}
          </p>
        </div>

        <div className="grid border-t border-[var(--border-hairline)] sm:grid-cols-2 sm:divide-x sm:divide-[var(--border-hairline)] rtl:sm:divide-x-reverse">
          <button
            type="button"
            onClick={() => {
              setMode('desktop');
              setConnectOpen(true);
            }}
            className="flex items-start justify-between gap-3 p-5 text-start transition hover:bg-[var(--surface-subtle)]"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-[var(--ink-secondary)]">
                <LaptopMinimal className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                    {t('settingsModule.devices.desktopTitle')}
                  </span>
                  <span className="rounded-md bg-[var(--surface-active)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-secondary)]">
                    {t('settingsModule.devices.desktopBadge')}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] leading-[1.45] text-[var(--ink-muted)]">
                  {t('settingsModule.devices.desktopDesc')}
                </p>
              </div>
            </div>
            <Arrow className="mt-1 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('cli');
              setConnectOpen(true);
            }}
            className="flex items-start justify-between gap-3 border-t border-[var(--border-hairline)] p-5 text-start transition hover:bg-[var(--surface-subtle)] sm:border-t-0"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-[var(--ink-secondary)]">
                <Terminal className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div>
                <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {t('settingsModule.devices.cliTitle')}
                </div>
                <p className="mt-1 text-[12.5px] leading-[1.45] text-[var(--ink-muted)]">
                  {t('settingsModule.devices.cliDesc')}
                </p>
              </div>
            </div>
            <Arrow className="mt-1 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          </button>
        </div>
      </div>

      {/* Capabilities */}
      <div className="space-y-3">
        <h3 className="text-[13px] font-medium text-[var(--ink-muted)]">
          {t('settingsModule.devices.capabilitiesTitle')}
        </h3>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              icon: FolderCog,
              title: t('settingsModule.devices.capFilesTitle'),
              desc: t('settingsModule.devices.capFilesDesc'),
            },
            {
              icon: Terminal,
              title: t('settingsModule.devices.capCmdTitle'),
              desc: t('settingsModule.devices.capCmdDesc'),
            },
            {
              icon: Zap,
              title: t('settingsModule.devices.capToolsTitle'),
              desc: t('settingsModule.devices.capToolsDesc'),
            },
          ].map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-[var(--ink-secondary)]">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="mt-3 text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {cap.title}
                </div>
                <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--ink-muted)]">
                  {cap.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <SettingsDialog
        open={connectOpen}
        title={t('settingsModule.devices.modalTitle')}
        onClose={() => setConnectOpen(false)}
        isRtl={isRtl}
      >
        <p className="text-[13px] text-[var(--ink-secondary)]">
          {t('settingsModule.devices.modalDesc')}
        </p>

        <div className="mt-4 flex gap-1.5 rounded-lg bg-[var(--surface-hover)] p-1">
          <button
            type="button"
            onClick={() => setMode('desktop')}
            className={`flex-1 rounded-md py-1.5 text-[12.5px] font-medium transition ${
              mode === 'desktop'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            {t('settingsModule.devices.desktopTitle')}
          </button>
          <button
            type="button"
            onClick={() => setMode('cli')}
            className={`flex-1 rounded-md py-1.5 text-[12.5px] font-medium transition ${
              mode === 'cli'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            {t('settingsModule.devices.cliTitle')}
          </button>
        </div>

        {mode === 'desktop' ? (
          <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            <Gauge className="mb-2 h-5 w-5 text-[var(--ink-primary)]" strokeWidth={1.6} />
            {t('settingsModule.devices.desktopNote')}
          </div>
        ) : (
          <div
            dir="ltr"
            className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-3"
          >
            <code className="font-mono text-[12.5px] text-[var(--ink-primary)]">
              {cliSnippet}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t('settingsModule.devices.copied') : t('settingsModule.devices.copyCmd')}</span>
            </button>
          </div>
        )}
      </SettingsDialog>
    </div>
  );
}
