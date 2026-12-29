/**
 * @file src/features/library/components/ResizablePaneHandle.tsx
 * @description Tactile drag handle separator for smoothly resizing or locking/collapsing side panes.
 */

import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import { cn } from '../../../utils/cn';

interface ResizablePaneHandleProps {
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick: () => void;
  isDragging: boolean;
  ariaLabel: string;
  position: 'start' | 'end';
}

export function ResizablePaneHandle({
  onPointerDown,
  onDoubleClick,
  isDragging,
  ariaLabel,
  position,
}: ResizablePaneHandleProps) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={ariaLabel}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      className={cn(
        'group relative z-30 hidden h-full w-[10px] shrink-0 self-stretch cursor-col-resize select-none touch-none items-center justify-center lg:flex',
        position === 'start' ? '-ms-[5px] -me-[5px]' : '-me-[5px] -ms-[5px]'
      )}
    >
      {/* Visual hairline that softly warms to accent orange on hover or active drag */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none h-full w-[2px] rounded-full transition-colors duration-150',
          isDragging
            ? 'bg-[#FF6700]'
            : 'bg-transparent group-hover:bg-[#FF6700]/75'
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 h-10 w-[4px] rounded-full transition-opacity duration-150',
          isDragging
            ? 'bg-[#FF6700] opacity-100'
            : 'bg-[var(--border-strong)] opacity-0 group-hover:opacity-100'
        )}
      />
    </div>
  );
}

interface CollapsedPaneRailButtonProps {
  onClick: () => void;
  ariaLabel: string;
  side: 'start' | 'end';
  className?: string;
}

export function CollapsedPaneRailButton({
  onClick,
  ariaLabel,
  side,
  className,
}: CollapsedPaneRailButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] shadow-sm transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
        className
      )}
    >
      {side === 'start' ? (
        <PanelRightOpen className="h-4 w-4" strokeWidth={1.75} />
      ) : (
        <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
      )}
    </button>
  );
}
