import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { ONBOARDING_COPY } from './i18n';
import {
  getNextStep,
  getPrevStep,
  resolveEffectiveLocale,
  toggleSelection,
} from './onboardingLogic';
import type {
  InterestId,
  LanguagePreference,
  OnboardingStep,
  ThemeMode,
} from './types';
import { OnboardingHeader } from './components/OnboardingHeader';
import { WelcomeStep } from './components/WelcomeStep';
import { LanguageStep } from './components/LanguageStep';
import { NameStep } from './components/NameStep';
import { InterestsStep } from './components/InterestsStep';
import { AgentTemplatesStep } from './components/AgentTemplatesStep';

interface OnboardingFlowProps {
  onFinished: () => void;
}

export function OnboardingFlow({ onFinished }: OnboardingFlowProps) {
  const {
    settings,
    preferredLanguage,
    themeMode,
    telemetryOptIn,
    userInterests,
    setPreferredLanguage,
    setThemeMode,
    completeOnboarding,
  } = useWorkspaceStore();

  const initialName =
    settings.displayName === 'مستخدم مساحة العمل' ? '' : settings.displayName;

  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [draftLanguage, setDraftLanguage] = useState<LanguagePreference>(preferredLanguage);
  const [draftTheme, setDraftTheme] = useState<ThemeMode>(themeMode);
  const [draftTelemetry, setDraftTelemetry] = useState<boolean>(telemetryOptIn);
  const [draftName, setDraftName] = useState<string>(initialName);
  const [draftInterests, setDraftInterests] = useState<InterestId[]>(userInterests);
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [activePolicy, setActivePolicy] = useState<'terms' | 'privacy' | null>(null);

  const browserLang =
    typeof navigator !== 'undefined' ? navigator.language : 'ar';
  const effectiveLocale = resolveEffectiveLocale(draftLanguage, browserLang);
  const copy = ONBOARDING_COPY[effectiveLocale];

  // Keep live header language and theme switches synchronized globally
  const handleLanguageChange = (nextLang: LanguagePreference) => {
    setDraftLanguage(nextLang);
    setPreferredLanguage(nextLang);
  };

  const handleThemeChange = (nextMode: ThemeMode) => {
    setDraftTheme(nextMode);
    setThemeMode(nextMode);
  };

  const goNext = () => {
    setDirection(1);
    setStep((curr) => getNextStep(curr));
  };

  const goBack = () => {
    setDirection(-1);
    setStep((curr) => getPrevStep(curr));
  };

  const handleFinish = (templateIds: string[]) => {
    completeOnboarding({
      displayName: draftName.trim() || settings.displayName,
      preferredLanguage: draftLanguage,
      themeMode: draftTheme,
      telemetryOptIn: draftTelemetry,
      interests: draftInterests,
      selectedTemplateIds: templateIds,
    });
    onFinished();
  };

  // Escape closes policy dialog
  useEffect(() => {
    if (!activePolicy) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setActivePolicy(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePolicy]);

  const enterOffsetX = effectiveLocale === 'ar' ? -18 * direction : 18 * direction;

  return (
    <div
      dir={effectiveLocale === 'ar' ? 'rtl' : 'ltr'}
      className="flex h-screen w-full flex-col overflow-y-auto bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
    >
      <OnboardingHeader
        copy={copy}
        preferredLanguage={draftLanguage}
        themeMode={draftTheme}
        onChangeLanguage={handleLanguageChange}
        onChangeThemeMode={handleThemeChange}
      />

      <main className="flex flex-1 items-center px-5 pb-12 sm:px-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: enterOffsetX }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -enterOffsetX }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            {step === 'welcome' && (
              <WelcomeStep
                copy={copy}
                telemetryOptIn={draftTelemetry}
                onToggleTelemetry={() => setDraftTelemetry((prev) => !prev)}
                onStart={goNext}
                onOpenPolicy={setActivePolicy}
              />
            )}

            {step === 'language' && (
              <LanguageStep
                copy={copy}
                locale={effectiveLocale}
                preferredLanguage={draftLanguage}
                onChangeLanguage={handleLanguageChange}
                onNext={goNext}
                onBack={goBack}
              />
            )}

            {step === 'name' && (
              <NameStep
                copy={copy}
                locale={effectiveLocale}
                displayName={draftName}
                onChangeName={setDraftName}
                onNext={(normalized) => {
                  setDraftName(normalized);
                  goNext();
                }}
                onBack={goBack}
              />
            )}

            {step === 'interests' && (
              <InterestsStep
                copy={copy}
                locale={effectiveLocale}
                selectedInterests={draftInterests}
                onToggleInterest={(id) =>
                  setDraftInterests((curr) => toggleSelection(curr, id))
                }
                onNext={goNext}
                onBack={goBack}
              />
            )}

            {step === 'templates' && (
              <AgentTemplatesStep
                copy={copy}
                locale={effectiveLocale}
                selectedInterests={draftInterests}
                selectedTemplateIds={selectedTemplateIds}
                onToggleTemplate={(id) =>
                  setSelectedTemplateIds((curr) => toggleSelection(curr, id))
                }
                onContinue={() => handleFinish(selectedTemplateIds)}
                onSkip={() => handleFinish([])}
                onBack={goBack}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Terms / Privacy modal dialog */}
      <AnimatePresence>
        {activePolicy && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={
              activePolicy === 'terms'
                ? copy.policies.termsTitle
                : copy.policies.privacyTitle
            }
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActivePolicy(null)}
              className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="popover-surface relative z-10 w-full max-w-md rounded-2xl p-5"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <h2 className="font-display text-[16px] font-semibold text-[var(--ink-primary)]">
                  {activePolicy === 'terms'
                    ? copy.policies.termsTitle
                    : copy.policies.privacyTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setActivePolicy(null)}
                  aria-label={copy.common.close}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                {(activePolicy === 'terms'
                  ? copy.policies.termsBody
                  : copy.policies.privacyBody
                ).map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActivePolicy(null)}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
                >
                  {copy.common.close}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
