import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Dices,
  GitBranch,
  Terminal,
  X,
} from 'lucide-react';
import { AGENT_COLORS, DEFAULT_MODELS } from '../../../data/seedData';
import type { Agent } from '../../../types/workspace';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  CLI_AGENT_PRESETS,
  pickNextSuggestedAgentName,
  SUGGESTED_AGENT_NAMES,
} from '../agentsLogic';

interface CreateAgentModalProps {
  open: boolean;
  isAr: boolean;
  onClose: () => void;
  onCreate: (agent: Omit<Agent, 'id'>) => void;
}

type DeviceChoice = 'auto' | 'cloud' | 'cli';

/**
 * Create Agent modal matching reference 04-agents/01-add-agent:
 * prefilled suggested name with dice regenerate button, clickable avatar color cycler,
 * Auto / Cloud sandbox (Free for now) device cards, and optional local CLI agent picker.
 */
export function CreateAgentModal({
  open,
  isAr,
  onClose,
  onCreate,
}: CreateAgentModalProps) {
  const [name, setName] = useState<string>(SUGGESTED_AGENT_NAMES[0]);
  const [colorIdx, setColorIdx] = useState<number>(2); // Blue default matching reference
  const [device, setDevice] = useState<DeviceChoice>('auto');
  const [cliStep, setCliStep] = useState(false);
  const [selectedCli, setSelectedCli] = useState<Agent['cliEngine']>('claude-code');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(SUGGESTED_AGENT_NAMES[0]);
    setColorIdx(2);
    setDevice('auto');
    setCliStep(false);
    setSelectedCli('claude-code');
    setError('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeColor = AGENT_COLORS[colorIdx % AGENT_COLORS.length]?.value ?? '#2563EB';
  const ChevronEnd = isAr ? ChevronLeft : ChevronRight;
  const BackIcon = isAr ? ChevronRight : ChevronLeft;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError(isAr ? 'يرجى إدخال اسم الوكيل.' : 'Please enter an agent name.');
      return;
    }

    const cliPreset = CLI_AGENT_PRESETS.find((item) => item.id === selectedCli);
    const environment: Agent['environment'] =
      device === 'cli' ? 'local' : device === 'cloud' ? 'cloud' : 'auto';

    onCreate({
      name: cleanName,
      role:
        device === 'cli' && cliPreset
          ? cliPreset.name
          : isAr
            ? 'وكيل ذكي مخصص'
            : 'Custom AI agent',
      greetingHint: isAr ? 'ما الذي ترغب في العمل عليه؟' : 'What would you like to work on?',
      instructions: isAr
        ? 'ساعد المستخدم بوضوح ودقة وخطوات عملية منظمة.'
        : 'Help the user clearly, concisely, and with actionable steps.',
      color: activeColor,
      defaultModelId: DEFAULT_MODELS[0].id,
      environment,
      ...(device === 'cli' && selectedCli ? { cliEngine: selectedCli } : {}),
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 bg-black/15 backdrop-blur-[1px]"
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? 'إنشاء وكيل' : 'Create agent'}
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="popover-surface relative z-10 w-full max-w-[464px] overflow-hidden rounded-[20px] p-5"
          >
            {/* Header */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {cliStep && (
                  <button
                    type="button"
                    onClick={() => setCliStep(false)}
                    aria-label={isAr ? 'العودة لاختيار الجهاز' : 'Back to device options'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <BackIcon className="h-4 w-4" />
                  </button>
                )}
                <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
                  {cliStep
                    ? isAr
                      ? 'وكلاء الجهاز المحلي (CLI)'
                      : 'Local CLI agents'
                    : isAr
                      ? 'إنشاء وكيل'
                      : 'Create agent'}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!cliStep ? (
                <>
                  {/* Avatar + Name Input with Dice Regenerate */}
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => setColorIdx((idx) => (idx + 1) % AGENT_COLORS.length)}
                      title={isAr ? 'تغيير لون الوكيل' : 'Change agent color'}
                      aria-label={isAr ? 'تغيير لون الوكيل' : 'Change agent color'}
                      className="shrink-0 rounded-full transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40 focus-visible:ring-offset-2"
                    >
                      <AxozLogo color={activeColor} size="md" className="h-12 w-12" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor="create-agent-name"
                        className="mb-1.5 block text-[12px] font-medium text-[var(--ink-secondary)]"
                      >
                        {isAr ? 'الاسم' : 'Name'}
                      </label>
                      <div className="relative flex items-center">
                        <input
                          id="create-agent-name"
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={isAr ? 'أدخل اسم الوكيل' : 'Enter agent name'}
                          className="h-9 w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-card)] ps-3 pe-9 text-[13.5px] font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setName((prev) => pickNextSuggestedAgentName(prev));
                            setError('');
                          }}
                          title={isAr ? 'اقتراح اسم جديد' : 'Suggest another name'}
                          aria-label={isAr ? 'اقتراح اسم جديد' : 'Suggest another name'}
                          className="absolute end-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                        >
                          <Dices className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                      {error && <p className="mt-1 text-[11.5px] text-red-600">{error}</p>}
                    </div>
                  </div>

                  {/* Device Section */}
                  <div className="space-y-2">
                    <div className="text-[12px] font-medium text-[var(--ink-secondary)]">
                      {isAr ? 'الجهاز' : 'Device'}
                    </div>

                    {/* Auto Card */}
                    <button
                      type="button"
                      onClick={() => setDevice('auto')}
                      aria-pressed={device === 'auto'}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-[12px] border p-3.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                        device === 'auto'
                          ? 'border-[var(--ink-primary)] bg-[var(--surface-card)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                      )}
                    >
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-active)] text-[var(--ink-primary)]">
                        <GitBranch className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                          {isAr ? 'تلقائي' : 'Auto'}
                        </div>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--ink-muted)]">
                          {isAr
                            ? 'يستخدم جهازك المتصل، أو البيئة السحابية المؤقتة عند عدم توفره.'
                            : 'Uses your online device, or the cloud sandbox when none is.'}
                        </p>
                      </div>
                    </button>

                    {/* Cloud Sandbox Card */}
                    <button
                      type="button"
                      onClick={() => setDevice('cloud')}
                      aria-pressed={device === 'cloud'}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-[12px] border p-3.5 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                        device === 'cloud'
                          ? 'border-[var(--ink-primary)] bg-[var(--surface-card)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                      )}
                    >
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-active)] text-[var(--ink-primary)]">
                        <Box className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                            {isAr ? 'بيئة سحابية مؤقتة' : 'Cloud sandbox'}
                          </span>
                          <span className="rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            {isAr ? 'مجاني حالياً' : 'Free for now'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--ink-muted)]">
                          {isAr
                            ? 'بيئة مؤقتة تُحذف ملفاتها تلقائياً عند انتهاء الجلسة.'
                            : 'A temporary environment; its files are discarded when the session ends.'}
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-3 py-0.5 text-[11.5px] text-[var(--ink-muted)]">
                    <div className="h-px flex-1 bg-[var(--border-hairline)]" />
                    <span>{isAr ? 'أو' : 'or'}</span>
                    <div className="h-px flex-1 bg-[var(--border-hairline)]" />
                  </div>

                  {/* CLI Agents Row Card */}
                  <button
                    type="button"
                    onClick={() => {
                      setDevice('cli');
                      setCliStep(true);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-[12px] border p-3.5 text-start transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                      device === 'cli'
                        ? 'border-[var(--ink-primary)] bg-[var(--surface-subtle)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex shrink-0 items-center -space-x-1.5 rtl:space-x-reverse" aria-hidden="true">
                        {CLI_AGENT_PRESETS.slice(0, 3).map((preset) => (
                          <span
                            key={preset.id}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--surface-card)] text-[10px] font-bold text-white"
                            style={{ backgroundColor: preset.badgeBg }}
                          >
                            {preset.short}
                          </span>
                        ))}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                          {isAr
                            ? 'استخدام Claude Code وCodex والمزيد'
                            : 'Use Claude Code, Codex, and more'}
                        </div>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--ink-muted)]">
                          {isAr
                            ? 'يعمل بوكيل مثبّت مسبقاً على جهازك الشخصي.'
                            : 'Runs with an agent already installed on your own device.'}
                        </p>
                      </div>
                    </div>
                    <ChevronEnd className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                  </button>
                </>
              ) : (
                <div className="space-y-2">
                  <p className="text-[12.5px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'اختر الوكيل المحلي الذي تريد ربطه:'
                      : 'Choose the local agent runtime to connect:'}
                  </p>
                  {CLI_AGENT_PRESETS.map((preset) => {
                    const isSelected = selectedCli === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setSelectedCli(preset.id);
                          setDevice('cli');
                        }}
                        aria-pressed={isSelected}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-[12px] border p-3 text-start transition-colors',
                          isSelected
                            ? 'border-[var(--ink-primary)] bg-[var(--surface-subtle)]'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                        )}
                      >
                        <span
                          className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold text-white"
                          style={{ backgroundColor: preset.badgeBg }}
                        >
                          <Terminal className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                            {preset.name}
                          </div>
                          <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                            {isAr ? preset.descriptionAr : preset.descriptionEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-canvas)] transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {isAr ? 'إنشاء' : 'Create'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
