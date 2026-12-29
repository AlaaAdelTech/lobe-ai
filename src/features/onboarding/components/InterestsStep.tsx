import {
  Briefcase,
  Camera,
  Code2,
  Compass,
  GraduationCap,
  Handshake,
  Heart,
  Home,
  LineChart,
  Palette,
  PenTool,
  Percent,
  Scale,
  Settings,
  Smile,
  Target,
  TrendingUp,
  Undo2,
  Users,
} from 'lucide-react';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import { INTEREST_OPTIONS } from '../data';
import type { OnboardingCopy } from '../i18n';
import type { EffectiveLocale, InterestId, InterestOption } from '../types';

const INTEREST_ICONS: Record<InterestOption['icon'], typeof PenTool> = {
  pen: PenTool,
  code: Code2,
  palette: Palette,
  graduation: GraduationCap,
  trending: TrendingUp,
  percent: Percent,
  target: Target,
  handshake: Handshake,
  settings: Settings,
  users: Users,
  scale: Scale,
  camera: Camera,
  chart: LineChart,
  smile: Smile,
  heart: Heart,
  compass: Compass,
  home: Home,
  briefcase: Briefcase,
};

interface InterestsStepProps {
  copy: OnboardingCopy;
  locale: EffectiveLocale;
  selectedInterests: InterestId[];
  onToggleInterest: (id: InterestId) => void;
  onNext: () => void;
  onBack: () => void;
}

export function InterestsStep({
  copy,
  locale,
  selectedInterests,
  onToggleInterest,
  onNext,
  onBack,
}: InterestsStepProps) {
  return (
    <div className="mx-auto w-full max-w-[600px] py-8">
      <AxozLogo size="md" animated className="mb-6 h-14 w-14" />

      <h1 className="text-balance font-display text-[26px] font-bold leading-[1.3] tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[30px]">
        {copy.interests.title}
      </h1>
      <p className="mt-2 text-[14px] text-[var(--ink-secondary)]">
        {copy.interests.subtitle}
      </p>

      {/* Outlined selectable interest chips matching the calm rounded-rectangle rhythm */}
      <div className="mt-7 flex flex-wrap gap-2.5">
        {INTEREST_OPTIONS.map((option) => {
          const Icon = INTEREST_ICONS[option.icon];
          const selected = selectedInterests.includes(option.id);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggleInterest(option.id)}
              className={cn(
                'inline-flex h-11 items-center gap-2.5 rounded-[10px] border px-4 text-[13.5px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40 active:scale-[0.98]',
                selected
                  ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--ink-primary)] shadow-[inset_0_0_0_0.5px_var(--border-strong)]'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0 transition-colors',
                  selected ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                )}
                strokeWidth={1.75}
              />
              <span className="whitespace-nowrap">{copy.interests.items[option.id]}</span>
            </button>
          );
        })}
      </div>

      {/* Footer navigation */}
      <div className="mt-9 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Undo2
            className={cn('h-3.5 w-3.5', locale === 'ar' && 'scale-x-[-1]')}
            strokeWidth={1.85}
          />
          <span>{copy.common.back}</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[var(--ink-primary)] px-6 text-[13.5px] font-semibold text-[var(--surface-canvas)] transition hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/50"
        >
          {copy.common.next}
        </button>
      </div>
    </div>
  );
}
