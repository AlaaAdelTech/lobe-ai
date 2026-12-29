/**
 * @file src/features/tasks/tasksLogic.test.ts
 * @description Deterministic unit tests for pure Tasks, Goals, and Scheduled helpers.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoalExplorationNodes,
  computeGoalDetailStats,
  computeGoalProgress,
  computeNextScheduledRun,
  countActiveTaskFilters,
  createDefaultSchedule,
  doesScheduleOccurOnDate,
  filterGoals,
  filterWorkTasks,
  formatCompactRelativeTime,
  formatRelativeTaskTime,
  formatTaskKey,
  formatTimezoneOffsetLabel,
  getMonthCalendarGrid,
  groupWorkTasks,
  normalizeTasksModuleState,
  shouldCollapseInstruction,
  toggleFilterValue,
  toggleTaskSubtaskList,
  validateCriterionInput,
  validateGoalStepOne,
  validateScheduledTaskInput,
} from './tasksLogic';
import type { GoalItem, TasksModuleState, WorkTaskItem } from './types';

const SAMPLE_TASKS: WorkTaskItem[] = [
  {
    id: 'id-1',
    key: 'T-1',
    title: 'Draft release checklist',
    instruction: 'Verify build artifacts and release notes',
    status: 'pending_review',
    priority: 'urgent',
    labels: ['release', 'qa'],
    projectId: 'proj-a',
    agentId: 'axoz',
    assigneeId: 'user-local',
    creatorId: 'user-local',
    attachments: [],
    createdAt: '2026-12-29T09:00:00.000Z',
    dueDate: null,
  },
  {
    id: 'id-2',
    key: 'T-2',
    title: 'Review workspace layout',
    instruction: 'Ensure RTL spacing aligns properly',
    status: 'backlog',
    priority: 'normal',
    labels: ['design'],
    projectId: 'proj-b',
    agentId: null,
    assigneeId: null,
    creatorId: 'axoz',
    attachments: [],
    createdAt: '2026-12-28T10:00:00.000Z',
    dueDate: null,
  },
  {
    id: 'id-3',
    key: 'T-3',
    title: 'Archive deprecated tokens',
    instruction: 'Remove unused CSS custom properties',
    status: 'completed',
    priority: 'low',
    labels: ['design'],
    projectId: 'proj-a',
    agentId: 'axoz',
    assigneeId: 'user-local',
    creatorId: 'user-local',
    attachments: [],
    createdAt: '2026-12-20T08:00:00.000Z',
    dueDate: null,
  },
];

test('formatTaskKey creates opaque sequential keys', () => {
  assert.equal(formatTaskKey(1), 'T-1');
  assert.equal(formatTaskKey(42), 'T-42');
  assert.equal(formatTaskKey(0), 'T-1');
  assert.equal(formatTaskKey(3, 'G'), 'G-3');
});

test('filterWorkTasks supports status, priority, label, unassigned agent, and query filters', () => {
  const baseFilters = {
    searchQuery: '',
    statuses: [],
    priorities: [],
    agentIds: [],
    assigneeIds: [],
    creatorIds: [],
    projectIds: [],
    labels: [],
    datePreset: 'all' as const,
  };

  assert.equal(filterWorkTasks(SAMPLE_TASKS, baseFilters).length, 3);
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, baseFilters, { showCompleted: false }).length,
    2
  );
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, { ...baseFilters, statuses: ['backlog'] }).length,
    1
  );
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, { ...baseFilters, priorities: ['urgent'] })[0].key,
    'T-1'
  );
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, { ...baseFilters, agentIds: ['__unassigned__'] })[0].key,
    'T-2'
  );
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, { ...baseFilters, labels: ['design'] }).length,
    2
  );
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, { ...baseFilters, searchQuery: 'rtl' })[0].key,
    'T-2'
  );
});

test('countActiveTaskFilters and toggleFilterValue behave deterministically', () => {
  const toggled = toggleFilterValue(['a', 'b'], 'b');
  assert.deepEqual(toggled, ['a']);
  assert.deepEqual(toggleFilterValue(toggled, 'c'), ['a', 'c']);

  assert.equal(
    countActiveTaskFilters({
      searchQuery: 'ignored',
      statuses: ['backlog', 'failed'],
      priorities: ['high'],
      agentIds: [],
      assigneeIds: [],
      creatorIds: [],
      projectIds: [],
      labels: ['ui'],
      datePreset: 'week',
    }),
    5
  );
});

test('groupWorkTasks groups by status and priority with proper ordering', () => {
  const byStatus = groupWorkTasks(SAMPLE_TASKS, 'status', 'newest', false);
  assert.deepEqual(
    byStatus.map((g) => g.groupKey),
    ['pending_review', 'backlog', 'completed']
  );

  const byPriority = groupWorkTasks(SAMPLE_TASKS, 'priority', 'priority', false);
  assert.deepEqual(
    byPriority.map((g) => g.groupKey),
    ['urgent', 'normal', 'low']
  );

  const withEmpty = groupWorkTasks(SAMPLE_TASKS, 'status', 'newest', true);
  assert.equal(withEmpty.length, 7);
});

test('calendar grid and schedule occurrence math work accurately', () => {
  const december2026 = new Date('2026-12-15T12:00:00Z');
  const grid = getMonthCalendarGrid(december2026, december2026, 0);
  assert.equal(grid.length % 7, 0);
  assert.ok(grid.some((c) => c.isoDate === '2026-12-29' && c.isCurrentMonth));

  const daily = createDefaultSchedule('Africa/Cairo');
  assert.equal(doesScheduleOccurOnDate(daily, new Date('2026-12-29T10:00:00Z')), true);

  const weekdays = { ...daily, frequency: 'weekdays' as const };
  assert.equal(doesScheduleOccurOnDate(weekdays, new Date('2026-12-26T10:00:00Z')), false); // Saturday
  assert.equal(doesScheduleOccurOnDate(weekdays, new Date('2026-12-28T10:00:00Z')), true); // Monday

  const offsetLabel = formatTimezoneOffsetLabel('UTC', december2026);
  assert.equal(offsetLabel, 'UTC+00:00');
});

test('goal, criterion, and scheduled task validators reject empty invalid input', () => {
  assert.equal(validateGoalStepOne('   ').valid, false);
  assert.equal(validateGoalStepOne('Ship v1 checklist').valid, true);

  assert.equal(validateCriterionInput({ title: '' }).valid, false);
  assert.equal(validateCriterionInput({ title: 'Zero console errors' }).valid, true);

  assert.equal(
    validateScheduledTaskInput({ title: '', instruction: '', continuous: true, maxRuns: null }).valid,
    false
  );
  assert.equal(
    validateScheduledTaskInput({ title: 'Digest', instruction: '', continuous: false, maxRuns: 0 }).valid,
    false
  );
  assert.equal(
    validateScheduledTaskInput({ title: 'Digest', instruction: '', continuous: false, maxRuns: 5 }).valid,
    true
  );
});

test('normalizeTasksModuleState safely recovers missing or malformed persisted state', () => {
  const fallback: TasksModuleState = {
    workTasks: [],
    taskLabels: [],
    goals: [],
    scheduledTasks: [],
    nextTaskNumber: 1,
    taskAgentTopics: [],
    activeTaskAgentTopicId: null,
    taskDisplayOptions: {
      groupBy: 'status',
      sortBy: 'newest',
      showEmptyGroups: false,
      showCompleted: true,
      compactRows: false,
    },
  };

  const recovered = normalizeTasksModuleState(
    {
      taskLabels: ['ops', 'ops', '', 'qa'],
      nextTaskNumber: -5,
    },
    fallback
  );

  assert.deepEqual(recovered.taskLabels, ['ops', 'qa']);
  assert.equal(recovered.nextTaskNumber, 1);
  assert.equal(recovered.taskDisplayOptions.groupBy, 'status');
});

test('view options support agent grouping, title/direction sorting, and completedCanceledRange', () => {
  const byAgent = groupWorkTasks(SAMPLE_TASKS, 'agent', 'title', false, {
    sortDirection: 'asc',
  });
  assert.equal(byAgent.length, 2);
  assert.deepEqual(
    byAgent.map((g) => g.groupKey),
    ['axoz', '__unassigned__']
  );
  assert.deepEqual(
    byAgent[0].items.map((t) => t.key),
    ['T-3', 'T-1']
  );

  const baseFilters = {
    searchQuery: '',
    statuses: [],
    priorities: [],
    agentIds: [],
    assigneeIds: [],
    creatorIds: [],
    projectIds: [],
    labels: [],
    datePreset: 'all' as const,
  };
  const now = new Date('2026-12-29T12:00:00.000Z');
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, baseFilters, { showCompleted: true, completedCanceledRange: 'none' }, now).length,
    2
  );
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, baseFilters, { showCompleted: true, completedCanceledRange: 'week' }, now).length,
    2
  );
  assert.equal(
    filterWorkTasks(SAMPLE_TASKS, baseFilters, { showCompleted: true, completedCanceledRange: 'month' }, now).length,
    3
  );
});

test('task detail helpers format relative time, detect collapsible instruction, and toggle subtasks', () => {
  const now = new Date('2026-12-29T12:10:00.000Z');
  assert.equal(formatRelativeTaskTime('2026-12-29T12:09:40.000Z', 'en', now), 'just now');
  assert.equal(formatRelativeTaskTime('2026-12-29T12:04:00.000Z', 'en', now), '6 minutes ago');
  assert.equal(formatRelativeTaskTime('2026-12-29T12:04:00.000Z', 'ar', now), 'منذ 6 دقيقة');

  assert.equal(shouldCollapseInstruction('Short single-line instruction'), false);
  assert.equal(shouldCollapseInstruction('Line\n'.repeat(8)), true);

  const subtasks = [
    { id: 's1', title: 'Step 1', completed: false },
    { id: 's2', title: 'Step 2', completed: false },
  ];
  const toggled = toggleTaskSubtaskList(subtasks, 's1');
  assert.equal(toggled[0].completed, true);
  assert.equal(toggled[1].completed, false);
});

test('goals overview helpers filter goals, compute linked task progress, and format compact age', () => {
  const sampleGoals: GoalItem[] = [
    {
      id: 'g1',
      key: 'G-1',
      title: 'Prepare a weekly competitor digest',
      context: 'Covering 5 named products',
      criteria: [],
      mainAgentId: 'axoz',
      executorAgentId: null,
      roundBudget: 8,
      costBudget: null,
      attachments: [],
      status: 'active',
      createdAt: '2026-12-29T12:09:00.000Z',
      completedRounds: 0,
    },
    {
      id: 'g2',
      key: 'G-2',
      title: 'Old archived goal',
      context: 'Archived work',
      criteria: [],
      mainAgentId: 'other',
      executorAgentId: null,
      roundBudget: 4,
      costBudget: null,
      attachments: [],
      status: 'archived',
      createdAt: '2026-12-28T12:00:00.000Z',
      completedRounds: 1,
    },
  ];

  assert.equal(filterGoals(sampleGoals, { query: '', agentId: 'all', statusFilter: 'all' }).length, 1);
  assert.equal(filterGoals(sampleGoals, { query: '', agentId: 'all', statusFilter: 'archived' }).length, 1);
  assert.equal(filterGoals(sampleGoals, { query: 'competitor', agentId: 'axoz', statusFilter: 'in_progress' }).length, 1);
  assert.equal(filterGoals(sampleGoals, { query: 'competitor', agentId: 'other', statusFilter: 'all' }).length, 0);

  const tasksLinked: WorkTaskItem[] = [
    { ...SAMPLE_TASKS[0], goalId: 'g1', status: 'pending_review' },
    { ...SAMPLE_TASKS[1], goalId: 'g1', status: 'completed' },
  ];
  const progress = computeGoalProgress(sampleGoals[0], tasksLinked);
  assert.deepEqual(progress, { done: 1, total: 2, percent: 50 });

  assert.equal(formatCompactRelativeTime('2026-12-29T12:09:00.000Z', 'en', new Date('2026-12-29T12:10:00.000Z')), '1m');
  assert.equal(formatCompactRelativeTime('2026-12-29T10:00:00.000Z', 'en', new Date('2026-12-29T12:10:00.000Z')), '2h');
});

test('goal detail stats and exploration map nodes compute telemetry accurately', () => {
  const goal: GoalItem = {
    id: 'g-detail',
    key: 'G-1',
    title: 'Prepare a weekly competitor digest covering 5 na',
    context: 'Prepare a weekly competitor digest covering 5 named products with source links',
    criteria: [],
    mainAgentId: null,
    executorAgentId: null,
    roundBudget: 8,
    costBudget: null,
    attachments: [],
    status: 'active',
    createdAt: '2026-12-29T12:04:00.000Z',
    completedRounds: 1,
    findings: [{ id: 'f1', title: 'Top 5 Summary', summary: 'Draft ready', createdAt: '2026-12-29T12:09:00.000Z' }],
  };
  const linked: WorkTaskItem[] = [
    { ...SAMPLE_TASKS[0], goalId: 'g-detail', status: 'in_progress', createdAt: '2026-12-29T12:04:00.000Z' },
  ];
  const now = new Date('2026-12-29T12:10:00.000Z');
  const stats = computeGoalDetailStats(goal, linked, 'en', now);
  assert.equal(stats.statusLabel, 'Pursuing');
  assert.equal(stats.tasksCount, 1);
  assert.equal(stats.canAdvanceCount, 1);
  assert.equal(stats.findingsCount, 1);
  assert.equal(stats.spendCapLabel, 'Uncapped');
  assert.equal(stats.runtimeLabel, '6m 0s');

  const mapData = buildGoalExplorationNodes(goal, linked, 'en', now);
  assert.equal(mapData.questionNode.answered, false);
  assert.equal(mapData.taskNodes.length, 1);
  assert.equal(mapData.findingNodes.length, 1);
});

test('computeNextScheduledRun returns accurate date and relative time', () => {
  const sched = createDefaultSchedule('UTC');
  sched.frequency = 'daily';
  sched.hour = 7;
  sched.minute = 0;

  const now = new Date(2026, 11, 29, 19, 0, 0); // Dec 29 19:00 local -> next run Dec 30 07:00 in 12 hours
  const res = computeNextScheduledRun(sched, 'en', now);
  assert.equal(res.dateLabel, 'Dec 30 07:00');
  assert.equal(res.relativeLabel, 'in 12 hours');
});





