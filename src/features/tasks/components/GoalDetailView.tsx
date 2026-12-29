/**
 * @file src/features/tasks/components/GoalDetailView.tsx
 * @description Full-page Goal Detail view matching Zinok's Goal detail layout: breadcrumb header,
 * KPI strip, Pause/Resume & Plan agent controls, Measurable Target, Current tasks, interactive
 * Exploration map, Acceptance standard, Deliverables, and Activity timeline.
 */

import { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  HelpCircle,
  ListTodo,
  Maximize2,
  Minimize2,
  Minus,
  MoreHorizontal,
  Pause,
  PauseCircle,
  Play,
  Plus,
  RotateCw,
  Scan,
  Send,
  ShieldCheck,
  Star,
  Target,
  Trash2,
} from 'lucide-react';
import type { Agent } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  buildGoalExplorationNodes,
  computeGoalDetailStats,
  formatCompactRelativeTime,
  formatRelativeTaskTime,
} from '../tasksLogic';
import type { GoalItem, WorkTaskItem } from '../types';
import { AgentPicker } from './TaskPickers';
import { TaskStatusIcon } from './TaskIcons';

interface GoalDetailViewProps {
  goal: GoalItem;
  linkedTasks: WorkTaskItem[];
  agents: Agent[];
  isRtl: boolean;
  onBack: () => void;
  onUpdateGoal: (goalId: string, partial: Partial<GoalItem>) => void;
  onUpdateGoalStatus: (goalId: string, status: GoalItem['status']) => void;
  onDeleteGoal: (goalId: string) => void;
  onSelectTask: (taskId: string) => void;
  onCreateLinkedTask: (goalId: string, title: string) => void;
  onAddComment: (goalId: string, message: string) => void;
  onAddFinding: (goalId: string, title: string, summary: string) => void;
}

export function GoalDetailView({
  goal,
  linkedTasks,
  agents,
  isRtl,
  onBack,
  onUpdateGoal,
  onUpdateGoalStatus,
  onDeleteGoal,
  onSelectTask,
  onCreateLinkedTask,
  onAddComment,
  onAddFinding,
}: GoalDetailViewProps) {
  const locale: 'ar' | 'en' = isRtl ? 'ar' : 'en';
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;

  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState(false);
  const [metricDraft, setMetricDraft] = useState(goal.targetMetric ?? '');
  const [addingTask, setAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [mapExpanded, setMapExpanded] = useState(false);
  const [mapZoom, setMapZoom] = useState(1);
  const [addingFinding, setAddingFinding] = useState(false);
  const [findingTitle, setFindingTitle] = useState('');
  const [findingSummary, setFindingSummary] = useState('');
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    setMetricDraft(goal.targetMetric ?? '');
  }, [goal.id, goal.targetMetric]);

  useEffect(() => {
    if (!moreMenuOpen) return;
    function onOutside(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-goal-detail-menu]')) {
        setMoreMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [moreMenuOpen]);

  const stats = computeGoalDetailStats(goal, linkedTasks, locale);
  const mapData = buildGoalExplorationNodes(goal, linkedTasks, locale);
  const activities = goal.activities ?? [];

  const handleSaveMetric = () => {
    const clean = metricDraft.trim();
    onUpdateGoal(goal.id, { targetMetric: clean || null });
    setEditingMetric(false);
  };

  const handleAddLinkedTaskSubmit = () => {
    const clean = newTaskTitle.trim();
    if (!clean) return;
    onCreateLinkedTask(goal.id, clean);
    setNewTaskTitle('');
    setAddingTask(false);
  };

  const handleSaveFinding = () => {
    const cleanTitle = findingTitle.trim();
    if (!cleanTitle) return;
    onAddFinding(goal.id, cleanTitle, findingSummary.trim());
    setFindingTitle('');
    setFindingSummary('');
    setAddingFinding(false);
  };

  const handleSendComment = () => {
    const clean = commentText.trim();
    if (!clean) return;
    onAddComment(goal.id, clean);
    setCommentText('');
  };

  const renderStatusIcon = (status: GoalItem['status'], size = 'h-4 w-4') => {
    if (status === 'completed') {
      return <CheckCircle2 className={cn(size, 'shrink-0 text-emerald-600')} />;
    }
    if (status === 'paused') {
      return <PauseCircle className={cn(size, 'shrink-0 text-blue-500')} />;
    }
    if (status === 'archived') {
      return <Archive className={cn(size, 'shrink-0 text-[var(--ink-muted)]')} />;
    }
    return <CircleDashed className={cn(size, 'shrink-0 text-amber-500')} />;
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Top breadcrumb bar matching 1-detail.png */}
      <header className="flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 pt-12 sm:px-6 lg:pt-0">
        <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 font-medium text-[var(--ink-muted)] transition hover:text-[var(--ink-primary)]"
          >
            {isRtl ? 'الأهداف' : 'Goals'}
          </button>
          <BreadcrumbChevron className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
          <span className="truncate font-semibold text-[var(--ink-primary)]">{goal.title}</span>

          <div className="ms-1 flex items-center gap-0.5 shrink-0" data-goal-detail-menu>
            <button
              type="button"
              onClick={() => onUpdateGoal(goal.id, { starred: !goal.starred })}
              aria-label={isRtl ? 'تمييز الهدف بنجمة' : 'Star goal'}
              aria-pressed={Boolean(goal.starred)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-amber-500"
            >
              <Star
                className={cn('h-3.5 w-3.5', goal.starred && 'fill-amber-400 text-amber-500')}
              />
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateGoalStatus(goal.id, goal.status === 'archived' ? 'active' : 'archived')
              }
              aria-label={
                goal.status === 'archived'
                  ? isRtl
                    ? 'استعادة الهدف'
                    : 'Restore goal'
                  : isRtl
                  ? 'أرشفة الهدف'
                  : 'Archive goal'
              }
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Archive className="h-3.5 w-3.5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                aria-label={isRtl ? 'المزيد من إجراءات الهدف' : 'More goal options'}
                aria-expanded={moreMenuOpen}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>

              {moreMenuOpen && (
                <div
                  role="menu"
                  className="popover-surface absolute start-0 top-full z-40 mt-1 w-44 rounded-xl p-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onUpdateGoalStatus(
                        goal.id,
                        goal.status === 'completed' ? 'active' : 'completed'
                      );
                      setMoreMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>
                      {goal.status === 'completed'
                        ? isRtl
                          ? 'إعادة فتح الهدف'
                          : 'Reopen goal'
                        : isRtl
                        ? 'تحديد كمكتمل'
                        : 'Mark completed'}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onDeleteGoal(goal.id);
                      onBack();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-rose-600 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{isRtl ? 'حذف الهدف' : 'Delete goal'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[960px] space-y-6 px-4 py-7 sm:px-8">
          {/* Title & KPI Telemetry Strip */}
          <div className="space-y-5">
            <h1 className="font-display text-[22px] font-bold tracking-tight text-[var(--ink-primary)] sm:text-[24px]">
              {goal.title}
            </h1>

            <div className="flex flex-wrap items-start gap-7 sm:gap-10">
              <div>
                <div className="flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--ink-primary)]">
                  {renderStatusIcon(goal.status, 'h-4 w-4')}
                  <span>{stats.statusLabel}</span>
                </div>
                <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                  {isRtl ? 'الحالة' : 'Status'}
                </div>
              </div>

              <div>
                <div className="text-[14.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                  {stats.tasksCount}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                  {isRtl ? 'المهام' : 'Tasks'}
                </div>
              </div>

              <div>
                <div className="text-[14.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                  {stats.findingsCount}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                  {isRtl ? 'النتائج' : 'Findings'}
                </div>
              </div>

              <div>
                <div className="flex items-baseline gap-1.5 text-[14.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                  <span>{stats.spendAmountLabel}</span>
                  <span className="text-[12px] font-normal text-[var(--ink-muted)]">
                    {stats.spendCapLabel}
                  </span>
                </div>
                <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                  {isRtl ? 'الإنفاق' : 'Spend'}
                </div>
              </div>

              <div>
                <div className="text-[14.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                  {stats.runtimeLabel}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                  {isRtl ? 'مدة التشغيل' : 'Runtime'}
                </div>
              </div>

              <div>
                <div className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                  {stats.lastActivityLabel}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                  {isRtl ? 'آخر نشاط' : 'Last activity'}
                </div>
              </div>
            </div>

            {/* Pause & Plan Agent controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateGoalStatus(goal.id, goal.status === 'paused' ? 'active' : 'paused')
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
              >
                {goal.status === 'paused' ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    <span>{isRtl ? 'استئناف' : 'Resume'}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    <span>{isRtl ? 'إيقاف مؤقت' : 'Pause'}</span>
                  </>
                )}
              </button>

              <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-2.5 pe-1">
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {isRtl ? 'تخطيط' : 'Plan'}
                </span>
                <AgentPicker
                  value={goal.mainAgentId}
                  agents={agents}
                  onChange={(agentId) => onUpdateGoal(goal.id, { mainAgentId: agentId })}
                  triggerLabel={isRtl ? 'اختر الوكيل الرئيسي' : 'Choose main agent'}
                />
              </div>
            </div>

            {/* Context paragraph */}
            {goal.context && (
              <p className="text-[13.5px] leading-6 text-[var(--ink-primary)]">{goal.context}</p>
            )}

            {/* Measurable target row */}
            <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
              <Target className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
              {editingMetric ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={metricDraft}
                    onChange={(e) => setMetricDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveMetric();
                      if (e.key === 'Escape') setEditingMetric(false);
                    }}
                    placeholder={
                      isRtl
                        ? 'مثال: نشر 5 مقارنات أسبوعياً'
                        : 'e.g. Deliver 5 verified digests per week'
                    }
                    className="h-7 w-64 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveMetric}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FF6700] px-2.5 text-[12px] font-medium text-white hover:bg-[#e85d00]"
                  >
                    <Check className="h-3 w-3" />
                    <span>{isRtl ? 'حفظ' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMetric(false)}
                    className="inline-flex h-7 items-center rounded-lg px-2 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <>
                  <span
                    className={
                      goal.targetMetric
                        ? 'font-medium text-[var(--ink-primary)]'
                        : 'text-[var(--ink-muted)]'
                    }
                  >
                    {goal.targetMetric
                      ? goal.targetMetric
                      : isRtl
                      ? 'لم يُحدد هدف قابل للقياس بعد'
                      : 'No measurable target declared yet'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingMetric(true)}
                    className="font-medium text-[var(--ink-primary)] transition hover:underline"
                  >
                    {goal.targetMetric
                      ? isRtl
                        ? 'تعديل المؤشر'
                        : 'Edit metric'
                      : isRtl
                      ? 'تحديد مؤشر'
                      : 'Declare metric'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Current tasks section */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {isRtl ? 'المهام الحالية' : 'Current tasks'}
                </h2>
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {isRtl
                    ? `${stats.canAdvanceCount} قابلة للتقدم`
                    : `${stats.canAdvanceCount} can advance`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setAddingTask((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isRtl ? 'إضافة مهمة' : 'Add task'}</span>
              </button>
            </div>

            {addingTask && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5">
                <input
                  type="text"
                  autoFocus
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddLinkedTaskSubmit();
                    if (e.key === 'Escape') setAddingTask(false);
                  }}
                  placeholder={isRtl ? 'عنوان المهمة المرتبطة بالهدف...' : 'Task title linked to this goal...'}
                  className="flex-1 bg-transparent px-1.5 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddLinkedTaskSubmit}
                  className="h-7 rounded-lg bg-[#FF6700] px-3 text-[12px] font-medium text-white hover:bg-[#e85d00]"
                >
                  {isRtl ? 'إضافة' : 'Add'}
                </button>
              </div>
            )}

            {linkedTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-hairline)] px-4 py-5 text-center text-[12.5px] text-[var(--ink-muted)]">
                {isRtl
                  ? 'لا توجد مهام مرتبطة بهذا الهدف بعد. اضغط «إضافة مهمة» للبدء.'
                  : 'No tasks linked to this goal yet. Click Add task to create one.'}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                {linkedTasks.map((task, idx) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onSelectTask(task.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition hover:bg-[var(--surface-subtle)]/70"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono text-[12px] text-[var(--ink-muted)] tabular-nums shrink-0">
                        #{idx + 1}
                      </span>
                      <TaskStatusIcon status={task.status} className="h-4 w-4 shrink-0" />
                      <span className="truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                        {task.title}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[12px] text-[var(--ink-muted)] tabular-nums">
                      {formatCompactRelativeTime(task.createdAt, locale)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Exploration map section matching 1-detail.png */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {isRtl ? 'خريطة الاستكشاف' : 'Exploration map'}
                </h2>
                <button
                  type="button"
                  onClick={() => setMapExpanded((v) => !v)}
                  aria-label={
                    mapExpanded
                      ? isRtl
                        ? 'تصغير الخريطة'
                        : 'Collapse map'
                      : isRtl
                      ? 'توسيع الخريطة'
                      : 'Expand map'
                  }
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  {mapExpanded ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {/* Map legend */}
              <div className="flex flex-wrap items-center gap-3.5 text-[11.5px] text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-purple-600" />
                  <span>{isRtl ? 'سؤال' : 'Question'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-blue-600" />
                  <span>{isRtl ? 'مهمة' : 'Task'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-emerald-600" />
                  <span>{isRtl ? 'نتيجة' : 'Finding'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-amber-600" />
                  <span>{isRtl ? 'قرار' : 'Decision'}</span>
                </span>
              </div>
            </div>

            <div
              className={cn(
                'relative flex flex-col items-center justify-center overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/20 p-6 transition-all',
                mapExpanded ? 'min-h-[480px]' : 'min-h-[340px]'
              )}
            >
              <div
                className="flex flex-col items-center transition-transform duration-150"
                style={{ transform: `scale(${mapZoom})`, transformOrigin: 'center center' }}
              >
                {/* Root Question Node */}
                <div className="w-[260px] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-purple-500/12 text-purple-600 dark:text-purple-400">
                      <HelpCircle className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="line-clamp-3 text-[12.5px] font-semibold leading-snug text-[var(--ink-primary)]">
                        {mapData.questionNode.title}
                      </div>
                      <div className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                        {mapData.questionNode.answered
                          ? isRtl
                            ? 'تمت الإجابة'
                            : 'Answered'
                          : isRtl
                          ? 'بانتظار الإجابة'
                          : 'Unanswered'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Vertical Connector + Task Nodes */}
                {mapData.taskNodes.length > 0 && (
                  <>
                    <div className="flex flex-col items-center">
                      <div className="h-7 w-px bg-[var(--border-strong)]" />
                      <ChevronDown className="-mt-1.5 h-3.5 w-3.5 text-[var(--border-strong)]" />
                    </div>

                    <div className="flex flex-wrap justify-center gap-4">
                      {mapData.taskNodes.map((node) => (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => onSelectTask(node.id)}
                          className="w-[260px] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 text-start shadow-xs transition hover:border-[var(--border-strong)]"
                        >
                          <div className="mb-2 flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                            <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                              <CircleDashed className="h-3 w-3" />
                              <span>
                                {node.status === 'completed'
                                  ? isRtl
                                    ? 'مكتمل'
                                    : 'Done'
                                  : isRtl
                                  ? 'قيد التشغيل'
                                  : 'Running'}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums">{node.runtimeLabel}</span>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-500/12 text-blue-600 dark:text-blue-400">
                              <ListTodo className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="line-clamp-2 text-[12.5px] font-semibold leading-snug text-[var(--ink-primary)]">
                                {node.title}
                              </div>
                              <div className="mt-1 truncate text-[11px] text-[var(--ink-muted)]">
                                {node.contextSnippet}
                              </div>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center gap-2 border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--ink-muted)]">
                            <ShieldCheck className="h-3 w-3" />
                            <RotateCw className="h-3 w-3" />
                            <span className="tabular-nums">{node.roundNumber}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* Finding Nodes */}
                {mapData.findingNodes.length > 0 && (
                  <>
                    <div className="flex flex-col items-center">
                      <div className="h-6 w-px bg-[var(--border-strong)]" />
                      <ChevronDown className="-mt-1.5 h-3.5 w-3.5 text-[var(--border-strong)]" />
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                      {mapData.findingNodes.map((finding) => (
                        <div
                          key={finding.id}
                          className="w-[240px] rounded-xl border border-emerald-500/25 bg-[var(--surface-card)] p-3 shadow-xs"
                        >
                          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span className="truncate">{finding.title}</span>
                          </div>
                          {finding.summary && (
                            <p className="mt-1 line-clamp-2 text-[11.5px] text-[var(--ink-muted)]">
                              {finding.summary}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Zoom controls matching bottom-right corner of 1-detail.png */}
              <div className="absolute bottom-3 end-3 flex flex-col divide-y divide-[var(--border-hairline)] overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-xs">
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                  aria-label={isRtl ? 'تكبير الخريطة' : 'Zoom in'}
                  className="inline-flex h-7 w-7 items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                  aria-label={isRtl ? 'تصغير الخريطة' : 'Zoom out'}
                  className="inline-flex h-7 w-7 items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom(1)}
                  aria-label={isRtl ? 'إعادة ضبط التكبير' : 'Reset zoom'}
                  className="inline-flex h-7 w-7 items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Scan className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Acceptance standard section */}
          <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--ink-secondary)]" />
                <h2 className="font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {isRtl ? 'معيار القبول' : 'Acceptance standard'}
                </h2>
              </div>
              <span className="text-[12px] text-[var(--ink-muted)]">
                {isRtl
                  ? 'يتحقق قبول الهدف النهائي من كل معيار أدناه'
                  : 'The final goal acceptance checks each of these'}
              </span>
            </div>

            <div className="space-y-2">
              {goal.criteria.map((crit, idx) => (
                <div
                  key={crit.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-[11.5px] font-medium text-[var(--ink-muted)] shrink-0">
                      C{idx + 1}
                    </span>
                    <span className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                      {crit.title}
                    </span>
                  </div>
                  {crit.required && (
                    <span className="shrink-0 rounded bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      {isRtl ? 'مطلوب' : 'Required'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Deliverables / Findings section */}
          <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {isRtl ? 'المخرجات' : 'Deliverables'}
              </h2>
              <button
                type="button"
                onClick={() => setAddingFinding((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isRtl ? 'إضافة نتيجة' : 'Add finding'}</span>
              </button>
            </div>

            {addingFinding && (
              <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3">
                <input
                  type="text"
                  autoFocus
                  value={findingTitle}
                  onChange={(e) => setFindingTitle(e.target.value)}
                  placeholder={isRtl ? 'عنوان النتيجة أو المخرج' : 'Finding or deliverable title'}
                  className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-[12.5px] text-[var(--ink-primary)] focus:outline-none"
                />
                <input
                  type="text"
                  value={findingSummary}
                  onChange={(e) => setFindingSummary(e.target.value)}
                  placeholder={isRtl ? 'ملخص مختصر (اختياري)' : 'Brief summary (optional)'}
                  className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-[12.5px] text-[var(--ink-primary)] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingFinding(false)}
                    className="h-7 rounded-lg px-2.5 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveFinding}
                    className="h-7 rounded-lg bg-[#FF6700] px-3 text-[12px] font-medium text-white hover:bg-[#e85d00]"
                  >
                    {isRtl ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </div>
            )}

            {(goal.findings?.length ?? 0) === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-hairline)] px-4 py-5 text-center text-[12.5px] text-[var(--ink-muted)]">
                {isRtl ? 'لم يتم تسليم أي مخرجات بعد' : 'Nothing delivered yet'}
              </div>
            ) : (
              <div className="space-y-2">
                {goal.findings?.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {f.title}
                      </span>
                      <span className="text-[11.5px] text-[var(--ink-muted)]">
                        {formatCompactRelativeTime(f.createdAt, locale)}
                      </span>
                    </div>
                    {f.summary && (
                      <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">{f.summary}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Activity timeline section */}
          <section className="space-y-3 border-t border-[var(--border-hairline)] pt-5 pb-6">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {isRtl ? 'النشاط' : 'Activity'}
              </h2>
              <span className="text-[12px] text-[var(--ink-muted)]">{activities.length}</span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendComment();
                }}
                placeholder={
                  isRtl ? 'أضف ملاحظة أو تحديثاً حول الهدف...' : 'Add an update or note on this goal...'
                }
                className="flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                disabled={!commentText.trim()}
                onClick={handleSendComment}
                aria-label={isRtl ? 'إرسال الملاحظة' : 'Send update'}
                className={cn(
                  'inline-flex h-7 w-7 items-center justify-center rounded-lg transition',
                  commentText.trim()
                    ? 'bg-[#FF6700] text-white hover:bg-[#e85d00]'
                    : 'text-[var(--ink-muted)] opacity-50'
                )}
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {activities.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 text-[12.5px] text-[var(--ink-muted)]"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--border-strong)]" />
                    <span className="text-[var(--ink-secondary)]">
                      <strong className="font-medium text-[var(--ink-primary)]">
                        {item.authorName}
                      </strong>{' '}
                      {item.kind === 'question'
                        ? isRtl
                          ? `طرح سؤالاً: ${item.message}`
                          : `raised a question: ${item.message}`
                        : item.kind === 'created'
                        ? isRtl
                          ? 'أنشأ الهدف'
                          : 'created the goal'
                        : item.kind === 'linked_task'
                        ? isRtl
                          ? `ربط مهمة: ${item.message}`
                          : `linked task: ${item.message}`
                        : item.kind === 'status'
                        ? isRtl
                          ? `حدّث الحالة إلى ${item.message}`
                          : `updated status to ${item.message}`
                        : item.message}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11.5px]">
                    {formatRelativeTaskTime(item.createdAt, locale)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
