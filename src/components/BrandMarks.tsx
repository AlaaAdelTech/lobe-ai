import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ModelOption } from '../types/workspace';
import { cn } from '../utils/cn';

const IDLE_OFFSETS = [
  { x: 0, y: 0 },
  { x: 1.9, y: -0.6 },
  { x: -1.8, y: -0.4 },
  { x: 1.3, y: 0.9 },
  { x: -1.1, y: 0.8 },
];

/**
 * Calm, non-distracting eye controller:
 * - Occasional natural blink every ~4.5–6.5s
 * - Rare subtle idle glance when pointer is still
 * - Soft, clamped pointer look that eases back to center after ~1.4s of stillness
 */
function useSubtleMascotEyes(
  ref: React.RefObject<HTMLElement | null>,
  enabled: boolean
) {
  const prefersReducedMotion = useReducedMotion();
  const active = enabled && !prefersReducedMotion;
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (!active) {
      setEyeOffset({ x: 0, y: 0 });
      setIsBlinking(false);
      return;
    }

    let blinkTimer: number | undefined;
    let blinkEndTimer: number | undefined;
    let glanceTimer: number | undefined;
    let glanceResetTimer: number | undefined;
    let pointerResetTimer: number | undefined;
    let rafId: number | undefined;
    let lastPointerMoveAt = 0;

    const scheduleBlink = () => {
      const delay = 4200 + Math.random() * 2600;
      blinkTimer = window.setTimeout(() => {
        setIsBlinking(true);
        blinkEndTimer = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };

    const scheduleGlance = () => {
      const delay = 6800 + Math.random() * 3600;
      glanceTimer = window.setTimeout(() => {
        // Skip idle glance if the user recently moved the mouse
        if (Date.now() - lastPointerMoveAt > 2500) {
          const next =
            IDLE_OFFSETS[1 + Math.floor(Math.random() * (IDLE_OFFSETS.length - 1))];
          setEyeOffset(next);
          glanceResetTimer = window.setTimeout(() => {
            if (Date.now() - lastPointerMoveAt > 2500) {
              setEyeOffset({ x: 0, y: 0 });
            }
          }, 1150);
        }
        scheduleGlance();
      }, delay);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const el = ref.current;
      if (!el) return;

      lastPointerMoveAt = Date.now();
      if (pointerResetTimer) window.clearTimeout(pointerResetTimer);
      if (glanceResetTimer) window.clearTimeout(glanceResetTimer);

      if (rafId) window.cancelAnimationFrame(rafId);
      const clientX = event.clientX;
      const clientY = event.clientY;
      rafId = window.requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) {
          setEyeOffset({ x: 0, y: 0 });
          return;
        }
        const strength = Math.tanh(dist / 260) * 2.5;
        setEyeOffset({
          x: Number(((dx / dist) * strength).toFixed(2)),
          y: Number(((dy / dist) * (strength * 0.8)).toFixed(2)),
        });
      });

      // Return eyes smoothly to resting center after mouse stops moving
      pointerResetTimer = window.setTimeout(() => {
        setEyeOffset({ x: 0, y: 0 });
      }, 1400);
    };

    const handlePointerLeave = () => {
      if (pointerResetTimer) window.clearTimeout(pointerResetTimer);
      setEyeOffset({ x: 0, y: 0 });
    };

    scheduleBlink();
    scheduleGlance();
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      if (blinkTimer) window.clearTimeout(blinkTimer);
      if (blinkEndTimer) window.clearTimeout(blinkEndTimer);
      if (glanceTimer) window.clearTimeout(glanceTimer);
      if (glanceResetTimer) window.clearTimeout(glanceResetTimer);
      if (pointerResetTimer) window.clearTimeout(pointerResetTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [active, ref]);

  return { eyeOffset, isBlinking };
}

/**
 * Colorful pixel-mosaic brand mark matching the top-right sidebar badge
 * in the reference interface.
 */
export function PixelMosaicLogo({ className }: { className?: string }) {
  const palette = [
    '#FF6700', '#FBBF24', '#1E3A8A', '#F97316', '#7C3AED',
    '#F59E0B', '#FFFFFF', '#2563EB', '#EC4899', '#FF6700',
    '#4338CA', '#FDE047', '#111827', '#F97316', '#38BDF8',
    '#E11D48', '#10B981', '#FBBF24', '#1E293B', '#A855F7',
    '#F97316', '#3B82F6', '#F43F5E', '#FDE047', '#0F172A',
  ];

  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('h-6 w-6 rounded-[6px] shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.08)]', className)}
      aria-hidden="true"
    >
      <rect width="24" height="24" rx="5" fill="#18181B" />
      {palette.map((color, idx) => {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        return (
          <rect
            key={idx}
            x={2 + col * 4}
            y={2 + row * 4}
            width="3.6"
            height="3.6"
            rx="0.6"
            fill={color}
          />
        );
      })}
    </svg>
  );
}

/**
 * Clean rounded orange Zinok mascot with tilted white pill eyes
 * and subtle, non-distracting idle blink + gentle pointer tracking on larger sizes.
 */
export function AxozLogo({
  color = '#FF6700',
  size = 'sm',
  animated = false,
  eyeTracking,
  className,
}: {
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'hero';
  animated?: boolean;
  eyeTracking?: boolean;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const shouldAnimateEyes = eyeTracking ?? (size === 'hero' || size === 'md');
  const { eyeOffset, isBlinking } = useSubtleMascotEyes(hostRef, shouldAnimateEyes);

  const dimensions = {
    xs: 'h-5 w-5',
    sm: 'h-6 w-6',
    md: 'h-10 w-10',
    hero: 'h-[92px] w-[92px] sm:h-[104px] sm:w-[104px]',
  }[size];

  const svgContent = (
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={`axoz-mascot-grad-${color.replace('#', '')}`} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="55%" stopColor={color} stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.12" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill={color} />
      <circle cx="50" cy="50" r="47" fill={`url(#axoz-mascot-grad-${color.replace('#', '')})`} />
      <motion.g
        initial={false}
        animate={{ x: eyeOffset.x, y: eyeOffset.y }}
        transition={{ type: 'spring', stiffness: 120, damping: 22, mass: 0.7 }}
      >
        <g transform="rotate(-18 52 38)">
          <motion.rect
            x="34"
            width="12.5"
            rx="6.25"
            fill="#FFFFFF"
            initial={false}
            animate={{
              y: isBlinking ? 34.8 : 23,
              height: isBlinking ? 2.6 : 26,
            }}
            transition={{ duration: isBlinking ? 0.08 : 0.14, ease: 'easeOut' }}
          />
          <motion.rect
            x="55"
            width="12.5"
            rx="6.25"
            fill="#FFFFFF"
            initial={false}
            animate={{
              y: isBlinking ? 33.4 : 22,
              height: isBlinking ? 2.6 : 25,
            }}
            transition={{ duration: isBlinking ? 0.08 : 0.14, ease: 'easeOut' }}
          />
        </g>
      </motion.g>
    </svg>
  );

  if (animated) {
    return (
      <motion.div
        ref={hostRef}
        className={cn('relative inline-flex shrink-0 select-none items-center justify-center', dimensions, className)}
        initial={{ y: 12, opacity: 0, rotate: -6 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] as const }}
        whileHover={{ y: -4, rotate: 2, transition: { duration: 0.2 } }}
      >
        {svgContent}
      </motion.div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={cn('relative inline-flex shrink-0 select-none items-center justify-center', dimensions, className)}
    >
      {svgContent}
    </div>
  );
}

/** Alias matching the Zinok brand name while preserving existing imports. */
export const ZinokLogo = AxozLogo;

/**
 * Public/marketing-only wordmark placing a flat circular Zinok mascot
 * in place of the lowercase "o" inside "Zinok".
 * Keeps plain "Zinok" accessible label for screen readers and SEO.
 */
export function ZinokWordmark({
  color = '#FF6700',
  className,
}: {
  color?: string;
  className?: string;
}) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const { eyeOffset, isBlinking } = useSubtleMascotEyes(hostRef, true);

  return (
    <span
      ref={hostRef}
      dir="ltr"
      aria-label="Zinok"
      className={cn(
        'inline-flex items-baseline font-display text-[20px] font-bold leading-none tracking-[-0.03em] text-[var(--ink-primary)] select-none',
        className
      )}
    >
      <span aria-hidden="true">Zin</span>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="mx-[0.04em] h-[0.68em] w-[0.68em] shrink-0 translate-y-[0.03em] self-center"
      >
        <circle cx="50" cy="50" r="49" fill={color} />
        <motion.g
          initial={false}
          animate={{ x: eyeOffset.x, y: eyeOffset.y }}
          transition={{ type: 'spring', stiffness: 120, damping: 22, mass: 0.7 }}
        >
          <g transform="rotate(-18 52 44)">
            <motion.rect
              x="33"
              width="13.5"
              rx="6.75"
              fill="#FFFFFF"
              initial={false}
              animate={{
                y: isBlinking ? 41.5 : 29,
                height: isBlinking ? 3 : 28,
              }}
              transition={{ duration: isBlinking ? 0.08 : 0.14, ease: 'easeOut' }}
            />
            <motion.rect
              x="55"
              width="13.5"
              rx="6.75"
              fill="#FFFFFF"
              initial={false}
              animate={{
                y: isBlinking ? 40 : 28,
                height: isBlinking ? 3 : 27,
              }}
              transition={{ duration: isBlinking ? 0.08 : 0.14, ease: 'easeOut' }}
            />
          </g>
        </motion.g>
      </svg>
      <span aria-hidden="true">k</span>
    </span>
  );
}

/**
 * Monochrome geometric glyphs matching the "جديد" model strip
 * and the model selector menu.
 */
export function ModelGlyph({
  glyph,
  className,
}: {
  glyph: ModelOption['glyph'];
  className?: string;
}) {
  const base = cn('h-4 w-4 shrink-0 inline-flex items-center justify-center', className);

  switch (glyph) {
    case 'glm':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="9" fill="#2A2927" />
          <path
            d="M6.2 6.8h7.4L7.2 13.2h6.8"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );
    case 'kimi':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="8.6" fill="#B6B4AE" />
          <path
            d="M3.2 7.2c4.4-1.5 9.2-1.5 13.6 0M2.2 10.2c5.2-1.2 10.4-1.2 15.6 0M3.5 13.2c4.2-1 8.8-1 13 0"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="10" cy="10" r="8.6" fill="none" stroke="#8C8A84" strokeWidth="0.8" />
        </svg>
      );
    case 'gpt-image':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="9" fill="#1F1E1C" />
          <path
            d="M10 4.8l4.5 2.6v5.2L10 15.2l-4.5-2.6V7.4L10 4.8z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="10" cy="10" r="2.1" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );
    case 'seedance':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="9" fill="#171717" />
          <path
            d="M10 4.2l1.4 4.2 4.4 1.6-4.4 1.6L10 15.8l-1.4-4.2L4.2 10l4.4-1.6L10 4.2z"
            fill="#38BDF8"
          />
          <circle cx="10" cy="10" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'deepseek':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="8.5" fill="#EEF2FF" />
          <path
            d="M6.3 11.2c1-2.8 4.4-4.3 7.2-2.9-1.1 3.1-4.3 4.6-7.2 2.9z"
            fill="#3B82F6"
          />
          <circle cx="11.5" cy="9.4" r="0.9" fill="#FFFFFF" />
        </svg>
      );
    case 'gemini':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <path
            d="M10 2c.6 4.4 3.6 7.4 8 8-4.4.6-7.4 3.6-8 8-.6-4.4-3.6-7.4-8-8 4.4-.6 7.4-3.6 8-8z"
            fill="#2563EB"
          />
        </svg>
      );
    case 'claude':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="8.5" fill="#FFF1E6" />
          <path
            d="M10 4.5v11M4.5 10h11M6.2 6.2l7.6 7.6M13.8 6.2l-7.6 7.6"
            stroke="#D97706"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'grok':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="8.8" fill="#18181B" />
          <path
            d="M6.4 13.6L13.6 6.4M7.2 6.8a4.5 4.5 0 0 1 6 6.4M12.8 13.2a4.5 4.5 0 0 1-6-6.4"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );
    case 'qwen':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="8.8" fill="#2563EB" />
          <path
            d="M10 5.4l4 2.3v4.6l-4 2.3-4-2.3V7.7l4-2.3z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <circle cx="10" cy="10" r="1.5" fill="#FFFFFF" />
        </svg>
      );
    case 'mimo':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="8.8" fill="#18181B" />
          <text
            x="10"
            y="12.6"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="6.4"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
            letterSpacing="-0.3"
          >
            Mi
          </text>
        </svg>
      );
    case 'banana':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <circle cx="10" cy="10" r="8.8" fill="#FEF3C7" />
          <path
            d="M6.4 13.2c3.5.7 6.8-1.4 7.8-5.4-.4-.7-1.1-.8-1.5-.3-1 3-3.1 4.4-5.7 4.4-.7 0-1 .8-.6 1.3z"
            fill="#F59E0B"
            stroke="#B45309"
            strokeWidth="0.6"
          />
        </svg>
      );
  }
}

export type ProviderFilterId = 'all' | 'Anthropic' | 'Google' | 'OpenAI' | 'DeepSeek';

/**
 * Compact provider marks used in the narrow vertical rail of the model picker.
 */
export function ProviderRailGlyph({
  provider,
  className,
}: {
  provider: ProviderFilterId;
  className?: string;
}) {
  const base = cn('h-[18px] w-[18px] shrink-0 inline-flex items-center justify-center', className);

  switch (provider) {
    case 'all':
      return <PixelMosaicLogo className={cn('h-[20px] w-[20px] rounded-[5px]', className)} />;
    case 'Anthropic':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <path
            d="M11.6 4.2h2.2l3.4 11.6h-2.1l-.7-2.6h-3.6l-.7 2.6H8l3.6-11.6zm1 3.3l-1.2 4h2.4l-1.2-4zM3.2 4.2h2.1l3.1 11.6H6.2l-.7-2.6H2.8l2-2.1h.3l-.9-3.6L3.2 4.2z"
            fill="#18181B"
            className="dark:fill-zinc-100"
          />
        </svg>
      );
    case 'Google':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <path
            d="M17.2 10.2c0-.6-.1-1.1-.2-1.6H10v3.1h4c-.2 1-.7 1.8-1.5 2.4v2h2.5c1.4-1.3 2.2-3.3 2.2-5.9z"
            fill="#4285F4"
          />
          <path
            d="M10 17.6c2 0 3.7-.7 5-1.8l-2.5-2c-.7.5-1.5.8-2.5.8-1.9 0-3.5-1.3-4.1-3.1H3.3v2c1.3 2.5 3.8 4.1 6.7 4.1z"
            fill="#34A853"
          />
          <path
            d="M5.9 11.5c-.1-.4-.2-.9-.2-1.5s.1-1.1.2-1.5v-2H3.3c-.6 1.1-.9 2.3-.9 3.5s.3 2.4.9 3.5l2.6-2z"
            fill="#FBBC05"
          />
          <path
            d="M10 5.4c1.1 0 2.1.4 2.9 1.1l2.1-2.1C13.7 3.2 12 2.4 10 2.4c-2.9 0-5.4 1.6-6.7 4.1l2.6 2c.6-1.8 2.2-3.1 4.1-3.1z"
            fill="#EA4335"
          />
        </svg>
      );
    case 'OpenAI':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <rect x="2" y="2" width="16" height="16" rx="4.5" fill="#18181B" />
          <path
            d="M10 5.4l4 2.3v4.6l-4 2.3-4-2.3V7.7l4-2.3z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <circle cx="10" cy="10" r="1.75" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );
    case 'DeepSeek':
      return (
        <svg viewBox="0 0 20 20" className={base} aria-hidden="true">
          <rect x="2" y="2" width="16" height="16" rx="4.5" fill="#3B82F6" />
          <path
            d="M5.6 11.4c1.1-3.2 4.9-4.9 8.2-3.3-1.2 3.5-4.9 5.3-8.2 3.3z"
            fill="#FFFFFF"
          />
          <circle cx="11.6" cy="9.4" r="1" fill="#3B82F6" />
        </svg>
      );
  }
}
