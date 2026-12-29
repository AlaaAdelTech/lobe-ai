import { useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { MARKETPLACE_AGENTS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { AxozLogo } from './BrandMarks';
import { cn } from '../utils/cn';

const MARKET_CATEGORIES = ['الكل', 'برمجة', 'تحليل', 'كتابة', 'تصميم'];

export function MarketView() {
  const { installedMarketIds, toggleInstallMarketAgent } = useWorkspaceStore();
  const [category, setCategory] = useState('الكل');
  const [query, setQuery] = useState('');

  const filtered = MARKETPLACE_AGENTS.filter((agent) => {
    if (category !== 'الكل' && agent.category !== category) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      agent.name.toLowerCase().includes(q) ||
      agent.description.toLowerCase().includes(q) ||
      agent.category.includes(q)
    );
  });

  const featured = MARKETPLACE_AGENTS.find((m) => m.featured);

  return (
    <div className="h-full overflow-y-auto px-4 pt-16 pb-8 sm:px-10 lg:pt-8">
      <div className="mx-auto max-w-[960px]">
        <header className="mb-8">
          <h1 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
            السوق
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
            وكلاء جاهزون متخصصون يمكنك تثبيتهم مباشرة داخل قائمة الوكيل في الشريط الجانبي.
          </p>
        </header>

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

        {/* Filter bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1">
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

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في السوق..."
              aria-label="بحث في سوق الوكلاء"
              className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] pr-9 pl-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        {/* Agent Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((agent) => {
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
      </div>
    </div>
  );
}
