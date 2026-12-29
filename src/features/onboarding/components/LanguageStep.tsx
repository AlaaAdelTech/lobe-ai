import { ChevronDown, SendHorizontal, Undo2 } from 'lucide-react';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import { LANGUAGE_OPTIONS } from '../data';
import type { OnboardingCopy } from '../i18n';
import type { EffectiveLocale, LanguagePreference } from '../types';

interface LanguageStepProps {
  copy: OnboardingCopy;
  locale: EffectiveLocale;
  preferredLanguage: LanguagePreference;
  onChangeLanguage: (lang: LanguagePreference) => void;
  onNext: () => void;
  onBack: () => void;
}

export function LanguageStep({
  copy,
  locale,
  preferredLanguage,
  onChangeLanguage,
  onNext,
  onBack,
}: LanguageStepProps) {
  return (
    <div className="mx-auto w-full max-w-[540px] py-10">
      <AxozLogo size="md" animated className="mb-6 h-14 w-14" />

      <h1 className="text-balance font-display text-[26px] font-bold leading-[1.3] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[30px]">
        {copy.language.title}
      </h1>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onNext();
        }}
        className="mt-6 flex items-center gap-2.5"
      >
        <div className="relative flex-1">
          <label htmlFor="onboarding-language-select" className="sr-only">
            {copy.language.title}
          </label>
          <select
            id="onboarding-language-select"
            value={preferredLanguage}
            onChange={(event) =>
              onChangeLanguage(event.target.value as LanguagePreference)
            }
            className="h-12 w-full appearance-none rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-4 pe-10 text-[15px] font-semibold text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(20,18,14,0.03)] transition-colors hover:border-[var(--border-strong)] focus:border-[var(--ink-primary)] focus:outline-none"
          >
            {LANGUAGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {copy.language.options[option]}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
        </div>

        <button
          type="submit"
          aria-label={copy.language.nextAria}
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[var(--ink-primary)] text-[var(--surface-canvas)] transition hover:opacity-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50"
        >
          <SendHorizontal
            className={cn('h-[18px] w-[18px]', locale === 'ar' && 'rotate-180')}
            strokeWidth={2}
          />
        </button>
      </form>

      <p className="mt-3 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
        {copy.language.helper}
      </p>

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
