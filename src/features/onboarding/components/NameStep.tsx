import { useEffect, useRef, useState } from 'react';
import { PenLine, SendHorizontal, Undo2 } from 'lucide-react';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import { validateDisplayName } from '../onboardingLogic';
import type { OnboardingCopy } from '../i18n';
import type { EffectiveLocale } from '../types';

interface NameStepProps {
  copy: OnboardingCopy;
  locale: EffectiveLocale;
  displayName: string;
  onChangeName: (name: string) => void;
  onNext: (normalizedName: string) => void;
  onBack: () => void;
}

export function NameStep({
  copy,
  locale,
  displayName,
  onChangeName,
  onNext,
  onBack,
}: NameStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateDisplayName(displayName);
    if (!check.valid) {
      setError(
        check.normalized.length === 0 ? copy.name.errorEmpty : copy.name.errorTooLong
      );
      inputRef.current?.focus();
      return;
    }
    setError(null);
    onNext(check.normalized);
  };

  return (
    <div className="mx-auto w-full max-w-[540px] py-10">
      <AxozLogo size="md" animated className="mb-6 h-14 w-14" />

      <h1 className="text-balance font-display text-[26px] font-bold leading-[1.3] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[30px]">
        {copy.name.title}
      </h1>

      <form onSubmit={handleSubmit} noValidate className="mt-6">
        <label htmlFor="onboarding-name-input" className="sr-only">
          {copy.name.title}
        </label>

        <div
          className={cn(
            'flex h-14 items-center gap-3 rounded-[12px] border bg-[var(--surface-card)] px-3.5 shadow-[0_1px_2px_rgba(20,18,14,0.03)] transition-colors',
            error
              ? 'border-red-500 ring-2 ring-red-500/15'
              : 'border-[var(--border-strong)] focus-within:border-[var(--ink-primary)]'
          )}
        >
          <PenLine
            className="h-5 w-5 shrink-0 text-[var(--ink-muted)]"
            strokeWidth={1.75}
            aria-hidden="true"
          />

          <input
            ref={inputRef}
            id="onboarding-name-input"
            type="text"
            value={displayName}
            maxLength={64}
            onChange={(event) => {
              onChangeName(event.target.value);
              if (error) setError(null);
            }}
            placeholder={copy.name.placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'onboarding-name-error' : undefined}
            className="min-w-0 flex-1 bg-transparent text-[18px] font-semibold text-[var(--ink-primary)] placeholder:font-normal placeholder:text-[var(--ink-muted)] focus:outline-none"
          />

          <button
            type="submit"
            aria-label={copy.name.submitAria}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--ink-primary)] text-[var(--surface-canvas)] transition hover:opacity-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50"
          >
            <SendHorizontal
              className={cn('h-4 w-4', locale === 'ar' && 'rotate-180')}
              strokeWidth={2}
            />
          </button>
        </div>

        {error && (
          <p
            id="onboarding-name-error"
            role="alert"
            className="mt-2.5 text-[12.5px] font-medium text-red-600 dark:text-red-400"
          >
            {error}
          </p>
        )}
      </form>

      <div className="mt-9">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Undo2
            className={cn('h-3.5 w-3.5', locale === 'ar' && 'scale-x-[-1]')}
            strokeWidth={1.85}
          />
          <span>{copy.common.back}</span>
        </button>
      </div>
    </div>
  );
}
