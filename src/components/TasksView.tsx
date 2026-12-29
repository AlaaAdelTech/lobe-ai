/**
 * @file src/components/TasksView.tsx
 * @description Main Tasks, Goals, and Scheduled workspace view with split-pane Task Agent drawer,
 * inline composer, nested multi-facet filter menu, and Arabic (RTL) / English (LTR) support via i18next.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  List,
  MoreHorizontal,
  PanelRightOpen,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { cn } from '../utils/cn';
import { GoalsTab } from '../features/tasks/components/GoalsTab';
import { GoalDetailView } from '../features/tasks/components/GoalDetailView';
import { ScheduledTab } from '../features/tasks/components/ScheduledTab';
import { TaskAgentDrawer } from '../features/tasks/components/TaskAgentDrawer';
import { TaskComposerCard } from '../features/tasks/components/TaskComposerCard';
import { TaskDetailView } from '../features/tasks/components/TaskDetailView';
import {
  TaskDisplayPopover,
  TaskFilterPopover,
} from '../features/tasks/components/TaskFilterPopover';
import {
  TaskPriorityIcon,
  TaskStatusIcon,
} from '../features/tasks/components/TaskIcons';
import {
  countActiveTaskFilters,
  DEFAULT_TASK_FILTERS,
  filterWorkTasks,
  formatShortTaskDate,
  groupWorkTasks,
  WORK_TASK_STATUS_ORDER,
} from '../features/tasks/tasksLogic';
import type {
  ScheduledLayoutMode,
  TaskFilterState,
  TasksViewTab,
  WorkTaskStatus,
} from '../features/tasks/types';

export function TasksView() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('ar') ? 'ar' : 'en';
  const isRtl = locale === 'ar';

  const {
    agents,
    folders,
    settings,
    workTasks,
    taskLabels,
    goals,
    scheduledTasks,
    taskAgentTopics,
    activeTaskAgentTopicId,
    taskDisplayOptions,
    isTaskAgentDrawerOpen,
    addWorkTask,
    updateWorkTaskStatus,
    updateWorkTask,
    addTaskSubtask,
    toggleTaskSubtask,
    deleteTaskSubtask,
    addTaskComment,
    runWorkTask,
    deleteWorkTask,
    addTaskLabel,
    addGoal,
    updateGoal,
    updateGoalStatus,
    addGoalActivity,
    addGoalFinding,
    deleteGoal,
    addScheduledTask,
    toggleScheduledTask,
    deleteScheduledTask,
    setTaskDisplayOptions,
    createTaskAgentTopic,
    selectTaskAgentTopic,
    sendTaskAgentMessage,
    setModal,
  } = useWorkspaceStore();

  const [activeTab, setActiveTab] = useState<TasksViewTab>('tasks');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [goalCreateTrigger, setGoalCreateTrigger] = useState(0);
  const [scheduledCreateTrigger, setScheduledCreateTrigger] = useState(0);
  const [scheduledLayout, setScheduledLayout] = useState<ScheduledLayoutMode>('list');
  const drawerOpen = isTaskAgentDrawerOpen;
  const setDrawerOpen = (value: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof value === 'function' ? value(isTaskAgentDrawerOpen) : value;
    setModal('taskAgentDrawer', next);
  };

  const [searchOpen, setSearchOpen] = useState(false);
  const [filters, setFilters] = useState<TaskFilterState>(DEFAULT_TASK_FILTERS);
  const [composerCollapsed, setComposerCollapsed] = useState(false);
  const [composerDefaultStatus, setComposerDefaultStatus] = useState<WorkTaskStatus>('backlog');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [openStatusRowId, setOpenStatusRowId] = useState<string | null>(null);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const selectedTask = selectedTaskId
    ? workTasks.find((task) => task.id === selectedTaskId) ?? null
    : null;
  const selectedGoal = selectedGoalId
    ? goals.find((goal) => goal.id === selectedGoalId) ?? null
    : null;

  useEffect(() => {
    if (!openStatusRowId && !openRowMenuId) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenStatusRowId(null);
        setOpenRowMenuId(null);
      }
    }
    function onPointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-task-row-menu]')) {
        setOpenStatusRowId(null);
        setOpenRowMenuId(null);
      }
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [openStatusRowId, openRowMenuId]);

  const filteredTasks = filterWorkTasks(workTasks, filters, {
    showCompleted: taskDisplayOptions.showCompleted,
    completedCanceledRange: taskDisplayOptions.completedCanceledRange,
  });

  const groupedTasks = groupWorkTasks(
    filteredTasks,
    taskDisplayOptions.groupBy,
    taskDisplayOptions.sortBy,
    taskDisplayOptions.showEmptyGroups,
    {
      sortDirection: taskDisplayOptions.sortDirection,
      sortCompletedByRecency: taskDisplayOptions.sortCompletedByRecency,
    }
  );
  const viewMode = taskDisplayOptions.viewMode ?? 'list';

  const activeFilterCount = countActiveTaskFilters(filters);
  const CollapseClosedChevron = isRtl ? ChevronLeft : ChevronRight;

  const toggleGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  const quickAddToStatus = (status: WorkTaskStatus) => {
    setComposerDefaultStatus(status);
    setComposerCollapsed(false);
    setTimeout(() => composerInputRef.current?.focus(), 40);
  };

  const toggleLanguage = () => {
    i18n.changeLanguage(locale === 'ar' ? 'en' : 'ar');
  };

  const tabs: Array<{ id: TasksViewTab; label: string }> = [
    { id: 'tasks', label: t('tasksModule.tabs.tasks') },
    { id: 'goals', label: t('tasksModule.tabs.goals') },
    { id: 'scheduled', label: t('tasksModule.tabs.scheduled') },
  ];

  const getGroupLabel = (groupKey: string) => {
    if (groupKey === 'all') return t('tasksModule.tabs.tasks');
    if (taskDisplayOptions.groupBy === 'priority') {
      return t(`tasksModule.priorities.${groupKey}`);
    }
    if (taskDisplayOptions.groupBy === 'agent') {
      if (groupKey === '__unassigned__') return t('tasksModule.pickers.unassigned');
      return agents.find((a) => a.id === groupKey)?.name ?? groupKey;
    }
    return t(`tasksModule.statuses.${groupKey}`);
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="flex h-full w-full overflow-hidden bg-[var(--surface-canvas)]"
    >
      {/* Main Tasks / Goals / Scheduled column (or Task Detail view) */}
      {selectedTask && activeTab === 'tasks' ? (
        <TaskDetailView
          task={selectedTask}
          agents={agents}
          folders={folders}
          goals={goals}
          allLabels={taskLabels}
          currentUserLabel={settings.displayName}
          drawerOpen={drawerOpen}
          isRtl={isRtl}
          onBack={() => setSelectedTaskId(null)}
          onBackWithSearch={() => {
            setSelectedTaskId(null);
            setSearchOpen(true);
          }}
          onToggleDrawer={() => setDrawerOpen((v) => !v)}
          onUpdateTask={updateWorkTask}
          onUpdateStatus={updateWorkTaskStatus}
          onCreateLabel={addTaskLabel}
          onDuplicateTask={(taskToDup) =>
            addWorkTask({
              title: taskToDup.title,
              instruction: taskToDup.instruction,
              status: taskToDup.status,
              priority: taskToDup.priority,
              labels: [...taskToDup.labels],
              projectId: taskToDup.projectId,
              agentId: taskToDup.agentId,
              attachments: [...taskToDup.attachments],
              goalId: taskToDup.goalId ?? null,
              modelId: taskToDup.modelId ?? null,
              scheduleLabel: taskToDup.scheduleLabel ?? null,
            })
          }
          onDeleteTask={deleteWorkTask}
          onAddSubtask={addTaskSubtask}
          onToggleSubtask={toggleTaskSubtask}
          onDeleteSubtask={deleteTaskSubtask}
          onAddComment={(taskId, content) =>
            addTaskComment(taskId, content, settings.displayName || 'You')
          }
          onRunTask={(taskId) => runWorkTask(taskId, settings.displayName || 'You')}
        />
      ) : selectedGoal && activeTab === 'goals' ? (
        <GoalDetailView
          goal={selectedGoal}
          linkedTasks={workTasks.filter((t) => t.goalId === selectedGoal.id)}
          agents={agents}
          isRtl={isRtl}
          onBack={() => setSelectedGoalId(null)}
          onUpdateGoal={updateGoal}
          onUpdateGoalStatus={updateGoalStatus}
          onDeleteGoal={(id) => {
            deleteGoal(id);
            setSelectedGoalId(null);
          }}
          onSelectTask={(taskId) => {
            setSelectedGoalId(null);
            setSelectedTaskId(taskId);
            setActiveTab('tasks');
          }}
          onCreateLinkedTask={(goalId, title) => {
            addWorkTask({
              title,
              instruction: '',
              status: 'in_progress',
              priority: 'none',
              labels: [],
              projectId: null,
              agentId: selectedGoal.mainAgentId,
              attachments: [],
              goalId,
            });
            addGoalActivity(goalId, {
              kind: 'linked_task',
              authorName: settings.displayName || 'Workspace User',
              message: title,
            });
          }}
          onAddComment={(goalId, message) =>
            addGoalActivity(goalId, {
              kind: 'comment',
              authorName: settings.displayName || 'Workspace User',
              message,
            })
          }
          onAddFinding={(goalId, title, summary) =>
            addGoalFinding(goalId, { title, summary })
          }
        />
      ) : (
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Responsive header bar engineered to prevent overlap even when drawer is open */}
        <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 pt-12 sm:px-6 lg:pt-0">
          {/* Primary tabs */}
          <nav
            aria-label={t('tasksModule.tabs.tasks')}
            className="flex items-center gap-5 shrink-0"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'relative py-3 text-[13.5px] font-medium transition-colors whitespace-nowrap',
                    active
                      ? 'text-[var(--ink-primary)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  {tab.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#FF6700]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right/End Controls: + Create goal on Goals tab (matching 1-overview.png) or Search/Filter/Display/Drawer */}
          <div className="flex flex-wrap items-center gap-1.5 py-1.5 ms-auto">
            {activeTab === 'goals' ? (
              <button
                type="button"
                onClick={() => setGoalCreateTrigger((c) => c + 1)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-xs transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isRtl ? 'إنشاء هدف' : 'Create goal'}</span>
              </button>
            ) : (
              <>
            {activeTab === 'scheduled' && (
              <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setScheduledLayout('list')}
                  className={cn(
                    'inline-flex h-6 items-center gap-1 rounded-md px-2 text-[12px] font-medium transition whitespace-nowrap',
                    scheduledLayout === 'list'
                      ? 'bg-[var(--surface-card)] text-[#FF6700] shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>{t('tasksModule.viewModes.list')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScheduledLayout('calendar')}
                  className={cn(
                    'inline-flex h-6 items-center gap-1 rounded-md px-2 text-[12px] font-medium transition whitespace-nowrap',
                    scheduledLayout === 'calendar'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{t('tasksModule.viewModes.calendar')}</span>
                </button>
              </div>
            )}

            {/* Expandable search input */}
            {searchOpen ? (
              <div className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  autoFocus
                  value={filters.searchQuery}
                  onChange={(e) => setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))}
                  placeholder={t('tasksModule.toolbar.search')}
                  aria-label={t('tasksModule.toolbar.searchAria')}
                  className="w-28 bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:w-40"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFilters((prev) => ({ ...prev, searchQuery: '' }));
                    setSearchOpen(false);
                  }}
                  aria-label="Close search"
                  className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={t('tasksModule.toolbar.searchAria')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Search className="h-4 w-4" strokeWidth={1.85} />
              </button>
            )}

            {/* Nested Filter Popover */}
            <TaskFilterPopover
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(DEFAULT_TASK_FILTERS)}
              agents={agents}
              folders={folders}
              labels={taskLabels}
              currentUserLabel={settings.displayName}
              isRtl={isRtl}
            />

            {/* Quick-add task / scheduled button */}
            {(activeTab === 'tasks' || activeTab === 'scheduled') && (
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'scheduled') {
                    setScheduledCreateTrigger((c) => c + 1);
                  } else {
                    quickAddToStatus(composerDefaultStatus);
                  }
                }}
                aria-label={
                  activeTab === 'scheduled'
                    ? t('scheduled.createButton')
                    : t('tasksModule.row.quickAddAria')
                }
                title={
                  activeTab === 'scheduled'
                    ? t('scheduled.createButton')
                    : t('tasksModule.row.quickAddAria')
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Plus className="h-4 w-4" strokeWidth={1.85} />
              </button>
            )}

            {/* Display Sliders Popover */}
            <TaskDisplayPopover
              options={taskDisplayOptions}
              onChange={setTaskDisplayOptions}
            />

            {/* Compact AR / EN switcher for this bilingual module */}
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t('tasksModule.toolbar.languageToggle')}
              className="inline-flex h-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px] font-semibold text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              {locale === 'ar' ? 'EN' : 'AR'}
            </button>

            {/* Split-pane Task Agent Side Drawer Toggle */}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label={t('tasksModule.toolbar.toggleDrawer')}
              aria-expanded={drawerOpen}
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                drawerOpen
                  ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              )}
            >
              <PanelRightOpen className="h-4 w-4" strokeWidth={1.85} />
            </button>
              </>
            )}
          </div>
        </header>

        {/* Scrollable Content Body */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          {activeTab === 'tasks' && (
            <div className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-4 px-4 py-4 sm:px-6">
              {/* Inline collapsible task composer */}
              <TaskComposerCard
                agents={agents}
                folders={folders}
                allLabels={taskLabels}
                onCreateLabel={addTaskLabel}
                defaultStatus={composerDefaultStatus}
                collapsed={composerCollapsed}
                onToggleCollapsed={() => setComposerCollapsed((v) => !v)}
                inputRef={composerInputRef}
                onSubmit={addWorkTask}
              />

              {/* Active filter clear bar */}
              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] px-3 py-1.5 text-[12px] text-[var(--ink-secondary)]">
                  <span>
                    {t('tasksModule.toolbar.filter')}:{' '}
                    <strong className="tabular-nums text-[var(--ink-primary)]">
                      {activeFilterCount}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilters(DEFAULT_TASK_FILTERS)}
                    className="font-medium text-[#FF6700] hover:underline"
                  >
                    {t('tasksModule.toolbar.clearFilters')}
                  </button>
                </div>
              )}

              {/* Grouped task sections */}
              {groupedTasks.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] px-6 py-16 text-center">
                  <p className="text-[14px] font-medium text-[var(--ink-primary)]">
                    {activeFilterCount > 0 || filters.searchQuery.trim()
                      ? t('tasksModule.empty.filteredTitle')
                      : t('tasksModule.empty.title')}
                  </p>
                  <p className="mt-1 max-w-[360px] text-[13px] text-[var(--ink-muted)]">
                    {activeFilterCount > 0 || filters.searchQuery.trim()
                      ? t('tasksModule.empty.filteredDescription')
                      : t('tasksModule.empty.description')}
                  </p>
                </div>
              ) : viewMode === 'board' ? (
                <div className="flex gap-3 overflow-x-auto pb-6">
                  {groupedTasks.map((group) => {
                    const isStatusGrouping = taskDisplayOptions.groupBy === 'status';
                    return (
                      <section
                        key={group.groupKey}
                        className="flex w-[276px] shrink-0 flex-col gap-2 rounded-xl bg-[var(--surface-subtle)] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 px-1">
                          <div className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-[var(--ink-primary)]">
                            {isStatusGrouping && (
                              <TaskStatusIcon
                                status={group.groupKey as WorkTaskStatus}
                                className="h-3.5 w-3.5"
                              />
                            )}
                            {taskDisplayOptions.groupBy === 'priority' && (
                              <TaskPriorityIcon
                                priority={group.groupKey as 'none' | 'urgent' | 'high' | 'normal' | 'low'}
                              />
                            )}
                            <span className="truncate">{getGroupLabel(group.groupKey)}</span>
                            <span className="text-[12px] font-normal text-[var(--ink-muted)] tabular-nums">
                              {group.items.length}
                            </span>
                          </div>
                          {isStatusGrouping && (
                            <button
                              type="button"
                              onClick={() => quickAddToStatus(group.groupKey as WorkTaskStatus)}
                              aria-label={t('tasksModule.composer.quickAddInGroup', {
                                status: getGroupLabel(group.groupKey),
                              })}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="space-y-2">
                          {group.items.map((task) => {
                            const agent = agents.find((a) => a.id === task.agentId) ?? null;
                            const shortDate = formatShortTaskDate(task.createdAt, locale);
                            return (
                              <article
                                key={task.id}
                                className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 shadow-[0_1px_2px_rgba(20,18,14,0.03)]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="flex items-center gap-1.5 font-mono text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                                    <TaskStatusIcon status={task.status} className="h-3.5 w-3.5" />
                                    {task.key}
                                  </span>
                                  {task.priority !== 'none' && (
                                    <TaskPriorityIcon priority={task.priority} />
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedTaskId(task.id)}
                                  className="text-start text-[13px] font-medium leading-snug text-[var(--ink-primary)] hover:underline"
                                >
                                  {task.title}
                                </button>
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <div className="flex flex-wrap gap-1">
                                    {task.labels.slice(0, 2).map((lbl) => (
                                      <span
                                        key={lbl}
                                        className="rounded-md bg-[var(--surface-active)] px-1.5 py-0.5 text-[10.5px] text-[var(--ink-secondary)]"
                                      >
                                        {lbl}
                                      </span>
                                    ))}
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {agent && (
                                      <span
                                        title={agent.name}
                                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                                        style={{ backgroundColor: agent.color }}
                                      >
                                        {agent.name.slice(0, 1).toUpperCase()}
                                      </span>
                                    )}
                                    <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                                      {shortDate}
                                    </span>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3 pb-6">
                  {groupedTasks.map((group) => {
                    const isCollapsed = Boolean(collapsedGroups[group.groupKey]);
                    const isStatusGrouping = taskDisplayOptions.groupBy === 'status';
                    return (
                      <section key={group.groupKey} className="space-y-0.5">
                        {/* Group header matching image_46599156.png */}
                        <div className="flex h-9 items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] px-2.5">
                          <button
                            type="button"
                            onClick={() => toggleGroup(group.groupKey)}
                            aria-expanded={!isCollapsed}
                            className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-[var(--ink-primary)]"
                          >
                            {isCollapsed ? (
                              <CollapseClosedChevron className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                            )}
                            {isStatusGrouping && (
                              <TaskStatusIcon
                                status={group.groupKey as WorkTaskStatus}
                                className="h-3.5 w-3.5"
                              />
                            )}
                            {taskDisplayOptions.groupBy === 'priority' && (
                              <TaskPriorityIcon
                                priority={group.groupKey as 'none' | 'urgent' | 'high' | 'normal' | 'low'}
                              />
                            )}
                            <span className="truncate">{getGroupLabel(group.groupKey)}</span>
                            <span className="text-[12px] font-normal text-[var(--ink-muted)] tabular-nums">
                              {group.items.length}
                            </span>
                          </button>

                          {isStatusGrouping && (
                            <button
                              type="button"
                              onClick={() =>
                                quickAddToStatus(group.groupKey as WorkTaskStatus)
                              }
                              aria-label={t('tasksModule.composer.quickAddInGroup', {
                                status: getGroupLabel(group.groupKey),
                              })}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Group rows */}
                        {!isCollapsed && (
                          <div className="divide-y divide-[var(--border-hairline)]/60">
                            {group.items.map((task) => {
                              const agent = agents.find((a) => a.id === task.agentId) ?? null;
                              const shortDate = formatShortTaskDate(task.createdAt, locale);
                              const statusMenuOpen = openStatusRowId === task.id;
                              return (
                                <div
                                  key={task.id}
                                  className={cn(
                                    'group flex items-center justify-between gap-3 px-4 transition-colors hover:bg-[var(--surface-subtle)]/70',
                                    taskDisplayOptions.compactRows ? 'py-1.5' : 'py-2.5'
                                  )}
                                >
                                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                    <div className="relative" data-task-row-menu>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenStatusRowId(null);
                                          setOpenRowMenuId((curr) =>
                                            curr === task.id ? null : task.id
                                          );
                                        }}
                                        aria-label={t('tasksModule.row.optionsAria', {
                                          title: task.title,
                                        })}
                                        aria-expanded={openRowMenuId === task.id}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                                      >
                                        <MoreHorizontal className="h-3.5 w-3.5" />
                                      </button>

                                      {openRowMenuId === task.id && (
                                        <div
                                          role="menu"
                                          className="popover-surface absolute start-0 top-full z-40 mt-1 w-44 rounded-xl p-1"
                                        >
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              navigator.clipboard?.writeText(task.key).catch(() => {});
                                              setCopiedKeyId(task.id);
                                              window.setTimeout(() => setCopiedKeyId(null), 1500);
                                              setOpenRowMenuId(null);
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                                          >
                                            {copiedKeyId === task.id ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                                            )}
                                            <span>
                                              {copiedKeyId === task.id
                                                ? t('tasksModule.row.copiedKey')
                                                : t('tasksModule.row.copyKey')}
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              addWorkTask({
                                                title: task.title,
                                                instruction: task.instruction,
                                                status: task.status,
                                                priority: task.priority,
                                                labels: [...task.labels],
                                                projectId: task.projectId,
                                                agentId: task.agentId,
                                                attachments: [...task.attachments],
                                              });
                                              setOpenRowMenuId(null);
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                                          >
                                            <Plus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                                            <span>{t('tasksModule.row.duplicate')}</span>
                                          </button>
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              deleteWorkTask(task.id);
                                              setOpenRowMenuId(null);
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-rose-600 transition hover:bg-rose-500/10"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>{t('tasksModule.row.delete')}</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>

                                    {task.priority !== 'none' && (
                                      <TaskPriorityIcon priority={task.priority} />
                                    )}

                                    {/* Interactive status picker */}
                                    <div className="relative" data-task-row-menu>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenRowMenuId(null);
                                          setOpenStatusRowId((curr) =>
                                            curr === task.id ? null : task.id
                                          );
                                        }}
                                        aria-label={t('tasksModule.row.changeStatusAria', {
                                          title: task.title,
                                        })}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md hover:bg-[var(--surface-hover)]"
                                      >
                                        <TaskStatusIcon status={task.status} />
                                      </button>

                                      {statusMenuOpen && (
                                        <div className="popover-surface absolute start-0 top-full z-40 mt-1 w-44 rounded-xl p-1">
                                          {WORK_TASK_STATUS_ORDER.map((status) => (
                                            <button
                                              key={status}
                                              type="button"
                                              onClick={() => {
                                                updateWorkTaskStatus(task.id, status);
                                                setOpenStatusRowId(null);
                                              }}
                                              className={cn(
                                                'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] transition hover:bg-[var(--surface-hover)]',
                                                task.status === status
                                                  ? 'font-medium text-[var(--ink-primary)] bg-[var(--surface-subtle)]'
                                                  : 'text-[var(--ink-secondary)]'
                                              )}
                                            >
                                              <TaskStatusIcon status={status} className="h-3.5 w-3.5" />
                                              <span>{t(`tasksModule.statuses.${status}`)}</span>
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    <span className="shrink-0 font-mono text-[12px] text-[var(--ink-muted)] tabular-nums">
                                      {task.key}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => setSelectedTaskId(task.id)}
                                      className={cn(
                                        'truncate text-start text-[13.5px] font-medium hover:underline',
                                        task.status === 'completed' || task.status === 'canceled'
                                          ? 'text-[var(--ink-muted)] line-through'
                                          : 'text-[var(--ink-primary)]'
                                      )}
                                    >
                                      {task.title}
                                    </button>

                                    {task.labels.slice(0, 2).map((lbl) => (
                                      <span
                                        key={lbl}
                                        className="hidden shrink-0 rounded-md bg-[var(--surface-active)] px-1.5 py-0.5 text-[11px] text-[var(--ink-secondary)] sm:inline-flex"
                                      >
                                        {lbl}
                                      </span>
                                    ))}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-2.5">
                                    {agent && (
                                      <span
                                        title={agent.name}
                                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                                        style={{ backgroundColor: agent.color }}
                                      >
                                        {agent.name.slice(0, 1).toUpperCase()}
                                      </span>
                                    )}
                                    <span className="hidden text-[12px] text-[var(--ink-muted)] tabular-nums sm:inline">
                                      {shortDate}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => deleteWorkTask(task.id)}
                                      aria-label={t('tasksModule.row.deleteAria', {
                                        title: task.title,
                                      })}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] opacity-0 transition hover:bg-rose-500/10 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'goals' && (
            <GoalsTab
              goals={goals}
              workTasks={workTasks}
              agents={agents}
              isRtl={isRtl}
              createTrigger={goalCreateTrigger}
              onSelectGoal={(id) => setSelectedGoalId(id)}
              onCreateGoal={addGoal}
              onUpdateGoalStatus={updateGoalStatus}
              onDeleteGoal={deleteGoal}
            />
          )}

          {activeTab === 'scheduled' && (
            <ScheduledTab
              layout={scheduledLayout}
              scheduledTasks={scheduledTasks}
              agents={agents}
              folders={folders}
              allLabels={taskLabels}
              onCreateLabel={addTaskLabel}
              isRtl={isRtl}
              createTrigger={scheduledCreateTrigger}
              filterQuery={filters.searchQuery}
              onCreateScheduledTask={addScheduledTask}
              onToggleScheduledTask={toggleScheduledTask}
              onDeleteScheduledTask={deleteScheduledTask}
            />
          )}
        </div>
      </div>
      )}

      {/* Split-pane Task Agent Side Drawer */}
      <TaskAgentDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        agents={agents}
        topics={taskAgentTopics}
        activeTopicId={activeTaskAgentTopicId}
        onSelectTopic={selectTaskAgentTopic}
        onNewTopic={createTaskAgentTopic}
        onSendMessage={(params) => sendTaskAgentMessage({ ...params, locale })}
        isRtl={isRtl}
      />
    </div>
  );
}
