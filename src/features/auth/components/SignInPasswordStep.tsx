import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { validatePassword } from '../authLogic';
import type { AuthCopy } from '../i18n';
import type { AuthErrorCode } from '../types';

interface SignInPasswordStepProps {
  copy: AuthCopy;
  email: string;
  onSubmitPassword: (password: string) => Promise<AuthErrorCode | null>;
  onForgotPassword: () => void;
  onBackToEmail: () => void;
}

export function SignInPasswordStep({
  copy,
  email,
  onSubmitPassword,
  onForgotPassword,
  onBackToEmail,
}: SignInPasswordStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const passErr = validatePassword(password, false);
    if (passErr) {
      setErrorCode(passErr);
      inputRef.current?.focus();
      return;
    }
    setSubmitting(true);
    setErrorCode(null);
    const resultErr = await onSubmitPassword(password);
    setSubmitting(false);
    if (resultErr) {
      setErrorCode(resultErr);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="w-full max-w-[420px]">
      <h1 className="font-display text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[30px]">
        {copy.signInPassword.title}
      </h1>

      <p dir="ltr" className="mt-2.5 truncate text-start text-[15px] font-medium text-[var(--ink-muted)]">
        {email}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="auth-signin-password" className="sr-only">
            {copy.signInPassword.passwordLabel}
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="auth-signin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.signInPassword.passwordPlaceholder}
              className={cn(
                'h-11 w-full rounded-[10px] border bg-[var(--surface-card)] ps-10 pe-10 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:outline-none',
                errorCode
                  ? 'border-red-500 ring-2 ring-red-500/15'
                  : 'border-[var(--border-strong)] focus:border-[var(--ink-primary)]'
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
          {copy.signInPassword.signInButton}
        </button>
      </form>

      <div className="mt-5 flex flex-col items-center gap-3 text-[13px] text-[var(--ink-muted)]">
        <button
          type="button"
          onClick={onForgotPassword}
          className="underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
        >
          {copy.signInPassword.forgotPassword}
        </button>

        <button
          type="button"
          onClick={onBackToEmail}
          className="mt-3 underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
        >
          {copy.signInPassword.backToEmail}
        </button>
      </div>
    </div>
  );
}
