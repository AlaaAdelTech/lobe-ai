/**
 * @file src/features/tasks/components/ScheduledTab.tsx
 * @description Scheduled automation tab with List and Calendar views, real date-fns/@date-fns/tz
 * calendar grid & timezone readout, Create Scheduled Task modal, and Scheduler Advanced Settings popover.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addMonths, subMonths } from 'date-fns';
import {
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Hash,
  Paperclip,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Agent, ChatAttachment, WorkspaceFolder } from '../../../types/workspace';
import { createId } from '../../../utils/workspaceLogic';
import { cn } from '../../../utils/cn';
import {
  COMMON_TIMEZONES,
  computeNextScheduledRun,
  createDefaultSchedule,
  doesScheduleOccurOnDate,
  formatScheduleTime,
  formatTimezoneOffsetLabel,
  getDefaultTimezone,
  getMonthCalendarGrid,
  getTimezoneLongName,
  padClock,
  validateScheduledTaskInput,
} from '../tasksLogic';
import type {
  ScheduleConfig,
  ScheduledLayoutMode,
  ScheduledTaskItem,
  ScheduleFrequency,
  WorkTaskPriority,
} from '../types';
import { TaskPriorityIcon } from './TaskIcons';
import { AgentPicker, LabelsPicker, PriorityPicker, ProjectPicker } from './TaskPickers';

interface ScheduledTabProps {
  layout: ScheduledLayoutMode;
  scheduledTasks: ScheduledTaskItem[];
  agents: Agent[];
  folders: WorkspaceFolder[];
  allLabels: string[];
  onCreateLabel: (label: string) => void;
  isRtl: boolean;
  createTrigger?: number;
  filterQuery?: string;
  onCreateScheduledTask: (
    payload: Omit<ScheduledTaskItem, 'id' | 'key' | 'createdAt' | 'enabled'>
  ) => void;
  onToggleScheduledTask: (id: string) => void;
  onDeleteScheduledTask: (id: string) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 30, 45];
const FREQUENCIES: ScheduleFrequency[] = ['daily', 'weekdays', 'weekly', 'monthly', 'hourly'];

export function ScheduledTab({
  layout,
  scheduledTasks,
  agents,
  folders,
  allLabels,
  onCreateLabel,
  isRtl,
  createTrigger = 0,
  filterQuery = '',
  onCreateScheduledTask,
  onToggleScheduledTask,
  onDeleteScheduledTask,
}: ScheduledTabProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('ar') ? 'ar' : 'en';
  const defaultTz = getDefaultTimezone();

  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [groupCollapsed, setGroupCollapsed] = useState(false);
  const lastCreateTriggerRef = useRef(createTrigger);

  // Modal draft fields
  const [title, setTitle] = useState('');
  const [instruction, setInstruction] = useState('');
  const [schedule, setSchedule] = useState<ScheduleConfig>(() => createDefaultSchedule(defaultTz));
  const [priority, setPriority] = useState<WorkTaskPriority>('none');
  const [labels, setLabels] = useState<string[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [formError, setFormError] = useState('');

  // Scheduler popover state inside modal
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const schedulerRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!schedulerOpen) return;
    function handleOutside(event: MouseEvent) {
      if (schedulerRef.current && !schedulerRef.current.contains(event.target as Node)) {
        setSchedulerOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [schedulerOpen]);

  const openCreateModal = () => {
    setTitle('');
    setInstruction('');
    setSchedule(createDefaultSchedule(defaultTz));
    setPriority('none');
    setLabels([]);
    setProjectId(null);
    setAgentId(null);
    setAttachments([]);
    setFormError('');
    setSchedulerOpen(false);
    setAdvancedOpen(false);
    setModalOpen(true);
  };

  useEffect(() => {
    if (createTrigger !== lastCreateTriggerRef.current) {
      lastCreateTriggerRef.current = createTrigger;
      openCreateModal();
    }
  });

  const handleSubmit = () => {
    const validation = validateScheduledTaskInput({
      title,
      instruction,
      continuous: schedule.continuous,
      maxRuns: schedule.maxRuns,
    });
    if (!validation.valid) {
      setFormError(t(validation.errorKey ?? 'scheduled.validation.titleOrInstructionRequired'));
      return;
    }

    onCreateScheduledTask({
      title: title.trim() || instruction.trim().slice(0, 72),
      instruction: instruction.trim(),
      schedule,
      priority,
      labels,
      projectId,
      agentId,
      attachments,
    });
    setModalOpen(false);
  };

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setAttachments((prev) => [
      ...prev,
      ...files.map((file) => ({
        id: createId('att'),
        name: file.name,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        kind: 'file' as const,
      })),
    ]);
    event.target.value = '';
  };

  const scheduleSummaryText = t('scheduled.scheduler.summaryAt', {
    freq: t(`scheduled.scheduler.frequencies.${schedule.frequency}`),
    time: formatScheduleTime(schedule),
  });
  const tzOffsetLabel = formatTimezoneOffsetLabel(defaultTz);
  const tzLongName = getTimezoneLongName(schedule.timezone, locale === 'ar' ? 'ar-EG' : 'en-US');

  const monthTitle = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(currentMonth);

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const calendarCells = getMonthCalendarGrid(currentMonth, new Date(), 0);
  const weekdayLabels = t('scheduled.weekdaysShort', { returnObjects: true }) as string[];
  const timezoneList = Array.from(new Set([schedule.timezone, ...COMMON_TIMEZONES]));

  return (
    <div className="flex flex-1 flex-col">
      {layout === 'list' ? (
        scheduledTasks.length === 0 ? (
          /* List View Empty State — matching image_7d60f4de.png */
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
            <CalendarPlus className="h-8 w-8 text-[var(--ink-muted)]" strokeWidth={1.6} />
            <p className="mt-3 text-[13.5px] font-medium text-[var(--ink-muted)]">
              {t('scheduled.emptyListTitle')}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[13px] font-medium text-[var(--ink-primary)] shadow-sm transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
            >
              <Plus className="h-4 w-4" />
              <span>{t('scheduled.createButton')}</span>
            </button>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[1160px] px-4 py-4 sm:px-6">
            {(() => {
              const cleanQ = filterQuery.trim().toLowerCase();
              const visibleTasks = cleanQ
                ? scheduledTasks.filter(
                    (task) =>
                      task.title.toLowerCase().includes(cleanQ) ||
                      task.key.toLowerCase().includes(cleanQ) ||
                      task.instruction.toLowerCase().includes(cleanQ)
                  )
                : scheduledTasks;

              const GroupChevron = groupCollapsed
                ? isRtl
                  ? ChevronLeft
                  : ChevronRight
                : ChevronDown;

              return (
                <div className="space-y-2">
                  {/* Table column headers matching 0-overview.png */}
                  <div className="hidden grid-cols-[minmax(220px,1.5fr)_minmax(130px,0.9fr)_minmax(180px,1.1fr)_minmax(110px,0.8fr)_minmax(96px,0.6fr)] items-center gap-4 px-3 py-1.5 text-[12px] font-medium text-[var(--ink-muted)] md:grid">
                    <span>{isRtl ? 'المهمة' : 'Task'}</span>
                    <span>{isRtl ? 'التكرار' : 'Frequency'}</span>
                    <span>{isRtl ? 'التشغيل القادم' : 'Next run'}</span>
                    <span>{isRtl ? 'آخر التشغيلات' : 'Recent runs'}</span>
                    <span className="text-end">{isRtl ? 'المعيّن' : 'Assignee'}</span>
                  </div>

                  {/* Collapsible Scheduled group bar */}
                  <div className="flex h-9 items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] px-3">
                    <button
                      type="button"
                      onClick={() => setGroupCollapsed((v) => !v)}
                      aria-expanded={!groupCollapsed}
                      className="flex items-center gap-2 text-[13px] font-medium text-[var(--ink-primary)]"
                    >
                      <GroupChevron className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      <Clock className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      <span>{t('tasksModule.tabs.scheduled')}</span>
                      <span className="text-[12px] font-normal text-[var(--ink-muted)] tabular-nums">
                        {visibleTasks.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={openCreateModal}
                      aria-label={t('scheduled.createButton')}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Scheduled table rows */}
                  {!groupCollapsed && (
                    <div className="divide-y divide-[var(--border-hairline)]/60">
                      {visibleTasks.length === 0 ? (
                        <div className="px-4 py-8 text-center text-[13px] text-[var(--ink-muted)]">
                          {isRtl ? 'لا توجد مهام مجدولة مطابقة للبحث' : 'No scheduled tasks match your search'}
                        </div>
                      ) : (
                        visibleTasks.map((task) => {
                          const agent = agents.find((a) => a.id === task.agentId) ?? null;
                          const freqSummary = t('scheduled.scheduler.summaryAt', {
                            freq: t(`scheduled.scheduler.frequencies.${task.schedule.frequency}`),
                            time: formatScheduleTime(task.schedule),
                          });
                          const nextRun = computeNextScheduledRun(task.schedule, locale);
                          return (
                            <div
                              key={task.id}
                              className="group grid grid-cols-1 items-center gap-2 px-3 py-3 transition hover:bg-[var(--surface-subtle)]/60 md:grid-cols-[minmax(220px,1.5fr)_minmax(130px,0.9fr)_minmax(180px,1.1fr)_minmax(110px,0.8fr)_minmax(96px,0.6fr)] md:gap-4"
                            >
                              {/* Task column */}
                              <div className="flex min-w-0 items-center gap-2.5">
                                {task.priority !== 'none' && (
                                  <TaskPriorityIcon priority={task.priority} />
                                )}
                                <Clock
                                  className={cn(
                                    'h-4 w-4 shrink-0',
                                    task.enabled ? 'text-amber-500' : 'text-[var(--ink-muted)]'
                                  )}
                                />
                                <span className="shrink-0 font-mono text-[12px] text-[var(--ink-muted)] tabular-nums">
                                  {task.key}
                                </span>
                                <span
                                  className={cn(
                                    'truncate text-[13.5px] font-medium',
                                    task.enabled
                                      ? 'text-[var(--ink-primary)]'
                                      : 'text-[var(--ink-muted)] line-through'
                                  )}
                                >
                                  {task.title}
                                </span>
                              </div>

                              {/* Frequency column */}
                              <div className="truncate text-[12.5px] text-[var(--ink-secondary)]">
                                {freqSummary}
                              </div>

                              {/* Next run column */}
                              <div className="flex flex-wrap items-baseline gap-1.5 text-[12.5px] tabular-nums">
                                {task.enabled ? (
                                  <>
                                    <span className="font-semibold text-[var(--ink-primary)]">
                                      {nextRun.dateLabel}
                                    </span>
                                    <span className="text-[var(--ink-muted)]">
                                      {nextRun.relativeLabel}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-[var(--ink-muted)]">
                                    {isRtl ? 'متوقف مؤقتاً' : 'Paused'}
                                  </span>
                                )}
                              </div>

                              {/* Recent runs column */}
                              <div className="text-[12.5px] text-[var(--ink-muted)]">
                                {isRtl ? 'لا تشغيلات بعد' : 'No runs yet'}
                              </div>

                              {/* Assignee + subtle actions */}
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={task.enabled}
                                  aria-label={t('scheduled.row.toggleAria', { title: task.title })}
                                  onClick={() => onToggleScheduledTask(task.id)}
                                  className={cn(
                                    'relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full opacity-0 transition group-hover:opacity-100 focus:opacity-100',
                                    task.enabled ? 'bg-[#FF6700]' : 'bg-[var(--border-strong)]'
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform',
                                      task.enabled
                                        ? isRtl
                                          ? '-translate-x-4'
                                          : 'translate-x-4'
                                        : isRtl
                                        ? '-translate-x-0.5'
                                        : 'translate-x-0.5'
                                    )}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteScheduledTask(task.id)}
                                  aria-label={t('scheduled.row.deleteAria', { title: task.title })}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] opacity-0 transition hover:bg-rose-500/10 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                                {agent ? (
                                  <span
                                    title={agent.name}
                                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                                    style={{ backgroundColor: agent.color }}
                                  >
                                    {agent.name.slice(0, 1).toUpperCase()}
                                  </span>
                                ) : (
                                  <span className="text-[12px] text-[var(--ink-muted)]">—</span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )
      ) : (
        /* Calendar View — matching image_8df603a6.png */
        <div className="flex flex-1 flex-col">
          {/* Calendar Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentMonth((d) => subMonths(d, 1))}
                aria-label="Previous month"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <PrevIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentMonth((d) => addMonths(d, 1))}
                aria-label="Next month"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <NextIcon className="h-4 w-4" />
              </button>
              <span className="font-display px-2 text-[15px] font-semibold text-[var(--ink-primary)] whitespace-nowrap tabular-nums">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={() => setCurrentMonth(new Date())}
                className="h-7 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                {t('scheduled.today')}
              </button>
            </div>

            <span className="text-[12px] text-[var(--ink-muted)]">
              {t('scheduled.timesShownIn', { timezone: defaultTz, offset: tzOffsetLabel })}
            </span>
          </div>

          {scheduledTasks.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
              <CalendarPlus className="h-9 w-9 text-[var(--ink-muted)]" strokeWidth={1.55} />
              <h3 className="mt-3 font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                {t('scheduled.emptyCalendarTitle')}
              </h3>
              <p className="mt-1.5 max-w-[340px] text-[13px] leading-5 text-[var(--ink-muted)]">
                {t('scheduled.emptyCalendarDescription')}
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF6700] px-4 text-[13px] font-medium text-white shadow-sm transition hover:bg-[#e85d00]"
              >
                <Plus className="h-4 w-4" />
                <span>{t('scheduled.createAutomatedButton')}</span>
              </button>
            </div>
          ) : (
            <div className="flex-1 overflow-x-auto p-4 sm:p-6">
              <div className="min-w-[640px] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
                  {Array.isArray(weekdayLabels) &&
                    weekdayLabels.map((day) => (
                      <div
                        key={day}
                        className="px-2 py-2 text-center text-[11.5px] font-medium text-[var(--ink-muted)]"
                      >
                        {day}
                      </div>
                    ))}
                </div>
                <div className="grid grid-cols-7">
                  {calendarCells.map((cell) => {
                    const occurring = scheduledTasks.filter(
                      (task) => task.enabled && doesScheduleOccurOnDate(task.schedule, cell.date)
                    );
                    return (
                      <div
                        key={cell.isoDate}
                        className={cn(
                          'min-h-[96px] border-b border-e border-[var(--border-hairline)] p-2 last:border-e-0',
                          !cell.isCurrentMonth && 'bg-[var(--surface-subtle)]/50'
                        )}
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span
                            className={cn(
                              'inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-[11.5px] tabular-nums',
                              cell.isToday
                                ? 'bg-[#FF6700] font-semibold text-white'
                                : cell.isCurrentMonth
                                ? 'text-[var(--ink-secondary)]'
                                : 'text-[var(--ink-muted)]/60'
                            )}
                          >
                            {cell.dayNumber}
                          </span>
                        </div>
                        <div className="space-y-1">
                          {occurring.slice(0, 3).map((task) => (
                            <div
                              key={task.id}
                              className="truncate rounded bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
                              title={`${formatScheduleTime(task.schedule)} · ${task.title}`}
                            >
                              <span className="tabular-nums opacity-75">
                                {formatScheduleTime(task.schedule)}
                              </span>{' '}
                              {task.title}
                            </div>
                          ))}
                          {occurring.length > 3 && (
                            <div className="px-1 text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                              +{occurring.length - 3}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Scheduled Task Modal — matching image_603563b3.png */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="popover-surface w-full max-w-[740px] rounded-2xl overflow-visible"
            >
              <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-2">
                <input
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={t('scheduled.modal.titlePlaceholder')}
                  className="w-full bg-transparent font-display text-[19px] font-semibold text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label={t('goals.close')}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="px-6 pb-4">
                <textarea
                  rows={4}
                  value={instruction}
                  onChange={(e) => {
                    setInstruction(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={t('scheduled.modal.instructionPlaceholder')}
                  className="w-full resize-none bg-transparent text-[13.5px] leading-6 text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                {formError && <p className="mt-1 text-[12px] text-rose-600">{formError}</p>}
              </div>

              {/* Bottom toolbar with Scheduler trigger + pickers + orange CTA */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-4 py-3">
                <div className="flex flex-wrap items-center gap-0.5">
                  {/* Scheduler trigger + popover matching image_ca2ad738.png & image_f5551f61.png */}
                  <div className="relative" ref={schedulerRef}>
                    <button
                      type="button"
                      onClick={() => setSchedulerOpen((v) => !v)}
                      aria-expanded={schedulerOpen}
                      title={`${scheduleSummaryText} · ${tzLongName}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] whitespace-nowrap tabular-nums"
                    >
                      <Clock className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                      <span>{scheduleSummaryText}</span>
                    </button>

                    <AnimatePresence>
                      {schedulerOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.98 }}
                          transition={{ duration: 0.13 }}
                          className="popover-surface absolute start-0 bottom-full z-50 mb-2 w-[340px] rounded-2xl p-4 space-y-4"
                        >
                          <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                            {t('scheduled.scheduler.heading')}
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-[11.5px] text-[var(--ink-muted)]">
                                {t('scheduled.scheduler.frequency')}
                              </label>
                              <select
                                value={schedule.frequency}
                                onChange={(e) =>
                                  setSchedule((prev) => ({
                                    ...prev,
                                    frequency: e.target.value as ScheduleFrequency,
                                  }))
                                }
                                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                              >
                                {FREQUENCIES.map((freq) => (
                                  <option key={freq} value={freq}>
                                    {t(`scheduled.scheduler.frequencies.${freq}`)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1 block text-[11.5px] text-[var(--ink-muted)]">
                                {t('scheduled.scheduler.time')}
                              </label>
                              <div className="grid grid-cols-2 gap-1.5">
                                <select
                                  aria-label="Hour"
                                  value={schedule.hour}
                                  onChange={(e) =>
                                    setSchedule((prev) => ({
                                      ...prev,
                                      hour: Number(e.target.value),
                                    }))
                                  }
                                  className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12.5px] text-[var(--ink-primary)] tabular-nums focus:border-[#FF6700] focus:outline-none"
                                >
                                  {HOURS.map((h) => (
                                    <option key={h} value={h}>
                                      {padClock(h)}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  aria-label="Minute"
                                  value={schedule.minute}
                                  onChange={(e) =>
                                    setSchedule((prev) => ({
                                      ...prev,
                                      minute: Number(e.target.value),
                                    }))
                                  }
                                  className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[12.5px] text-[var(--ink-primary)] tabular-nums focus:border-[#FF6700] focus:outline-none"
                                >
                                  {MINUTES.map((m) => (
                                    <option key={m} value={m}>
                                      :{padClock(m)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>

                          {/* Advanced settings toggle */}
                          <div className="border-t border-[var(--border-hairline)] pt-3">
                            <button
                              type="button"
                              onClick={() => setAdvancedOpen((v) => !v)}
                              aria-expanded={advancedOpen}
                              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              <span>{t('scheduled.scheduler.advancedSettings')}</span>
                              <ChevronDown
                                className={cn(
                                  'h-3.5 w-3.5 transition-transform',
                                  advancedOpen && 'rotate-180'
                                )}
                              />
                            </button>

                            <AnimatePresence initial={false}>
                              {advancedOpen && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.14 }}
                                  className="overflow-hidden pt-3 space-y-3"
                                >
                                  <div>
                                    <label className="mb-1 flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
                                      <Globe className="h-3 w-3" />
                                      <span>{t('scheduled.scheduler.timezone')}</span>
                                    </label>
                                    <select
                                      value={schedule.timezone}
                                      onChange={(e) =>
                                        setSchedule((prev) => ({
                                          ...prev,
                                          timezone: e.target.value,
                                        }))
                                      }
                                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                                    >
                                      {timezoneList.map((tz) => (
                                        <option key={tz} value={tz}>
                                          {tz}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <label className="mb-1 flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
                                      <Hash className="h-3 w-3" />
                                      <span>{t('scheduled.scheduler.maxRuns')}</span>
                                    </label>
                                    <div className="flex items-center gap-3">
                                      <input
                                        type="number"
                                        min={1}
                                        disabled={schedule.continuous}
                                        value={schedule.continuous ? '' : schedule.maxRuns ?? 1}
                                        onChange={(e) =>
                                          setSchedule((prev) => ({
                                            ...prev,
                                            maxRuns: Math.max(1, Number(e.target.value) || 1),
                                          }))
                                        }
                                        placeholder={t('scheduled.scheduler.unlimited')}
                                        className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] disabled:opacity-60 tabular-nums focus:border-[#FF6700] focus:outline-none"
                                      />
                                      <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[12.5px] text-[var(--ink-primary)] whitespace-nowrap">
                                        <input
                                          type="checkbox"
                                          checked={schedule.continuous}
                                          onChange={(e) =>
                                            setSchedule((prev) => ({
                                              ...prev,
                                              continuous: e.target.checked,
                                              maxRuns: e.target.checked ? null : prev.maxRuns ?? 10,
                                            }))
                                          }
                                          className="h-4 w-4 accent-[#FF6700]"
                                        />
                                        <span>{t('scheduled.scheduler.continuous')}</span>
                                      </label>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <PriorityPicker value={priority} onChange={setPriority} />
                  <LabelsPicker
                    selectedLabels={labels}
                    allLabels={allLabels}
                    onToggleLabel={(lbl) =>
                      setLabels((prev) =>
                        prev.includes(lbl) ? prev.filter((i) => i !== lbl) : [...prev, lbl]
                      )
                    }
                    onCreateLabel={onCreateLabel}
                  />
                  <ProjectPicker value={projectId} folders={folders} onChange={setProjectId} />
                  <AgentPicker value={agentId} agents={agents} onChange={setAgentId} />

                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFiles}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    aria-label={t('tasksModule.composer.addAttachment')}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex h-8 items-center rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white transition hover:bg-[#e85d00] whitespace-nowrap"
                >
                  {t('scheduled.modal.submit')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
