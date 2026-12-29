import { useEffect, useRef, useState } from 'react';
import { Check, Globe, Monitor, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ZinokWordmark } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import { LANGUAGE_OPTIONS } from '../../onboarding/data';
import { ONBOARDING_COPY } from '../../onboarding/i18n';
import { cycleThemeMode } from '../../onboarding/onboardingLogic';
import type {
  EffectiveLocale,
  LanguagePreference,
  ThemeMode,
} from '../../onboarding/types';
import type { AuthCopy } from '../i18n';

interface AuthChromeProps {
  copy: AuthCopy;
  locale: EffectiveLocale;
  preferredLanguage: LanguagePreference;
  themeMode: ThemeMode;
  onChangeLanguage: (lang: LanguagePreference) => void;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onOpenPolicy: (policy: 'terms' | 'privacy') => void;
  onClose?: () => void;
  children: React.ReactNode;
}

export function AuthChrome({
  copy,
  locale,
  preferredLanguage,
  themeMode,
  onChangeLanguage,
  onChangeThemeMode,
  onOpenPolicy,
  onClose,
  children,
}: AuthChromeProps) {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const headerCopy = ONBOARDING_COPY[locale];

  useEffect(() => {
    if (!langMenuOpen) return;
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setLangMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [langMenuOpen]);

  const ThemeIcon =
    themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor;

  const currentLangLabel =
    preferredLanguage === 'auto'
      ? headerCopy.header.languageLabel[locale]
      : headerCopy.header.languageLabel[preferredLanguage];

  return (
    <div
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className="flex min-h-screen w-full flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
    >
      {/* Top corner Zinok wordmark */}
      <header className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-7">
        <button
          type="button"
          onClick={onClose}
          disabled={!onClose}
          aria-label={onClose ? copy.footer.closeLabel : 'Zinok'}
          className={cn(
            'inline-flex items-center rounded-xl px-1.5 py-1 transition',
            onClose && 'hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40'
          )}
        >
          <ZinokWordmark className="text-[22px]" />
        </button>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.footer.closeAria}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </header>

      {/* Centered auth content viewport */}
      <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
        {children}
      </main>

      {/* Minimalist bottom utility bar matching reference screens */}
      <footer className="flex h-14 shrink-0 flex-wrap items-center justify-between gap-3 px-5 text-[12px] sm:px-7">
        <div className="flex items-center gap-2">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((open) => !open)}
              aria-label={headerCopy.header.languageAria}
              aria-haspopup="menu"
              aria-expanded={langMenuOpen}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
            >
              <span>{currentLangLabel}</span>
              <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.8} />
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  role="menu"
                  aria-label={headerCopy.header.languageAria}
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="popover-surface absolute bottom-10 start-0 z-40 min-w-[172px] rounded-xl p-1"
                >
                  {LANGUAGE_OPTIONS.map((option) => {
                    const selected = preferredLanguage === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          onChangeLanguage(option);
                          setLangMenuOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-[12.5px] transition-colors',
                          selected
                            ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        <span>{headerCopy.language.options[option]}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span className="h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onChangeThemeMode(cycleThemeMode(themeMode))}
            aria-label={`${headerCopy.header.themeAria}: ${headerCopy.header.themeLabel[themeMode]}`}
            title={headerCopy.header.themeLabel[themeMode]}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          >
            <ThemeIcon className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        <div className="flex items-center gap-2 text-[var(--ink-muted)]">
          <button
            type="button"
            onClick={() => onOpenPolicy('terms')}
            className="transition-colors hover:text-[var(--ink-primary)]"
          >
            {copy.footer.termsOfService}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenPolicy('privacy')}
            className="transition-colors hover:text-[var(--ink-primary)]"
          >
            {copy.footer.privacyPolicy}
          </button>
        </div>
      </footer>
    </div>
  );
}

/**
 * Reusable accessible checkbox matching the crisp rounded dark check style
 * across sign-in and sign-up forms.
 */
export function TermsCheckbox({
  id,
  checked,
  onChange,
  prefix,
  termsLabel,
  andWord,
  privacyLabel,
  onOpenPolicy,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  prefix: string;
  termsLabel: string;
  andWord: string;
  privacyLabel: string;
  onOpenPolicy: (policy: 'terms' | 'privacy') => void;
}) {
  const fullLabel = `${prefix}${termsLabel}${andWord}${privacyLabel}`;

  return (
    <div className="flex items-start gap-2.5 sm:items-center">
      <div className="relative mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center sm:mt-0">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-label={fullLabel}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#FF6700]/40 peer-hover:border-[var(--ink-secondary)]',
            checked
              ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--surface-canvas)]'
              : 'border-[var(--border-strong)] bg-[var(--surface-card)]'
          )}
        >
          {checked && <Check className="h-3 w-3" strokeWidth={3} />}
        </span>
      </div>

      <span className="text-[12px] leading-snug text-[var(--ink-muted)]">
        <label htmlFor={id} className="cursor-pointer">
          {prefix}
        </label>
        <button
          type="button"
          onClick={() => onOpenPolicy('terms')}
          className="underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
        >
          {termsLabel}
        </button>
        {andWord}
        <button
          type="button"
          onClick={() => onOpenPolicy('privacy')}
          className="underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
        >
          {privacyLabel}
        </button>
      </span>
    </div>
  );
}
