import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import {
  normalizeIdentifier,
  validateEmailStrict,
  validatePassword,
} from '../authLogic';
import type { AuthCopy } from '../i18n';
import type { AuthErrorCode } from '../types';

interface ForgotPasswordStepProps {
  copy: AuthCopy;
  initialEmail: string;
  onResetPassword: (payload: {
    email: string;
    newPassword: string;
  }) => Promise<AuthErrorCode | null>;
  onBackToSignIn: () => void;
}

export function ForgotPasswordStep({
  copy,
  initialEmail,
  onResetPassword,
  onBackToSignIn,
}: ForgotPasswordStepProps) {
  const [email, setEmail] = useState(initialEmail);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null);
  const [succeeded, setSucceeded] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const emailErr = validateEmailStrict(email);
    if (emailErr) {
      setErrorCode(emailErr);
      return;
    }
    const passErr = validatePassword(newPassword, true);
    if (passErr) {
      setErrorCode(passErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorCode('password_mismatch');
      return;
    }

    setErrorCode(null);
    const err = await onResetPassword({
      email: normalizeIdentifier(email),
      newPassword,
    });
    if (err) {
      setErrorCode(err);
      return;
    }
    setSucceeded(true);
  };

  return (
    <div className="w-full max-w-[420px]">
      <h1 className="font-display text-[26px] font-bold leading-[1.25] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[28px]">
        {copy.forgotPassword.title}
      </h1>
      <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
        {copy.forgotPassword.subtitle}
      </p>

      {succeeded ? (
        <div className="mt-6 space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-[13px] text-emerald-700 dark:text-emerald-400"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{copy.forgotPassword.successMessage}</span>
          </div>
          <button
            type="button"
            onClick={onBackToSignIn}
            className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[var(--ink-primary)] px-5 text-[14px] font-semibold text-[var(--surface-canvas)] transition hover:opacity-90"
          >
            {copy.forgotPassword.backToSignIn}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-3.5">
          <div className="relative">
            <Mail
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.forgotPassword.emailPlaceholder}
              className="h-11 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-card)] ps-10 pe-3.5 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>

          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.forgotPassword.newPasswordPlaceholder}
              className="h-11 w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] ps-10 pe-10 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:bg-[var(--surface-card)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? copy.signInPassword.hidePasswordAria
                  : copy.signInPassword.showPasswordAria
              }
              className="absolute end-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              {showPassword ? (
                <Eye className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>

          <div className="relative">
            <Lock
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.forgotPassword.confirmPasswordPlaceholder}
              className="h-11 w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] ps-10 pe-3.5 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:bg-[var(--surface-card)] focus:outline-none"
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
            className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-[var(--ink-primary)] px-5 text-[14px] font-semibold text-[var(--surface-canvas)] transition hover:opacity-90"
          >
            {copy.forgotPassword.submitButton}
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={onBackToSignIn}
              className="text-[13px] text-[var(--ink-muted)] underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--ink-primary)]"
            >
              {copy.forgotPassword.backToSignIn}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
