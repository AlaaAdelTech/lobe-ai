/**
 * @file src/features/settings/components/SubscriptionAccountsSection.tsx
 * @description Empty-state view for external CLI subscription accounts quota reporting.
 */

import { useTranslation } from 'react-i18next';
import { Gauge, RefreshCw } from 'lucide-react';

export function SubscriptionAccountsSection() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[420px] flex-col">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {}}
          aria-label={t('settingsModule.refresh')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--surface-hover)] text-[var(--ink-muted)]">
          <Gauge className="h-6 w-6" strokeWidth={1.6} />
        </div>
        <h2 className="mt-4 text-[16px] font-semibold text-[var(--ink-primary)]">
          {t('settingsModule.subscriptions.emptyTitle')}
        </h2>
        <p className="mt-2 max-w-[440px] text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
          {t('settingsModule.subscriptions.emptyDesc')}
        </p>
      </div>
    </div>
  );
}
