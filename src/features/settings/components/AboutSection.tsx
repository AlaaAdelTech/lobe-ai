/**
 * @file src/features/settings/components/AboutSection.tsx
 * @description About Zinok card with version pill, Changelog trigger, community links, contact, legal, and telemetry toggle.
 */

import { useTranslation } from 'react-i18next';
import { ExternalLink, Globe, Mail, MessageSquare, FileText, ShieldCheck, BookOpen, Github } from 'lucide-react';
import { APP_VERSION } from '../catalogData';
import { AxozLogo } from '../../../components/BrandMarks';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsCard, SettingsRow, SettingsToggle } from './SettingsPrimitives';

export function AboutSection() {
  const { t } = useTranslation();
  const { telemetryOptIn, setTelemetryOptIn, openHelpCenter, showToast } =
    useWorkspaceStore();

  function notifyLink(label: string) {
    showToast(t('settingsModule.about.externalToast', { label }));
  }

  return (
    <div className="space-y-5">
      <SettingsCard title={t('settingsModule.about.cardTitle')}>
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <AxozLogo color="#FF6700" size="md" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-bold tracking-tight text-[var(--ink-primary)]">
                  Zinok
                </span>
                <span className="rounded-md bg-[var(--surface-hover)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                  {APP_VERSION}
                </span>
              </div>
              <div className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                Zinok Workspace
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openHelpCenter('changelog')}
            className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            {t('settingsModule.about.changelog')}
          </button>
        </div>

        {/* 5 social/product link buttons */}
        <div className="grid grid-cols-2 gap-2 px-4 py-3.5 sm:grid-cols-5">
          {[
            { id: 'blog', label: t('settingsModule.about.links.blog'), icon: BookOpen },
            { id: 'github', label: t('settingsModule.about.links.github'), icon: Github },
            { id: 'discord', label: t('settingsModule.about.links.discord'), icon: MessageSquare },
            { id: 'x', label: t('settingsModule.about.links.x'), icon: Globe },
            { id: 'youtube', label: t('settingsModule.about.links.youtube'), icon: ExternalLink },
          ].map((link) => {
            const Icon = link.icon;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => notifyLink(link.label)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-2.5 py-2 text-[12px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{link.label}</span>
              </button>
            );
          })}
        </div>

        {/* Contact us */}
        <div className="px-4 py-3.5">
          <div className="mb-2 text-[12.5px] font-semibold text-[var(--ink-primary)]">
            {t('settingsModule.about.contactTitle')}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => notifyLink(t('settingsModule.about.officialWebsite'))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{t('settingsModule.about.officialWebsite')}</span>
            </button>
            <button
              type="button"
              onClick={() => openHelpCenter('contact')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{t('settingsModule.about.emailSupport')}</span>
            </button>
            <button
              type="button"
              onClick={() => openHelpCenter('contact')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{t('settingsModule.about.business')}</span>
            </button>
          </div>
        </div>

        {/* Legal */}
        <div className="px-4 py-3.5">
          <div className="mb-2 text-[12.5px] font-semibold text-[var(--ink-primary)]">
            {t('settingsModule.about.legalTitle')}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => notifyLink(t('settingsModule.about.terms'))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{t('settingsModule.about.terms')}</span>
            </button>
            <button
              type="button"
              onClick={() => notifyLink(t('settingsModule.about.privacy'))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t('settingsModule.about.privacy')}</span>
            </button>
          </div>
        </div>
      </SettingsCard>

      {/* Analytics */}
      <SettingsCard title={t('settingsModule.about.analyticsCard')}>
        <SettingsRow
          label={t('settingsModule.about.sendTelemetry')}
          description={t('settingsModule.about.sendTelemetryDesc')}
        >
          <SettingsToggle
            checked={telemetryOptIn}
            onChange={(next) => setTelemetryOptIn(next)}
            ariaLabel={t('settingsModule.about.sendTelemetry')}
          />
        </SettingsRow>
      </SettingsCard>
    </div>
  );
}
