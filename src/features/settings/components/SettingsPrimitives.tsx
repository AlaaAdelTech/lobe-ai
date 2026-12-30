/**
 * @file src/features/settings/components/SettingsPrimitives.tsx
 * @description Shared RTL-safe UI primitives for Zinok Settings (toggle switch, card shell, rows, modal).
 */

import type { ReactNode } from 'react';
import { Cloud, X } from 'lucide-react';
import { cn } from '../../../utils/cn';

/**
 * RTL-safe pill toggle switch using flex alignment (`justify-end`/`justify-start`)
 * rather than `translate-x-*` so it renders accurately under both LTR and RTL.
 */
export function SettingsToggle({
  checked,
  onChange,
  ariaLabel,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40 disabled:cursor-not-allowed disabled:opacity-45',
        checked
          ? 'justify-end bg-[var(--ink-primary)]'
          : 'justify-start bg-[var(--border-strong)]/70 dark:bg-white/15'
      )}
    >
      <span className="h-[18px] w-[18px] rounded-full bg-[var(--surface-card)] shadow-sm transition-all" />
    </button>
  );
}

export function SettingsCard({
  title,
  description,
  syncedLabel,
  headerAction,
  children,
  className,
}: {
  title: string;
  description?: string;
  syncedLabel?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-[var(--border-hairline)]/80 bg-[var(--surface-subtle)]/70 p-3 sm:p-4',
        className
      )}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 px-1">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[var(--ink-muted)]">
              {description}
            </p>
          )}
        </div>
        {headerAction ? (
          headerAction
        ) : syncedLabel ? (
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
            <Cloud className="h-3.5 w-3.5" strokeWidth={1.65} />
            <span>{syncedLabel}</span>
          </span>
        ) : null}
      </div>
      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] divide-y divide-[var(--border-hairline)]">
        {children}
      </div>
    </section>
  );
}

export function SettingsRow({
  label,
  description,
  children,
  className,
  alignStart = false,
}: {
  label: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  alignStart?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:justify-between sm:gap-6',
        alignStart ? 'sm:items-start' : 'sm:items-center',
        className
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">{label}</div>
        {description && (
          <div className="mt-0.5 text-[12px] leading-[1.45] text-[var(--ink-muted)]">
            {description}
          </div>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsDialog({
  open,
  title,
  onClose,
  isRtl,
  maxWidth = 'max-w-[440px]',
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  isRtl: boolean;
  maxWidth?: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1.5px]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-xl',
          maxWidth
        )}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-[15.5px] font-semibold text-[var(--ink-primary)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
