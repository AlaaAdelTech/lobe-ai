import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Brain,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Compass,
  Copy,
  GitBranch,
  GraduationCap,
  Home,
  ListFilter,
  Mail,
  Menu,
  MoreHorizontal,
  PanelRight,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import type { Agent, ChatAttachment, WorkspaceFolder } from '../../../types/workspace';
import type {
  GoalItem,
  WorkTaskItem,
  WorkTaskPriority,
  WorkTaskStatus,
} from '../../tasks/types';
import { GoalsTab } from '../../tasks/components/GoalsTab';
import {
  AgentPicker,
  LabelsPicker,
  PriorityPicker,
  ProjectPicker,
} from '../../tasks/components/TaskPickers';
import { TaskPriorityIcon, TaskStatusIcon } from '../../tasks/components/TaskIcons';
import {
  formatShortTaskDate,
  groupWorkTasks,
  WORK_TASK_STATUS_ORDER,
} from '../../tasks/tasksLogic';
import { AxozLogo } from '../../../components/BrandMarks';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { createId } from '../../../utils/workspaceLogic';
import { cn } from '../../../utils/cn';
import {
  buildWorkTaskPayloadFromTemplate,
  filterAgentWorkTasks,
  getAgentTaskTemplateBatch,
  type AgentTaskTemplate,
  type AgentTaskTemplateIcon,
} from '../agentsLogic';
import { TaskDetailView } from '../../tasks/components/TaskDetailView';

type AgentTasksSubTab = 'tasks' | 'goals';
type AgentFollowMode = 'follow' | 'manual' | 'auto';
type SchedulePresetId = 'none' | 'daily-7' | 'weekly-mon' | 'weekly-sun';

const FOLLOW_MODE_LABELS: Record<AgentFollowMode, { ar: string; en: string }> = {
  follow: { ar: 'اتّبع إعداد الوكيل', en: 'Follow the agent' },
  manual: { ar: 'يدوي', en: 'Manual' },
  auto: { ar: 'تلقائي', en: 'Auto' },
};

const SCHEDULE_LABELS: Record<SchedulePresetId, { ar: string; en: string }> = {
  none: { ar: 'بدون جدولة', en: 'No schedule' },
  'daily-7': { ar: 'يومياً 7:00 ص', en: 'Daily 7:00 AM' },
  'weekly-mon': { ar: 'كل إثنين', en: 'Every Monday' },
  'weekly-sun': { ar: 'كل أحد', en: 'Every Sunday' },
};

const STATUS_LABELS: Record<'all' | WorkTaskStatus, { ar: string; en: string }> = {
  all: { ar: 'كل الحالات', en: 'All statuses' },
  backlog: { ar: 'قائمة الانتظار', en: 'Backlog' },
  in_progress: { ar: 'قيد التنفيذ', en: 'In progress' },
  pending_review: { ar: 'بانتظار المراجعة', en: 'Pending review' },
  scheduled: { ar: 'مجدولة', en: 'Scheduled' },
  completed: { ar: 'مكتملة', en: 'Completed' },
  failed: { ar: 'فشلت', en: 'Failed' },
  canceled: { ar: 'ملغاة', en: 'Canceled' },
};

interface AgentTasksGoalsViewProps {
  agent: Agent;
  agents: Agent[];
  folders: WorkspaceFolder[];
  workTasks: WorkTaskItem[];
  taskLabels: string[];
  goals: GoalItem[];
  isAr: boolean;
  onOpenMobileSidebar: () => void;
  onOpenTasksHub: () => void;
  onAddWorkTask: (payload: {
    title: string;
    instruction: string;
    status: WorkTaskStatus;
    priority: WorkTaskPriority;
    labels: string[];
    projectId: string | null;
    agentId: string | null;
    attachments: ChatAttachment[];
    goalId?: string | null;
    modelId?: string | null;
    scheduleLabel?: string | null;
    acceptanceSummary?: string | null;
  }) => void;
  onUpdateWorkTaskStatus: (id: string, status: WorkTaskStatus) => void;
  onDeleteWorkTask: (id: string) => void;
  onAddTaskLabel: (label: string) => void;
  onAddGoal: (
    payload: Omit<GoalItem, 'id' | 'key' | 'createdAt' | 'status' | 'completedRounds'>
  ) => void;
  onDeleteGoal: (id: string) => void;
  onNotify: (message: string) => void;
}

function renderTemplateIcon(icon: AgentTaskTemplateIcon) {
  const cls = 'h-4 w-4';
  switch (icon) {
    case 'calendar':
      return <Calendar className={cls} strokeWidth={1.8} />;
    case 'graduation':
      return <GraduationCap className={cls} strokeWidth={1.8} />;
    case 'home':
      return <Home className={cls} strokeWidth={1.8} />;
    case 'book':
      return <BookOpen className={cls} strokeWidth={1.8} />;
    case 'sparkles':
      return <Sparkles className={cls} strokeWidth={1.8} />;
    case 'brain':
      return <Brain className={cls} strokeWidth={1.8} />;
    case 'chart':
      return <TrendingUp className={cls} strokeWidth={1.8} />;
    case 'mail':
      return <Mail className={cls} strokeWidth={1.8} />;
    case 'code':
      return <Code2 className={cls} strokeWidth={1.8} />;
    case 'target':
      return <Target className={cls} strokeWidth={1.8} />;
    case 'shield':
      return <ShieldCheck className={cls} strokeWidth={1.8} />;
    case 'compass':
      return <Compass className={cls} strokeWidth={1.8} />;
  }
}

export function AgentTasksGoalsView({
  agent,
  agents,
  folders,
  workTasks,
  taskLabels,
  goals,
  isAr,
  onOpenMobileSidebar,
  onOpenTasksHub,
  onAddWorkTask,
  onUpdateWorkTaskStatus,
  onDeleteWorkTask,
  onAddTaskLabel,
  onAddGoal,
  onDeleteGoal,
}: AgentTasksGoalsViewProps) {
  const {
    settings,
    updateWorkTask,
    addTaskSubtask,
    toggleTaskSubtask,
    deleteTaskSubtask,
    addTaskComment,
    runWorkTask,
  } = useWorkspaceStore();
  const [subTab, setSubTab] = useState<AgentTasksSubTab>('tasks');

  // Composer state
  const [instruction, setInstruction] = useState('');
  const [priority, setPriority] = useState<WorkTaskPriority>('none');
  const [labels, setLabels] = useState<string[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [assignedAgentId, setAssignedAgentId] = useState<string | null>(agent.id);
  const [followMode, setFollowMode] = useState<AgentFollowMode>('follow');
  const [schedulePreset, setSchedulePreset] = useState<SchedulePresetId>('none');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);

  // Toolbar popovers & template state
  const [templateBatch, setTemplateBatch] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkTaskStatus>('all');
  const [showCompleted, setShowCompleted] = useState(true);
  const [openMenu, setOpenMenu] = useState<'filter' | 'sliders' | 'follow' | 'schedule' | 'split' | null>(null);
  const [openStatusRowId, setOpenStatusRowId] = useState<string | null>(null);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [inlineComposerOpen, setInlineComposerOpen] = useState(false);
  const [composerDefaultStatus, setComposerDefaultStatus] = useState<WorkTaskStatus>('backlog');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createdToast, setCreatedToast] = useState<{ taskId: string; title: string } | null>(null);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  const composerRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menusRef = useRef<HTMLDivElement>(null);
  const headerMenusRef = useRef<HTMLDivElement>(null);

  // Sync default assigned agent when switching active agent
  useEffect(() => {
    setAssignedAgentId(agent.id);
  }, [agent.id]);

  // Dismiss open dropdowns on outside click
  useEffect(() => {
    if (!openMenu && !openStatusRowId && !openRowMenuId) return;
    function onOutside(e: MouseEvent) {
      const target = e.target as Node;
      const inComposerMenus = menusRef.current?.contains(target);
      const inHeaderMenus = headerMenusRef.current?.contains(target);
      if (!inComposerMenus && !inHeaderMenus) {
        setOpenMenu(null);
      }
      if (openStatusRowId) {
        const rowEl = (target as HTMLElement).closest?.('[data-status-menu-root]');
        if (!rowEl) setOpenStatusRowId(null);
      }
      if (openRowMenuId) {
        const menuEl = (target as HTMLElement).closest?.('[data-task-row-menu]');
        if (!menuEl) setOpenRowMenuId(null);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [openMenu, openStatusRowId, openRowMenuId]);

  useEffect(() => {
    if (!createdToast) return;
    const timer = window.setTimeout(() => setCreatedToast(null), 6500);
    return () => window.clearTimeout(timer);
  }, [createdToast]);

  const templates = useMemo(() => getAgentTaskTemplateBatch(templateBatch), [templateBatch]);

  const allAgentTasks = useMemo(
    () => workTasks.filter((task) => task.agentId === agent.id),
    [workTasks, agent.id]
  );

  const agentTasks = useMemo(
    () =>
      filterAgentWorkTasks(workTasks, agent.id, {
        query: searchQuery,
        statusFilter,
        showCompleted,
      }),
    [workTasks, agent.id, searchQuery, statusFilter, showCompleted]
  );

  const agentGoals = useMemo(
    () => goals.filter((g) => g.mainAgentId === agent.id || g.executorAgentId === agent.id),
    [goals, agent.id]
  );

  const groupedAgentTasks = useMemo(
    () => groupWorkTasks(agentTasks, 'status', 'updated_at', false),
    [agentTasks]
  );

  const selectedTask = useMemo(
    () => workTasks.find((t) => t.id === selectedTaskId) ?? null,
    [workTasks, selectedTaskId]
  );

  const hasAnyAgentTasks = allAgentTasks.length > 0;
  const CollapseClosedChevron = isAr ? ChevronLeft : ChevronRight;

  const toggleGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  const openInlineComposer = (status: WorkTaskStatus = 'backlog') => {
    setComposerDefaultStatus(status);
    setInlineComposerOpen(true);
    window.setTimeout(() => composerRef.current?.focus(), 40);
  };

  const canSubmit = instruction.trim().length > 0;

  const submitTask = (status: WorkTaskStatus) => {
    const clean = instruction.trim();
    if (!clean) return;
    const title = clean.length > 86 ? `${clean.slice(0, 86).trim()}…` : clean;
    const scheduleNote =
      schedulePreset !== 'none'
        ? ` [${isAr ? SCHEDULE_LABELS[schedulePreset].ar : SCHEDULE_LABELS[schedulePreset].en}]`
        : '';

    onAddWorkTask({
      title,
      instruction: `${clean}${scheduleNote}`,
      status,
      priority,
      labels,
      projectId,
      agentId: assignedAgentId ?? agent.id,
      attachments,
    });

    const latestCreated = useWorkspaceStore.getState().workTasks[0];
    setCreatedToast({
      taskId: latestCreated?.id ?? '',
      title,
    });

    setInstruction('');
    setPriority('none');
    setLabels([]);
    setProjectId(null);
    setAssignedAgentId(agent.id);
    setSchedulePreset('none');
    setAttachments([]);
    setOpenMenu(null);
    setInlineComposerOpen(false);
    setComposerDefaultStatus('backlog');
  };

  const handleAddTemplateTask = (tpl: AgentTaskTemplate) => {
    const payload = buildWorkTaskPayloadFromTemplate(tpl, agent.id, isAr ? 'ar' : 'en');
    onAddWorkTask(payload);
    const latestCreated = useWorkspaceStore.getState().workTasks[0];
    if (latestCreated) {
      setSelectedTaskId(latestCreated.id);
    }
    setCreatedToast(null);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setAttachments((prev) => [
      ...prev,
      ...files.map((file) => ({
        id: createId('att'),
        name: file.name,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        kind: file.type.startsWith('image/') ? ('image' as const) : ('file' as const),
      })),
    ]);
    event.target.value = '';
  };

  if (selectedTask && subTab === 'tasks') {
    return (
      <TaskDetailView
        task={selectedTask}
        agents={agents}
        folders={folders}
        goals={goals}
        allLabels={taskLabels}
        currentUserLabel={settings.displayName}
        drawerOpen={false}
        isRtl={isAr}
        agentName={agent.name}
        onBackToAllTasks={onOpenTasksHub}
        onBack={() => setSelectedTaskId(null)}
        onBackWithSearch={() => {
          setSelectedTaskId(null);
          setSearchOpen(true);
        }}
        onToggleDrawer={onOpenTasksHub}
        onUpdateTask={updateWorkTask}
        onUpdateStatus={onUpdateWorkTaskStatus}
        onCreateLabel={onAddTaskLabel}
        onDuplicateTask={(taskToDup) =>
          onAddWorkTask({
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
        onDeleteTask={onDeleteWorkTask}
        onAddSubtask={addTaskSubtask}
        onToggleSubtask={toggleTaskSubtask}
        onDeleteSubtask={deleteTaskSubtask}
        onAddComment={(taskId, content) =>
          addTaskComment(taskId, content, settings.displayName || (isAr ? 'أنت' : 'You'))
        }
        onRunTask={(taskId) =>
          runWorkTask(taskId, settings.displayName || (isAr ? 'أنت' : 'You'))
        }
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Top Tab Header matching 1-tasks.png and 2-goals.png */}
      <header className="flex h-[48px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 sm:px-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label={isAr ? 'فتح شريط الوكيل' : 'Open agent sidebar'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <nav
            role="tablist"
            aria-label={isAr ? 'تبويبات المهام والأهداف' : 'Tasks and goals tabs'}
            className="flex items-center gap-5"
          >
            {(['tasks', 'goals'] as const).map((tab) => {
              const active = subTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSubTab(tab);
                    setOpenMenu(null);
                  }}
                  className={cn(
                    'relative py-[13px] text-[13.5px] transition-colors whitespace-nowrap',
                    active
                      ? 'font-semibold text-[var(--ink-primary)]'
                      : 'font-normal text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  {tab === 'tasks'
                    ? isAr ? 'المهام' : 'Tasks'
                    : isAr ? 'الأهداف' : 'Goals'}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--ink-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Utility Icons — shown only on Tasks tab matching 1-tasks.png */}
        {subTab === 'tasks' && (
          <div ref={headerMenusRef} className="relative flex items-center gap-1">
            {searchOpen ? (
              <div className="flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'بحث في المهام...' : 'Search tasks...'}
                  aria-label={isAr ? 'بحث في المهام' : 'Search tasks'}
                  className="w-28 bg-transparent text-[12px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:w-36"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label={isAr ? 'إغلاق البحث' : 'Close search'}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={isAr ? 'بحث في المهام' : 'Search tasks'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Search className="h-[15px] w-[15px]" strokeWidth={1.75} />
              </button>
            )}

            {/* Status filter popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'filter' ? null : 'filter'))}
                aria-label={isAr ? 'تصفية حسب الحالة' : 'Filter by status'}
                aria-expanded={openMenu === 'filter'}
                className={cn(
                  'inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                  statusFilter !== 'all'
                    ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <ListFilter className="h-[15px] w-[15px]" strokeWidth={1.75} />
              </button>

              {openMenu === 'filter' && (
                <div className="popover-surface absolute top-9 end-0 z-40 w-[164px] rounded-[12px] p-1">
                  {(['all', ...WORK_TASK_STATUS_ORDER] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st);
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span>{isAr ? STATUS_LABELS[st].ar : STATUS_LABELS[st].en}</span>
                      {statusFilter === st && <Check className="h-3 w-3 text-[#FF6700]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Focus or open composer */}
            <button
              type="button"
              onClick={() => {
                if (hasAnyAgentTasks) {
                  setInlineComposerOpen((prev) => {
                    const next = !prev;
                    if (next) window.setTimeout(() => composerRef.current?.focus(), 40);
                    return next;
                  });
                } else {
                  composerRef.current?.focus();
                }
              }}
              aria-label={isAr ? 'إضافة مهمة جديدة' : 'New task'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Plus className="h-[16px] w-[16px]" strokeWidth={1.75} />
            </button>

            {/* Display sliders popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'sliders' ? null : 'sliders'))}
                aria-label={isAr ? 'خيارات العرض' : 'Display options'}
                aria-expanded={openMenu === 'sliders'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <SlidersHorizontal className="h-[15px] w-[15px]" strokeWidth={1.75} />
              </button>

              {openMenu === 'sliders' && (
                <div className="popover-surface absolute top-9 end-0 z-40 w-[184px] rounded-[12px] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCompleted((prev) => !prev);
                      setOpenMenu(null);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span>{isAr ? 'إظهار المهام المكتملة' : 'Show completed'}</span>
                    {showCompleted && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                  </button>
                </div>
              )}
            </div>

            {/* Open full workspace Tasks Hub */}
            <button
              type="button"
              onClick={onOpenTasksHub}
              aria-label={isAr ? 'فتح مركز المهام الكامل' : 'Open tasks hub'}
              title={isAr ? 'فتح مركز المهام' : 'Open tasks hub'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <PanelRight className="h-[15px] w-[15px]" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {subTab === 'tasks' ? (
          hasAnyAgentTasks ? (
            <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-4 px-4 py-4 sm:px-6">
              {inlineComposerOpen && (
                <div
                  ref={menusRef}
                  className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                >
                  <div className="px-4 pt-3.5 pb-2">
                    <textarea
                      ref={composerRef}
                      rows={2}
                      value={instruction}
                      onChange={(e) => setInstruction(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
                          e.preventDefault();
                          submitTask(composerDefaultStatus);
                        }
                        if (e.key === 'Escape') {
                          setInlineComposerOpen(false);
                        }
                      }}
                      placeholder={isAr ? 'أضف تعليمات المهمة...' : 'Add task instruction...'}
                      aria-label={isAr ? 'أضف تعليمات المهمة' : 'Add task instruction'}
                      className="min-h-[64px] w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                    />

                    {attachments.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {attachments.map((att) => (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11.5px] text-[var(--ink-secondary)]"
                          >
                            <span className="max-w-[160px] truncate">{att.name}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                              }
                              aria-label={`Remove ${att.name}`}
                              className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
                    <div className="flex flex-wrap items-center gap-0.5">
                      <PriorityPicker value={priority} onChange={setPriority} />
                      <LabelsPicker
                        selectedLabels={labels}
                        allLabels={taskLabels}
                        onToggleLabel={(lbl) =>
                          setLabels((prev) =>
                            prev.includes(lbl) ? prev.filter((item) => item !== lbl) : [...prev, lbl]
                          )
                        }
                        onCreateLabel={onAddTaskLabel}
                      />
                      <ProjectPicker value={projectId} folders={folders} onChange={setProjectId} />
                      <AgentPicker
                        value={assignedAgentId}
                        agents={agents}
                        onChange={(nextId) => setAssignedAgentId(nextId ?? agent.id)}
                      />

                      <input
                        ref={fileRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={handleFileChange}
                      />
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        aria-label={isAr ? 'إرفاق ملف' : 'Attach file'}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <Paperclip className="h-3.5 w-3.5" strokeWidth={1.8} />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInlineComposerOpen(false)}
                        className="inline-flex h-[30px] items-center rounded-full px-3 text-[12px] font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        disabled={!canSubmit}
                        onClick={() => submitTask(composerDefaultStatus)}
                        className={cn(
                          'inline-flex h-[30px] items-center rounded-full px-3.5 text-[12.5px] font-medium transition-colors whitespace-nowrap',
                          canSubmit
                            ? 'bg-[var(--ink-primary)] text-[var(--surface-canvas)] hover:opacity-90'
                            : 'bg-[var(--ink-primary)]/45 text-white cursor-not-allowed'
                        )}
                      >
                        {isAr ? 'إنشاء مهمة' : 'Create task'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {groupedAgentTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] px-6 py-16 text-center">
                  <p className="text-[14px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'لا توجد مهام مطابقة للتصفية' : 'No tasks match your filter'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                      setShowCompleted(true);
                    }}
                    className="mt-3 text-[12.5px] font-medium text-[#FF6700] hover:underline"
                  >
                    {isAr ? 'إعادة ضبط التصفية' : 'Reset filters'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3 pb-10">
                  {groupedAgentTasks.map((group) => {
                    const groupStatus = group.groupKey as WorkTaskStatus;
                    const isCollapsed = Boolean(collapsedGroups[group.groupKey]);
                    return (
                      <section key={group.groupKey} className="space-y-0.5">
                        {/* Collapsible Status Group Header matching 1-created-detail.png */}
                        <div className="flex h-9 items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] px-3">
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
                            <TaskStatusIcon status={groupStatus} className="h-3.5 w-3.5" />
                            <span className="truncate">
                              {isAr ? STATUS_LABELS[groupStatus].ar : STATUS_LABELS[groupStatus].en}
                            </span>
                            <span className="text-[12px] font-normal text-[var(--ink-muted)] tabular-nums">
                              {group.items.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openInlineComposer(groupStatus)}
                            aria-label={
                              isAr
                                ? `إضافة مهمة إلى ${STATUS_LABELS[groupStatus].ar}`
                                : `Add task to ${STATUS_LABELS[groupStatus].en}`
                            }
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Group Rows */}
                        {!isCollapsed && (
                          <div className="divide-y divide-[var(--border-hairline)]/60">
                            {group.items.map((task) => {
                              const rowAgent = agents.find((a) => a.id === task.agentId) ?? agent;
                              const shortDate = formatShortTaskDate(
                                task.createdAt,
                                isAr ? 'ar' : 'en'
                              );
                              const statusOpen = openStatusRowId === task.id;
                              const rowMenuOpen = openRowMenuId === task.id;

                              return (
                                <div
                                  key={task.id}
                                  className="group flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--surface-subtle)]/70"
                                >
                                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                    {/* Row options menu */}
                                    <div className="relative" data-task-row-menu>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenStatusRowId(null);
                                          setOpenRowMenuId((curr) =>
                                            curr === task.id ? null : task.id
                                          );
                                        }}
                                        aria-label={
                                          isAr
                                            ? `خيارات ${task.title}`
                                            : `Options for ${task.title}`
                                        }
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                                      >
                                        <MoreHorizontal className="h-3.5 w-3.5" />
                                      </button>

                                      {rowMenuOpen && (
                                        <div
                                          role="menu"
                                          className="popover-surface absolute start-0 top-full z-40 mt-1 w-40 rounded-xl p-1"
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
                                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                                          >
                                            {copiedKeyId === task.id ? (
                                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                                            )}
                                            <span>
                                              {copiedKeyId === task.id
                                                ? isAr
                                                  ? 'تم النسخ'
                                                  : 'Copied'
                                                : isAr
                                                  ? 'نسخ الرمز'
                                                  : 'Copy ID'}
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              onDeleteWorkTask(task.id);
                                              setOpenRowMenuId(null);
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-rose-600 hover:bg-rose-500/10"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>{isAr ? 'حذف' : 'Delete'}</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>

                                    {task.priority !== 'none' && (
                                      <TaskPriorityIcon priority={task.priority} />
                                    )}

                                    <div className="relative" data-status-menu-root>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenRowMenuId(null);
                                          setOpenStatusRowId((curr) =>
                                            curr === task.id ? null : task.id
                                          );
                                        }}
                                        aria-label={
                                          isAr
                                            ? `تغيير حالة ${task.title}`
                                            : `Change status for ${task.title}`
                                        }
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md hover:bg-[var(--surface-hover)]"
                                      >
                                        <TaskStatusIcon status={task.status} />
                                      </button>

                                      {statusOpen && (
                                        <div className="popover-surface absolute start-0 top-full z-40 mt-1 w-44 rounded-[12px] p-1">
                                          {WORK_TASK_STATUS_ORDER.map((st) => (
                                            <button
                                              key={st}
                                              type="button"
                                              onClick={() => {
                                                onUpdateWorkTaskStatus(task.id, st);
                                                setOpenStatusRowId(null);
                                              }}
                                              className={cn(
                                                'flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-[12px] hover:bg-[var(--surface-hover)]',
                                                task.status === st
                                                  ? 'bg-[var(--surface-subtle)] font-medium text-[var(--ink-primary)]'
                                                  : 'text-[var(--ink-secondary)]'
                                              )}
                                            >
                                              <TaskStatusIcon status={st} className="h-3.5 w-3.5" />
                                              <span>
                                                {isAr
                                                  ? STATUS_LABELS[st].ar
                                                  : STATUS_LABELS[st].en}
                                              </span>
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
                                    <AxozLogo color={rowAgent.color} size="xs" />
                                    <span className="hidden text-[12px] text-[var(--ink-muted)] tabular-nums sm:inline">
                                      {shortDate}
                                    </span>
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
          ) : (
            <div className="mx-auto flex w-full max-w-[1000px] flex-col px-5 pt-10 pb-12 sm:px-8">
              {/* Hero Heading */}
              <h1 className="mb-6 text-center font-display text-[24px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[26px]">
                {isAr ? 'ما الذي سننجزه اليوم؟' : 'What should we tackle today?'}
              </h1>

              {/* Inline Task Composer matching 0-typed.png */}
              <div
                ref={menusRef}
                className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
              >
                <div className="px-4 pt-3.5 pb-2">
                  <textarea
                    ref={composerRef}
                    rows={2}
                    value={instruction}
                    onChange={(e) => setInstruction(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
                        e.preventDefault();
                        submitTask('backlog');
                      }
                    }}
                    placeholder={isAr ? 'أضف تعليمات المهمة...' : 'Add task instruction...'}
                    aria-label={isAr ? 'أضف تعليمات المهمة' : 'Add task instruction'}
                    className="min-h-[64px] w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                  />

                  {attachments.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {attachments.map((att) => (
                        <span
                          key={att.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11.5px] text-[var(--ink-secondary)]"
                        >
                          <span className="max-w-[160px] truncate">{att.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                            }
                            aria-label={`Remove ${att.name}`}
                            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Composer Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
                  <div className="flex flex-wrap items-center gap-0.5">
                    <PriorityPicker value={priority} onChange={setPriority} />
                    <LabelsPicker
                      selectedLabels={labels}
                      allLabels={taskLabels}
                      onToggleLabel={(lbl) =>
                        setLabels((prev) =>
                          prev.includes(lbl) ? prev.filter((item) => item !== lbl) : [...prev, lbl]
                        )
                      }
                      onCreateLabel={onAddTaskLabel}
                    />
                    <ProjectPicker value={projectId} folders={folders} onChange={setProjectId} />
                    <AgentPicker
                      value={assignedAgentId}
                      agents={agents}
                      onChange={(nextId) => setAssignedAgentId(nextId ?? agent.id)}
                    />

                    {/* Follow the agent selector */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setOpenMenu((m) => (m === 'follow' ? null : 'follow'))}
                        aria-expanded={openMenu === 'follow'}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)] whitespace-nowrap"
                      >
                        <GitBranch className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                        <span>
                          {isAr
                            ? FOLLOW_MODE_LABELS[followMode].ar
                            : FOLLOW_MODE_LABELS[followMode].en}
                        </span>
                        <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
                      </button>

                      {openMenu === 'follow' && (
                        <div className="popover-surface absolute start-0 top-full z-40 mt-1.5 w-44 rounded-[12px] p-1">
                          {(['follow', 'manual', 'auto'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => {
                                setFollowMode(mode);
                                setOpenMenu(null);
                              }}
                              className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                            >
                              <span>
                                {isAr ? FOLLOW_MODE_LABELS[mode].ar : FOLLOW_MODE_LABELS[mode].en}
                              </span>
                              {followMode === mode && (
                                <Check className="h-3.5 w-3.5 text-[#FF6700]" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Optional schedule clock picker */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setOpenMenu((m) => (m === 'schedule' ? null : 'schedule'))}
                        aria-label={isAr ? 'جدولة المهمة' : 'Schedule task'}
                        aria-expanded={openMenu === 'schedule'}
                        className={cn(
                          'inline-flex h-7 items-center gap-1 rounded-lg px-1.5 text-[12px] transition-colors',
                          schedulePreset !== 'none'
                            ? 'bg-[var(--surface-subtle)] font-medium text-[var(--ink-primary)]'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.8} />
                        {schedulePreset !== 'none' && (
                          <span>
                            {isAr
                              ? SCHEDULE_LABELS[schedulePreset].ar
                              : SCHEDULE_LABELS[schedulePreset].en}
                          </span>
                        )}
                      </button>

                      {openMenu === 'schedule' && (
                        <div className="popover-surface absolute start-0 top-full z-40 mt-1.5 w-44 rounded-[12px] p-1">
                          {(['none', 'daily-7', 'weekly-mon', 'weekly-sun'] as const).map(
                            (preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => {
                                  setSchedulePreset(preset);
                                  setOpenMenu(null);
                                }}
                                className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <span>
                                  {isAr ? SCHEDULE_LABELS[preset].ar : SCHEDULE_LABELS[preset].en}
                                </span>
                                {schedulePreset === preset && (
                                  <Check className="h-3 w-3 text-[#FF6700]" />
                                )}
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>

                    {/* Attachment upload */}
                    <input
                      ref={fileRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      aria-label={isAr ? 'إرفاق ملف' : 'Attach file'}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <Paperclip className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </button>
                  </div>

                  {/* Create task split button matching 0-typed.png */}
                  <div className="relative inline-flex items-center">
                    <button
                      type="button"
                      disabled={!canSubmit}
                      onClick={() => submitTask('backlog')}
                      className={cn(
                        'inline-flex h-[30px] items-center rounded-full px-3.5 text-[12.5px] font-medium transition-colors whitespace-nowrap',
                        canSubmit
                          ? 'bg-[var(--ink-primary)] text-[var(--surface-canvas)] hover:opacity-90'
                          : 'bg-[var(--ink-primary)]/45 text-white cursor-not-allowed'
                      )}
                    >
                      {isAr ? 'إنشاء مهمة' : 'Create task'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenMenu((m) => (m === 'split' ? null : 'split'))}
                      aria-label={isAr ? 'خيارات إنشاء أخرى' : 'More create options'}
                      aria-expanded={openMenu === 'split'}
                      className="ms-1 inline-flex h-[30px] w-6 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>

                    <AnimatePresence>
                      {openMenu === 'split' && (
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ duration: 0.12 }}
                          className="popover-surface absolute end-0 top-full z-40 mt-1.5 w-48 rounded-[12px] p-1"
                        >
                          <button
                            type="button"
                            disabled={!canSubmit}
                            onClick={() => submitTask('in_progress')}
                            className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-45"
                          >
                            {isAr ? 'إنشاء والبدء فوراً' : 'Create & start'}
                          </button>
                          <button
                            type="button"
                            disabled={!canSubmit}
                            onClick={() => submitTask('pending_review')}
                            className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-45"
                          >
                            {isAr ? 'إنشاء في المراجعة' : 'Create in review'}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Templates picked for you */}
              <section
                className="mt-7"
                aria-label={isAr ? 'قوالب مقترحة لك' : 'Templates picked for you'}
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="text-[12.5px] font-medium text-[var(--ink-muted)]">
                    {isAr ? 'قوالب مقترحة لك' : 'Templates picked for you'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTemplateBatch((prev) => prev + 1)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {templates.map((tpl) => {
                    const title = isAr ? tpl.titleAr : tpl.titleEn;
                    const description = isAr ? tpl.descriptionAr : tpl.descriptionEn;
                    return (
                      <article
                        key={tpl.id}
                        className="flex flex-col rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] transition-colors hover:border-[var(--border-strong)]"
                      >
                        <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)]/70 px-4 py-3">
                          <span
                            className={cn(
                              'flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px]',
                              tpl.accentBg
                            )}
                          >
                            {renderTemplateIcon(tpl.icon)}
                          </span>
                          <h3 className="truncate font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
                            {title}
                          </h3>
                          <Clock
                            className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                            strokeWidth={1.75}
                          />
                        </div>

                        <p className="flex-1 px-4 py-3.5 text-[13px] leading-[1.6] text-[var(--ink-secondary)]">
                          {description}
                        </p>

                        <div className="flex items-center justify-between gap-2 px-4 pb-3.5">
                          <span className="inline-flex items-center rounded-md border border-[var(--border-hairline)] px-2 py-0.5 text-[11.5px] text-[var(--ink-muted)]">
                            {isAr ? 'قالب' : 'Template'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAddTemplateTask(tpl)}
                            className="inline-flex h-7 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
                          >
                            {isAr ? 'إضافة مهمة' : 'Add task'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          )
        ) : (
          /* Goals Tab — reuses existing GoalsTab matching 2-goals.png */
          <GoalsTab
            goals={agentGoals}
            agents={agents}
            isRtl={isAr}
            onCreateGoal={(payload) =>
              onAddGoal({
                ...payload,
                mainAgentId: payload.mainAgentId ?? agent.id,
              })
            }
            onDeleteGoal={onDeleteGoal}
          />
        )}
      </div>

      {/* Bottom-end Task Created Toast matching 1-created-detail.png */}
      <AnimatePresence>
        {createdToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="popover-surface fixed bottom-5 end-5 z-50 w-[320px] max-w-[calc(100vw-2rem)] rounded-[14px] p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2
                  className="h-[18px] w-[18px] shrink-0 text-emerald-600"
                  strokeWidth={2}
                />
                <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {isAr ? 'تم إنشاء المهمة' : 'Task created'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setCreatedToast(null)}
                aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss notification'}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-1 ps-[26px] truncate text-[13px] text-[var(--ink-secondary)]">
              {createdToast.title}
            </p>

            <button
              type="button"
              onClick={() => {
                const target =
                  workTasks.find((t) => t.id === createdToast.taskId) ??
                  allAgentTasks.find((t) => t.title === createdToast.title) ??
                  allAgentTasks[0];
                if (target) {
                  setSelectedTaskId(target.id);
                }
                setCreatedToast(null);
              }}
              className="mt-2.5 ps-[26px] text-[13px] font-semibold text-[var(--ink-primary)] hover:underline"
            >
              {isAr ? 'فتح' : 'Open'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
