import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { normalizeIdentifier, validateSignUpInput } from '../authLogic';
import type { AuthCopy } from '../i18n';
import type { AuthErrorCode } from '../types';
import { TermsCheckbox } from './AuthChrome';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SignUpStepProps {
  copy: AuthCopy;
  initialEmail: string;
  acceptedTerms: boolean;
  onChangeAcceptedTerms: (checked: boolean) => void;
  onSubmitSignUp: (payload: {
    email: string;
    password: string;
  }) => Promise<AuthErrorCode | null>;
  onGoogleSignIn: () => Promise<AuthErrorCode | null>;
  onGoSignIn: () => void;
  onOpenPolicy: (policy: 'terms' | 'privacy') => void;
}

export function SignUpStep({
  copy,
  initialEmail,
  acceptedTerms,
  onChangeAcceptedTerms,
  onSubmitSignUp,
  onGoogleSignIn,
  onGoSignIn,
  onOpenPolicy,
}: SignUpStepProps) {
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => emailRef.current?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, []);

  const handleGoogleClick = async () => {
    setErrorCode(null);
    setGoogleLoading(true);
    const err = await onGoogleSignIn();
    setGoogleLoading(false);
    if (err) setErrorCode(err);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationErr = validateSignUpInput({
      email,
      password,
      confirmPassword,
      acceptedTerms,
    });
    if (validationErr) {
      setErrorCode(validationErr);
      return;
    }
    setSubmitting(true);
    setErrorCode(null);
    const resultErr = await onSubmitSignUp({
      email: normalizeIdentifier(email),
      password,
    });
    setSubmitting(false);
    if (resultErr) setErrorCode(resultErr);
  };

  return (
    <div className="w-full max-w-[420px]">
      <h1 className="font-display text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[30px]">
        {copy.signUp.title}
      </h1>

      <div className="mt-6">
        <GoogleSignInButton
          label={copy.signInEmail.googleButton}
          loadingLabel={copy.signInEmail.googleLoading}
          loading={googleLoading}
          disabled={submitting}
          onClick={handleGoogleClick}
        />
      </div>

      <div className="my-5 flex items-center gap-3 text-[11.5px] font-medium text-[var(--ink-muted)]">
        <span className="h-px flex-1 bg-[var(--border-hairline)]" aria-hidden="true" />
        <span>{copy.signInEmail.orDivider}</span>
        <span className="h-px flex-1 bg-[var(--border-hairline)]" aria-hidden="true" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div>
          <label htmlFor="auth-signup-email" className="sr-only">
            {copy.signUp.emailLabel}
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              ref={emailRef}
              id="auth-signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.signUp.emailPlaceholder}
              className={cn(
                'h-11 w-full rounded-[10px] border bg-[var(--surface-card)] ps-10 pe-3.5 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:outline-none',
                errorCode === 'email_required' ||
                  errorCode === 'email_invalid' ||
                  errorCode === 'account_exists'
                  ? 'border-red-500 ring-2 ring-red-500/15'
                  : 'border-[var(--border-strong)] focus:border-[var(--ink-primary)]'
              )}
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-signup-password" className="sr-only">
            {copy.signUp.passwordLabel}
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="auth-signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.signUp.passwordPlaceholder}
              className={cn(
                'h-11 w-full rounded-[10px] border bg-[var(--surface-subtle)] ps-10 pe-10 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:bg-[var(--surface-card)] focus:outline-none',
                errorCode === 'password_required' || errorCode === 'password_too_short'
                  ? 'border-red-500 ring-2 ring-red-500/15'
                  : 'border-[var(--border-hairline)] focus:border-[var(--ink-primary)]'
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? copy.signInPassword.hidePasswordAria
                  : copy.signInPassword.showPasswordAria
              }
              className="absolute end-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              {showPassword ? (
                <Eye className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="auth-signup-confirm" className="sr-only">
            {copy.signUp.confirmPasswordLabel}
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="auth-signup-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.signUp.confirmPasswordPlaceholder}
              className={cn(
                'h-11 w-full rounded-[10px] border bg-[var(--surface-subtle)] ps-10 pe-10 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:bg-[var(--surface-card)] focus:outline-none',
                errorCode === 'password_mismatch'
                  ? 'border-red-500 ring-2 ring-red-500/15'
                  : 'border-[var(--border-hairline)] focus:border-[var(--ink-primary)]'
              )}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={
                showConfirm
                  ? copy.signInPassword.hidePasswordAria
                  : copy.signInPassword.showPasswordAria
              }
              className="absolute end-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              {showConfirm ? (
                <Eye className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        <div className="pt-1">
          <TermsCheckbox
            id="auth-signup-terms"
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
        </div>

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
          disabled={submitting}
          className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[var(--ink-primary)] px-5 text-[14px] font-semibold text-[var(--surface-canvas)] transition hover:opacity-90 active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50"
        >
          {copy.signUp.submitButton}
        </button>
      </form>

      <p className="mt-5 text-center text-[13px] text-[var(--ink-muted)]">
        {copy.signUp.hasAccount}{' '}
        <button
          type="button"
          onClick={onGoSignIn}
          className="font-medium text-[var(--ink-primary)] underline decoration-[var(--ink-primary)]/40 underline-offset-2 transition-colors hover:decoration-[var(--ink-primary)]"
        >
          {copy.signUp.signInLink}
        </button>
      </p>
    </div>
  );
}
