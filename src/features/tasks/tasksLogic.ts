/**
 * @file src/features/tasks/tasksLogic.ts
 * @description Pure domain logic for filtering, grouping, scheduling, timezone formatting,
 * calendar grid calculation, validation, and safe persistence normalization.
 */

import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { tzOffset } from '@date-fns/tz';
import type {
  AcceptanceCriterion,
  CalendarDayCell,
  GoalFindingItem,
  GoalItem,
  GoalStatusFilter,
  ScheduleConfig,
  ScheduleFrequency,
  TaskDisplayOptions,
  TaskFilterState,
  TasksModuleState,
  WebSearchMode,
  WorkTaskItem,
  WorkTaskPriority,
  WorkTaskStatus,
} from './types';

/** Ordered lifecycle statuses for grouped task rendering. */
export const WORK_TASK_STATUS_ORDER: readonly WorkTaskStatus[] = [
  'pending_review',
  'in_progress',
  'backlog',
  'scheduled',
  'completed',
  'failed',
  'canceled',
] as const;

/** Default statuses visible as collapsible groups on initial render. */
export const DEFAULT_COLLAPSIBLE_STATUSES: readonly WorkTaskStatus[] = [
  'pending_review',
  'in_progress',
  'backlog',
  'scheduled',
  'completed',
  'failed',
  'canceled',
] as const;

/** Ordered priorities with keyboard shortcut digits matching the reference menu. */
export const PRIORITY_OPTIONS: ReadonlyArray<{
  id: WorkTaskPriority;
  shortcut: string;
  weight: number;
}> = [
  { id: 'none', shortcut: '1', weight: 0 },
  { id: 'urgent', shortcut: '2', weight: 4 },
  { id: 'high', shortcut: '3', weight: 3 },
  { id: 'normal', shortcut: '4', weight: 2 },
  { id: 'low', shortcut: '5', weight: 1 },
] as const;

/** Curated IANA timezone list for the Scheduler Advanced Settings selector. */
export const COMMON_TIMEZONES: readonly string[] = [
  'Africa/Cairo',
  'Asia/Riyadh',
  'Asia/Dubai',
  'Asia/Amman',
  'Asia/Kuwait',
  'Africa/Casablanca',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Tokyo',
  'UTC',
] as const;

export const DEFAULT_TASK_FILTERS: TaskFilterState = {
  searchQuery: '',
  statuses: [],
  priorities: [],
  agentIds: [],
  assigneeIds: [],
  creatorIds: [],
  projectIds: [],
  labels: [],
  datePreset: 'all',
};

export const DEFAULT_TASK_DISPLAY_OPTIONS: TaskDisplayOptions = {
  groupBy: 'status',
  sortBy: 'updated_at',
  showEmptyGroups: false,
  showCompleted: true,
  compactRows: false,
  viewMode: 'list',
  subGroupBy: 'none',
  sortDirection: 'desc',
  sortCompletedByRecency: true,
  completedCanceledRange: 'all',
  showArchived: false,
  showSubTasks: false,
};

/**
 * Formats a sequential workspace key such as "T-1".
 */
export function formatTaskKey(sequence: number, prefix = 'T'): string {
  const safe = Number.isFinite(sequence) && sequence > 0 ? Math.floor(sequence) : 1;
  return `${prefix}-${safe}`;
}

/**
 * Resolves the browser IANA timezone with a safe UTC fallback.
 */
export function getDefaultTimezone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return resolved && resolved.trim().length > 0 ? resolved : 'Africa/Cairo';
  } catch {
    return 'Africa/Cairo';
  }
}

/**
 * Formats an IANA timezone offset label such as "UTC+02:00".
 */
export function formatTimezoneOffsetLabel(timezone: string, referenceDate: Date = new Date()): string {
  try {
    const minutes = tzOffset(timezone, referenceDate);
    const sign = minutes >= 0 ? '+' : '-';
    const abs = Math.abs(minutes);
    const hh = String(Math.floor(abs / 60)).padStart(2, '0');
    const mm = String(abs % 60).padStart(2, '0');
    return `UTC${sign}${hh}:${mm}`;
  } catch {
    return 'UTC+00:00';
  }
}

/**
 * Returns the full human-readable timezone name (e.g., "Eastern European Standard Time").
 */
export function getTimezoneLongName(timezone: string, locale = 'en-US', date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      timeZoneName: 'long',
    }).formatToParts(date);
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? timezone;
  } catch {
    return timezone;
  }
}

/**
 * Pads a clock unit to two digits ("09", "00").
 */
export function padClock(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

/**
 * Builds a concise schedule summary label for the Scheduler button.
 */
export function formatScheduleTime(schedule: Pick<ScheduleConfig, 'hour' | 'minute'>): string {
  return `${padClock(schedule.hour)}:${padClock(schedule.minute)}`;
}

/**
 * Generates a localized summary phrase key and interpolation params for a schedule.
 */
export function getScheduleSummaryDescriptor(schedule: ScheduleConfig): {
  frequency: ScheduleFrequency;
  time: string;
} {
  return {
    frequency: schedule.frequency,
    time: formatScheduleTime(schedule),
  };
}

/**
 * Builds a default schedule configuration anchored at 09:00 in the specified timezone.
 */
export function createDefaultSchedule(timezone: string = getDefaultTimezone()): ScheduleConfig {
  return {
    frequency: 'daily',
    hour: 9,
    minute: 0,
    timezone,
    continuous: true,
    maxRuns: null,
    weekday: 1,
    monthDay: 1,
  };
}

/**
 * Counts how many active filter facets are currently applied.
 */
export function countActiveTaskFilters(filters: TaskFilterState): number {
  let count = 0;
  if (filters.statuses.length > 0) count += filters.statuses.length;
  if (filters.priorities.length > 0) count += filters.priorities.length;
  if (filters.agentIds.length > 0) count += filters.agentIds.length;
  if (filters.assigneeIds.length > 0) count += filters.assigneeIds.length;
  if (filters.creatorIds.length > 0) count += filters.creatorIds.length;
  if (filters.projectIds.length > 0) count += filters.projectIds.length;
  if (filters.labels.length > 0) count += filters.labels.length;
  if (filters.datePreset !== 'all') count += 1;
  return count;
}

/**
 * Toggles a string value inside a filter array immutably.
 */
export function toggleFilterValue<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/**
 * Filters a task array across search query and all structured facets.
 */
export function filterWorkTasks(
  tasks: WorkTaskItem[],
  filters: TaskFilterState,
  options: Pick<TaskDisplayOptions, 'showCompleted' | 'completedCanceledRange'> = {
    showCompleted: true,
  },
  now: Date = new Date()
): WorkTaskItem[] {
  const query = filters.searchQuery.trim().toLowerCase();
  const todayStart = startOfDay(now);

  return tasks.filter((task) => {
    const isTerminal = task.status === 'completed' || task.status === 'canceled';
    const explicitRange = options.completedCanceledRange;
    const statusExplicitlyFiltered = filters.statuses.includes(task.status);

    if (explicitRange !== undefined && isTerminal && !statusExplicitlyFiltered) {
      if (explicitRange === 'none') return false;
      if (explicitRange !== 'all') {
        const parsed = safeParseDate(task.createdAt);
        if (!parsed) return false;
        const diffDays = (todayStart.getTime() - startOfDay(parsed).getTime()) / (1000 * 60 * 60 * 24);
        if (explicitRange === 'day' && diffDays > 1) return false;
        if (explicitRange === 'week' && diffDays > 7) return false;
        if (explicitRange === 'month' && diffDays > 30) return false;
      }
    } else if (!options.showCompleted && task.status === 'completed' && !filters.statuses.includes('completed')) {
      return false;
    }

    if (filters.statuses.length > 0 && !filters.statuses.includes(task.status)) {
      return false;
    }

    if (filters.priorities.length > 0 && !filters.priorities.includes(task.priority)) {
      return false;
    }

    if (filters.agentIds.length > 0) {
      const targetId = task.agentId ?? '__unassigned__';
      if (!filters.agentIds.includes(targetId)) return false;
    }

    if (filters.assigneeIds.length > 0) {
      const targetId = task.assigneeId ?? '__unassigned__';
      if (!filters.assigneeIds.includes(targetId)) return false;
    }

    if (filters.creatorIds.length > 0 && !filters.creatorIds.includes(task.creatorId)) {
      return false;
    }

    if (filters.projectIds.length > 0) {
      const targetId = task.projectId ?? '__none__';
      if (!filters.projectIds.includes(targetId)) return false;
    }

    if (filters.labels.length > 0 && !filters.labels.some((lbl) => task.labels.includes(lbl))) {
      return false;
    }

    if (filters.datePreset !== 'all') {
      const parsed = safeParseDate(task.createdAt);
      if (!parsed) return false;
      const diffMs = todayStart.getTime() - startOfDay(parsed).getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (filters.datePreset === 'today' && diffDays !== 0) return false;
      if (filters.datePreset === 'week' && (diffDays < 0 || diffDays > 7)) return false;
      if (filters.datePreset === 'month' && (diffDays < 0 || diffDays > 30)) return false;
    }

    if (!query) return true;

    return (
      task.key.toLowerCase().includes(query) ||
      task.title.toLowerCase().includes(query) ||
      task.instruction.toLowerCase().includes(query) ||
      task.labels.some((lbl) => lbl.toLowerCase().includes(query))
    );
  });
}

function getPriorityWeight(priority: WorkTaskPriority): number {
  return PRIORITY_OPTIONS.find((p) => p.id === priority)?.weight ?? 0;
}

/**
 * Sorts tasks according to the active display option.
 */
export function sortWorkTasks(
  tasks: WorkTaskItem[],
  sortBy: TaskDisplayOptions['sortBy'],
  options?: Pick<TaskDisplayOptions, 'sortDirection' | 'sortCompletedByRecency'>
): WorkTaskItem[] {
  const direction = options?.sortDirection ?? (sortBy === 'oldest' ? 'asc' : 'desc');
  const multiplier = direction === 'asc' ? 1 : -1;
  const completedByRecency = options?.sortCompletedByRecency ?? false;
  const copy = [...tasks];

  copy.sort((a, b) => {
    if (completedByRecency) {
      const aDone = a.status === 'completed' || a.status === 'canceled';
      const bDone = b.status === 'completed' || b.status === 'canceled';
      if (aDone && bDone) {
        return b.createdAt.localeCompare(a.createdAt);
      }
    }

    if (sortBy === 'priority') {
      const diff = (getPriorityWeight(a.priority) - getPriorityWeight(b.priority)) * multiplier;
      if (diff !== 0) return diff;
      return b.createdAt.localeCompare(a.createdAt);
    }

    if (sortBy === 'title') {
      return a.title.localeCompare(b.title) * multiplier;
    }

    if (sortBy === 'oldest') {
      return a.createdAt.localeCompare(b.createdAt);
    }

    if (sortBy === 'newest') {
      return b.createdAt.localeCompare(a.createdAt);
    }

    return a.createdAt.localeCompare(b.createdAt) * multiplier;
  });
  return copy;
}

/**
 * Groups tasks by status, priority, agent, or flat list for collapsible rendering or board columns.
 */
export function groupWorkTasks(
  tasks: WorkTaskItem[],
  groupBy: TaskDisplayOptions['groupBy'],
  sortBy: TaskDisplayOptions['sortBy'],
  showEmptyGroups: boolean,
  options?: Pick<TaskDisplayOptions, 'sortDirection' | 'sortCompletedByRecency'>
): Array<{ groupKey: string; items: WorkTaskItem[] }> {
  const sorted = sortWorkTasks(tasks, sortBy, options);

  if (groupBy === 'none') {
    return sorted.length > 0 ? [{ groupKey: 'all', items: sorted }] : [];
  }

  if (groupBy === 'priority') {
    const order: WorkTaskPriority[] = ['urgent', 'high', 'normal', 'low', 'none'];
    return order
      .map((priority) => ({
        groupKey: priority,
        items: sorted.filter((task) => task.priority === priority),
      }))
      .filter((group) => showEmptyGroups || group.items.length > 0);
  }

  if (groupBy === 'agent') {
    const keys = Array.from(
      new Set(sorted.map((task) => task.agentId ?? '__unassigned__'))
    );
    return keys
      .map((agentKey) => ({
        groupKey: agentKey,
        items: sorted.filter((task) => (task.agentId ?? '__unassigned__') === agentKey),
      }))
      .filter((group) => showEmptyGroups || group.items.length > 0);
  }

  return WORK_TASK_STATUS_ORDER.map((status) => ({
    groupKey: status,
    items: sorted.filter((task) => task.status === status),
  })).filter((group) => showEmptyGroups || group.items.length > 0);
}

/**
 * Safely parses an ISO date string into a valid Date instance.
 */
export function safeParseDate(value: string): Date | null {
  try {
    const d = parseISO(value);
    return Number.isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

/**
 * Generates a real calendar grid covering full weeks around the given month.
 */
export function getMonthCalendarGrid(
  monthDate: Date,
  today: Date = new Date(),
  weekStartsOn: 0 | 1 | 6 = 0
): CalendarDayCell[] {
  const monthStart = startOfMonth(monthDate);
  const monthEnd = endOfMonth(monthDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn });

  const cells: CalendarDayCell[] = [];
  let cursor = gridStart;

  while (cursor <= gridEnd) {
    cells.push({
      date: cursor,
      isoDate: format(cursor, 'yyyy-MM-dd'),
      dayNumber: cursor.getDate(),
      isCurrentMonth: isSameMonth(cursor, monthStart),
      isToday: isSameDay(cursor, today),
    });
    cursor = addDays(cursor, 1);
  }

  return cells;
}

/**
 * Determines whether a scheduled task recurs on a given calendar day.
 */
export function doesScheduleOccurOnDate(schedule: ScheduleConfig, date: Date): boolean {
  const dayOfWeek = date.getDay();
  const dayOfMonth = date.getDate();

  switch (schedule.frequency) {
    case 'hourly':
    case 'daily':
      return true;
    case 'weekdays':
      return dayOfWeek >= 1 && dayOfWeek <= 5;
    case 'weekly':
      return dayOfWeek === schedule.weekday;
    case 'monthly':
      return dayOfMonth === schedule.monthDay;
    default:
      return false;
  }
}

/**
 * Formats a short task display date (e.g., "Dec 29").
 */
export function formatShortTaskDate(isoDate: string, locale: string): string {
  const parsed = safeParseDate(isoDate);
  if (!parsed) return isoDate;
  try {
    return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  } catch {
    return format(parsed, 'MMM d');
  }
}

/**
 * Validates the first step of the Goal Creation Wizard.
 */
export function validateGoalStepOne(goalText: string): { valid: boolean; errorKey?: string } {
  if (!goalText.trim()) {
    return { valid: false, errorKey: 'goals.validation.goalRequired' };
  }
  return { valid: true };
}

/**
 * Validates a criterion entered in the nested Add Acceptance Criterion dialog.
 */
export function validateCriterionInput(
  input: Pick<AcceptanceCriterion, 'title'>
): { valid: boolean; errorKey?: string } {
  if (!input.title.trim()) {
    return { valid: false, errorKey: 'goals.validation.criterionTitleRequired' };
  }
  return { valid: true };
}

/**
 * Validates a scheduled task form before creation.
 */
export function validateScheduledTaskInput(input: {
  title: string;
  instruction: string;
  continuous: boolean;
  maxRuns: number | null;
}): { valid: boolean; errorKey?: string } {
  if (!input.title.trim() && !input.instruction.trim()) {
    return { valid: false, errorKey: 'scheduled.validation.titleOrInstructionRequired' };
  }
  if (!input.continuous && (input.maxRuns === null || input.maxRuns < 1)) {
    return { valid: false, errorKey: 'scheduled.validation.maxRunsPositive' };
  }
  return { valid: true };
}

/**
 * Creates a clean normalized TasksModuleState safe for Zustand persist hydration.
 */
export function normalizeTasksModuleState(
  raw: Partial<TasksModuleState> | undefined,
  fallback: TasksModuleState
): TasksModuleState {
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  return {
    workTasks: Array.isArray(raw.workTasks) ? raw.workTasks : fallback.workTasks,
    taskLabels: Array.isArray(raw.taskLabels)
      ? Array.from(new Set(raw.taskLabels.filter((l): l is string => typeof l === 'string' && l.trim().length > 0)))
      : fallback.taskLabels,
    goals: Array.isArray(raw.goals) ? raw.goals : fallback.goals,
    scheduledTasks: Array.isArray(raw.scheduledTasks) ? raw.scheduledTasks : fallback.scheduledTasks,
    nextTaskNumber:
      typeof raw.nextTaskNumber === 'number' && Number.isFinite(raw.nextTaskNumber) && raw.nextTaskNumber >= 1
        ? Math.floor(raw.nextTaskNumber)
        : fallback.nextTaskNumber,
    taskAgentTopics: Array.isArray(raw.taskAgentTopics) ? raw.taskAgentTopics : fallback.taskAgentTopics,
    activeTaskAgentTopicId:
      typeof raw.activeTaskAgentTopicId === 'string' || raw.activeTaskAgentTopicId === null
        ? raw.activeTaskAgentTopicId
        : fallback.activeTaskAgentTopicId,
    taskDisplayOptions: {
      ...DEFAULT_TASK_DISPLAY_OPTIONS,
      ...(raw.taskDisplayOptions && typeof raw.taskDisplayOptions === 'object' ? raw.taskDisplayOptions : {}),
    },
  };
}

/**
 * Generates a concise local response inside the Task Agent side drawer.
 */
export function generateTaskAgentReply(params: {
  prompt: string;
  agentName: string;
  modelLabel: string;
  webSearchMode: WebSearchMode;
  locale: 'ar' | 'en';
  taskCount: number;
  goalCount: number;
  scheduledCount: number;
}): string {
  const { prompt, agentName, modelLabel, webSearchMode, locale, taskCount, goalCount, scheduledCount } = params;
  const searchStatus = webSearchMode === 'auto' ? (locale === 'ar' ? 'تلقائي' : 'Auto') : locale === 'ar' ? 'معطّل' : 'Off';

  if (locale === 'ar') {
    return [
      `تمت قراءة طلبك بواسطة **${agentName}** (${modelLabel} · بحث الويب: ${searchStatus}).`,
      `لديك حالياً **${taskCount}** مهمة، **${goalCount}** هدف، و**${scheduledCount}** مهمة مجدولة.`,
      `> ${prompt.trim()}`,
      `يمكنك أيضاً استخدام شريط إنشاء المهمة أو زر **إنشاء مهمة مجدولة** لتحويل هذه الخطوة مباشرة إلى سجل قابل للتتبع.`,
    ].join('\n\n');
  }

  return [
    `Processed by **${agentName}** (${modelLabel} · Web search: ${searchStatus}).`,
    `Current workspace summary: **${taskCount}** tasks, **${goalCount}** goals, and **${scheduledCount}** scheduled automations.`,
    `> ${prompt.trim()}`,
    `Use the inline composer or **Create scheduled task** to turn this directly into a tracked item.`,
  ].join('\n\n');
}

/**
 * Formats a relative timestamp label ("just now", "6 minutes ago", "2 hours ago") cleanly in EN or AR.
 */
export function formatRelativeTaskTime(
  isoDate: string,
  locale: 'ar' | 'en',
  now: Date = new Date()
): string {
  const parsed = safeParseDate(isoDate);
  if (!parsed) return isoDate;
  const diffSec = Math.max(0, Math.floor((now.getTime() - parsed.getTime()) / 1000));

  if (diffSec < 60) {
    return locale === 'ar' ? 'الآن' : 'just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    if (locale === 'ar') {
      return diffMin === 1 ? 'منذ دقيقة' : `منذ ${diffMin} دقيقة`;
    }
    return diffMin === 1 ? '1 minute ago' : `${diffMin} minutes ago`;
  }
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) {
    if (locale === 'ar') {
      return diffHrs === 1 ? 'منذ ساعة' : `منذ ${diffHrs} ساعة`;
    }
    return diffHrs === 1 ? '1 hour ago' : `${diffHrs} hours ago`;
  }
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) {
    if (locale === 'ar') {
      return diffDays === 1 ? 'منذ يوم' : `منذ ${diffDays} يوم`;
    }
    return diffDays === 1 ? '1 day ago' : `${diffDays} days ago`;
  }
  return formatShortTaskDate(isoDate, locale);
}

/**
 * Determines whether a task instruction should show a "Show more" collapse toggle.
 */
export function shouldCollapseInstruction(instruction: string): boolean {
  const trimmed = instruction.trim();
  if (!trimmed) return false;
  const lines = trimmed.split('\n').length;
  return lines > 6 || trimmed.length > 380;
}

/**
 * Returns an immutable subtask list with the target subtask's completion toggled.
 */
export function toggleTaskSubtaskList<T extends { id: string; completed: boolean }>(
  subtasks: T[],
  subtaskId: string
): T[] {
  return subtasks.map((item) =>
    item.id === subtaskId ? { ...item, completed: !item.completed } : item
  );
}

/**
 * Filters goals by search query, agent assignment, and overview status pill tab.
 */
export function filterGoals(
  goals: GoalItem[],
  params: {
    query: string;
    agentId: string;
    statusFilter: GoalStatusFilter;
  }
): GoalItem[] {
  const cleanQuery = params.query.trim().toLowerCase();

  return goals.filter((goal) => {
    if (params.statusFilter === 'all' && goal.status === 'archived') {
      return false;
    }
    if (params.statusFilter === 'needs_you' && goal.status !== 'paused') {
      return false;
    }
    if (params.statusFilter === 'in_progress' && goal.status !== 'active') {
      return false;
    }
    if (params.statusFilter === 'completed' && goal.status !== 'completed') {
      return false;
    }
    if (params.statusFilter === 'archived' && goal.status !== 'archived') {
      return false;
    }

    if (params.agentId !== 'all') {
      if (goal.mainAgentId !== params.agentId && goal.executorAgentId !== params.agentId) {
        return false;
      }
    }

    if (!cleanQuery) return true;

    return (
      goal.title.toLowerCase().includes(cleanQuery) ||
      goal.context.toLowerCase().includes(cleanQuery) ||
      goal.key.toLowerCase().includes(cleanQuery)
    );
  });
}

/**
 * Computes completed vs total tasks linked to a goal.
 */
export function computeGoalProgress(
  goal: GoalItem,
  workTasks: WorkTaskItem[]
): { done: number; total: number; percent: number } {
  const linked = workTasks.filter((task) => task.goalId === goal.id);
  const total = linked.length;
  const done = linked.filter((task) => task.status === 'completed').length;
  const percent = total > 0 ? Math.round((done / total) * 100) : goal.status === 'completed' ? 100 : 0;
  return { done, total, percent };
}

/**
 * Formats a compact relative age string ("1m", "2h", "3d") matching the Goals list row.
 */
export function formatCompactRelativeTime(
  isoDate: string,
  locale: 'ar' | 'en',
  now: Date = new Date()
): string {
  const parsed = safeParseDate(isoDate);
  if (!parsed) return isoDate;
  const diffMin = Math.max(1, Math.floor((now.getTime() - parsed.getTime()) / 60000));
  if (diffMin < 60) {
    return locale === 'ar' ? `${diffMin} د` : `${diffMin}m`;
  }
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) {
    return locale === 'ar' ? `${diffHrs} س` : `${diffHrs}h`;
  }
  const diffDays = Math.floor(diffHrs / 24);
  return locale === 'ar' ? `${diffDays} ي` : `${diffDays}d`;
}

export interface GoalDetailStats {
  statusLabel: string;
  tasksCount: number;
  canAdvanceCount: number;
  findingsCount: number;
  spendAmountLabel: string;
  spendCapLabel: string;
  runtimeLabel: string;
  lastActivityLabel: string;
}

/**
 * Computes telemetry summary metrics for the Goal Detail hero strip.
 */
export function computeGoalDetailStats(
  goal: GoalItem,
  linkedTasks: WorkTaskItem[],
  locale: 'ar' | 'en',
  now: Date = new Date()
): GoalDetailStats {
  const statusMap: Record<GoalItem['status'], { ar: string; en: string }> = {
    active: { ar: 'قيد المتابعة', en: 'Pursuing' },
    paused: { ar: 'متوقف مؤقتاً', en: 'Paused' },
    completed: { ar: 'مكتمل', en: 'Completed' },
    archived: { ar: 'مؤرشف', en: 'Archived' },
  };
  const statusLabel = locale === 'ar' ? statusMap[goal.status].ar : statusMap[goal.status].en;

  const tasksCount = linkedTasks.length;
  const canAdvanceCount = linkedTasks.filter(
    (t) => t.status === 'backlog' || t.status === 'in_progress' || t.status === 'pending_review'
  ).length;
  const findingsCount = goal.findings?.length ?? 0;

  const spendAmountLabel = '$0';
  const spendCapLabel =
    goal.costBudget && goal.costBudget > 0
      ? `$${goal.costBudget}`
      : locale === 'ar'
      ? 'بدون حد'
      : 'Uncapped';

  const parsedStart = safeParseDate(goal.createdAt);
  const diffSec = parsedStart ? Math.max(0, Math.floor((now.getTime() - parsedStart.getTime()) / 1000)) : 0;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  const runtimeLabel =
    mins > 0
      ? locale === 'ar'
        ? `${mins} د ${secs} ث`
        : `${mins}m ${secs}s`
      : locale === 'ar'
      ? `${Math.max(1, secs)} ث`
      : `${Math.max(1, secs)}s`;

  const lastIso = goal.updatedAt ?? linkedTasks[0]?.createdAt ?? goal.createdAt;
  const lastActivityLabel = formatRelativeTaskTime(lastIso, locale, now);

  return {
    statusLabel,
    tasksCount,
    canAdvanceCount,
    findingsCount,
    spendAmountLabel,
    spendCapLabel,
    runtimeLabel,
    lastActivityLabel,
  };
}

export interface GoalExplorationMapData {
  questionNode: {
    id: string;
    title: string;
    answered: boolean;
  };
  taskNodes: Array<{
    id: string;
    title: string;
    contextSnippet: string;
    status: WorkTaskStatus;
    roundNumber: number;
    runtimeLabel: string;
  }>;
  findingNodes: GoalFindingItem[];
}

/**
 * Builds normalized exploration map nodes (root Question -> Task nodes -> Finding nodes) for GoalDetailView.
 */
export function buildGoalExplorationNodes(
  goal: GoalItem,
  linkedTasks: WorkTaskItem[],
  locale: 'ar' | 'en',
  now: Date = new Date()
): GoalExplorationMapData {
  const answered = linkedTasks.some((t) => t.status === 'completed');
  return {
    questionNode: {
      id: `q-${goal.id}`,
      title: goal.title,
      answered,
    },
    taskNodes: linkedTasks.map((task, idx) => {
      const parsed = safeParseDate(task.createdAt);
      const diffSec = parsed ? Math.max(1, Math.floor((now.getTime() - parsed.getTime()) / 1000)) : 12;
      const mins = Math.floor(diffSec / 60);
      const secs = diffSec % 60;
      const runtimeLabel =
        mins > 0
          ? locale === 'ar'
            ? `${mins} د ${secs} ث`
            : `${mins}m ${secs}s`
          : locale === 'ar'
          ? `${secs} ث`
          : `${secs}s`;
      const rawSnippet = task.instruction.trim() || task.title;
      return {
        id: task.id,
        title: task.title,
        contextSnippet: rawSnippet.length > 56 ? `${rawSnippet.slice(0, 56).trim()}...` : rawSnippet,
        status: task.status,
        roundNumber: Math.max(1, goal.completedRounds || idx + 1),
        runtimeLabel,
      };
    }),
    findingNodes: goal.findings ?? [],
  };
}

export interface NextScheduledRunInfo {
  dateLabel: string;
  relativeLabel: string;
}

/**
 * Computes the next scheduled execution timestamp and localized date + relative labels.
 */
export function computeNextScheduledRun(
  schedule: ScheduleConfig,
  locale: 'ar' | 'en',
  now: Date = new Date()
): NextScheduledRunInfo {
  let target: Date | null = null;

  if (schedule.frequency === 'hourly') {
    const candidate = new Date(now);
    candidate.setMinutes(schedule.minute, 0, 0);
    if (candidate.getTime() <= now.getTime()) {
      candidate.setHours(candidate.getHours() + 1);
    }
    target = candidate;
  } else {
    for (let dayOffset = 0; dayOffset <= 35; dayOffset += 1) {
      const candidateDay = addDays(startOfDay(now), dayOffset);
      if (!doesScheduleOccurOnDate(schedule, candidateDay)) continue;
      const candidate = new Date(candidateDay);
      candidate.setHours(schedule.hour, schedule.minute, 0, 0);
      if (candidate.getTime() > now.getTime()) {
        target = candidate;
        break;
      }
    }
  }

  if (!target) {
    target = addDays(startOfDay(now), 1);
    target.setHours(schedule.hour, schedule.minute, 0, 0);
  }

  const timePart = formatScheduleTime(schedule);
  let shortDate: string;
  try {
    shortDate = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
      month: 'short',
      day: 'numeric',
    }).format(target);
  } catch {
    shortDate = format(target, 'MMM d');
  }
  const dateLabel = `${shortDate} ${timePart}`;

  const diffMin = Math.max(1, Math.round((target.getTime() - now.getTime()) / 60000));
  let relativeLabel: string;
  if (diffMin < 60) {
    relativeLabel = locale === 'ar' ? `خلال ${diffMin} دقيقة` : `in ${diffMin} minutes`;
  } else {
    const diffHrs = Math.round(diffMin / 60);
    if (diffHrs < 48) {
      relativeLabel =
        locale === 'ar'
          ? diffHrs === 1
            ? 'خلال ساعة'
            : `خلال ${diffHrs} ساعة`
          : diffHrs === 1
          ? 'in 1 hour'
          : `in ${diffHrs} hours`;
    } else {
      const diffDays = Math.round(diffHrs / 24);
      relativeLabel =
        locale === 'ar'
          ? diffDays === 1
            ? 'خلال يوم'
            : `خلال ${diffDays} يوم`
          : diffDays === 1
          ? 'in 1 day'
          : `in ${diffDays} days`;
    }
  }

  return { dateLabel, relativeLabel };
}




