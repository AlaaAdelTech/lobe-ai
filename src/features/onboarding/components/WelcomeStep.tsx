import { Brain, HeartHandshake, ShieldCheck, WandSparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import type { OnboardingCopy } from '../i18n';

interface WelcomeStepProps {
  copy: OnboardingCopy;
  telemetryOptIn: boolean;
  onToggleTelemetry: () => void;
  onStart: () => void;
  onOpenPolicy: (policy: 'terms' | 'privacy') => void;
}

const FEATURE_ICONS = {
  create: WandSparkles,
  collaborate: HeartHandshake,
  evolve: Brain,
} as const;

export function WelcomeStep({
  copy,
  telemetryOptIn,
  onToggleTelemetry,
  onStart,
  onOpenPolicy,
}: WelcomeStepProps) {
  return (
    <div className="mx-auto w-full max-w-[540px] py-6 sm:py-10">
      <AxozLogo size="md" animated className="mb-6 h-14 w-14" />

      <h1 className="font-display text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[32px]">
        {copy.welcome.title}
      </h1>

      <p className="mt-2.5 text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
        {copy.welcome.subtitle}
      </p>

      {/* Vertically connected value pillars */}
      <ul className="mt-7">
        {copy.welcome.features.map((feature, index) => {
          const Icon = FEATURE_ICONS[feature.id];
          const isLast = index === copy.welcome.features.length - 1;
          return (
            <li
              key={feature.id}
              className="relative flex items-stretch gap-4"
            >
              <div className="flex shrink-0 flex-col items-center">
                <span className="relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] shadow-[0_1px_2px_rgba(20,18,14,0.03)]">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </span>
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="w-px flex-1 bg-[var(--border-hairline)]"
                  />
                )}
              </div>
              <div className={cn('pt-0.5 text-start', !isLast && 'pb-5')}>
                <h2 className="text-[15px] font-semibold leading-snug text-[var(--ink-primary)]">
                  {feature.title}
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {feature.description}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Optional anonymized improvement preference */}
      <div className="mt-8">
        <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
          {copy.welcome.privacySummary}
        </p>

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={telemetryOptIn}
            aria-label={copy.welcome.telemetryLabel}
            onClick={onToggleTelemetry}
            className={cn(
              'relative inline-flex h-[22px] w-[38px] shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
              telemetryOptIn ? 'bg-[var(--ink-primary)]' : 'bg-[var(--border-strong)]'
            )}
          >
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 520, damping: 32 }}
              className={cn(
                'h-[18px] w-[18px] rounded-full bg-[var(--surface-canvas)] shadow-sm',
                telemetryOptIn ? 'ms-auto' : 'me-auto'
              )}
            />
          </button>
          <span className="text-[13px] font-medium text-[var(--ink-primary)]">
            {copy.welcome.telemetryLabel}
          </span>
        </div>
      </div>

      {/* Primary CTA */}
      <div className="mt-6">
        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[var(--ink-primary)] px-7 text-[14px] font-semibold text-[var(--surface-canvas)] transition hover:opacity-90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50 sm:w-auto sm:min-w-[216px]"
        >
          {copy.welcome.cta}
        </button>
      </div>

      {/* Trust & terms footnote */}
      <div className="mt-5 flex items-start gap-2 text-[12px] leading-relaxed text-[var(--ink-muted)]">
        <ShieldCheck
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-500"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p>
          {copy.welcome.footnotePrefix}
          <button
            type="button"
            onClick={() => onOpenPolicy('terms')}
            className="underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
          >
            {copy.welcome.termsLink}
          </button>
          {copy.welcome.footnoteAnd}
          <button
            type="button"
            onClick={() => onOpenPolicy('privacy')}
            className="underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
          >
            {copy.welcome.privacyLink}
          </button>
          {copy.welcome.footnoteSuffix}
        </p>
      </div>
    </div>
  );
}
