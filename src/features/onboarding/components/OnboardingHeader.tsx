import { useEffect, useRef, useState } from 'react';
import { Check, Globe, Monitor, Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import { LANGUAGE_OPTIONS } from '../data';
import { cycleThemeMode } from '../onboardingLogic';
import type { OnboardingCopy } from '../i18n';
import type { LanguagePreference, ThemeMode } from '../types';

interface OnboardingHeaderProps {
  copy: OnboardingCopy;
  preferredLanguage: LanguagePreference;
  themeMode: ThemeMode;
  onChangeLanguage: (lang: LanguagePreference) => void;
  onChangeThemeMode: (mode: ThemeMode) => void;
}

export function OnboardingHeader({
  copy,
  preferredLanguage,
  themeMode,
  onChangeLanguage,
  onChangeThemeMode,
}: OnboardingHeaderProps) {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between bg-[var(--surface-canvas)]/90 px-5 backdrop-blur-sm sm:px-7">
      <div className="inline-flex items-center gap-2 select-none">
        <AxozLogo size="xs" />
        <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
          {copy.brandName}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Language selector popover */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setLangMenuOpen((open) => !open)}
            aria-label={copy.header.languageAria}
            aria-haspopup="menu"
            aria-expanded={langMenuOpen}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          >
            <span className="whitespace-nowrap">
              {copy.header.languageLabel[preferredLanguage]}
            </span>
            <Globe className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          </button>

          <AnimatePresence>
            {langMenuOpen && (
              <motion.div
                role="menu"
                aria-label={copy.header.languageAria}
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.14 }}
                className="popover-surface absolute end-0 top-10 z-40 min-w-[180px] rounded-xl p-1"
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
                        'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-[13px] transition-colors',
                        selected
                          ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      <span>{copy.language.options[option]}</span>
                      {selected && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <span
          className="h-4 w-px bg-[var(--border-hairline)]"
          aria-hidden="true"
        />

        {/* Theme mode cycler: system -> light -> dark */}
        <button
          type="button"
          onClick={() => onChangeThemeMode(cycleThemeMode(themeMode))}
          aria-label={`${copy.header.themeAria}: ${copy.header.themeLabel[themeMode]}`}
          title={copy.header.themeLabel[themeMode]}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
        >
          <ThemeIcon className="h-4 w-4" strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}
