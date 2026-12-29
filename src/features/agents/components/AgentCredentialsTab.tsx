import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  Database,
  GitBranch,
  Globe,
  Mail,
  MessageSquare,
  RotateCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { Agent } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  countEnabledAgentCredentials,
  filterAgentCredentials,
  isAgentCredentialEnabled,
  normalizeCredentialsConfig,
  parseCredentialsErrorFlag,
  setAllAgentCredentialsEnabled,
  toggleAgentCredential,
  WORKSPACE_AGENT_CREDENTIALS,
  type AgentCredentialCatalogItem,
} from '../agentsLogic';

interface AgentCredentialsTabProps {
  agent: Agent;
  isAr: boolean;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onNotify: (message: string) => void;
}

const CREDENTIAL_ICONS: Record<AgentCredentialCatalogItem['iconKey'], typeof Cloud> = {
  github: GitBranch,
  cloud: Cloud,
  mail: Mail,
  database: Database,
  message: MessageSquare,
  globe: Globe,
};

const SOURCE_LABELS: Record<
  AgentCredentialCatalogItem['sourceType'],
  { en: string; ar: string }
> = {
  oauth: { en: 'OAuth', ar: 'OAuth' },
  workspace: { en: 'Workspace', ar: 'مساحة العمل' },
  connector: { en: 'Connector', ar: 'موصّل' },
};

function CredentialToggleSwitch({
  checked,
  label,
  isAr,
  onToggle,
}: {
  checked: boolean;
  label: string;
  isAr: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        'relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
        checked
          ? 'bg-[#18181B] dark:bg-zinc-100'
          : 'bg-[#d4d2cb] dark:bg-[#3f3e3a]'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'h-[17px] w-[17px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-transform dark:bg-[#18181B]',
          !checked && 'dark:bg-zinc-200',
          checked
            ? isAr
              ? '-translate-x-[16px]'
              : 'translate-x-[16px]'
            : 'translate-x-0'
        )}
      />
    </button>
  );
}

/**
 * Agent Settings — Credentials tab matching 04-agents/10-credentials-tab.
 * Uses an opt-out model: all workspace-managed credentials (including newly added ones)
 * default to enabled until explicitly turned off for this agent.
 * Includes the matching "Failed to load" recovery card when `?credentialsError=1` is set.
 */
export function AgentCredentialsTab({
  agent,
  isAr,
  onUpdateAgent,
  onNotify,
}: AgentCredentialsTabProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'on' | 'off'>('all');
  const [loadError, setLoadError] = useState(() =>
    typeof window !== 'undefined' ? parseCredentialsErrorFlag(window.location.search) : false
  );
  const [isReloading, setIsReloading] = useState(false);

  const credentialsConfig = useMemo(
    () => normalizeCredentialsConfig(agent.credentialsConfig),
    [agent.credentialsConfig]
  );

  const enabledCount = countEnabledAgentCredentials(credentialsConfig);
  const totalCount = WORKSPACE_AGENT_CREDENTIALS.length;

  const filteredCredentials = useMemo(
    () =>
      filterAgentCredentials(
        WORKSPACE_AGENT_CREDENTIALS,
        credentialsConfig,
        query,
        filter
      ),
    [credentialsConfig, filter, query]
  );

  const handleToggle = (credential: AgentCredentialCatalogItem) => {
    const nextConfig = toggleAgentCredential(credentialsConfig, credential.id);
    const nowEnabled = isAgentCredentialEnabled(nextConfig, credential.id);
    onUpdateAgent(agent.id, { credentialsConfig: nextConfig });
    const name = isAr ? credential.nameAr : credential.nameEn;
    onNotify(
      isAr
        ? nowEnabled
          ? `تم تفعيل ${name} لهذا الوكيل`
          : `تم إخفاء ${name} عن هذا الوكيل`
        : nowEnabled
          ? `${name} turned on for this agent`
          : `${name} hidden from this agent`
    );
  };

  const handleBulkSet = (enabled: boolean) => {
    const nextConfig = setAllAgentCredentialsEnabled(credentialsConfig, enabled);
    onUpdateAgent(agent.id, { credentialsConfig: nextConfig });
    onNotify(
      isAr
        ? enabled
          ? `تم تفعيل جميع بيانات الاعتماد (${totalCount})`
          : 'تم إخفاء جميع بيانات الاعتماد عن هذا الوكيل'
        : enabled
          ? `Turned on all ${totalCount} credentials`
          : 'Turned off all credentials for this agent'
    );
  };

  const handleReload = () => {
    if (isReloading) return;
    setIsReloading(true);
    window.setTimeout(() => {
      setLoadError(false);
      setIsReloading(false);
      onNotify(
        isAr ? 'تم تحميل بيانات الاعتماد' : 'Credentials loaded'
      );
    }, 280);
  };

  return (
    <div className="mx-auto max-w-[820px] pb-10">
      {/* Page Title & Opt-Out Explanation */}
      <div className="mb-7">
        <h1 className="font-display text-[25px] font-bold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[27px]">
          {isAr ? 'بيانات الاعتماد' : 'Credentials'}
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
          {isAr
            ? 'جميع بيانات الاعتماد، بما فيها الجديدة، مفعّلة افتراضياً. أوقف أي منها لإخفائها عن هذا الوكيل ومنعه من تحميلها.'
            : 'All credentials, including new ones, are on by default. Turn one off to hide it from this agent and prevent it from loading the credential.'}
        </p>
      </div>

      {loadError ? (
        /* Error & Recovery Card matching reference screenshot 1-credentials.png */
        <section
          role="alert"
          aria-live="polite"
          className="flex min-h-[260px] flex-col items-center justify-center rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-6 py-14 text-center"
        >
          <AlertTriangle
            className="mb-4 h-7 w-7 text-[var(--ink-muted)]"
            strokeWidth={1.6}
            aria-hidden="true"
          />
          <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'تعذّر التحميل' : 'Failed to load'}
          </h2>
          <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[var(--ink-muted)]">
            {isAr
              ? 'عذراً، يبدو أن الخادم يواجه بعض الصعوبات ولا يمكنه إتمام طلبك مؤقتاً. يرجى المحاولة مرة أخرى لاحقاً.'
              : 'Sorry, the server seems to be experiencing some difficulties and is temporarily unable to complete your request. Please try again later.'}
          </p>
          <button
            type="button"
            onClick={handleReload}
            disabled={isReloading}
            className="mt-5 inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40 disabled:opacity-60"
          >
            <RotateCw
              className={cn('h-3.5 w-3.5 text-[var(--ink-secondary)]', isReloading && 'animate-spin')}
              strokeWidth={1.85}
              aria-hidden="true"
            />
            <span>{isAr ? 'إعادة التحميل' : 'Reload'}</span>
          </button>
        </section>
      ) : (
        <section
          aria-label={isAr ? 'قائمة بيانات الاعتماد' : 'Available credentials'}
          className="overflow-hidden rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)]"
        >
          {/* Card Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {isAr ? 'بيانات اعتماد هذا الوكيل' : "This agent's credentials"}
              </h2>
              <span
                className="text-[12.5px] text-[var(--ink-muted)] tabular-nums"
                aria-live="polite"
              >
                {isAr
                  ? `${enabledCount} من ${totalCount} مفعّلة`
                  : `${enabledCount} of ${totalCount} turned on`}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[12px] font-medium">
              <button
                type="button"
                onClick={() => handleBulkSet(true)}
                disabled={enabledCount === totalCount}
                className="rounded-lg px-2 py-1 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-40 disabled:hover:bg-transparent"
              >
                {isAr ? 'تفعيل الكل' : 'Turn all on'}
              </button>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => handleBulkSet(false)}
                disabled={enabledCount === 0}
                className="rounded-lg px-2 py-1 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-40 disabled:hover:bg-transparent"
              >
                {isAr ? 'إيقاف الكل' : 'Turn all off'}
              </button>
            </div>
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-4 py-2.5 sm:px-5">
            <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
              <Search
                className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAr ? 'بحث في بيانات الاعتماد...' : 'Search credentials...'}
                aria-label={isAr ? 'بحث في بيانات الاعتماد' : 'Search credentials'}
                className="h-8 w-full rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-8 pe-3 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
              />
            </div>

            <div
              role="group"
              aria-label={isAr ? 'تصفية حسب الحالة' : 'Filter by status'}
              className="flex items-center gap-0.5 rounded-[9px] bg-[var(--surface-active)]/70 p-0.5 text-[12px]"
            >
              {(
                [
                  { id: 'all', ar: 'الكل', en: 'All' },
                  { id: 'on', ar: 'مفعّلة', en: 'Allowed' },
                  { id: 'off', ar: 'مخفية', en: 'Hidden' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    'rounded-[7px] px-2.5 py-1 font-medium transition-colors whitespace-nowrap',
                    filter === tab.id
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  {isAr ? tab.ar : tab.en}
                </button>
              ))}
            </div>
          </div>

          {/* Credentials List */}
          {filteredCredentials.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[13px] text-[var(--ink-muted)]">
                {isAr
                  ? 'لا توجد بيانات اعتماد مطابقة للتصفية الحالية.'
                  : 'No credentials match the current filter.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                className="mt-3 inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                {isAr ? 'إعادة ضبط التصفية' : 'Reset filter'}
              </button>
            </div>
          ) : (
            <ul
              className="divide-y divide-[var(--border-hairline)]"
              aria-label={isAr ? 'بيانات اعتماد هذا الوكيل' : "This agent's credentials"}
            >
              {filteredCredentials.map((cred) => {
                const Icon = CREDENTIAL_ICONS[cred.iconKey];
                const enabled = isAgentCredentialEnabled(credentialsConfig, cred.id);
                const name = isAr ? cred.nameAr : cred.nameEn;
                const desc = isAr ? cred.descAr : cred.descEn;
                const scope = isAr ? cred.scopeAr : cred.scopeEn;
                const lastUsed = isAr ? cred.lastUsedAr : cred.lastUsedEn;
                const sourceLabel = isAr
                  ? SOURCE_LABELS[cred.sourceType].ar
                  : SOURCE_LABELS[cred.sourceType].en;

                return (
                  <li
                    key={cred.id}
                    className="flex items-start gap-3.5 px-4 py-4 transition-colors sm:items-center sm:px-5"
                  >
                    <span
                      className={cn(
                        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]',
                        cred.tintBg,
                        cred.tintColor,
                        !enabled && 'opacity-55'
                      )}
                      aria-hidden="true"
                    >
                      <Icon className="h-[17px] w-[17px]" strokeWidth={1.85} />
                    </span>

                    <div className={cn('min-w-0 flex-1', !enabled && 'opacity-70')}>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
                          {name}
                        </span>
                        <span className="text-[11.5px] font-medium text-[var(--ink-muted)]">
                          {sourceLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                        {desc}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-[var(--ink-muted)]">
                        <span dir="ltr" className="font-mono text-[11px]">
                          {scope}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{lastUsed}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 self-center">
                      <span
                        className={cn(
                          'hidden text-[11.5px] font-medium sm:inline',
                          enabled
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[var(--ink-muted)]'
                        )}
                      >
                        {enabled
                          ? isAr
                            ? 'متاح'
                            : 'Allowed'
                          : isAr
                            ? 'مخفي'
                            : 'Hidden'}
                      </span>

                      <CredentialToggleSwitch
                        checked={enabled}
                        label={
                          isAr
                            ? `${enabled ? 'إخفاء' : 'تفعيل'} ${name}`
                            : `${enabled ? 'Hide' : 'Allow'} ${name}`
                        }
                        isAr={isAr}
                        onToggle={() => handleToggle(cred)}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Footer Note */}
          <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 px-4 py-2.5 text-[11.5px] text-[var(--ink-muted)] sm:px-5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>
              {isAr
                ? 'تُدار القيم السرية بأمان على مستوى الخادم ولا تظهر أبداً داخل الواجهة.'
                : 'Secret values stay managed server-side and are never exposed in this interface.'}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
