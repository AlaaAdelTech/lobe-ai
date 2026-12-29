/**
 * @file src/features/tasks/types.ts
 * @description Domain types for the Axoz Tasks, Goals, and Scheduled Automation module.
 * All identifiers are opaque strings scoped for multi-tenant isolation.
 */

import type { ChatAttachment } from '../../types/workspace';

/** Active sub-tab inside the Tasks & Goals workspace view. */
export type TasksViewTab = 'tasks' | 'goals' | 'scheduled';

/** Display mode inside the Scheduled tab. */
export type ScheduledLayoutMode = 'list' | 'calendar';

/** Canonical lifecycle statuses for tasks, matching the reference workflow. */
export type WorkTaskStatus =
  | 'backlog'
  | 'in_progress'
  | 'scheduled'
  | 'pending_review'
  | 'completed'
  | 'failed'
  | 'canceled';

/** Priority levels mapped to keyboard shortcuts 1 through 5. */
export type WorkTaskPriority = 'none' | 'urgent' | 'high' | 'normal' | 'low';

/** Supported recurrence schedules for automated tasks. */
export type ScheduleFrequency = 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'hourly';

/** Web search behavior inside the Task Agent side drawer. */
export type WebSearchMode = 'off' | 'auto';

/** Layout mode for the Tasks list tab. */
export type TaskViewMode = 'list' | 'board';

/** Group-by modes available from the header View options popover. */
export type TaskGroupBy = 'status' | 'priority' | 'agent' | 'none';

/** Sort modes available from the header View options popover. */
export type TaskSortBy =
  | 'updated_at'
  | 'created_at'
  | 'newest'
  | 'oldest'
  | 'priority'
  | 'title';

/** Visibility window for completed and canceled tasks. */
export type TaskCompletedRange = 'none' | 'day' | 'week' | 'month' | 'all';

/** Individual subtask checklist item belonging to a WorkTaskItem. */
export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

/** Activity feed entry on a task detail page (execution run, comment, or creation audit). */
export interface TaskActivityItem {
  id: string;
  kind: 'run' | 'comment' | 'created';
  authorName: string;
  agentId?: string | null;
  runNumber?: number;
  status?: WorkTaskStatus;
  summary?: string;
  loopLabel?: string;
  durationLabel?: string;
  verificationLabel?: string;
  createdAt: string;
}

/** Core task record rendered inside the grouped Tasks list. */
export interface WorkTaskItem {
  /** Opaque internal unique ID. */
  id: string;
  /** Human-readable workspace key (e.g., "T-1"). */
  key: string;
  /** Single-line task title. */
  title: string;
  /** Full task instruction or prompt body. */
  instruction: string;
  status: WorkTaskStatus;
  priority: WorkTaskPriority;
  /** Tenant-scoped label names attached to this task. */
  labels: string[];
  projectId: string | null;
  agentId: string | null;
  assigneeId: string | null;
  creatorId: string;
  attachments: ChatAttachment[];
  /** ISO date string (YYYY-MM-DD or full ISO timestamp). */
  createdAt: string;
  dueDate: string | null;
  /** Optional linked goal ID ("Part of goal"). */
  goalId?: string | null;
  /** Optional execution model ID override. */
  modelId?: string | null;
  /** Optional human-readable schedule preset or cron label. */
  scheduleLabel?: string | null;
  /** Optional acceptance goal summary text. */
  acceptanceSummary?: string | null;
  /** Optional verification state badge text. */
  verificationStatus?: 'awaiting' | 'verified' | 'failed';
  /** Optional starred state. */
  starred?: boolean;
  /** Optional archived state. */
  archived?: boolean;
  /** Optional task checklist items. */
  subtasks?: TaskSubtask[];
  /** Optional activity log entries (runs & comments). */
  activities?: TaskActivityItem[];
}

/** Verifiable acceptance criterion attached to a Goal execution plan. */
export interface AcceptanceCriterion {
  id: string;
  /** Short title describing what is checked. */
  title: string;
  /** Optional extra context for the verifier. */
  notes: string;
  /** Entity responsible for verifying the criterion. */
  checkedBy: 'agent' | 'user';
  /** Exact pass conditions and required evidence. */
  judgePrompt: string;
  /** When true, the goal cannot complete while this check fails. */
  required: boolean;
}

/** Activity entry recorded on a Goal detail timeline. */
export interface GoalActivityItem {
  id: string;
  kind: 'created' | 'linked_task' | 'planner' | 'question' | 'status' | 'comment';
  authorName: string;
  message: string;
  statusLabel?: string;
  createdAt: string;
}

/** Finding / deliverable note produced while pursuing a Goal. */
export interface GoalFindingItem {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
}

/** Autonomous goal record configured through the 2-step creation wizard. */
export interface GoalItem {
  id: string;
  key: string;
  title: string;
  context: string;
  criteria: AcceptanceCriterion[];
  mainAgentId: string | null;
  executorAgentId: string | null;
  roundBudget: number;
  /** Maximum spend in USD, or null for no cap. */
  costBudget: number | null;
  attachments: ChatAttachment[];
  status: 'active' | 'paused' | 'completed' | 'archived';
  createdAt: string;
  completedRounds: number;
  starred?: boolean;
  targetMetric?: string | null;
  findings?: GoalFindingItem[];
  activities?: GoalActivityItem[];
  updatedAt?: string;
}

/** Filter pill tabs on the Goals overview screen. */
export type GoalStatusFilter = 'all' | 'needs_you' | 'in_progress' | 'completed' | 'archived';

/** Schedule configuration for automated recurring tasks. */
export interface ScheduleConfig {
  frequency: ScheduleFrequency;
  /** 24-hour clock value (0..23). */
  hour: number;
  /** Minute value (0..59). */
  minute: number;
  /** IANA timezone identifier (e.g., "Africa/Cairo"). */
  timezone: string;
  /** When true, the task runs indefinitely without a max run cap. */
  continuous: boolean;
  /** Maximum number of executions when continuous is false. */
  maxRuns: number | null;
  /** Day of week (0 = Sunday .. 6 = Saturday) for weekly schedules. */
  weekday: number;
  /** Day of month (1..28) for monthly schedules. */
  monthDay: number;
}

/** Automated scheduled task rendered in List and Calendar views. */
export interface ScheduledTaskItem {
  id: string;
  key: string;
  title: string;
  instruction: string;
  schedule: ScheduleConfig;
  priority: WorkTaskPriority;
  labels: string[];
  projectId: string | null;
  agentId: string | null;
  attachments: ChatAttachment[];
  enabled: boolean;
  createdAt: string;
}

/** Multi-facet filter state for Tasks and Scheduled lists. */
export interface TaskFilterState {
  searchQuery: string;
  statuses: WorkTaskStatus[];
  priorities: WorkTaskPriority[];
  agentIds: string[];
  assigneeIds: string[];
  creatorIds: string[];
  projectIds: string[];
  labels: string[];
  datePreset: 'all' | 'today' | 'week' | 'month';
}

/** Display preferences controlled by the Tasks header view options popover. */
export interface TaskDisplayOptions {
  groupBy: TaskGroupBy;
  sortBy: TaskSortBy;
  showEmptyGroups: boolean;
  showCompleted: boolean;
  compactRows: boolean;
  viewMode?: TaskViewMode;
  subGroupBy?: TaskGroupBy;
  sortDirection?: 'asc' | 'desc';
  sortCompletedByRecency?: boolean;
  completedCanceledRange?: TaskCompletedRange;
  showArchived?: boolean;
  showSubTasks?: boolean;
}

/** Message inside the split-pane Task Agent side drawer. */
export interface TaskAgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentId: string;
  modelId: string;
  webSearchMode: WebSearchMode;
  timestamp: string;
}

/** Topic thread inside the split-pane Task Agent side drawer. */
export interface TaskAgentTopic {
  id: string;
  title: string;
  messages: TaskAgentMessage[];
  updatedAt: string;
}

/** Persisted slice state for the Tasks & Goals feature module. */
export interface TasksModuleState {
  workTasks: WorkTaskItem[];
  taskLabels: string[];
  goals: GoalItem[];
  scheduledTasks: ScheduledTaskItem[];
  nextTaskNumber: number;
  taskAgentTopics: TaskAgentTopic[];
  activeTaskAgentTopicId: string | null;
  taskDisplayOptions: TaskDisplayOptions;
}

/** Clickable example card on the Goals empty state. */
export interface GoalTemplateExample {
  id: string;
  categoryKey: string;
  promptKey: string;
  titleKey: string;
  criterionTitleKey: string;
  criterionJudgeKey: string;
  icon: 'list' | 'calendar' | 'layers';
}

/** Calendar grid day cell generated with date-fns. */
export interface CalendarDayCell {
  date: Date;
  isoDate: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}
