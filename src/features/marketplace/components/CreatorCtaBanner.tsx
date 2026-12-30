/**
 * @file src/features/marketplace/components/CreatorCtaBanner.tsx
 * @description Bottom Marketplace creator CTA banner with warm peach/indigo glow adapted for Zinok branding.
 */

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Sparkles } from 'lucide-react';

export function CreatorCtaBanner() {
  const { t } = useTranslation();
  const [infoOpen, setInfoOpen] = useState(false);

  useEffect(() => {
    if (!infoOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setInfoOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infoOpen]);

  return (
    <>
      <section className="relative mt-14 overflow-hidden rounded-2xl border border-[var(--border-hairline)]/60 bg-[var(--surface-card)] px-6 pt-12 pb-16 text-center">
        <div className="relative z-10 mx-auto max-w-lg">
          <h2 className="font-display text-[20px] font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[22px]">
            {t('marketModule.creator.title')}
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
            {t('marketModule.creator.subtitle')}
          </p>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            className="mt-6 inline-flex h-9 items-center justify-center rounded-lg bg-[var(--ink-primary)] px-5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
          >
            {t('marketModule.creator.cta')}
          </button>
        </div>

        {/* Soft diagonal warm-coral & periwinkle visual ribbons */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-10 mx-auto h-40 max-w-xl opacity-80"
        >
          <div className="absolute bottom-2 left-1/4 h-28 w-10 -rotate-35 rounded-full bg-gradient-to-t from-rose-300/75 via-orange-300/60 to-transparent blur-[2px]" />
          <div className="absolute -bottom-2 left-[38%] h-32 w-12 -rotate-35 rounded-full bg-gradient-to-t from-pink-400/65 via-rose-200/50 to-transparent blur-[3px]" />
          <div className="absolute bottom-0 right-[30%] h-36 w-12 -rotate-35 rounded-full bg-gradient-to-t from-indigo-400/70 via-violet-300/55 to-transparent blur-[3px]" />
          <div className="absolute -bottom-4 right-[20%] h-28 w-10 -rotate-35 rounded-full bg-gradient-to-t from-blue-400/60 via-indigo-200/40 to-transparent blur-[2px]" />
        </div>
      </section>

      {infoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="creator-info-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          onClick={() => setInfoOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-sidebar)] text-[var(--ink-primary)]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <h3
                  id="creator-info-title"
                  className="font-display text-[16px] font-semibold text-[var(--ink-primary)]"
                >
                  {t('marketModule.creator.modalTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                aria-label={t('marketModule.common.close')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
              {t('marketModule.creator.modalBody')}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="inline-flex h-9 items-center rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-card)] hover:opacity-90"
              >
                {t('marketModule.common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
