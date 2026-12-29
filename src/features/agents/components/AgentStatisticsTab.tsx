import { useMemo, useState } from 'react';
import { Inbox } from 'lucide-react';
import type { Agent, Conversation } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  computeAgentUsageStatistics,
  formatUsdCost,
  type StatsDimension,
  type StatsMetricMode,
  type StatsTimeRangeDays,
  type UsageSeriesPoint,
} from '../agentsLogic';

interface AgentStatisticsTabProps {
  agent: Agent;
  conversations: Conversation[];
  isAr: boolean;
}

const TIME_RANGES: readonly StatsTimeRangeDays[] = [7, 30, 90];

function SegmentedToggle<T extends string | number>({
  ariaLabel,
  value,
  options,
  onChange,
}: {
  ariaLabel: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center rounded-[10px] bg-[var(--surface-active)]/75 p-0.5 text-[12.5px]"
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'h-[26px] rounded-[8px] px-2.5 font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
              active
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function EmptyDataState({ isAr }: { isAr: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Inbox
        className="mb-3 h-9 w-9 text-[var(--ink-muted)]/60"
        strokeWidth={1.35}
        aria-hidden="true"
      />
      <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
        {isAr ? 'لا توجد بيانات' : 'No Data'}
      </p>
      <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
        {isAr
          ? 'لا توجد بيانات متاحة للاختيار الحالي.'
          : "There's no data available for your selection."}
      </p>
    </div>
  );
}

function UsageBarChart({
  series,
  metricMode,
  isAr,
}: {
  series: UsageSeriesPoint[];
  metricMode: StatsMetricMode;
  isAr: boolean;
}) {
  const maxValue = useMemo(() => {
    const rawMax = series.reduce(
      (max, pt) => Math.max(max, metricMode === 'cost' ? pt.cost : pt.tokens),
      0
    );
    return rawMax > 0 ? rawMax : 1;
  }, [metricMode, series]);

  const width = 760;
  const height = 220;
  const padLeft = 54;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const slotW = plotW / Math.max(series.length, 1);
  const barW = Math.max(4, Math.min(28, slotW * 0.62));
  const labelStep = series.length > 20 ? Math.ceil(series.length / 8) : series.length > 10 ? 2 : 1;

  const yTicks = [0, 0.5, 1].map((ratio) => {
    const value = maxValue * ratio;
    return {
      y: padTop + plotH - ratio * plotH,
      label:
        metricMode === 'cost'
          ? formatUsdCost(value)
          : Math.round(value).toLocaleString(),
    };
  });

  return (
    <div className="pt-4" dir="ltr">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[220px] w-full"
        role="img"
        aria-label={
          metricMode === 'cost'
            ? isAr
              ? 'مخطط التكلفة عبر الزمن'
              : 'Cost usage over time chart'
            : isAr
              ? 'مخطط التوكنات عبر الزمن'
              : 'Token usage over time chart'
        }
      >
        {/* Horizontal gridlines */}
        {yTicks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={tick.y}
              y2={tick.y}
              stroke="var(--border-hairline)"
              strokeDasharray={tick.y === padTop + plotH ? undefined : '3 3'}
            />
            <text
              x={padLeft - 8}
              y={tick.y + 4}
              textAnchor="end"
              className="fill-[var(--ink-muted)] text-[10px] font-mono tabular-nums"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {/* Bars */}
        {series.map((pt, idx) => {
          const val = metricMode === 'cost' ? pt.cost : pt.tokens;
          const barH = val > 0 ? Math.max(3, (val / maxValue) * plotH) : 0;
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const y = padTop + plotH - barH;
          const showLabel = idx % labelStep === 0 || idx === series.length - 1;
          const formattedVal =
            metricMode === 'cost' ? formatUsdCost(val) : `${val.toLocaleString()} tokens`;

          return (
            <g key={pt.key}>
              {barH > 0 && (
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={Math.min(4, barW / 2)}
                  fill="#FF6700"
                  className="transition-opacity hover:opacity-85"
                >
                  <title>{`${pt.key}: ${formattedVal}`}</title>
                </rect>
              )}
              {showLabel && (
                <text
                  x={padLeft + idx * slotW + slotW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[var(--ink-muted)] text-[10px] font-mono tabular-nums"
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Agent Settings — Statistics tab matching 04-agents/12-statistics-tab:
 * controls & KPI summary card, Usage over time chart/empty state,
 * and Usage by model breakdown table.
 */
export function AgentStatisticsTab({
  agent,
  conversations,
  isAr,
}: AgentStatisticsTabProps) {
  const [dimension, setDimension] = useState<StatsDimension>('day');
  const [rangeDays, setRangeDays] = useState<StatsTimeRangeDays>(30);
  const [metricMode, setMetricMode] = useState<StatsMetricMode>('cost');

  const stats = useMemo(
    () =>
      computeAgentUsageStatistics({
        agentId: agent.id,
        conversations,
        dimension,
        rangeDays,
      }),
    [agent.id, conversations, dimension, rangeDays]
  );

  const rangeBadge = isAr ? `آخر ${rangeDays} يوماً` : `Last ${rangeDays}d`;

  return (
    <div className="mx-auto max-w-[920px] space-y-5 pb-12 pt-4">
      {/* Card 1: Controls + Summary KPIs */}
      <section
        aria-label={isAr ? 'ملخص الاستخدام' : 'Usage summary'}
        className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-[12.5px] font-medium text-[var(--ink-muted)]">
              {isAr ? 'البُعد الزمني' : 'Dimension'}
            </span>
            <SegmentedToggle<StatsDimension>
              ariaLabel={isAr ? 'البُعد الزمني' : 'Dimension'}
              value={dimension}
              onChange={setDimension}
              options={[
                { value: 'day', label: isAr ? 'حسب اليوم' : 'By day' },
                { value: 'week', label: isAr ? 'حسب الأسبوع' : 'By week' },
              ]}
            />
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[12.5px] font-medium text-[var(--ink-muted)]">
              {isAr ? 'النطاق الزمني' : 'Time range'}
            </span>
            <SegmentedToggle<StatsTimeRangeDays>
              ariaLabel={isAr ? 'النطاق الزمني' : 'Time range'}
              value={rangeDays}
              onChange={setRangeDays}
              options={TIME_RANGES.map((days) => ({
                value: days,
                label: isAr ? `${days}ي` : `${days}d`,
              }))}
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-10">
          <div>
            <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {isAr ? `استخدام المنصة · ${rangeBadge}` : `Platform usage · ${rangeBadge}`}
            </div>
            <div className="mt-2 font-display text-[24px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums">
              {formatUsdCost(stats.totalCost)}
            </div>
          </div>

          <div>
            <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {isAr ? `التوكنات · ${rangeBadge}` : `Token · ${rangeBadge}`}
            </div>
            <div className="mt-2 font-display text-[24px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums">
              {stats.totalTokens.toLocaleString()}
            </div>
            <div className="mt-2.5 space-y-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
              <div>
                {isAr
                  ? `المدخلات ${stats.inputTokens.toLocaleString()} · المخرجات ${stats.outputTokens.toLocaleString()}`
                  : `Input ${stats.inputTokens.toLocaleString()} · Output ${stats.outputTokens.toLocaleString()}`}
              </div>
              <div>
                {isAr
                  ? `معدل الإصابة ${stats.hitRatePercent}% · القراءة ${stats.cacheReadTokens.toLocaleString()}`
                  : `Hit rate ${stats.hitRatePercent}% · Read ${stats.cacheReadTokens.toLocaleString()}`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Card 2: Usage over time */}
      <section
        aria-label={isAr ? 'الاستخدام عبر الزمن' : 'Usage over time'}
        className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'الاستخدام عبر الزمن' : 'Usage over time'}
          </h2>
          <SegmentedToggle<StatsMetricMode>
            ariaLabel={isAr ? 'مقياس الرسم البياني' : 'Chart metric'}
            value={metricMode}
            onChange={setMetricMode}
            options={[
              { value: 'cost', label: isAr ? 'التكلفة' : 'Cost' },
              { value: 'token', label: isAr ? 'التوكنات' : 'Token' },
            ]}
          />
        </div>

        {stats.hasData ? (
          <UsageBarChart series={stats.series} metricMode={metricMode} isAr={isAr} />
        ) : (
          <div className="min-h-[250px] flex items-center justify-center">
            <EmptyDataState isAr={isAr} />
          </div>
        )}
      </section>

      {/* Card 3: Usage by model */}
      <section
        aria-label={isAr ? 'الاستخدام حسب النموذج' : 'Usage by model'}
        className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 sm:p-6"
      >
        <h2 className="mb-4 font-display text-[15px] font-semibold text-[var(--ink-primary)]">
          {isAr ? 'الاستخدام حسب النموذج' : 'Usage by model'}
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 text-[var(--ink-secondary)]">
                <th scope="col" className="px-3 py-2.5 text-start font-medium">
                  {isAr ? 'النموذج' : 'Model'}
                </th>
                <th scope="col" className="px-3 py-2.5 text-start font-medium">
                  {isAr ? 'الفوترة' : 'Billing'}
                </th>
                <th scope="col" className="px-3 py-2.5 text-end font-medium">
                  {isAr ? 'الطلبات' : 'Requests'}
                </th>
                <th scope="col" className="px-3 py-2.5 text-end font-medium">
                  {isAr ? 'التوكنات' : 'Tokens'}
                </th>
                <th scope="col" className="px-3 py-2.5 text-end font-medium">
                  {isAr ? 'التكلفة' : 'Cost'}
                </th>
              </tr>
            </thead>
            {stats.byModel.length > 0 && (
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {stats.byModel.map((row) => (
                  <tr
                    key={row.modelId}
                    className="transition-colors hover:bg-[var(--surface-subtle)]/50"
                  >
                    <td className="px-3 py-3 font-mono text-[12px] font-medium text-[var(--ink-primary)]">
                      <span dir="ltr">{row.modelId}</span>
                    </td>
                    <td className="px-3 py-3 text-[var(--ink-secondary)]">
                      {row.billing === 'platform'
                        ? isAr
                          ? 'المنصة'
                          : 'Platform'
                        : 'BYOK'}
                    </td>
                    <td className="px-3 py-3 text-end text-[var(--ink-secondary)] tabular-nums">
                      {row.requests.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-end text-[var(--ink-primary)] tabular-nums">
                      {row.tokens.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-end font-medium text-[var(--ink-primary)] tabular-nums">
                      {formatUsdCost(row.cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>

        {stats.byModel.length === 0 && <EmptyDataState isAr={isAr} />}
      </section>
    </div>
  );
}
