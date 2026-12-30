/**
 * @file src/features/memory/components/RequestMemoryAnalysisModal.tsx
 * @description Modal dialog to analyze unprocessed conversations within an optional date range.
 */

import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { validateAnalysisRange } from '../memoryLogic';
import type { MemoryAnalysisRange } from '../types';
import { cn } from '../../../utils/cn';

interface RequestMemoryAnalysisModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (range: MemoryAnalysisRange) => void;
}

export function RequestMemoryAnalysisModal({
  open,
  onClose,
  onSubmit,
}: RequestMemoryAnalysisModalProps) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setStartDate('');
      setEndDate('');
    }
  }, [open]);

  if (!open) return null;

  const range: MemoryAnalysisRange = { startDate, endDate };
  const validation = validateAnalysisRange(range);
  const formattedRange = `${startDate || '…'} → ${endDate || '…'}`;

  function handleConfirm() {
    if (!validation.valid) return;
    onSubmit(range);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-analysis-dialog-title"
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[492px] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.12)]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="memory-analysis-dialog-title"
            className="text-[15.5px] font-semibold tracking-[-0.01em] text-[var(--ink-primary)]"
          >
            {t('memoryModule.dialog.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('memoryModule.close')}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.85} />
          </button>
        </div>

        <p className="mt-2.5 text-[13.5px] leading-[1.55] text-[var(--ink-secondary)]">
          {t('memoryModule.dialog.description')}
        </p>

        {/* Optional date range bar */}
        <div className="mt-4">
          <div
            className={cn(
              'flex h-10 items-center gap-3 rounded-lg border bg-[var(--surface-card)] px-3 transition',
              validation.valid
                ? 'border-[var(--border-hairline)] focus-within:border-[var(--border-strong)]'
                : 'border-red-500/70'
            )}
          >
            <input
              type="date"
              dir="ltr"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label={t('memoryModule.dialog.startDate')}
              placeholder={t('memoryModule.dialog.startDate')}
              className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            <ArrowRight
              className={cn('h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]', isRtl && 'rotate-180')}
              strokeWidth={1.8}
            />
            <input
              type="date"
              dir="ltr"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label={t('memoryModule.dialog.endDate')}
              placeholder={t('memoryModule.dialog.endDate')}
              className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            {!validation.valid ? (
              <p className="text-[12px] text-red-600">{t('memoryModule.dialog.invalidRange')}</p>
            ) : validation.hasRange ? (
              <p className="text-[12px] text-[var(--ink-secondary)]">
                {t('memoryModule.dialog.selectedRangeHint', { range: formattedRange })}
              </p>
            ) : (
              <p className="text-[12px] text-[var(--ink-muted)]">
                {t('memoryModule.dialog.noRangeHint')}
              </p>
            )}
            {validation.hasRange && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="shrink-0 text-[12px] font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
              >
                {t('memoryModule.dialog.clearRange')}
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            {t('memoryModule.cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!validation.valid}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {t('memoryModule.dialog.submit')}
          </button>
        </div>
      </div>
    </div>
  );
}
