import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Minus, Plus, RotateCcw } from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import {
  MAX_RECENT_THREADS_LIMIT,
  MIN_RECENT_THREADS_LIMIT,
  type HomePreset,
} from '../utils/homeLayout';
import { cn } from '../utils/cn';

const PRESET_OPTIONS: Array<{ id: HomePreset; en: string; ar: string }> = [
  { id: 'minimal', en: 'Minimal', ar: 'مبسّط' },
  { id: 'balanced', en: 'Balanced', ar: 'متوازن' },
  { id: 'full', en: 'Full', ar: 'كامل' },
];

function SwitchRow({
  label,
  description,
  checked,
  onChange,
  isAr,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  isAr: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">{label}</div>
        {description && (
          <div className="mt-0.5 text-[12px] text-[var(--ink-muted)]">{description}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
          checked
            ? 'bg-[#18181B] dark:bg-zinc-200'
            : 'bg-[#E5E3DE] dark:bg-zinc-700'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-transform duration-150',
            checked
              ? isAr
                ? '-translate-x-[20px]'
                : 'translate-x-[20px]'
              : isAr
                ? '-translate-x-[2px]'
                : 'translate-x-[2px]'
          )}
        />
      </button>
    </div>
  );
}

/**
 * Centered Customize Home panel (03-home/05-customize-home/1-panel.png):
 * Preset switcher, Portrait decoration toggle, Agent & Sidebar widget toggles,
 * Recent threads list size stepper, and Reset to defaults action.
 */
export function CustomizeHomeModal() {
  const {
    isCustomizeHomeOpen,
    homeLayout,
    preferredLanguage,
    setModal,
    updateHomeLayout,
    applyHomePreset,
    resetHomeLayout,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  useEffect(() => {
    if (!isCustomizeHomeOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setModal('customizeHome', false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isCustomizeHomeOpen, setModal]);

  return (
    <AnimatePresence>
      {isCustomizeHomeOpen && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Soft subtle backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setModal('customizeHome', false)}
            className="absolute inset-0 bg-black/[0.08] backdrop-blur-[1px]"
            aria-hidden="true"
          />

          {/* Centered Panel */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? 'تخصيص الرئيسية' : 'Customize home'}
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="popover-surface relative z-10 flex w-[432px] max-w-full flex-col overflow-hidden rounded-[20px] bg-[var(--surface-card)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                {isAr ? 'تخصيص الرئيسية' : 'Customize home'}
              </h2>
              <button
                type="button"
                onClick={() => setModal('customizeHome', false)}
                aria-label={isAr ? 'إغلاق لوحة تخصيص الرئيسية' : 'Close customize home panel'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.85} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="max-h-[calc(100vh-180px)] overflow-y-auto px-5 pb-4 space-y-4">
              {/* Preset Segmented Row */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {isAr ? 'النمط' : 'Preset'}
                </span>
                <div
                  role="group"
                  aria-label={isAr ? 'نمط الصفحة الرئيسية' : 'Home layout preset'}
                  className="inline-flex items-center rounded-[10px] bg-[var(--surface-subtle)] p-0.5 ring-1 ring-[var(--border-hairline)]"
                >
                  {PRESET_OPTIONS.map((opt) => {
                    const active = homeLayout.preset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => applyHomePreset(opt.id)}
                        className={cn(
                          'rounded-[8px] px-3 py-1 text-[12.5px] font-medium transition-all',
                          active
                            ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        {isAr ? opt.ar : opt.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Portrait Decoration Toggle */}
              <SwitchRow
                label={isAr ? 'زخرفة الصورة الرمزية' : 'Portrait decoration'}
                description={
                  isAr
                    ? 'إظهار شعار الوكيل وفقاعة الترحيب أعلى الصفحة الرئيسية.'
                    : 'Show your agent portrait beside the top of Home.'
                }
                checked={homeLayout.portraitDecoration}
                onChange={(checked) => updateHomeLayout({ portraitDecoration: checked })}
                isAr={isAr}
              />

              {/* Agent Section */}
              <div className="space-y-0.5">
                <div className="mb-1 text-[12px] font-medium text-[var(--ink-muted)]">
                  {isAr ? 'الوكيل' : 'Agent'}
                </div>
                <SwitchRow
                  label={isAr ? 'غير المقروء' : 'Unread'}
                  checked={homeLayout.showUnread}
                  onChange={(checked) => updateHomeLayout({ showUnread: checked })}
                  isAr={isAr}
                />
                <SwitchRow
                  label={isAr ? 'تحتاج إليك' : 'Needs you'}
                  checked={homeLayout.showNeedsYou}
                  onChange={(checked) => updateHomeLayout({ showNeedsYou: checked })}
                  isAr={isAr}
                />
                <SwitchRow
                  label={isAr ? 'قيد التشغيل' : 'Running'}
                  checked={homeLayout.showRunning}
                  onChange={(checked) => updateHomeLayout({ showRunning: checked })}
                  isAr={isAr}
                />
                <SwitchRow
                  label={isAr ? 'المواضيع الأخيرة' : 'Recent threads'}
                  checked={homeLayout.showRecentThreads}
                  onChange={(checked) => updateHomeLayout({ showRecentThreads: checked })}
                  isAr={isAr}
                />
              </div>

              {/* Sidebar / Widgets Section */}
              <div className="space-y-0.5">
                <div className="mb-1 text-[12px] font-medium text-[var(--ink-muted)]">
                  {isAr ? 'الشريط الجانبي' : 'Sidebar'}
                </div>
                <SwitchRow
                  label={isAr ? 'الأهداف' : 'Goals'}
                  checked={homeLayout.showGoals}
                  onChange={(checked) => updateHomeLayout({ showGoals: checked })}
                  isAr={isAr}
                />
                <SwitchRow
                  label={isAr ? 'الأخبار والتحديثات' : 'News'}
                  checked={homeLayout.showNews}
                  onChange={(checked) => updateHomeLayout({ showNews: checked })}
                  isAr={isAr}
                />
                <SwitchRow
                  label={isAr ? 'الاقتراحات' : 'Suggestions'}
                  checked={homeLayout.showSuggestions}
                  onChange={(checked) => updateHomeLayout({ showSuggestions: checked })}
                  isAr={isAr}
                />
              </div>

              {/* List size Section */}
              <div className="space-y-1">
                <div className="mb-1 text-[12px] font-medium text-[var(--ink-muted)]">
                  {isAr ? 'حجم القائمة' : 'List size'}
                </div>
                <div className="flex items-center justify-between gap-4 py-1">
                  <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'المواضيع الأخيرة' : 'Recent threads'}
                  </span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={homeLayout.recentThreadsLimit <= MIN_RECENT_THREADS_LIMIT}
                      onClick={() =>
                        updateHomeLayout({
                          recentThreadsLimit: homeLayout.recentThreadsLimit - 1,
                        })
                      }
                      aria-label={isAr ? 'تقليل عدد المواضيع' : 'Decrease recent threads limit'}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span
                      data-testid="recent-threads-limit"
                      className="min-w-[20px] text-center font-mono text-[13.5px] font-medium text-[var(--ink-primary)]"
                    >
                      {homeLayout.recentThreadsLimit}
                    </span>
                    <button
                      type="button"
                      disabled={homeLayout.recentThreadsLimit >= MAX_RECENT_THREADS_LIMIT}
                      onClick={() =>
                        updateHomeLayout({
                          recentThreadsLimit: homeLayout.recentThreadsLimit + 1,
                        })
                      }
                      aria-label={isAr ? 'زيادة عدد المواضيع' : 'Increase recent threads limit'}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Reset Row */}
            <div className="border-t border-[var(--border-hairline)] px-5 py-3">
              <button
                type="button"
                onClick={resetHomeLayout}
                className="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.85} />
                <span>{isAr ? 'استعادة الافتراضي' : 'Reset to defaults'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
