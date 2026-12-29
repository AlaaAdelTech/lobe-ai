/**
 * @file src/features/tasks/components/TaskIcons.tsx
 * @description Crisp status and priority glyph renderers matching the Axoz Tasks design language.
 */

import {
  Ban,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock,
  Hand,
  MoreHorizontal,
  XCircle,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import type { WorkTaskPriority, WorkTaskStatus } from '../types';

/** Renders the color-coded status icon for a task lifecycle state. */
export function TaskStatusIcon({
  status,
  className,
}: {
  status: WorkTaskStatus;
  className?: string;
}) {
  const base = cn('h-4 w-4 shrink-0', className);

  switch (status) {
    case 'backlog':
      return <CircleDashed className={cn(base, 'text-[var(--ink-muted)]')} strokeWidth={1.85} />;
    case 'in_progress':
      return <CircleDot className={cn(base, 'text-amber-500')} strokeWidth={1.9} />;
    case 'scheduled':
      return <Clock className={cn(base, 'text-amber-500')} strokeWidth={1.9} />;
    case 'pending_review':
      return <Hand className={cn(base, 'text-blue-500')} strokeWidth={1.85} />;
    case 'completed':
      return <CheckCircle2 className={cn(base, 'text-emerald-600')} strokeWidth={1.9} />;
    case 'failed':
      return <XCircle className={cn(base, 'text-rose-500')} strokeWidth={1.9} />;
    case 'canceled':
      return <Ban className={cn(base, 'text-[var(--ink-muted)]')} strokeWidth={1.85} />;
    default:
      return <CircleDashed className={cn(base, 'text-[var(--ink-muted)]')} strokeWidth={1.85} />;
  }
}

/** Renders the 3-bar signal strength icon or urgent orange badge for priority levels. */
export function TaskPriorityIcon({
  priority,
  className,
}: {
  priority: WorkTaskPriority;
  className?: string;
}) {
  if (priority === 'none') {
    return (
      <MoreHorizontal
        className={cn('h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]', className)}
        strokeWidth={2}
      />
    );
  }

  if (priority === 'urgent') {
    return (
      <span
        className={cn(
          'inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] bg-[#FF6700] text-[9px] font-bold leading-none text-white',
          className
        )}
        aria-hidden="true"
      >
        !
      </span>
    );
  }

  const filledBars = priority === 'high' ? 3 : priority === 'normal' ? 2 : 1;

  return (
    <span
      className={cn('inline-flex h-3.5 w-3.5 shrink-0 items-end justify-center gap-[1.5px]', className)}
      aria-hidden="true"
    >
      <span
        className={cn(
          'w-[2.5px] rounded-[1px]',
          filledBars >= 1 ? 'h-[5px] bg-[var(--ink-secondary)]' : 'h-[5px] bg-[var(--border-strong)]'
        )}
      />
      <span
        className={cn(
          'w-[2.5px] rounded-[1px]',
          filledBars >= 2 ? 'h-[8px] bg-[var(--ink-secondary)]' : 'h-[8px] bg-[var(--border-strong)]'
        )}
      />
      <span
        className={cn(
          'w-[2.5px] rounded-[1px]',
          filledBars >= 3 ? 'h-[11px] bg-[var(--ink-secondary)]' : 'h-[11px] bg-[var(--border-strong)]'
        )}
      />
    </span>
  );
}
