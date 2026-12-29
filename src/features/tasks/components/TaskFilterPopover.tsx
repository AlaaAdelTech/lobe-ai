/**
 * @file src/features/tasks/components/TaskFilterPopover.tsx
 * @description Nested Filter popover (Status, Priority, Agent, Assignee, Creator, Project, Label, Dates)
 * and Display options sliders popover for the Tasks & Goals header toolbar.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Bot,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Folder,
  LayoutGrid,
  List,
  ListFilter,
  SignalHigh,
  SlidersHorizontal,
  Tag,
  UserRound,
  UserRoundPlus,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Agent, WorkspaceFolder } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  countActiveTaskFilters,
  PRIORITY_OPTIONS,
  toggleFilterValue,
  WORK_TASK_STATUS_ORDER,
} from '../tasksLogic';
import type { TaskDisplayOptions, TaskFilterState } from '../types';
import { TaskPriorityIcon, TaskStatusIcon } from './TaskIcons';

type FilterCategory =
  | 'status'
  | 'priority'
  | 'agent'
  | 'assignee'
  | 'creator'
  | 'project'
  | 'label'
  | 'dates';

const FILTER_CATEGORIES: Array<{
  id: FilterCategory;
  labelKey: string;
  icon: typeof CircleDashed;
}> = [
  { id: 'status', labelKey: 'tasksModule.filters.status', icon: CircleDashed },
  { id: 'priority', labelKey: 'tasksModule.filters.priority', icon: SignalHigh },
  { id: 'agent', labelKey: 'tasksModule.filters.agent', icon: Bot },
  { id: 'assignee', labelKey: 'tasksModule.filters.assignee', icon: UserRound },
  { id: 'creator', labelKey: 'tasksModule.filters.creator', icon: UserRoundPlus },
  { id: 'project', labelKey: 'tasksModule.filters.project', icon: Folder },
  { id: 'label', labelKey: 'tasksModule.filters.label', icon: Tag },
  { id: 'dates', labelKey: 'tasksModule.filters.dates', icon: Calendar },
];

/** Multi-facet nested Filter popover matching the reference screenshots. */
export function TaskFilterPopover({
  filters,
  onChange,
  onReset,
  agents,
  folders,
  labels,
  currentUserLabel,
  isRtl,
}: {
  filters: TaskFilterState;
  onChange: (next: TaskFilterState) => void;
  onReset: () => void;
  agents: Agent[];
  folders: WorkspaceFolder[];
  labels: string[];
  currentUserLabel: string;
  isRtl: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<FilterCategory | null>(null);
  const [categoryQuery, setCategoryQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const activeCount = countActiveTaskFilters(filters);
  const SubChevron = isRtl ? ChevronRight : ChevronLeft;

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (!inField && event.key.toLowerCase() === 'f' && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setOpen((v) => !v);
      }
      if (event.key === 'Escape' && open) {
        setOpen(false);
        setActiveCategory(null);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
        setActiveCategory(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const visibleCategories = FILTER_CATEGORIES.filter((cat) =>
    t(cat.labelKey).toLowerCase().includes(categoryQuery.trim().toLowerCase())
  );

  const renderSubmenu = (cat: FilterCategory) => {
    if (cat === 'status') {
      return WORK_TASK_STATUS_ORDER.map((status) => {
        const selected = filters.statuses.includes(status);
        return (
          <button
            key={status}
            type="button"
            onClick={() =>
              onChange({ ...filters, statuses: toggleFilterValue(filters.statuses, status) })
            }
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <span className="flex items-center gap-2">
              <TaskStatusIcon status={status} />
              <span>{t(`tasksModule.statuses.${status}`)}</span>
            </span>
            {selected && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
          </button>
        );
      });
    }

    if (cat === 'priority') {
      return PRIORITY_OPTIONS.map((opt) => {
        const selected = filters.priorities.includes(opt.id);
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() =>
              onChange({ ...filters, priorities: toggleFilterValue(filters.priorities, opt.id) })
            }
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <span className="flex items-center gap-2">
              <TaskPriorityIcon priority={opt.id} />
              <span>{t(`tasksModule.priorities.${opt.id}`)}</span>
            </span>
            {selected && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
          </button>
        );
      });
    }

    if (cat === 'agent') {
      const items = [
        { id: '__unassigned__', name: t('tasksModule.pickers.unassigned'), color: null },
        ...agents.map((a) => ({ id: a.id, name: a.name, color: a.color })),
      ];
      return items.map((item) => {
        const selected = filters.agentIds.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              onChange({ ...filters, agentIds: toggleFilterValue(filters.agentIds, item.id) })
            }
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <span className="flex items-center gap-2 truncate">
              {item.color ? (
                <span
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                  style={{ backgroundColor: item.color }}
                >
                  {item.name.slice(0, 1).toUpperCase()}
                </span>
              ) : (
                <Bot className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
              )}
              <span className="truncate">{item.name}</span>
            </span>
            {selected && <Check className="h-3.5 w-3.5 text-[#FF6700] shrink-0" />}
          </button>
        );
      });
    }

    if (cat === 'assignee') {
      const items = [
        { id: '__unassigned__', label: t('tasksModule.pickers.unassigned') },
        { id: 'user-local', label: `${currentUserLabel} (${t('tasksModule.filters.me')})` },
      ];
      return items.map((item) => {
        const selected = filters.assigneeIds.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                assigneeIds: toggleFilterValue(filters.assigneeIds, item.id),
              })
            }
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <span className="truncate">{item.label}</span>
            {selected && <Check className="h-3.5 w-3.5 text-[#FF6700] shrink-0" />}
          </button>
        );
      });
    }

    if (cat === 'creator') {
      const items = [
        { id: 'user-local', name: currentUserLabel, color: null },
        ...agents.map((a) => ({ id: a.id, name: a.name, color: a.color })),
      ];
      return items.map((item) => {
        const selected = filters.creatorIds.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                creatorIds: toggleFilterValue(filters.creatorIds, item.id),
              })
            }
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <span className="flex items-center gap-2 truncate">
              {item.color ? (
                <span
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                  style={{ backgroundColor: item.color }}
                >
                  {item.name.slice(0, 1).toUpperCase()}
                </span>
              ) : (
                <UserRound className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
              )}
              <span className="truncate">{item.name}</span>
            </span>
            {selected && <Check className="h-3.5 w-3.5 text-[#FF6700] shrink-0" />}
          </button>
        );
      });
    }

    if (cat === 'project') {
      const items = [
        { id: '__none__', name: t('tasksModule.pickers.noProject') },
        ...folders.map((f) => ({ id: f.id, name: f.name })),
      ];
      return items.map((item) => {
        const selected = filters.projectIds.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                projectIds: toggleFilterValue(filters.projectIds, item.id),
              })
            }
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <span className="truncate">{item.name}</span>
            {selected && <Check className="h-3.5 w-3.5 text-[#FF6700] shrink-0" />}
          </button>
        );
      });
    }

    if (cat === 'label') {
      if (labels.length === 0) {
        return (
          <div className="px-2.5 py-3 text-center text-[12px] text-[var(--ink-muted)]">
            {t('tasksModule.pickers.noLabels')}
          </div>
        );
      }
      return labels.map((lbl) => {
        const selected = filters.labels.includes(lbl);
        return (
          <button
            key={lbl}
            type="button"
            onClick={() =>
              onChange({ ...filters, labels: toggleFilterValue(filters.labels, lbl) })
            }
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            <span className="flex items-center gap-2 truncate">
              <Tag className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
              <span className="truncate">{lbl}</span>
            </span>
            {selected && <Check className="h-3.5 w-3.5 text-[#FF6700] shrink-0" />}
          </button>
        );
      });
    }

    const presets: Array<{ id: TaskFilterState['datePreset']; labelKey: string }> = [
      { id: 'all', labelKey: 'tasksModule.filters.dateAll' },
      { id: 'today', labelKey: 'tasksModule.filters.dateToday' },
      { id: 'week', labelKey: 'tasksModule.filters.dateWeek' },
      { id: 'month', labelKey: 'tasksModule.filters.dateMonth' },
    ];
    return presets.map((preset) => {
      const selected = filters.datePreset === preset.id;
      return (
        <button
          key={preset.id}
          type="button"
          onClick={() => onChange({ ...filters, datePreset: preset.id })}
          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
        >
          <span>{t(preset.labelKey)}</span>
          {selected && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
        </button>
      );
    });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('tasksModule.toolbar.filter')}
        aria-expanded={open}
        className={cn(
          'relative inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
          open || activeCount > 0
            ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
        )}
      >
        <ListFilter className="h-4 w-4" strokeWidth={1.85} />
        {activeCount > 0 && (
          <span className="absolute -top-0.5 -end-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF6700] px-1 text-[10px] font-semibold text-white tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.13 }}
            className="popover-surface absolute end-0 top-full z-40 mt-1.5 w-56 rounded-xl overflow-visible"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 py-2">
              <input
                type="text"
                autoFocus
                value={categoryQuery}
                onChange={(e) => setCategoryQuery(e.target.value)}
                placeholder={t('tasksModule.filters.placeholder')}
                className="w-full bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted)]">
                F
              </kbd>
            </div>

            <div className="p-1">
              {visibleCategories.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id;
                return (
                  <div
                    key={cat.id}
                    className="relative"
                    onMouseEnter={() => setActiveCategory(cat.id)}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setActiveCategory((curr) => (curr === cat.id ? null : cat.id))
                      }
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors',
                        isActive
                          ? 'bg-[var(--surface-hover)] text-[var(--ink-primary)] font-medium'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                        <span>{t(cat.labelKey)}</span>
                      </span>
                      <SubChevron className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    </button>

                    {isActive && (
                      <div className="popover-surface absolute end-full top-0 z-50 me-1.5 w-48 max-h-72 overflow-y-auto rounded-xl p-1 max-sm:static max-sm:me-0 max-sm:mt-1 max-sm:w-full max-sm:shadow-none">
                        {renderSubmenu(cat.id)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {activeCount > 0 && (
              <div className="border-t border-[var(--border-hairline)] p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onReset();
                    setActiveCategory(null);
                  }}
                  className="w-full rounded-lg px-2.5 py-1.5 text-center text-[12px] font-medium text-[#FF6700] transition hover:bg-[#FF6700]/10"
                >
                  {t('tasksModule.toolbar.clearFilters')}
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** View options popover matching 05-tasks-goals/02-task-list-view-options/1-dialog.png. */
export function TaskDisplayPopover({
  options,
  onChange,
}: {
  options: TaskDisplayOptions;
  onChange: (next: TaskDisplayOptions) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const viewMode = options.viewMode ?? 'list';
  const subGroupBy = options.subGroupBy ?? 'none';
  const sortDirection = options.sortDirection ?? 'desc';
  const sortCompletedByRecency = options.sortCompletedByRecency ?? true;
  const completedCanceledRange =
    options.completedCanceledRange ?? (options.showCompleted ? 'all' : 'none');
  const showArchived = options.showArchived ?? false;
  const showSubTasks = options.showSubTasks ?? false;

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const SortDirIcon = sortDirection === 'asc' ? ArrowUpNarrowWide : ArrowDownWideNarrow;

  const renderSwitch = (
    label: string,
    checked: boolean,
    onToggle: (next: boolean) => void
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onToggle(!checked)}
      className="flex w-full items-center justify-between gap-3 py-1 text-start text-[12.5px] text-[var(--ink-primary)] transition hover:opacity-90"
    >
      <span className="leading-snug">{label}</span>
      <span
        className={cn(
          'inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full px-[2px] transition-colors',
          checked ? 'justify-end bg-[var(--ink-primary)]' : 'justify-start bg-[var(--border-strong)]/60'
        )}
      >
        <span className="inline-block h-[14px] w-[14px] rounded-full bg-white shadow-sm transition-all" />
      </span>
    </button>
  );

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('tasksModule.toolbar.display')}
        aria-expanded={open}
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
          open
            ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
        )}
      >
        <SlidersHorizontal className="h-4 w-4" strokeWidth={1.85} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={t('tasksModule.display.title')}
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.13 }}
            className="popover-surface absolute end-0 top-full z-40 mt-1.5 w-[296px] space-y-3 rounded-2xl p-3.5"
          >
            {/* Segmented List / Board toggle */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                aria-pressed={viewMode === 'list'}
                onClick={() => onChange({ ...options, viewMode: 'list' })}
                className={cn(
                  'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-medium transition',
                  viewMode === 'list'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span>{t('tasksModule.display.viewList')}</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'board'}
                onClick={() => onChange({ ...options, viewMode: 'board' })}
                className={cn(
                  'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-medium transition',
                  viewMode === 'board'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>{t('tasksModule.display.viewBoard')}</span>
              </button>
            </div>

            {/* Grouping / Sub-grouping / Ordering inline rows */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[12.5px] text-[var(--ink-secondary)]">
                  {t('tasksModule.display.groupBy')}
                </label>
                <select
                  aria-label={t('tasksModule.display.groupBy')}
                  value={options.groupBy}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      groupBy: e.target.value as TaskDisplayOptions['groupBy'],
                    })
                  }
                  className="h-7 w-[142px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                >
                  <option value="status">{t('tasksModule.display.groupStatus')}</option>
                  <option value="priority">{t('tasksModule.display.groupPriority')}</option>
                  <option value="agent">{t('tasksModule.display.groupAgent')}</option>
                  <option value="none">{t('tasksModule.display.groupNone')}</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="text-[12.5px] text-[var(--ink-secondary)]">
                  {t('tasksModule.display.subGroupBy')}
                </label>
                <select
                  aria-label={t('tasksModule.display.subGroupBy')}
                  value={subGroupBy}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      subGroupBy: e.target.value as TaskDisplayOptions['groupBy'],
                    })
                  }
                  className="h-7 w-[142px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                >
                  <option value="none">{t('tasksModule.display.groupNone')}</option>
                  <option value="status">{t('tasksModule.display.groupStatus')}</option>
                  <option value="priority">{t('tasksModule.display.groupPriority')}</option>
                  <option value="agent">{t('tasksModule.display.groupAgent')}</option>
                </select>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="text-[12.5px] text-[var(--ink-secondary)]">
                  {t('tasksModule.display.sortBy')}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={t('tasksModule.display.sortDirectionAria')}
                    onClick={() =>
                      onChange({
                        ...options,
                        sortDirection: sortDirection === 'asc' ? 'desc' : 'asc',
                      })
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <SortDirIcon className="h-3.5 w-3.5" />
                  </button>
                  <select
                    aria-label={t('tasksModule.display.sortBy')}
                    value={options.sortBy === 'newest' ? 'updated_at' : options.sortBy === 'oldest' ? 'created_at' : options.sortBy}
                    onChange={(e) =>
                      onChange({
                        ...options,
                        sortBy: e.target.value as TaskDisplayOptions['sortBy'],
                      })
                    }
                    className="h-7 w-[112px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                  >
                    <option value="updated_at">{t('tasksModule.display.sortUpdatedAt')}</option>
                    <option value="created_at">{t('tasksModule.display.sortCreatedAt')}</option>
                    <option value="priority">{t('tasksModule.display.sortPriority')}</option>
                    <option value="title">{t('tasksModule.display.sortTitle')}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Recency switch */}
            {renderSwitch(
              t('tasksModule.display.sortCompletedByRecency'),
              sortCompletedByRecency,
              (next) => onChange({ ...options, sortCompletedByRecency: next })
            )}

            {/* Completed & canceled range */}
            <div className="flex items-center justify-between gap-2">
              <label className="text-[12.5px] text-[var(--ink-secondary)]">
                {t('tasksModule.display.completedCanceled')}
              </label>
              <select
                aria-label={t('tasksModule.display.completedCanceled')}
                value={completedCanceledRange}
                onChange={(e) => {
                  const nextRange = e.target.value as NonNullable<
                    TaskDisplayOptions['completedCanceledRange']
                  >;
                  onChange({
                    ...options,
                    completedCanceledRange: nextRange,
                    showCompleted: nextRange !== 'none',
                  });
                }}
                className="h-7 w-[108px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              >
                <option value="none">{t('tasksModule.display.rangeNone')}</option>
                <option value="day">{t('tasksModule.display.rangeDay')}</option>
                <option value="week">{t('tasksModule.display.rangeWeek')}</option>
                <option value="month">{t('tasksModule.display.rangeMonth')}</option>
                <option value="all">{t('tasksModule.display.rangeAll')}</option>
              </select>
            </div>

            {/* Bottom toggles */}
            <div className="space-y-1.5 pt-0.5">
              {renderSwitch(
                t('tasksModule.display.showArchived'),
                showArchived,
                (next) => onChange({ ...options, showArchived: next })
              )}
              {renderSwitch(
                t('tasksModule.display.showSubTasks'),
                showSubTasks,
                (next) => onChange({ ...options, showSubTasks: next })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

