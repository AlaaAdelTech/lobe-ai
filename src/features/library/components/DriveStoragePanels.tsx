/**
 * @file src/features/library/components/DriveStoragePanels.tsx
 * @description Storage & Quota Overview dashboard, External Channels management view
 * (Market install gating + user consent approval), and Cross-channel Move/Copy modal.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  CheckCircle2,
  Cloud,
  ExternalLink,
  FolderOpen,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Store,
  Unplug,
  Upload,
  X,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import {
  type ChannelStorageStats,
  formatStorageSize,
  type StorageSummary,
} from '../storageLogic';
import type {
  DriveFileItem,
  ExternalStorageProviderId,
  StorageChannelState,
  StorageProviderId,
} from '../types';

/** Reusable smooth progress bar with automatic threshold warning tint. */
export function StorageProgressBar({
  percent,
  color,
  heightClass = 'h-2',
}: {
  percent: number;
  color: string;
  heightClass?: string;
}) {
  const safe = Math.min(100, Math.max(0, percent));
  const barColor = safe >= 90 ? '#e11d48' : safe >= 75 ? '#d97706' : color;

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-full bg-[var(--surface-active)]',
        heightClass
      )}
      role="progressbar"
      aria-valuenow={Math.round(safe)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${safe}%` }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="h-full rounded-full"
        style={{ backgroundColor: barColor }}
      />
    </div>
  );
}

/** Compact provider pill badge shown on file rows and cards. */
export function StorageProviderBadge({
  providerId,
  label,
  color,
}: {
  providerId: StorageProviderId;
  label: string;
  color: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: providerId === 'axoz' ? '#FF6700' : color }}
      />
      <span>{label}</span>
    </span>
  );
}

/* =========================================================================
 * 1. Storage & Data Quota Overview Screen
 * ========================================================================= */
interface DriveStorageOverviewProps {
  summary: StorageSummary;
  locale: 'ar' | 'en';
  onGoToMarket: (providerId: ExternalStorageProviderId) => void;
  onApproveConsent: (providerId: ExternalStorageProviderId) => void;
  onBrowseChannel: (providerId: StorageProviderId) => void;
  onUploadToChannel: (providerId: StorageProviderId) => void;
}

export function DriveStorageOverview({
  summary,
  locale,
  onGoToMarket,
  onApproveConsent,
  onBrowseChannel,
  onUploadToChannel,
}: DriveStorageOverviewProps) {
  const { t } = useTranslation();

  const categoryLabels: Record<DriveFileItem['category'], string> = {
    documents: t('libraryModule.drive.documents'),
    images: t('libraryModule.drive.images'),
    videos: t('libraryModule.drive.videos'),
    audio: t('libraryModule.drive.audio'),
    files: t('libraryModule.drive.files'),
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div>
        <h2 className="font-display text-[17px] font-bold text-[var(--ink-primary)]">
          {t('libraryModule.drive.storageOverviewTitle')}
        </h2>
        <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
          {t('libraryModule.drive.storageOverviewDesc')}
        </p>
      </div>

      {/* Unified Total Storage Hero Card */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[12px] font-medium text-[var(--ink-muted)]">
              {t('libraryModule.drive.totalStorage')} ·{' '}
              {t('libraryModule.drive.connectedChannelsCount', {
                count: summary.connectedChannelCount,
              })}
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
              <span dir="ltr" className="font-display text-[28px] font-bold leading-none text-[var(--ink-primary)] tabular-nums">
                {formatStorageSize(summary.totalUsedBytes)}
              </span>
              <span className="text-[13px] text-[var(--ink-muted)]">
                {t('libraryModule.drive.ofLabel')}{' '}
                <span dir="ltr" className="font-medium text-[var(--ink-secondary)] tabular-nums">
                  {formatStorageSize(summary.totalQuotaBytes)}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[12.5px]">
            <div className="text-end">
              <div className="text-[11px] text-[var(--ink-muted)]">
                {t('libraryModule.drive.freeLabel')}
              </div>
              <div dir="ltr" className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatStorageSize(summary.totalFreeBytes)}
              </div>
            </div>
            <div className="flex h-12 min-w-[68px] items-center justify-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] px-3 font-display text-[17px] font-bold text-[#FF6700] tabular-nums">
              <span dir="ltr">{summary.totalPercent.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* Multi-segment stacked bar across active storage channels */}
        <div
          className="mt-5 flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--surface-active)]"
          aria-label={t('libraryModule.drive.totalStorage')}
        >
          {summary.segments.map((seg) => (
            <motion.div
              key={seg.providerId}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(seg.shareOfTotalQuota > 0 ? 1 : 0, seg.shareOfTotalQuota)}%` }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              title={`${locale === 'ar' ? seg.labelAr : seg.labelEn}: ${formatStorageSize(seg.bytes)}`}
              className="h-full first:rounded-s-full"
              style={{ backgroundColor: seg.color }}
            />
          ))}
        </div>

        {/* Color Legend */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px]">
          {summary.segments.map((seg) => (
            <div key={seg.providerId} className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-medium text-[var(--ink-primary)]">
                {locale === 'ar' ? seg.labelAr : seg.labelEn}
              </span>
              <span dir="ltr" className="text-[var(--ink-muted)] tabular-nums">
                {formatStorageSize(seg.bytes)} ({seg.shareOfTotalQuota.toFixed(1)}%)
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Primary Axoz Storage Card + Category Breakdown */}
      <section className="grid gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 lg:col-span-3 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6700] text-white shadow-sm">
                <HardDrive className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div>
                <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                  {locale === 'ar' ? summary.axoz.meta.nameAr : summary.axoz.meta.name}
                </h3>
                <div className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                  {t('libraryModule.drive.filesCountLabel', { count: summary.axoz.fileCount })} ·{' '}
                  {t('libraryModule.drive.statusConnected')}
                </div>
              </div>
            </div>

            <span dir="ltr" className="font-display text-[16px] font-bold text-[#FF6700] tabular-nums">
              {summary.axoz.percent.toFixed(1)}%
            </span>
          </div>

          <StorageProgressBar percent={summary.axoz.percent} color="#FF6700" heightClass="h-2.5" />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-secondary)]">
            <span className="tabular-nums">
              {t('libraryModule.drive.usedLabel')}:{' '}
              <strong dir="ltr" className="font-semibold text-[var(--ink-primary)]">
                {formatStorageSize(summary.axoz.usedBytes)}
              </strong>{' '}
              {t('libraryModule.drive.ofLabel')}{' '}
              <span dir="ltr">{formatStorageSize(summary.axoz.quotaBytes)}</span>
            </span>
            <span className="tabular-nums">
              {t('libraryModule.drive.freeLabel')}:{' '}
              <strong dir="ltr" className="font-semibold text-emerald-600 dark:text-emerald-400">
                {formatStorageSize(summary.axoz.freeBytes)}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onBrowseChannel('axoz')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
              <span>{t('libraryModule.drive.browseFiles')}</span>
            </button>
            <button
              type="button"
              onClick={() => onUploadToChannel('axoz')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3 text-[12px] font-medium text-white hover:bg-[#e85d00]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{t('libraryModule.kb.uploadFile')}</span>
            </button>
          </div>
        </div>

        {/* Axoz File Category Distribution */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 lg:col-span-2">
          <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            {t('libraryModule.drive.axozSpaceBreakdown')}
          </h3>
          <div className="mt-4 space-y-3">
            {summary.categoryBreakdown.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[var(--ink-secondary)]">{categoryLabels[item.category]}</span>
                  <span dir="ltr" className="font-medium text-[var(--ink-primary)] tabular-nums">
                    {formatStorageSize(item.bytes)}
                  </span>
                </div>
                <StorageProgressBar percent={Math.max(item.bytes > 0 ? 3 : 0, item.percentOfAxoz)} color="#FF6700" heightClass="h-1.5" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* External Channels Quota Grid */}
      <section className="space-y-3">
        <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('libraryModule.drive.externalChannelsTitle')}
        </h3>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {summary.externalChannels.map((channel: ChannelStorageStats) => {
            const extId = channel.providerId as ExternalStorageProviderId;
            return (
              <div
                key={channel.providerId}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4.5 space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: channel.meta.accentColor }}
                      >
                        <Cloud className="h-4 w-4" strokeWidth={2} />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
                          {locale === 'ar' ? channel.meta.nameAr : channel.meta.name}
                        </div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          {channel.status === 'connected'
                            ? t('libraryModule.drive.statusConnected')
                            : channel.status === 'pending_consent'
                              ? t('libraryModule.drive.statusPending')
                              : t('libraryModule.drive.statusNotInstalled')}
                        </div>
                      </div>
                    </div>

                    {channel.status === 'connected' && (
                      <span dir="ltr" className="text-[13px] font-bold text-[var(--ink-primary)] tabular-nums">
                        {channel.percent.toFixed(1)}%
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-2">
                    <StorageProgressBar
                      percent={channel.status === 'connected' ? channel.percent : 0}
                      color={channel.meta.accentColor}
                      heightClass="h-2"
                    />
                    <div className="flex items-center justify-between text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                      <span>
                        {t('libraryModule.drive.usedLabel')}:{' '}
                        <span dir="ltr" className="font-medium text-[var(--ink-secondary)]">
                          {channel.status === 'connected'
                            ? formatStorageSize(channel.usedBytes)
                            : '—'}
                        </span>
                      </span>
                      <span dir="ltr">{formatStorageSize(channel.quotaBytes)}</span>
                    </div>
                  </div>
                </div>

                {/* State-aware CTA */}
                {channel.status === 'not_installed' && (
                  <button
                    type="button"
                    onClick={() => onGoToMarket(extId)}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-[12px] font-medium text-[var(--ink-primary)] transition hover:border-[#FF6700] hover:text-[#FF6700]"
                  >
                    <Store className="h-3.5 w-3.5" />
                    <span>{t('libraryModule.drive.goToMarket')}</span>
                  </button>
                )}

                {channel.status === 'pending_consent' && (
                  <button
                    type="button"
                    onClick={() => onApproveConsent(extId)}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#FF6700] px-3 text-[12px] font-medium text-white transition hover:bg-[#e85d00]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{t('libraryModule.drive.approveAccess')}</span>
                  </button>
                )}

                {channel.status === 'connected' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onBrowseChannel(channel.providerId)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>{t('libraryModule.drive.browseFiles')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUploadToChannel(channel.providerId)}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      aria-label={t('libraryModule.drive.uploadToChannel')}
                      title={t('libraryModule.drive.uploadToChannel')}
                    >
                      <Upload className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* =========================================================================
 * 2. External Data Channels Management Panel
 * ========================================================================= */
interface DriveChannelsPanelProps {
  summary: StorageSummary;
  storageChannels: Record<ExternalStorageProviderId, StorageChannelState>;
  locale: 'ar' | 'en';
  onGoToMarket: (providerId: ExternalStorageProviderId) => void;
  onApproveConsent: (providerId: ExternalStorageProviderId) => void;
  onRevokeConsent: (providerId: ExternalStorageProviderId) => void;
  onSyncChannel: (providerId: ExternalStorageProviderId) => void;
  onBrowseChannel: (providerId: StorageProviderId) => void;
  onUploadToChannel: (providerId: StorageProviderId) => void;
}

export function DriveChannelsPanel({
  summary,
  storageChannels,
  locale,
  onGoToMarket,
  onApproveConsent,
  onRevokeConsent,
  onSyncChannel,
  onBrowseChannel,
  onUploadToChannel,
}: DriveChannelsPanelProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-bold text-[var(--ink-primary)]">
            {t('libraryModule.drive.externalChannelsTitle')}
          </h2>
          <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
            {t('libraryModule.drive.externalChannelsDesc')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onGoToMarket('gdrive')}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
          <span>{t('libraryModule.drive.manageInMarket')}</span>
        </button>
      </div>

      <div className="space-y-3">
        {summary.externalChannels.map((channel) => {
          const extId = channel.providerId as ExternalStorageProviderId;
          const chState = storageChannels[extId];
          const name = locale === 'ar' ? channel.meta.nameAr : channel.meta.name;

          return (
            <div
              key={extId}
              className={cn(
                'rounded-2xl border bg-[var(--surface-card)] p-5 transition',
                channel.status === 'pending_consent'
                  ? 'border-amber-400/70 bg-amber-50/35 dark:bg-amber-500/5'
                  : 'border-[var(--border-hairline)]'
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span
                    className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ backgroundColor: channel.meta.accentColor }}
                  >
                    <Cloud className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                        {name}
                      </h3>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium',
                          channel.status === 'connected' &&
                            'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
                          channel.status === 'pending_consent' &&
                            'bg-amber-500/15 text-amber-800 dark:text-amber-300',
                          channel.status === 'not_installed' &&
                            'bg-[var(--surface-active)] text-[var(--ink-muted)]'
                        )}
                      >
                        {channel.status === 'connected' && <CheckCircle2 className="h-3 w-3" />}
                        {channel.status === 'pending_consent' && <ShieldCheck className="h-3 w-3" />}
                        <span>
                          {channel.status === 'connected'
                            ? t('libraryModule.drive.statusConnected')
                            : channel.status === 'pending_consent'
                              ? t('libraryModule.drive.statusPending')
                              : t('libraryModule.drive.statusNotInstalled')}
                        </span>
                      </span>
                    </div>

                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                      {channel.status === 'not_installed'
                        ? t('libraryModule.drive.notInstalledNotice', { name })
                        : channel.status === 'pending_consent'
                          ? t('libraryModule.drive.approveAccessDesc')
                          : locale === 'ar'
                            ? channel.meta.descriptionAr
                            : channel.meta.descriptionEn}
                    </p>

                    {channel.status === 'connected' && (
                      <div className="mt-3 max-w-md space-y-1.5">
                        <StorageProgressBar
                          percent={channel.percent}
                          color={channel.meta.accentColor}
                          heightClass="h-2"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <span dir="ltr">{chState.accountLabel}</span>
                            <span>·</span>
                            <span>{t('libraryModule.drive.filesCountLabel', { count: channel.fileCount })}</span>
                          </span>
                          <span dir="ltr">
                            {formatStorageSize(channel.usedBytes)} / {formatStorageSize(channel.quotaBytes)} ({channel.percent.toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {channel.status === 'not_installed' && (
                    <button
                      type="button"
                      onClick={() => onGoToMarket(extId)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white hover:bg-[#e85d00]"
                    >
                      <Store className="h-4 w-4" />
                      <span>{t('libraryModule.drive.goToMarket')}</span>
                    </button>
                  )}

                  {channel.status === 'pending_consent' && (
                    <button
                      type="button"
                      onClick={() => onApproveConsent(extId)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white hover:bg-[#e85d00]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>{t('libraryModule.drive.approveAccess')}</span>
                    </button>
                  )}

                  {channel.status === 'connected' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onBrowseChannel(extId)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>{t('libraryModule.drive.browseFiles')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUploadToChannel(extId)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>{t('libraryModule.drive.uploadToChannel')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSyncChannel(extId)}
                        aria-label={t('libraryModule.drive.syncNow')}
                        title={t('libraryModule.drive.syncNow')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRevokeConsent(extId)}
                        aria-label={t('libraryModule.drive.disconnectChannel')}
                        title={t('libraryModule.drive.disconnectChannel')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/5 text-rose-600 hover:bg-rose-500/12"
                      >
                        <Unplug className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================================
 * 3. Cross-Channel File Transfer Modal (Move / Copy)
 * ========================================================================= */
interface DriveTransferModalProps {
  file: DriveFileItem | null;
  availableTargets: ChannelStorageStats[];
  locale: 'ar' | 'en';
  onClose: () => void;
  onConfirm: (payload: {
    fileId: string;
    targetProvider: StorageProviderId;
    mode: 'move' | 'copy';
  }) => void;
}

export function DriveTransferModal({
  file,
  availableTargets,
  locale,
  onClose,
  onConfirm,
}: DriveTransferModalProps) {
  const { t } = useTranslation();
  const currentProvider: StorageProviderId = file?.storageProvider ?? 'axoz';
  const defaultTarget =
    availableTargets.find((target) => target.providerId !== currentProvider)?.providerId ??
    'axoz';

  const [selectedTarget, setSelectedTarget] = useState<StorageProviderId>(defaultTarget);
  const [mode, setMode] = useState<'move' | 'copy'>('move');

  const effectiveTarget =
    availableTargets.some((tItem) => tItem.providerId === selectedTarget)
      ? selectedTarget
      : defaultTarget;

  return (
    <AnimatePresence>
      {file && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="popover-surface w-full max-w-[440px] rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                  <ArrowLeftRight className="h-4 w-4 text-[#FF6700]" />
                  <span>{t('libraryModule.drive.transferTitle')}</span>
                </h2>
                <p className="mt-1 truncate text-[12px] text-[var(--ink-muted)]">
                  {file.name} · <span dir="ltr">{formatStorageSize(file.sizeBytes)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Move / Copy Toggle */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--surface-sidebar)] p-1">
              {(['move', 'copy'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={cn(
                    'rounded-lg py-1.5 text-[12px] font-medium transition',
                    mode === m
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  {m === 'move' ? t('libraryModule.drive.modeMove') : t('libraryModule.drive.modeCopy')}
                </button>
              ))}
            </div>

            {/* Target Channel List */}
            <div className="space-y-2">
              {availableTargets.map((target) => {
                const isActive = effectiveTarget === target.providerId;
                const isCurrent = target.providerId === currentProvider;
                return (
                  <button
                    key={target.providerId}
                    type="button"
                    disabled={mode === 'move' && isCurrent}
                    onClick={() => setSelectedTarget(target.providerId)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-start transition disabled:opacity-45',
                      isActive
                        ? 'border-[#FF6700] bg-[#FF6700]/5'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: target.meta.accentColor }}
                      >
                        {target.providerId === 'axoz' ? (
                          <HardDrive className="h-4 w-4" />
                        ) : (
                          <Cloud className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                          {locale === 'ar' ? target.meta.nameAr : target.meta.name}
                        </div>
                        <div dir="ltr" className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                          {formatStorageSize(target.freeBytes)} {t('libraryModule.drive.freeLabel')}
                        </div>
                      </div>
                    </div>
                    <span dir="ltr" className="text-[11.5px] font-medium text-[var(--ink-muted)] tabular-nums">
                      {target.percent.toFixed(1)}%
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg px-3.5 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
              >
                {t('libraryModule.common.close')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm({ fileId: file.id, targetProvider: effectiveTarget, mode });
                  onClose();
                }}
                className="h-9 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white hover:bg-[#e85d00]"
              >
                {t('libraryModule.drive.confirmTransfer')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
