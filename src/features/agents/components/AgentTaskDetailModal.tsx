import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Folder, Tag, Trash2, X } from 'lucide-react';
import type { Agent, WorkspaceFolder } from '../../../types/workspace';
import { AxozLogo } from '../../../components/BrandMarks';
import { TaskPriorityIcon, TaskStatusIcon } from '../../tasks/components/TaskIcons';
import { formatShortTaskDate, WORK_TASK_STATUS_ORDER } from '../../tasks/tasksLogic';
import type { WorkTaskItem, WorkTaskStatus } from '../../tasks/types';
import { cn } from '../../../utils/cn';

const STATUS_LABELS: Record<WorkTaskStatus, { ar: string; en: string }> = {
  backlog: { ar: 'قائمة الانتظار', en: 'Backlog' },
  in_progress: { ar: 'قيد التنفيذ', en: 'In progress' },
  pending_review: { ar: 'بانتظار المراجعة', en: 'Pending review' },
  scheduled: { ar: 'مجدولة', en: 'Scheduled' },
  completed: { ar: 'مكتملة', en: 'Completed' },
  failed: { ar: 'فشلت', en: 'Failed' },
  canceled: { ar: 'ملغاة', en: 'Canceled' },
};

const PRIORITY_LABELS: Record<WorkTaskItem['priority'], { ar: string; en: string }> = {
  none: { ar: 'بدون أولوية', en: 'No priority' },
  urgent: { ar: 'عاجلة', en: 'Urgent' },
  high: { ar: 'عالية', en: 'High' },
  normal: { ar: 'عادية', en: 'Normal' },
  low: { ar: 'منخفضة', en: 'Low' },
};

interface AgentTaskDetailModalProps {
  task: WorkTaskItem | null;
  agents: Agent[];
  folders: WorkspaceFolder[];
  isAr: boolean;
  onClose: () => void;
  onUpdateStatus: (taskId: string, status: WorkTaskStatus) => void;
  onDelete: (taskId: string) => void;
}

/**
 * Clean task detail dialog opened from the "Task created -> Open" toast
 * or by clicking any task row inside the agent tasks list.
 */
export function AgentTaskDetailModal({
  task,
  agents,
  folders,
  isAr,
  onClose,
  onUpdateStatus,
  onDelete,
}: AgentTaskDetailModalProps) {
  useEffect(() => {
    if (!task) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [task, onClose]);

  const assignedAgent = task ? agents.find((a) => a.id === task.agentId) ?? null : null;
  const project = task?.projectId ? folders.find((f) => f.id === task.projectId) ?? null : null;

  return (
    <AnimatePresence>
      {task && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          role="dialog"
          aria-modal="true"
          aria-label={task.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="popover-surface relative z-10 w-full max-w-xl overflow-hidden rounded-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <TaskStatusIcon status={task.status} className="h-4 w-4" />
                <span className="font-mono text-[12.5px] font-medium text-[var(--ink-muted)] tabular-nums">
                  {task.key}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(task.id);
                    onClose();
                  }}
                  aria-label={isAr ? `حذف ${task.title}` : `Delete ${task.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-rose-500/10 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
              <div>
                <h2 className="font-display text-[18px] font-semibold leading-snug text-[var(--ink-primary)]">
                  {task.title}
                </h2>
                {task.instruction && task.instruction !== task.title && (
                  <p className="mt-2 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {task.instruction}
                  </p>
                )}
              </div>

              {/* Status selector */}
              <div>
                <div className="mb-2 text-[12px] font-medium text-[var(--ink-muted)]">
                  {isAr ? 'الحالة' : 'Status'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {WORK_TASK_STATUS_ORDER.map((st) => {
                    const active = task.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateStatus(task.id, st)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] transition-colors',
                          active
                            ? 'border-[var(--border-strong)] bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                        )}
                      >
                        <TaskStatusIcon status={st} className="h-3.5 w-3.5" />
                        <span>{isAr ? STATUS_LABELS[st].ar : STATUS_LABELS[st].en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Metadata grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 text-[12.5px]">
                <div className="flex items-center gap-2">
                  <TaskPriorityIcon priority={task.priority} />
                  <span className="text-[var(--ink-muted)]">{isAr ? 'الأولوية:' : 'Priority:'}</span>
                  <span className="font-medium text-[var(--ink-primary)]">
                    {isAr ? PRIORITY_LABELS[task.priority].ar : PRIORITY_LABELS[task.priority].en}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span className="text-[var(--ink-muted)]">{isAr ? 'تاريخ الإنشاء:' : 'Created:'}</span>
                  <span className="font-medium text-[var(--ink-primary)] tabular-nums">
                    {formatShortTaskDate(task.createdAt, isAr ? 'ar' : 'en')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {assignedAgent && <AxozLogo color={assignedAgent.color} size="xs" />}
                  <span className="text-[var(--ink-muted)]">{isAr ? 'الوكيل:' : 'Agent:'}</span>
                  <span className="truncate font-medium text-[var(--ink-primary)]">
                    {assignedAgent ? assignedAgent.name : isAr ? 'غير معيّن' : 'Unassigned'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Folder className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span className="text-[var(--ink-muted)]">{isAr ? 'المشروع:' : 'Project:'}</span>
                  <span className="truncate font-medium text-[var(--ink-primary)]">
                    {project ? project.name : isAr ? 'بدون مشروع' : 'No project'}
                  </span>
                </div>
              </div>

              {task.labels.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  {task.labels.map((lbl) => (
                    <span
                      key={lbl}
                      className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 text-[11.5px] text-[var(--ink-secondary)]"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
