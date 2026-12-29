import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { signInWithGooglePopup } from '../../lib/firebase';
import { resolveEffectiveLocale } from '../onboarding/onboardingLogic';
import { mapFirebaseAuthErrorCode } from './authLogic';
import { AUTH_COPY } from './i18n';
import type { AuthErrorCode, AuthScreen } from './types';
import { AuthChrome } from './components/AuthChrome';
import { SignInEmailStep } from './components/SignInEmailStep';
import { SignInPasswordStep } from './components/SignInPasswordStep';
import { SignUpStep } from './components/SignUpStep';
import { ForgotPasswordStep } from './components/ForgotPasswordStep';

interface AuthFlowProps {
  onSuccess: () => void;
  onClose?: () => void;
}

export function AuthFlow({ onSuccess, onClose }: AuthFlowProps) {
  const {
    preferredLanguage,
    themeMode,
    setPreferredLanguage,
    setThemeMode,
    registerAccount,
    signInWithAccount,
    signInWithGoogle,
    resetAccountPassword,
  } = useWorkspaceStore();

  const [screen, setScreen] = useState<AuthScreen>('signin-email');
  const [identifier, setIdentifier] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [activePolicy, setActivePolicy] = useState<'terms' | 'privacy' | null>(null);

  const browserLang =
    typeof navigator !== 'undefined' ? navigator.language : 'ar';
  const effectiveLocale = resolveEffectiveLocale(preferredLanguage, browserLang);
  const copy = AUTH_COPY[effectiveLocale];

  useEffect(() => {
    if (!activePolicy) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setActivePolicy(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePolicy]);

  const handleGoogleSignIn = async (): Promise<AuthErrorCode | null> => {
    try {
      const profile = await signInWithGooglePopup();
      signInWithGoogle(profile, effectiveLocale);
      onSuccess();
      return null;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : undefined;
      return mapFirebaseAuthErrorCode(code);
    }
  };

  return (
    <AuthChrome
      copy={copy}
      locale={effectiveLocale}
      preferredLanguage={preferredLanguage}
      themeMode={themeMode}
      onChangeLanguage={setPreferredLanguage}
      onChangeThemeMode={setThemeMode}
      onOpenPolicy={setActivePolicy}
      onClose={onClose}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={screen}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full justify-center"
        >
          {screen === 'signin-email' && (
            <SignInEmailStep
              copy={copy}
              identifier={identifier}
              acceptedTerms={acceptedTerms}
              onChangeIdentifier={setIdentifier}
              onChangeAcceptedTerms={setAcceptedTerms}
              onNext={(normalized) => {
                setIdentifier(normalized);
                setScreen('signin-password');
              }}
              onGoogleSignIn={handleGoogleSignIn}
              onGoSignUp={() => setScreen('signup')}
              onOpenPolicy={setActivePolicy}
            />
          )}

          {screen === 'signin-password' && (
            <SignInPasswordStep
              copy={copy}
              email={identifier}
              onSubmitPassword={async (password) => {
                const err = await signInWithAccount(identifier, password, effectiveLocale);
                if (!err) onSuccess();
                return err;
              }}
              onForgotPassword={() => setScreen('forgot-password')}
              onBackToEmail={() => setScreen('signin-email')}
            />
          )}

          {screen === 'signup' && (
            <SignUpStep
              copy={copy}
              initialEmail={identifier}
              acceptedTerms={acceptedTerms}
              onChangeAcceptedTerms={setAcceptedTerms}
              onSubmitSignUp={async ({ email, password }) => {
                const err = await registerAccount(email, password, effectiveLocale);
                if (!err) onSuccess();
                return err;
              }}
              onGoogleSignIn={handleGoogleSignIn}
              onGoSignIn={() => setScreen('signin-email')}
              onOpenPolicy={setActivePolicy}
            />
          )}

          {screen === 'forgot-password' && (
            <ForgotPasswordStep
              copy={copy}
              initialEmail={identifier}
              onResetPassword={resetAccountPassword}
              onBackToSignIn={() => setScreen('signin-email')}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Policy Dialog */}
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
                  aria-label={copy.footer.returnToWorkspace}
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
                  {copy.footer.returnToWorkspace}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AuthChrome>
  );
}
