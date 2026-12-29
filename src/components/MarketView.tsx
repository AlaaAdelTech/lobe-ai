/**
 * @file src/components/MarketView.tsx
 * @description Marketplace view hosting both installable AI Agents and external Storage
 * Integrations (Google Drive, Cloudflare R2, Dropbox, OneDrive, Amazon S3) linked to Drive.
 */

import { useState } from 'react';
import { ArrowRight, Check, Cloud, HardDrive, Plus, Search } from 'lucide-react';
import { MARKETPLACE_AGENTS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import {
  EXTERNAL_STORAGE_PROVIDERS,
  formatStorageSize,
} from '../features/library/storageLogic';
import type { ExternalStorageProviderId } from '../features/library/types';
import { AxozLogo } from './BrandMarks';
import { cn } from '../utils/cn';

const MARKET_CATEGORIES = ['الكل', 'برمجة', 'تحليل', 'كتابة', 'تصميم'];

export function MarketView() {
  const {
    installedMarketIds,
    installedStorageIds,
    storageChannels,
    marketTab,
    highlightedIntegrationId,
    setMarketTab,
    openLibraryDrive,
    toggleInstallMarketAgent,
    toggleInstallStorageIntegration,
  } = useWorkspaceStore();

  const [category, setCategory] = useState('الكل');
  const [query, setQuery] = useState('');

  const filteredAgents = MARKETPLACE_AGENTS.filter((agent) => {
    if (category !== 'الكل' && agent.category !== category) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      agent.name.toLowerCase().includes(q) ||
      agent.description.toLowerCase().includes(q) ||
      agent.category.includes(q)
    );
  });

  const filteredIntegrations = EXTERNAL_STORAGE_PROVIDERS.filter((provider) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      provider.name.toLowerCase().includes(q) ||
      provider.nameAr.includes(q) ||
      provider.descriptionAr.includes(q)
    );
  });

  const featured = MARKETPLACE_AGENTS.find((m) => m.featured);

  return (
    <div className="h-full overflow-y-auto px-4 pt-16 pb-8 sm:px-10 lg:pt-8">
      <div className="mx-auto max-w-[960px]">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
              السوق
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
              {marketTab === 'agents'
                ? 'وكلاء جاهزون متخصصون يمكنك تثبيتهم مباشرة داخل قائمة الوكيل في الشريط الجانبي.'
                : 'تكاملات التخزين السحابي الخارجي — ثبّت أي قناة هنا ثم ارجع إلى درايف للموافقة على إظهار ملفاتك.'}
            </p>
          </div>

          {marketTab === 'integrations' && (
            <button
              type="button"
              onClick={() => openLibraryDrive('drive-channels')}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>العودة إلى المكتبة (Drive)</span>
            </button>
          )}
        </header>

        {/* Top segmented switcher: Agents | Storage Integrations */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-[var(--surface-sidebar)] p-1">
            <button
              type="button"
              onClick={() => setMarketTab('agents')}
              className={cn(
                'rounded-lg px-4 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
                marketTab === 'agents'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              )}
            >
              الوكلاء
            </button>
            <button
              type="button"
              onClick={() => setMarketTab('integrations')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
                marketTab === 'integrations'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              )}
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>تكاملات التخزين</span>
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={marketTab === 'agents' ? 'بحث في الوكلاء...' : 'بحث في التكاملات...'}
              aria-label="بحث في السوق"
              className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] pr-9 pl-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        {marketTab === 'integrations' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredIntegrations.map((provider) => {
              const id = provider.id as ExternalStorageProviderId;
              const installed = installedStorageIds.includes(id);
              const approved = storageChannels[id]?.consentGranted ?? false;
              const isHighlighted = highlightedIntegrationId === id;

              return (
                <article
                  key={provider.id}
                  className={cn(
                    'flex flex-col justify-between rounded-2xl border bg-[var(--surface-card)] p-5 transition-colors',
                    isHighlighted
                      ? 'border-[#FF6700] ring-2 ring-[#FF6700]/20'
                      : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                          style={{ backgroundColor: provider.accentColor }}
                        >
                          <HardDrive className="h-5 w-5" strokeWidth={1.9} />
                        </span>
                        <div>
                          <h3 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                            {provider.nameAr}
                          </h3>
                          <div className="text-[12px] text-[var(--ink-muted)]">
                            <span dir="ltr">{provider.name}</span> ·{' '}
                            <span dir="ltr" className="tabular-nums">
                              {formatStorageSize(provider.quotaBytes)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {installed && (
                        <span
                          className={cn(
                            'rounded-lg px-2 py-0.5 text-[11px] font-medium',
                            approved
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                          )}
                        >
                          {approved ? 'مربوط ومفعّل' : 'بانتظار الموافقة في درايف'}
                        </span>
                      )}
                    </div>

                    <p className="mt-3.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                      {provider.descriptionAr}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                    {installed ? (
                      <button
                        type="button"
                        onClick={() => openLibraryDrive(approved ? 'drive-all' : 'drive-channels')}
                        className="text-[12px] font-medium text-[#FF6700] hover:underline"
                      >
                        {approved ? 'فتح ملفاتك في درايف' : 'إتمام الموافقة في درايف ←'}
                      </button>
                    ) : (
                      <span className="text-[12px] text-[var(--ink-muted)]">
                        سعة متاحة:{' '}
                        <span dir="ltr" className="tabular-nums font-medium">
                          {formatStorageSize(provider.quotaBytes)}
                        </span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleInstallStorageIntegration(id)}
                      className={cn(
                        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-medium transition whitespace-nowrap',
                        installed
                          ? 'bg-[var(--surface-active)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                          : 'bg-[#FF6700] text-white hover:bg-[#e85d00]'
                      )}
                    >
                      {installed ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>مثبت</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>إضافة التكامل</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <>
            {/* Featured spotlight */}
            {featured && category === 'الكل' && !query.trim() && (
              <section className="mb-8 flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <AxozLogo color={featured.color} size="md" animated className="h-14 w-14" />
                  <div>
                    <div className="text-[12px] text-[var(--ink-muted)]">
                      وكيل مميز · {featured.category} · {featured.installs} تثبيت
                    </div>
                    <h2 className="mt-1 font-display text-[18px] font-semibold text-[var(--ink-primary)]">
                      {featured.name}
                    </h2>
                    <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                      {featured.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleInstallMarketAgent(featured.id)}
                  className={cn(
                    'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-[13px] font-medium transition whitespace-nowrap',
                    installedMarketIds.includes(featured.id)
                      ? 'border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                      : 'bg-[#FF6700] text-white hover:bg-[#e85d00]'
                  )}
                >
                  {installedMarketIds.includes(featured.id) ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span>مثبت</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>تثبيت الوكيل</span>
                    </>
                  )}
                </button>
              </section>
            )}

            {/* Agent category filter bar */}
            <div className="mb-6 flex flex-wrap items-center gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1 w-fit">
              {MARKET_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors whitespace-nowrap',
                    category === cat
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Agent Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredAgents.map((agent) => {
                const installed = installedMarketIds.includes(agent.id);
                return (
                  <article
                    key={agent.id}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--border-strong)]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <AxozLogo color={agent.color} size="md" animated />
                          <div>
                            <h3 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                              {agent.name}
                            </h3>
                            <div className="text-[12px] text-[var(--ink-muted)]">
                              {agent.author} · {agent.category}
                            </div>
                          </div>
                        </div>
                      </div>
                      <p className="mt-3.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                        {agent.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3.5">
                      <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                        {agent.installs} تثبيت · <span dir="ltr" className="font-mono">{agent.defaultModelId}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleInstallMarketAgent(agent.id)}
                        className={cn(
                          'inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-medium transition whitespace-nowrap',
                          installed
                            ? 'bg-[var(--surface-active)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                            : 'bg-[#FF6700] text-white hover:bg-[#e85d00]'
                        )}
                      >
                        {installed ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>مثبت</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>تثبيت</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
