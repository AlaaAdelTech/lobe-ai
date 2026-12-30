/**
 * @file src/features/settings/components/StatisticsSection.tsx
 * @description Dynamic Statistics dashboard computed from actual workspace store agents and conversations.
 */

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Clock, MessageSquare, Share2 } from 'lucide-react';
import { computeUsageStatistics } from '../settingsLogic';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';

const HEATMAP_COLORS = [
  'bg-[var(--surface-hover)]',
  'bg-emerald-200 dark:bg-emerald-900/70',
  'bg-emerald-300 dark:bg-emerald-700',
  'bg-emerald-400 dark:bg-emerald-500',
  'bg-emerald-600 dark:bg-emerald-400',
];

export function StatisticsSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { agents, conversations, settings, showToast } = useWorkspaceStore();

  const defaultMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [activityMetric, setActivityMetric] = useState<'tokens' | 'messages'>('messages');
  const [usageGroup, setUsageGroup] = useState<'model' | 'provider'>('model');
  const [chartTab, setChartTab] = useState<'amount' | 'tokens'>('amount');
  const [page, setPage] = useState(1);

  const stats = useMemo(
    () =>
      computeUsageStatistics({
        agents,
        conversations,
        selectedMonth,
      }),
    [agents, conversations, selectedMonth]
  );

  const todayDate = new Date().toISOString().slice(0, 10);
  const months = t('settingsModule.statistics.months', { returnObjects: true }) as string[];

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(stats.callLogs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = stats.callLogs.slice((safePage - 1) * pageSize, safePage * pageSize);

  function handleShare() {
    const summary = `Zinok Stats — Agents: ${stats.agentsCount}, Topics: ${stats.topicsCount}, Messages: ${stats.messagesCount}`;
    void navigator.clipboard?.writeText(summary).catch(() => {});
    showToast(t('settingsModule.statistics.copiedSummary'));
  }

  return (
    <div className="space-y-5">
      {/* Banner + KPIs */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
              {t('settingsModule.statistics.greeting', {
                name: settings.displayName || 'Zinok',
              })}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-[12px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {t('settingsModule.statistics.registeredAt')}: {todayDate}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {t('settingsModule.statistics.updatedAt')}: {todayDate}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleShare}
            aria-label={t('settingsModule.statistics.share')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Share2 className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* 4 KPI cards */}
        <div className="grid grid-cols-2 gap-4 border-b border-[var(--border-hairline)] p-5 md:grid-cols-4">
          <div>
            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.statistics.agents')}
            </div>
            <div className="mt-1 text-[24px] font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
              {stats.agentsCount}
            </div>
            <div className="mt-1 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
              0 {t('settingsModule.statistics.lastMonth')}
            </div>
          </div>
          <div>
            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.statistics.topics')}
            </div>
            <div className="mt-1 text-[24px] font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
              {stats.topicsCount}
            </div>
            <div className="mt-1 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
              {stats.lastMonthTopics} {t('settingsModule.statistics.lastMonth')}
            </div>
          </div>
          <div>
            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.statistics.messages')}
            </div>
            <div className="mt-1 text-[24px] font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
              {stats.messagesCount}
            </div>
            <div className="mt-1 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
              {stats.lastMonthMessages} {t('settingsModule.statistics.lastMonth')}
            </div>
          </div>
          <div>
            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.statistics.totalTokens')}
            </div>
            <div className="mt-1 text-[24px] font-bold tracking-tight text-[var(--ink-primary)] tabular-nums">
              --
            </div>
            <div className="mt-1 text-[11.5px] text-[var(--ink-muted)]">
              -- {t('settingsModule.statistics.lastMonth')}
            </div>
          </div>
        </div>

        {/* Activity in the past year */}
        <div className="border-b border-[var(--border-hairline)] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                {t('settingsModule.statistics.activityTitle')}
              </h3>
              <div className="inline-flex rounded-lg bg-[var(--surface-hover)] p-0.5">
                {(['tokens', 'messages'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setActivityMetric(m)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[12px] font-medium transition',
                      activityMetric === m
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                        : 'text-[var(--ink-muted)]'
                    )}
                  >
                    {m === 'tokens'
                      ? t('settingsModule.statistics.tokensTab')
                      : t('settingsModule.statistics.messagesTab')}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11.5px] tabular-nums">
              <span className="rounded-md bg-[var(--surface-hover)] px-2 py-0.5 text-[var(--ink-muted)]">
                {stats.activeDaysCount} {t('settingsModule.statistics.daysUnit')}
              </span>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                {stats.currentStreak} {t('settingsModule.statistics.daysUnit')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 p-4 text-center md:grid-cols-4 md:gap-0">
            <div>
              <div className="text-[20px] font-bold text-[var(--ink-primary)] tabular-nums">
                {activityMetric === 'tokens' ? 0 : stats.peakDailyMessages}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                {t('settingsModule.statistics.peakDaily')}
              </div>
            </div>
            <div className="md:border-s md:border-[var(--border-hairline)]">
              <div className="text-[20px] font-bold text-[var(--ink-primary)] tabular-nums">
                {stats.topicsCount > 0 ? '1s' : '--'}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                {t('settingsModule.statistics.longestTask')}
              </div>
            </div>
            <div className="md:border-s md:border-[var(--border-hairline)]">
              <div className="text-[20px] font-bold text-[var(--ink-primary)] tabular-nums">
                {stats.currentStreak} {t('settingsModule.statistics.daysUnit')}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                {t('settingsModule.statistics.currentStreak')}
              </div>
            </div>
            <div className="md:border-s md:border-[var(--border-hairline)]">
              <div className="text-[20px] font-bold text-[var(--ink-primary)] tabular-nums">
                {stats.longestStreak} {t('settingsModule.statistics.daysUnit')}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                {t('settingsModule.statistics.longestStreak')}
              </div>
            </div>
          </div>

          {/* 52-week heatmap grid */}
          <div className="mt-4 overflow-x-auto pb-1">
            <div dir="ltr" className="min-w-[680px]">
              <div className="mb-1.5 grid grid-cols-12 text-[10.5px] text-[var(--ink-muted)]">
                {(Array.isArray(months) ? months : []).map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <div className="grid grid-flow-col grid-rows-7 gap-1">
                {stats.heatmap.map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.count}`}
                    className={cn(
                      'h-[11px] w-[11px] rounded-[3px]',
                      HEATMAP_COLORS[activityMetric === 'tokens' ? 0 : cell.level]
                    )}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-end gap-1 text-[10.5px] text-[var(--ink-muted)]">
                <span>{t('settingsModule.statistics.inactive')}</span>
                {HEATMAP_COLORS.map((cls) => (
                  <span key={cls} className={cn('h-2.5 w-2.5 rounded-[2px]', cls)} />
                ))}
                <span>{t('settingsModule.statistics.active')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Ranking cards */}
        <div className="grid gap-5 p-5 md:grid-cols-3">
          <div>
            <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {t('settingsModule.statistics.modelRank')}
            </h3>
            <div className="mt-2 flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
              <span>{t('settingsModule.statistics.modelCol')}</span>
              <span>{t('settingsModule.statistics.messages')}</span>
            </div>
            <div className="mt-2 space-y-2">
              {stats.modelRanks.length === 0 ? (
                <div className="rounded-lg bg-[var(--surface-hover)]/60 px-3 py-2 text-[12px] text-[var(--ink-muted)]">
                  {t('settingsModule.statistics.noDataYet')}
                </div>
              ) : (
                stats.modelRanks.slice(0, 5).map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="truncate rounded-md bg-[var(--surface-hover)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink-primary)]">
                      {row.label}
                    </span>
                    <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      {row.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {t('settingsModule.statistics.agentRank')}
            </h3>
            <div className="mt-2 flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
              <span>{t('settingsModule.statistics.agentCol')}</span>
              <span>{t('settingsModule.statistics.topics')}</span>
            </div>
            <div className="mt-2 space-y-2">
              {stats.agentRanks.length === 0 ? (
                <div className="rounded-lg bg-[var(--surface-hover)]/60 px-3 py-2 text-[12px] text-[var(--ink-muted)]">
                  {t('settingsModule.statistics.noDataYet')}
                </div>
              ) : (
                stats.agentRanks.slice(0, 5).map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 rounded-md bg-[var(--surface-hover)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink-primary)]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="truncate">{row.name}</span>
                    </span>
                    <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      {row.topics}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {t('settingsModule.statistics.topicRank')}
            </h3>
            <div className="mt-2 flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
              <span>{t('settingsModule.statistics.topicCol')}</span>
              <span>{t('settingsModule.statistics.messages')}</span>
            </div>
            <div className="mt-2 space-y-2">
              {stats.topicRanks.length === 0 ? (
                <div className="rounded-lg bg-[var(--surface-hover)]/60 px-3 py-2 text-[12px] text-[var(--ink-muted)]">
                  {t('settingsModule.statistics.noDataYet')}
                </div>
              ) : (
                stats.topicRanks.map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-[var(--surface-hover)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink-primary)]">
                      <MessageSquare className="h-3 w-3 shrink-0 opacity-60" />
                      <span className="truncate">{row.title}</span>
                    </span>
                    <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      {row.messages}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Usage Card */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 px-5 py-3.5">
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
            {t('settingsModule.statistics.usageTitle')}
          </h2>
          <input
            type="month"
            dir="ltr"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              setPage(1);
            }}
            aria-label="Select month"
            className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)]"
          />
          <div className="inline-flex rounded-lg bg-[var(--surface-hover)] p-0.5">
            {(['model', 'provider'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setUsageGroup(g)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[12px] font-medium transition',
                  usageGroup === g
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                )}
              >
                {g === 'model'
                  ? t('settingsModule.statistics.modelToggle')
                  : t('settingsModule.statistics.providerToggle')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-b border-[var(--border-hairline)] p-5 md:grid-cols-3">
          <div>
            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.statistics.todaySpend')}
            </div>
            <div className="mt-1 text-[22px] font-bold text-[var(--ink-primary)] tabular-nums">
              $0.00
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
              0 {t('settingsModule.statistics.yesterday')}
            </div>
          </div>
          <div>
            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.statistics.monthSpend')}
            </div>
            <div className="mt-1 text-[22px] font-bold text-[var(--ink-primary)] tabular-nums">
              $0.00
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
              {stats.callLogs.length} {t('settingsModule.statistics.modelCalls')}
            </div>
          </div>
          <div>
            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              {t('settingsModule.statistics.activeModels')}
            </div>
            <div className="mt-1 text-[22px] font-bold text-[var(--ink-primary)] tabular-nums">
              {stats.activeModelsCount}
            </div>
          </div>
        </div>

        {/* Chart toggle & clean baseline */}
        <div className="p-5">
          <div className="flex justify-end">
            <div className="inline-flex rounded-lg bg-[var(--surface-hover)] p-0.5">
              {(['amount', 'tokens'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setChartTab(tab)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[12px] font-medium transition',
                    chartTab === tab
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)]'
                  )}
                >
                  {tab === 'amount'
                    ? t('settingsModule.statistics.amountTab')
                    : t('settingsModule.statistics.tokensTab')}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 flex h-[120px] items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 px-4 text-center text-[12.5px] text-[var(--ink-muted)]">
            {t('settingsModule.statistics.noChartData')}
          </div>
        </div>

        {/* Paginated real call logs table */}
        <div className="overflow-x-auto border-t border-[var(--border-hairline)]">
          <table className="w-full min-w-[600px] text-start text-[12.5px]">
            <thead className="bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-medium text-start">{t('settingsModule.statistics.colTime')}</th>
                <th className="px-4 py-2.5 font-medium text-start">{t('settingsModule.statistics.colType')}</th>
                <th className="px-4 py-2.5 font-medium text-start">
                  {usageGroup === 'model'
                    ? t('settingsModule.statistics.colModel')
                    : t('settingsModule.statistics.providerToggle')}
                </th>
                <th className="px-4 py-2.5 font-medium text-start">{t('settingsModule.statistics.colTokens')}</th>
                <th className="px-4 py-2.5 font-medium text-start">{t('settingsModule.statistics.colSpend')}</th>
                <th className="px-4 py-2.5 font-medium text-start">{t('settingsModule.statistics.colTokPerSec')}</th>
                <th className="px-4 py-2.5 font-medium text-start">{t('settingsModule.statistics.colTtft')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {pagedLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                    {t('settingsModule.statistics.noLogs')}
                  </td>
                </tr>
              ) : (
                pagedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--surface-subtle)]/50">
                    <td dir="ltr" className="px-4 py-2.5 font-mono text-[12px] text-[var(--ink-secondary)]">
                      {log.timestamp.replace('T', ' ').slice(5, 19)}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--ink-secondary)]">
                      {t('settingsModule.statistics.chatType')}
                    </td>
                    <td dir="ltr" className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">
                      {usageGroup === 'model' ? log.modelId : log.provider}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[var(--ink-muted)]">--</td>
                    <td className="px-4 py-2.5 font-mono text-[var(--ink-muted)]">--</td>
                    <td className="px-4 py-2.5 font-mono text-[var(--ink-muted)]">--</td>
                    <td className="px-4 py-2.5 font-mono text-[var(--ink-muted)]">--</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-4 py-2.5 text-[12px] text-[var(--ink-muted)]">
          <span>
            {stats.callLogs.length === 0
              ? '0'
              : t('settingsModule.statistics.itemsRange', {
                  start: (safePage - 1) * pageSize + 1,
                  end: Math.min(safePage * pageSize, stats.callLogs.length),
                  total: stats.callLogs.length,
                })}
          </span>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-[var(--border-hairline)] px-2 py-0.5">
              {t('settingsModule.statistics.perPage')}
            </span>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] disabled:opacity-40"
              aria-label="Previous page"
            >
              {isRtl ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
            </button>
            <span className="min-w-[20px] text-center font-medium text-[var(--ink-primary)] tabular-nums">
              {safePage}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] disabled:opacity-40"
              aria-label="Next page"
            >
              {isRtl ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
