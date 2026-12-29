import { useEffect, useRef, useState } from 'react';
import { Mail } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { normalizeIdentifier, validateIdentifier } from '../authLogic';
import type { AuthCopy } from '../i18n';
import type { AuthErrorCode } from '../types';
import { TermsCheckbox } from './AuthChrome';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SignInEmailStepProps {
  copy: AuthCopy;
  identifier: string;
  acceptedTerms: boolean;
  onChangeIdentifier: (val: string) => void;
  onChangeAcceptedTerms: (checked: boolean) => void;
  onNext: (normalizedIdentifier: string) => void;
  onGoogleSignIn: () => Promise<AuthErrorCode | null>;
  onGoSignUp: () => void;
  onOpenPolicy: (policy: 'terms' | 'privacy') => void;
}

export function SignInEmailStep({
  copy,
  identifier,
  acceptedTerms,
  onChangeIdentifier,
  onChangeAcceptedTerms,
  onNext,
  onGoogleSignIn,
  onGoSignUp,
  onOpenPolicy,
}: SignInEmailStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, []);

  const handleGoogleClick = async () => {
    setErrorCode(null);
    setGoogleLoading(true);
    const err = await onGoogleSignIn();
    setGoogleLoading(false);
    if (err) {
      setErrorCode(err);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const idError = validateIdentifier(identifier);
    if (idError) {
      setErrorCode(idError);
      inputRef.current?.focus();
      return;
    }
    if (!acceptedTerms) {
      setErrorCode('terms_required');
      return;
    }
    setErrorCode(null);
    onNext(normalizeIdentifier(identifier));
  };

  return (
    <div className="w-full max-w-[420px]">
      <h1 className="font-display text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[30px]">
        <span className="block">{copy.signInEmail.titleLine1}</span>
        <span className="block">{copy.signInEmail.titleLine2}</span>
      </h1>

      {/* Google quick sign-in */}
      <div className="mt-7">
        <GoogleSignInButton
          label={copy.signInEmail.googleButton}
          loadingLabel={copy.signInEmail.googleLoading}
          loading={googleLoading}
          onClick={handleGoogleClick}
        />
      </div>

      {/* Hairline OR divider */}
      <div className="my-5 flex items-center gap-3 text-[11.5px] font-medium text-[var(--ink-muted)]">
        <span className="h-px flex-1 bg-[var(--border-hairline)]" aria-hidden="true" />
        <span>{copy.signInEmail.orDivider}</span>
        <span className="h-px flex-1 bg-[var(--border-hairline)]" aria-hidden="true" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="auth-signin-email" className="sr-only">
            {copy.signInEmail.emailLabel}
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="auth-signin-email"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(event) => {
                onChangeIdentifier(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.signInEmail.emailPlaceholder}
              className={cn(
                'h-11 w-full rounded-[10px] border bg-[var(--surface-card)] ps-10 pe-3.5 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:outline-none',
                errorCode === 'email_required' || errorCode === 'email_invalid'
                  ? 'border-red-500 ring-2 ring-red-500/15'
                  : 'border-[var(--border-strong)] focus:border-[var(--ink-primary)]'
              )}
            />
          </div>
        </div>

        <TermsCheckbox
          id="auth-signin-terms"
          checked={acceptedTerms}
          onChange={(checked) => {
            onChangeAcceptedTerms(checked);
            if (errorCode === 'terms_required') setErrorCode(null);
          }}
          prefix={copy.signInEmail.termsPrefix}
          termsLabel={copy.signInEmail.termsLink}
          andWord={copy.signInEmail.termsAnd}
          privacyLabel={copy.signInEmail.privacyLink}
          onOpenPolicy={onOpenPolicy}
        />

        {errorCode && (
          <p
            role="alert"
            className="text-[12.5px] font-medium leading-relaxed text-red-600 dark:text-red-400"
          >
            {copy.errors[errorCode]}
          </p>
        )}

        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[var(--ink-primary)] px-5 text-[14px] font-semibold text-[var(--surface-canvas)] transition hover:opacity-90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50"
        >
          {copy.signInEmail.nextButton}
        </button>
      </form>

      <p className="mt-5 text-center text-[13px] text-[var(--ink-muted)]">
        {copy.signInEmail.noAccount}{' '}
        <button
          type="button"
          onClick={onGoSignUp}
          className="font-medium text-[var(--ink-primary)] underline decoration-[var(--ink-primary)]/40 underline-offset-2 transition-colors hover:decoration-[var(--ink-primary)]"
        >
          {copy.signInEmail.signUpLink}
        </button>
      </p>
    </div>
  );
}
