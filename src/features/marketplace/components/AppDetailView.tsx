/**
 * @file src/features/marketplace/components/AppDetailView.tsx
 * @description Detail page for an individual Marketplace app showing honest OAuth deployment status, guide panel, and creator banner.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  Plus,
} from 'lucide-react';
import { buildAppEnvVarNames } from '../marketplaceLogic';
import type { MarketAppItem } from '../types';
import { CreatorCtaBanner } from './CreatorCtaBanner';
import { cn } from '../../../utils/cn';

interface AppDetailViewProps {
  app: MarketAppItem;
  isSaved: boolean;
  isRtl: boolean;
  onBack: () => void;
  onToggleSave: (appId: string) => void;
}

export function AppDetailView({
  app,
  isSaved,
  isRtl,
  onBack,
  onToggleSave,
}: AppDetailViewProps) {
  const { t } = useTranslation();
  const [guideOpen, setGuideOpen] = useState(false);

  const envVars = buildAppEnvVarNames(app.envPrefix);
  const description = isRtl ? app.descriptionAr : app.descriptionEn;

  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 sm:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
      >
        <ChevronLeft className={cn('h-4 w-4', isRtl && 'rotate-180')} strokeWidth={1.8} />
        <span>{t('marketModule.common.back')}</span>
      </button>

      {/* Header */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[15px] font-bold shadow-xs"
            style={{ backgroundColor: app.iconBg, color: app.iconFg }}
          >
            {app.iconGlyph}
          </div>
          <div>
            <h1 dir="auto" className="font-display text-[20px] font-semibold text-[var(--ink-primary)]">
              {app.name}
            </h1>
            <p dir="auto" className="mt-0.5 text-[13.5px] text-[var(--ink-secondary)]">
              {description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(app.id)}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-[12.5px] font-medium transition',
            isSaved
              ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--ink-primary)]'
              : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          )}
        >
          {isSaved ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span>{t('marketModule.appDetail.localBookmarkedLabel')}</span>
            </>
          ) : (
            <>
              <Bookmark className="h-3.5 w-3.5" />
              <span>{t('marketModule.appDetail.localBookmarkLabel')}</span>
            </>
          )}
        </button>
      </div>

      {/* Connections section */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15.5px] font-semibold text-[var(--ink-primary)]">
            {t('marketModule.appDetail.connections')}
          </h2>

          <button
            type="button"
            disabled={!app.configured}
            title={
              !app.configured
                ? t('marketModule.appDetail.unconfiguredNotice', { name: app.name })
                : undefined
            }
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-medium transition',
              app.configured
                ? 'bg-[var(--ink-primary)] text-[var(--surface-card)] hover:opacity-90'
                : 'cursor-not-allowed bg-[var(--ink-muted)]/60 text-white'
            )}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>{t('marketModule.appDetail.connectWorkspace')}</span>
          </button>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
          {t('marketModule.appDetail.unconfiguredNotice', { name: app.name })}
        </p>

        <div className="mt-4 rounded-xl bg-[var(--surface-sidebar)]/80 px-6 py-9 text-center text-[13.5px] text-[var(--ink-secondary)]">
          {t('marketModule.appDetail.emptyWorkspace', { name: app.name })}
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            aria-expanded={guideOpen}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <BookOpen className="h-4 w-4" strokeWidth={1.75} />
            <span>
              {guideOpen
                ? t('marketModule.appDetail.hideGuide')
                : t('marketModule.appDetail.readGuide')}
            </span>
          </button>

          {guideOpen && (
            <div className="mt-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 text-[13px]">
              <h3 className="font-semibold text-[var(--ink-primary)]">
                {t('marketModule.appDetail.guideTitle', { name: app.name })}
              </h3>
              <p className="mt-1.5 leading-relaxed text-[var(--ink-secondary)]">
                {t('marketModule.appDetail.guideDesc')}
              </p>
              <div
                dir="ltr"
                className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 font-mono text-[12px] text-[var(--ink-primary)]"
              >
                {envVars.map((envName) => (
                  <div key={envName} className="leading-6">
                    {envName}=<span className="text-[var(--ink-muted)]">"your_value"</span>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-[12px] text-[var(--ink-muted)]" dir="ltr">
                {t('marketModule.appDetail.guideDocsLink', { name: app.name })}: {app.docsUrl}
              </p>
            </div>
          )}
        </div>
      </section>

      <CreatorCtaBanner />
    </div>
  );
}
