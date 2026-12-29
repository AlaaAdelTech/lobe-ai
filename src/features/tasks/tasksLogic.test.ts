/**
 * @file src/features/tasks/tasksLogic.test.ts
 * @description Deterministic unit tests for pure Tasks, Goals, and Scheduled helpers.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countActiveTaskFilters,
  createDefaultSchedule,
  doesScheduleOccurOnDate,
  filterWorkTasks,
  formatTaskKey,
  formatTimezoneOffsetLabel,
  getMonthCalendarGrid,
  groupWorkTasks,
  normalizeTasksModuleState,
  toggleFilterValue,
  validateCriterionInput,
  validateGoalStepOne,
  validateScheduledTaskInput,
} from './tasksLogic';
import type { TasksModuleState, WorkTaskItem } from './types';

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

