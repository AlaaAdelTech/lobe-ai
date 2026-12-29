import { motion } from 'framer-motion';
import type { ModelOption } from '../types/workspace';
import { cn } from '../utils/cn';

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
 * Clean rounded orange Axoz mascot with tilted white pill eyes
 * matching the exact original design.
 */
export function AxozLogo({
  color = '#FF6700',
  size = 'sm',
  animated = false,
  className,
}: {
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'hero';
  animated?: boolean;
  className?: string;
}) {
  const dimensions = {
    xs: 'h-5 w-5',
    sm: 'h-6 w-6',
    md: 'h-10 w-10',
    hero: 'h-[92px] w-[92px] sm:h-[104px] sm:w-[104px]',
  }[size];

  const Wrapper = animated ? motion.div : 'div';
  const motionProps = animated
    ? {
        initial: { y: 12, opacity: 0, rotate: -6 },
        animate: { y: 0, opacity: 1, rotate: 0 },
        transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
        whileHover: { y: -4, rotate: 2, transition: { duration: 0.2 } },
      }
    : {};

  return (
    <Wrapper
      className={cn('relative inline-flex shrink-0 select-none items-center justify-center', dimensions, className)}
      {...motionProps}
    >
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
        <g transform="rotate(-18 52 38)">
          <rect x="34" y="23" width="12.5" height="26" rx="6.25" fill="#FFFFFF" />
          <rect x="55" y="22" width="12.5" height="25" rx="6.25" fill="#FFFFFF" />
        </g>
      </svg>
    </Wrapper>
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
  }
}
