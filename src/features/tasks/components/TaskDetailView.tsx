/**
 * @file src/features/tasks/components/TaskDetailView.tsx
 * @description Full-page Task Detail view matching 1-detail.png and 2-detail-scrolled.png:
 * breadcrumb header, "Part of goal" link, Run & Acceptance report actions, collapsible Instruction,
 * Acceptance check summary, Subtasks checklist, Activities feed with comment composer, and
 * structured right metadata column (Properties, Execution, Labels, Project).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlignLeft,
  Archive,
  CalendarX2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  ListTodo,
  MessageSquare,
  MoreHorizontal,
  PanelRightOpen,
  Paperclip,
  Pencil,
  Play,
  Plus,
  PlusCircle,
  Search,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { DEFAULT_MODELS } from '../../../data/seedData';
import type { Agent, WorkspaceFolder } from '../../../types/workspace';
import { AxozLogo, ModelGlyph } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  formatRelativeTaskTime,
  shouldCollapseInstruction,
  WORK_TASK_STATUS_ORDER,
} from '../tasksLogic';
import { formatTaskScheduleCountdown } from '../../agents/agentsLogic';
import type {
  GoalItem,
  TaskActivityItem,
  WorkTaskItem,
  WorkTaskPriority,
  WorkTaskStatus,
} from '../types';
import { GoalTargetIcon, TaskStatusIcon } from './TaskIcons';
import {
  AgentPicker,
  LabelsPicker,
  PriorityPicker,
  ProjectPicker,
} from './TaskPickers';

const SCHEDULE_PRESETS = [
  { id: 'none', en: 'Set schedule', ar: 'تعيين جدولة' },
  { id: 'daily-7', en: 'Daily at 07:00', ar: 'يومياً 07:00' },
  { id: 'daily-9', en: 'Daily at 09:00', ar: 'يومياً 09:00' },
  { id: 'weekly-mon', en: 'Every Monday at 09:00', ar: 'كل إثنين 09:00' },
  { id: 'weekly-sun', en: 'Every Sunday at 19:00', ar: 'كل أحد 19:00' },
] as const;

interface TaskDetailViewProps {
  task: WorkTaskItem;
  agents: Agent[];
  folders: WorkspaceFolder[];
  goals: GoalItem[];
  allLabels: string[];
  currentUserLabel: string;
  drawerOpen: boolean;
  isRtl: boolean;
  agentName?: string;
  onBackToAllTasks?: () => void;
  onBack: () => void;
  onBackWithSearch: () => void;
  onToggleDrawer: () => void;
  onUpdateTask: (taskId: string, partial: Partial<WorkTaskItem>) => void;
  onUpdateStatus: (taskId: string, status: WorkTaskStatus) => void;
  onCreateLabel: (label: string) => void;
  onDuplicateTask: (task: WorkTaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onAddComment: (taskId: string, content: string) => void;
  onRunTask: (taskId: string) => void;
}

export function TaskDetailView({
  task,
  agents,
  folders,
  goals,
  allLabels,
  currentUserLabel,
  drawerOpen,
  isRtl,
  agentName,
  onBackToAllTasks,
  onBack,
  onBackWithSearch,
  onToggleDrawer,
  onUpdateTask,
  onUpdateStatus,
  onCreateLabel,
  onDuplicateTask,
  onDeleteTask,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onAddComment,
  onRunTask,
}: TaskDetailViewProps) {
  const { t } = useTranslation();
  const locale: 'ar' | 'en' = isRtl ? 'ar' : 'en';
  const isAr = isRtl;

  const [openMenu, setOpenMenu] = useState<
    'status' | 'assignee' | 'schedule' | 'model' | 'goal' | 'more' | 'scheduleAction' | null
  >(null);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const [instructionExpanded, setInstructionExpanded] = useState(false);
  const [editingInstruction, setEditingInstruction] = useState(false);
  const [instructionDraft, setInstructionDraft] = useState(task.instruction);
  const [acceptanceOpen, setAcceptanceOpen] = useState(true);
  const [activitiesOpen, setActivitiesOpen] = useState(true);
  const [acceptanceReportOpen, setAcceptanceReportOpen] = useState(false);

  const [addingSubtask, setAddingSubtask] = useState(false);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [copiedType, setCopiedType] = useState<'link' | 'key' | null>(null);

  useEffect(() => {
    if (task.status !== 'scheduled') return;
    setNowTick(new Date());
    const id = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [task.status]);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInstructionDraft(task.instruction);
    setEditingInstruction(false);
    setInstructionExpanded(false);
  }, [task.id, task.instruction]);

  useEffect(() => {
    if (!openMenu) return;
    function onOutside(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-detail-popover]')) {
        setOpenMenu(null);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setAcceptanceReportOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;
  const linkedGoal = useMemo(
    () => (task.goalId ? goals.find((g) => g.id === task.goalId) ?? null : null),
    [goals, task.goalId]
  );

  const selectedModel = useMemo(
    () => DEFAULT_MODELS.find((m) => m.id === task.modelId) ?? DEFAULT_MODELS[0],
    [task.modelId]
  );

  const subtasks = task.subtasks ?? [];

  const activities = useMemo<TaskActivityItem[]>(() => {
    const existing = task.activities ?? [];
    if (existing.some((item) => item.kind === 'created')) {
      return existing;
    }
    return [
      ...existing,
      {
        id: `created-${task.id}`,
        kind: 'created',
        authorName: task.creatorId || currentUserLabel || 'You',
        createdAt: task.createdAt,
      },
    ];
  }, [task.activities, task.id, task.creatorId, task.createdAt, currentUserLabel]);

  const assigneeLabel =
    task.assigneeId && task.assigneeId !== 'user-local'
      ? task.assigneeId
      : currentUserLabel || (isAr ? 'أنت' : 'You');

  const isLongInstruction = shouldCollapseInstruction(task.instruction);
  const acceptanceSummary =
    task.acceptanceSummary ??
    (linkedGoal?.criteria[0]?.title
      ? `${linkedGoal.criteria[0].title}${linkedGoal.criteria[0].judgePrompt ? ` — ${linkedGoal.criteria[0].judgePrompt}` : ''}`
      : isAr
      ? `التحقق من هذه المهمة فقط: ${task.title}`
      : `Verify only this Task: ${task.title}`);

  const verificationLabel =
    task.verificationStatus === 'verified'
      ? isAr
        ? 'تم التحقق'
        : 'Verified'
      : task.verificationStatus === 'failed'
      ? isAr
        ? 'فشل التحقق'
        : 'Verification failed'
      : isAr
      ? 'بانتظار التحقق'
      : 'Awaiting verification';

  const handleCopy = (kind: 'link' | 'key') => {
    const value =
      kind === 'key'
        ? task.key
        : `${window.location.origin}/task/${task.key}`;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedType(kind);
    window.setTimeout(() => setCopiedType(null), 1500);
  };

  const handleSubmitSubtask = () => {
    const clean = subtaskDraft.trim();
    if (!clean) return;
    onAddSubtask(task.id, clean);
    setSubtaskDraft('');
    setAddingSubtask(false);
  };

  const handleSubmitComment = () => {
    const clean = commentDraft.trim();
    if (!clean) return;
    onAddComment(task.id, clean);
    setCommentDraft('');
  };

  const handleSaveInstruction = () => {
    const next = instructionDraft.trim();
    if (next) {
      onUpdateTask(task.id, { instruction: next });
    }
    setEditingInstruction(false);
  };

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Top Breadcrumb & Utility Bar matching 1-detail.png */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBackToAllTasks ?? onBack}
            className="shrink-0 rounded-md px-1.5 py-1 text-[13px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            {isAr ? 'كل المهام' : 'All tasks'}
          </button>

          <BreadcrumbChevron className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />

          {agentName && (
            <>
              <button
                type="button"
                onClick={onBack}
                className="shrink-0 rounded-md px-1.5 py-1 text-[13px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                {agentName}
              </button>
              <BreadcrumbChevron className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
            </>
          )}

          <div className="flex min-w-0 items-center gap-2">
            <TaskStatusIcon status={task.status} className="h-3.5 w-3.5 shrink-0" />
            <span className="shrink-0 font-mono text-[12.5px] font-medium text-[var(--ink-secondary)] tabular-nums">
              {task.key}
            </span>
            <span className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {task.title}
            </span>
          </div>
        </div>

        {/* Right utility actions */}
        <div className="flex shrink-0 items-center gap-1" data-detail-popover>
          <button
            type="button"
            onClick={onBackWithSearch}
            aria-label={isAr ? 'بحث في المهام' : 'Search tasks'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Search className="h-[15px] w-[15px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => handleCopy('link')}
            aria-label={isAr ? 'نسخ رابط المهمة' : 'Copy task link'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            {copiedType === 'link' ? (
              <Check className="h-[15px] w-[15px] text-emerald-600" strokeWidth={2} />
            ) : (
              <Link2 className="h-[15px] w-[15px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleCopy('key')}
            aria-label={isAr ? 'نسخ رمز المهمة' : 'Copy task key'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            {copiedType === 'key' ? (
              <Check className="h-[15px] w-[15px] text-emerald-600" strokeWidth={2} />
            ) : (
              <Copy className="h-[15px] w-[15px]" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onUpdateTask(task.id, { starred: !task.starred })}
            aria-label={isAr ? 'تمييز بنجمة' : 'Star task'}
            aria-pressed={Boolean(task.starred)}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:bg-[var(--surface-hover)]',
              task.starred ? 'text-amber-500' : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            )}
          >
            <Star
              className="h-[15px] w-[15px]"
              strokeWidth={1.75}
              fill={task.starred ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              onUpdateTask(task.id, { archived: !task.archived });
              if (!task.archived) onBack();
            }}
            aria-label={isAr ? 'أرشفة المهمة' : 'Archive task'}
            title={isAr ? 'أرشفة المهمة' : 'Archive task'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Archive className="h-[15px] w-[15px]" strokeWidth={1.75} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'more' ? null : 'more'))}
              aria-label={isAr ? 'خيارات إضافية' : 'More task actions'}
              aria-expanded={openMenu === 'more'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <MoreHorizontal className="h-[15px] w-[15px]" strokeWidth={1.75} />
            </button>

            {openMenu === 'more' && (
              <div
                role="menu"
                className="popover-surface absolute end-0 top-full z-40 mt-1.5 w-44 rounded-xl p-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onDuplicateTask(task);
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Plus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>{t('tasksModule.row.duplicate')}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onDeleteTask(task.id);
                    setOpenMenu(null);
                    onBack();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-rose-600 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t('tasksModule.row.delete')}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleDrawer}
            aria-label={t('tasksModule.toolbar.toggleDrawer')}
            aria-expanded={drawerOpen}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
              drawerOpen
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <PanelRightOpen className="h-[15px] w-[15px]" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Main 2-column Detail Area */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        {/* Left/Center Content Column */}
        <div className="min-w-0 flex-1 md:overflow-y-auto">
          <div className="mx-auto max-w-[780px] px-5 py-6 sm:px-9">
            {/* Part of goal link (when linked) */}
            {linkedGoal && (
              <div className="mb-3 flex flex-wrap items-center gap-2.5 text-[12.5px]">
                <span className="text-[var(--ink-muted)]">
                  {isAr ? 'جزء من الهدف' : 'Part of goal'}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                  <GoalTargetIcon className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  <span className="truncate">{linkedGoal.title}</span>
                </span>
              </div>
            )}

            {/* Task Title */}
            <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] leading-snug text-[var(--ink-primary)] sm:text-[24px]">
              {task.title}
            </h1>

            {/* Action Bar: Scheduled mode ("Cancel schedule" + countdown) or Standard Run/Acceptance */}
            {task.status === 'scheduled' ? (
              <div className="mt-4 flex flex-wrap items-center gap-3" data-detail-popover>
                <div className="relative inline-flex items-stretch rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTask(task.id, { status: 'backlog', scheduleLabel: null })
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-s-lg px-3 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <CalendarX2 className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.85} />
                    <span>{isAr ? 'إلغاء الجدولة' : 'Cancel schedule'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={isAr ? 'خيارات الجدولة' : 'Schedule options'}
                    aria-expanded={openMenu === 'scheduleAction'}
                    onClick={() =>
                      setOpenMenu((m) => (m === 'scheduleAction' ? null : 'scheduleAction'))
                    }
                    className="inline-flex h-8 w-7 items-center justify-center rounded-e-lg border-s border-[var(--border-hairline)] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {openMenu === 'scheduleAction' && (
                    <div
                      role="menu"
                      className="popover-surface absolute start-0 top-full z-40 mt-1.5 w-44 rounded-xl p-1"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onRunTask(task.id);
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <Play className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                        <span>{isAr ? 'تشغيل الآن' : 'Run now'}</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onUpdateTask(task.id, { status: 'backlog', scheduleLabel: null });
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <CalendarX2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                        <span>{isAr ? 'إلغاء الجدولة' : 'Cancel schedule'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                  <TaskStatusIcon status="scheduled" className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {t('tasksModule.statuses.scheduled')}
                  </span>
                  <span className="text-[var(--ink-muted)] tabular-nums">
                    · {formatTaskScheduleCountdown(task.scheduleLabel, locale, nowTick)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onRunTask(task.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-canvas)] transition-opacity hover:opacity-90"
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>{isAr ? 'تشغيل' : 'Run'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAcceptanceReportOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.85} />
                  <span>{isAr ? 'تقرير القبول' : 'Acceptance report'}</span>
                </button>

                <span className="inline-flex items-center gap-1.5 px-1 text-[12.5px] text-[var(--ink-muted)]">
                  <TaskStatusIcon
                    status={
                      task.verificationStatus === 'verified'
                        ? 'completed'
                        : task.verificationStatus === 'failed'
                        ? 'failed'
                        : 'backlog'
                    }
                    className="h-3.5 w-3.5"
                  />
                  <span>{verificationLabel}</span>
                </span>
              </div>
            )}

            {/* Instruction Section */}
            <section className="mt-7" aria-label={isAr ? 'التعليمات' : 'Instruction'}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-secondary)]">
                  <AlignLeft className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>{isAr ? 'التعليمات' : 'Instruction'}</span>
                </div>

                {!editingInstruction && (
                  <button
                    type="button"
                    onClick={() => setEditingInstruction(true)}
                    aria-label={isAr ? 'تعديل التعليمات' : 'Edit instruction'}
                    className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11.5px] text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>{isAr ? 'تعديل' : 'Edit'}</span>
                  </button>
                )}
              </div>

              {editingInstruction ? (
                <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3">
                  <textarea
                    rows={6}
                    autoFocus
                    value={instructionDraft}
                    onChange={(e) => setInstructionDraft(e.target.value)}
                    className="w-full resize-y bg-transparent text-[13.5px] leading-relaxed text-[var(--ink-primary)] focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setInstructionDraft(task.instruction);
                        setEditingInstruction(false);
                      }}
                      className="h-7 rounded-lg px-2.5 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveInstruction}
                      className="h-7 rounded-lg bg-[var(--ink-primary)] px-3 text-[12px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
                    >
                      {isAr ? 'حفظ' : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <div
                    className={cn(
                      'whitespace-pre-wrap text-[13.5px] leading-[1.7] text-[var(--ink-primary)]',
                      isLongInstruction && !instructionExpanded && 'max-h-[220px] overflow-hidden'
                    )}
                  >
                    {task.instruction || (
                      <span className="text-[var(--ink-muted)]">
                        {isAr ? 'لا توجد تعليمات إضافية لهذه المهمة.' : 'No instruction provided.'}
                      </span>
                    )}
                  </div>

                  {isLongInstruction && !instructionExpanded && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--surface-canvas)] via-[var(--surface-canvas)]/85 to-transparent"
                    />
                  )}

                  {isLongInstruction && (
                    <div className="mt-2 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setInstructionExpanded((prev) => !prev)}
                        className="relative z-10 inline-flex h-7 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12px] font-medium text-[var(--ink-secondary)] shadow-xs transition hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                      >
                        {instructionExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            <span>{isAr ? 'عرض أقل' : 'Show less'}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            <span>{isAr ? 'عرض المزيد' : 'Show more'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Acceptance Section */}
            <section className="mt-6 border-t border-[var(--border-hairline)] pt-5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setAcceptanceOpen((prev) => !prev)}
                  aria-expanded={acceptanceOpen}
                  className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <ShieldCheck className="h-4 w-4 text-[var(--ink-muted)]" />
                  <span>{isAr ? 'القبول' : 'Acceptance'}</span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform',
                      !acceptanceOpen && (isRtl ? 'rotate-90' : '-rotate-90')
                    )}
                  />
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAcceptanceReportOpen(true)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    <span>{isAr ? 'تقرير القبول' : 'Acceptance report'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTask(task.id, { acceptanceSummary: '' })}
                    aria-label={isAr ? 'مسح ملخص القبول' : 'Clear acceptance goal'}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {acceptanceOpen && (
                <div className="mt-3 flex items-baseline gap-3 text-[12.5px]">
                  <span className="shrink-0 font-medium text-[var(--ink-muted)]">
                    {isAr ? 'هدف القبول' : 'Acceptance goal'}
                  </span>
                  <p className="truncate text-[var(--ink-secondary)]">
                    {acceptanceSummary || (isAr ? 'لم يتم تحديد معيار قبول بعد.' : 'No acceptance criterion configured.')}
                  </p>
                </div>
              )}
            </section>

            {/* Subtasks Section */}
            <section className="mt-6 border-t border-[var(--border-hairline)] pt-5">
              <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-secondary)]">
                <ListTodo className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>{isAr ? 'المهام الفرعية' : 'Subtasks'}</span>
                {subtasks.length > 0 && (
                  <span className="text-[12px] font-normal text-[var(--ink-muted)] tabular-nums">
                    {subtasks.filter((s) => s.completed).length}/{subtasks.length}
                  </span>
                )}
              </div>

              {subtasks.length > 0 && (
                <div className="mb-2.5 space-y-1.5">
                  {subtasks.map((sub) => (
                    <div
                      key={sub.id}
                      className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSubtask(task.id, sub.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
                      >
                        <span
                          className={cn(
                            'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                            sub.completed
                              ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--surface-canvas)]'
                              : 'border-[var(--border-strong)] bg-transparent'
                          )}
                        >
                          {sub.completed && <Check className="h-3 w-3" strokeWidth={2.5} />}
                        </span>
                        <span
                          className={cn(
                            'truncate text-[13px]',
                            sub.completed
                              ? 'text-[var(--ink-muted)] line-through'
                              : 'text-[var(--ink-primary)]'
                          )}
                        >
                          {sub.title}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSubtask(task.id, sub.id)}
                        aria-label={isAr ? `حذف ${sub.title}` : `Delete ${sub.title}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--ink-muted)] opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/10 hover:text-rose-600 focus:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {addingSubtask ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={subtaskDraft}
                    onChange={(e) => setSubtaskDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSubmitSubtask();
                      }
                      if (e.key === 'Escape') {
                        setAddingSubtask(false);
                        setSubtaskDraft('');
                      }
                    }}
                    placeholder={isAr ? 'اكتب عنوان المهمة الفرعية...' : 'Sub-task title...'}
                    className="h-8 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSubmitSubtask}
                    disabled={!subtaskDraft.trim()}
                    className="h-8 rounded-lg bg-[var(--ink-primary)] px-3 text-[12px] font-medium text-[var(--surface-canvas)] disabled:opacity-40"
                  >
                    {isAr ? 'إضافة' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingSubtask(false);
                      setSubtaskDraft('');
                    }}
                    className="h-8 rounded-lg px-2 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingSubtask(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إضافة مهمة فرعية' : 'Add sub-task'}</span>
                </button>
              )}
            </section>

            {/* Activities Section matching 2-detail-scrolled.png */}
            <section className="mt-6 border-t border-[var(--border-hairline)] pt-5 pb-10">
              <div className="mb-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActivitiesOpen((prev) => !prev)}
                  aria-expanded={activitiesOpen}
                  className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <MessageSquare className="h-4 w-4 text-[var(--ink-muted)]" />
                  <span>{isAr ? 'الأنشطة' : 'Activities'}</span>
                  <span className="text-[12.5px] font-normal text-[var(--ink-muted)] tabular-nums">
                    {activities.length}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform',
                      !activitiesOpen && (isRtl ? 'rotate-90' : '-rotate-90')
                    )}
                  />
                </button>
              </div>

              {activitiesOpen && (
                <div className="space-y-4">
                  {/* Comment Composer */}
                  <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                    <span
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-[11px] font-semibold text-white"
                      aria-hidden="true"
                    >
                      {assigneeLabel.slice(0, 1).toUpperCase()}
                    </span>

                    <input
                      type="text"
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && commentDraft.trim()) {
                          e.preventDefault();
                          handleSubmitComment();
                        }
                      }}
                      placeholder={
                        isAr
                          ? 'اترك تعليقاً، أو @ لزميل — التعليقات توجّه التشغيل القادم أيضاً...'
                          : 'Leave a comment, or @ a teammate — comments also guide the next run...'
                      }
                      aria-label={isAr ? 'إضافة تعليق' : 'Leave a comment'}
                      className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                    />

                    <button
                      type="button"
                      onClick={handleSubmitComment}
                      disabled={!commentDraft.trim()}
                      aria-label={isAr ? 'إرسال التعليق' : 'Send comment'}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Timeline Items */}
                  <div className="space-y-3">
                    {activities.map((item) => {
                      const actAgent = item.agentId
                        ? agents.find((a) => a.id === item.agentId) ?? agents[0]
                        : agents[0];

                      if (item.kind === 'run') {
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <AxozLogo color={actAgent?.color ?? '#FF6700'} size="xs" />
                                <TaskStatusIcon
                                  status={item.status ?? 'pending_review'}
                                  className="h-3.5 w-3.5"
                                />
                                <span className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
                                  {item.summary ?? task.title}
                                </span>
                                {item.runNumber !== undefined && (
                                  <span className="font-mono text-[12px] text-[var(--ink-muted)] tabular-nums">
                                    #{item.runNumber}
                                  </span>
                                )}
                                {item.loopLabel && (
                                  <span className="rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                                    {item.loopLabel}
                                  </span>
                                )}
                                {item.durationLabel && (
                                  <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                                    · {item.durationLabel}
                                  </span>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                {item.verificationLabel && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11.5px] text-[var(--ink-secondary)]">
                                    <TaskStatusIcon status="backlog" className="h-3 w-3" />
                                    <span>{item.verificationLabel}</span>
                                  </span>
                                )}
                                <span className="text-[12px] text-[var(--ink-muted)]">
                                  {formatRelativeTaskTime(item.createdAt, locale)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (item.kind === 'comment') {
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-[10px] font-semibold text-white"
                                  aria-hidden="true"
                                >
                                  {item.authorName.slice(0, 1).toUpperCase()}
                                </span>
                                <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                                  {item.authorName}
                                </span>
                              </div>
                              <span className="text-[11.5px] text-[var(--ink-muted)]">
                                {formatRelativeTaskTime(item.createdAt, locale)}
                              </span>
                            </div>
                            <p className="mt-1.5 ps-7 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                              {item.summary}
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 px-1 text-[12.5px] text-[var(--ink-muted)]"
                        >
                          <PlusCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            <strong className="font-medium text-[var(--ink-secondary)]">
                              {item.authorName}
                            </strong>{' '}
                            {isAr ? 'أنشأ المهمة' : 'created the task'} ·{' '}
                            {formatRelativeTaskTime(item.createdAt, locale)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Right Metadata Sidebar matching 1-detail.png */}
        <aside
          data-detail-popover
          aria-label={isAr ? 'خصائص المهمة' : 'Task properties'}
          className="w-full shrink-0 border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-5 space-y-6 md:w-[264px] md:overflow-y-auto md:border-t-0 md:border-s lg:w-[280px]"
        >
          {/* Properties */}
          <section className="space-y-1.5">
            <h2 className="px-2 text-[12px] font-medium text-[var(--ink-muted)]">
              {isAr ? 'الخصائص' : 'Properties'}
            </h2>

            {/* Status selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'status' ? null : 'status'))}
                aria-expanded={openMenu === 'status'}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
              >
                <TaskStatusIcon status={task.status} className="h-3.5 w-3.5" />
                <span>{t(`tasksModule.statuses.${task.status}`)}</span>
              </button>

              {openMenu === 'status' && (
                <div className="popover-surface absolute start-0 top-full z-40 mt-1 w-48 rounded-xl p-1">
                  {WORK_TASK_STATUS_ORDER.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        onUpdateStatus(task.id, st);
                        setOpenMenu(null);
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] hover:bg-[var(--surface-hover)]',
                        task.status === st
                          ? 'bg-[var(--surface-subtle)] font-medium text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)]'
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <TaskStatusIcon status={st} className="h-3.5 w-3.5" />
                        <span>{t(`tasksModule.statuses.${st}`)}</span>
                      </span>
                      {task.status === st && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Priority picker */}
            <div>
              <PriorityPicker
                value={task.priority}
                onChange={(next: WorkTaskPriority) =>
                  onUpdateTask(task.id, { priority: next })
                }
              />
            </div>

            {/* Assignee selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'assignee' ? null : 'assignee'))}
                aria-expanded={openMenu === 'assignee'}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
              >
                {task.assigneeId ? (
                  <span
                    className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-[9px] font-semibold text-white"
                    aria-hidden="true"
                  >
                    {assigneeLabel.slice(0, 1).toUpperCase()}
                  </span>
                ) : (
                  <UserRound className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                )}
                <span className="truncate">
                  {task.assigneeId ? assigneeLabel : t('tasksModule.pickers.unassigned')}
                </span>
              </button>

              {openMenu === 'assignee' && (
                <div className="popover-surface absolute start-0 top-full z-40 mt-1 w-48 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateTask(task.id, { assigneeId: currentUserLabel || 'user-local' });
                      setOpenMenu(null);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span className="truncate">{currentUserLabel || (isAr ? 'أنت' : 'You')}</span>
                    {Boolean(task.assigneeId) && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateTask(task.id, { assigneeId: null });
                      setOpenMenu(null);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span>{t('tasksModule.pickers.unassigned')}</span>
                    {!task.assigneeId && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                  </button>
                </div>
              )}
            </div>

            {/* Schedule selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'schedule' ? null : 'schedule'))}
                aria-expanded={openMenu === 'schedule'}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium transition hover:bg-[var(--surface-hover)]',
                  task.scheduleLabel
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                <span className="truncate">
                  {task.scheduleLabel || (isAr ? 'تعيين جدولة' : 'Set schedule')}
                </span>
              </button>

              {openMenu === 'schedule' && (
                <div className="popover-surface absolute start-0 top-full z-40 mt-1 w-52 rounded-xl p-1">
                  {SCHEDULE_PRESETS.map((preset) => {
                    const label = isAr ? preset.ar : preset.en;
                    const value = preset.id === 'none' ? null : label;
                    const selected = (task.scheduleLabel ?? null) === value;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onUpdateTask(task.id, { scheduleLabel: value });
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <span className="truncate">{label}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Execution */}
          <section className="space-y-1.5">
            <h2 className="px-2 text-[12px] font-medium text-[var(--ink-muted)]">
              {isAr ? 'التنفيذ' : 'Execution'}
            </h2>

            <AgentPicker
              value={task.agentId}
              agents={agents}
              onChange={(nextAgentId) => onUpdateTask(task.id, { agentId: nextAgentId })}
            />

            {/* Model selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'model' ? null : 'model'))}
                aria-expanded={openMenu === 'model'}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <ModelGlyph glyph={selectedModel.glyph} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{selectedModel.label}</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              </button>

              {openMenu === 'model' && (
                <div className="popover-surface absolute start-0 top-full z-40 mt-1 max-h-56 w-60 overflow-y-auto rounded-xl p-1">
                  {DEFAULT_MODELS.map((model) => {
                    const selected = model.id === selectedModel.id;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => {
                          onUpdateTask(task.id, { modelId: model.id });
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <ModelGlyph glyph={model.glyph} className="h-4 w-4 shrink-0" />
                          <span className="truncate">{model.label}</span>
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6700]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Labels */}
          <section className="space-y-1.5">
            <h2 className="px-2 text-[12px] font-medium text-[var(--ink-muted)]">
              {t('tasksModule.pickers.labels')}
            </h2>
            <LabelsPicker
              selectedLabels={task.labels}
              allLabels={allLabels}
              onToggleLabel={(lbl) => {
                const next = task.labels.includes(lbl)
                  ? task.labels.filter((item) => item !== lbl)
                  : [...task.labels, lbl];
                onUpdateTask(task.id, { labels: next });
              }}
              onCreateLabel={onCreateLabel}
            />
          </section>

          {/* Project */}
          <section className="space-y-1.5">
            <h2 className="px-2 text-[12px] font-medium text-[var(--ink-muted)]">
              {t('tasksModule.pickers.project')}
            </h2>
            <ProjectPicker
              value={task.projectId}
              folders={folders}
              onChange={(projectId) => onUpdateTask(task.id, { projectId })}
            />
          </section>

          {/* Goal linker (shown when workspace has goals) */}
          {goals.length > 0 && (
            <section className="space-y-1.5">
              <h2 className="px-2 text-[12px] font-medium text-[var(--ink-muted)]">
                {isAr ? 'الهدف المرتبط' : 'Goal'}
              </h2>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'goal' ? null : 'goal'))}
                  aria-expanded={openMenu === 'goal'}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                >
                  <GoalTargetIcon className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span className="truncate">
                    {linkedGoal ? linkedGoal.title : isAr ? 'ربط بهدف' : 'Link to goal'}
                  </span>
                </button>

                {openMenu === 'goal' && (
                  <div className="popover-surface absolute start-0 top-full z-40 mt-1 w-56 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateTask(task.id, { goalId: null });
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span>{isAr ? 'بدون هدف' : 'No goal'}</span>
                      {!task.goalId && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                    </button>
                    {goals.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          onUpdateTask(task.id, { goalId: g.id });
                          setOpenMenu(null);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <span className="truncate">{g.title}</span>
                        {task.goalId === g.id && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6700]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Acceptance Report Modal */}
      <AnimatePresence>
        {acceptanceReportOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? 'تقرير القبول' : 'Acceptance report'}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAcceptanceReportOpen(false)}
              className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              className="popover-surface relative z-10 w-full max-w-lg rounded-2xl p-5"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--ink-secondary)]" />
                  <h3 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                    {isAr ? 'تقرير القبول والتحقق' : 'Acceptance report'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAcceptanceReportOpen(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-[13px]">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
                  <div className="text-[11.5px] font-medium text-[var(--ink-muted)]">
                    {isAr ? 'حالة التحقق الحالية' : 'Current verification status'}
                  </div>
                  <div className="mt-1 flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                    <TaskStatusIcon
                      status={
                        task.verificationStatus === 'verified'
                          ? 'completed'
                          : task.verificationStatus === 'failed'
                          ? 'failed'
                          : 'pending_review'
                      }
                      className="h-4 w-4"
                    />
                    <span>{verificationLabel}</span>
                  </div>
                </div>

                <div>
                  <div className="text-[12px] font-medium text-[var(--ink-muted)]">
                    {isAr ? 'نطاق التحقق' : 'Acceptance goal'}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    {acceptanceSummary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateTask(task.id, { verificationStatus: 'verified', status: 'completed' });
                      setAcceptanceReportOpen(false);
                    }}
                    className="h-8 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
                  >
                    {isAr ? 'اعتماد القبول' : 'Mark verified'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
