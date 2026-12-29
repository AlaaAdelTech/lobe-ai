import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ListFilter,
  ListTodo,
  Menu,
  PanelRight,
  Search,
  X,
} from 'lucide-react';
import type { Agent, WorkspaceFolder } from '../../../types/workspace';
import type { ScheduledLayoutMode, ScheduledTaskItem } from '../../tasks/types';
import { ScheduledTab } from '../../tasks/components/ScheduledTab';
import { cn } from '../../../utils/cn';

type ScheduledStatusFilter = 'all' | 'enabled' | 'paused';

interface AgentScheduledViewProps {
  agent: Agent;
  agents: Agent[];
  folders: WorkspaceFolder[];
  scheduledTasks: ScheduledTaskItem[];
  taskLabels: string[];
  isAr: boolean;
  onOpenMobileSidebar: () => void;
  onOpenTasksHub: () => void;
  onAddLabel: (label: string) => void;
  onCreateScheduledTask: (
    payload: Omit<ScheduledTaskItem, 'id' | 'key' | 'createdAt' | 'enabled'>
  ) => void;
  onToggleScheduledTask: (id: string) => void;
  onDeleteScheduledTask: (id: string) => void;
  onNotify: (message: string) => void;
}

const FILTER_LABELS: Record<ScheduledStatusFilter, { ar: string; en: string }> = {
  all: { ar: 'كل المهام', en: 'All tasks' },
  enabled: { ar: 'مفعّلة', en: 'Active' },
  paused: { ar: 'متوقفة', en: 'Paused' },
};

export function AgentScheduledView({
  agent,
  agents,
  folders,
  scheduledTasks,
  taskLabels,
  isAr,
  onOpenMobileSidebar,
  onOpenTasksHub,
  onAddLabel,
  onCreateScheduledTask,
  onToggleScheduledTask,
  onDeleteScheduledTask,
  onNotify,
}: AgentScheduledViewProps) {
  const [layout, setLayout] = useState<ScheduledLayoutMode>('list');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ScheduledStatusFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);

  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;
    function onOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [filterOpen]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scheduledTasks.filter((task) => {
      if (task.agentId !== agent.id) return false;
      if (statusFilter === 'enabled' && !task.enabled) return false;
      if (statusFilter === 'paused' && task.enabled) return false;
      if (q) {
        const hay = `${task.key} ${task.title} ${task.instruction} ${task.labels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scheduledTasks, agent.id, statusFilter, searchQuery]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Header matching 1-page.png: title left, List/Calendar segmented pill centered, utility icons right */}
      <header className="grid h-[52px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label={isAr ? 'فتح شريط الوكيل' : 'Open agent sidebar'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <h1 className="truncate font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'المجدولة' : 'Scheduled'}
          </h1>
        </div>

        {/* Center List / Calendar segmented toggle */}
        <div
          role="tablist"
          aria-label={isAr ? 'طريقة عرض المهام المجدولة' : 'Scheduled view mode'}
          className="inline-flex items-center rounded-[10px] bg-[var(--surface-subtle)] p-[3px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={layout === 'list'}
            onClick={() => setLayout('list')}
            className={cn(
              'inline-flex h-[26px] items-center gap-1.5 rounded-[7px] px-2.5 text-[12.5px] transition-all whitespace-nowrap',
              layout === 'list'
                ? 'bg-[var(--surface-card)] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            <ListTodo className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{isAr ? 'قائمة' : 'List'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={layout === 'calendar'}
            onClick={() => setLayout('calendar')}
            className={cn(
              'inline-flex h-[26px] items-center gap-1.5 rounded-[7px] px-2.5 text-[12.5px] transition-all whitespace-nowrap',
              layout === 'calendar'
                ? 'bg-[var(--surface-card)] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{isAr ? 'تقويم' : 'Calendar'}</span>
          </button>
        </div>

        {/* Right utility icons: Search, Filter, Open Tasks Hub */}
        <div className="flex items-center justify-end gap-1">
          {searchOpen ? (
            <div className="flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'بحث في المجدولة...' : 'Search scheduled...'}
                aria-label={isAr ? 'بحث في المهام المجدولة' : 'Search scheduled tasks'}
                className="w-24 bg-transparent text-[12px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none sm:w-32"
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
              aria-label={isAr ? 'بحث في المهام المجدولة' : 'Search scheduled tasks'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Search className="h-[15px] w-[15px]" strokeWidth={1.75} />
            </button>
          )}

          <div className="relative" ref={filterRef}>
            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              aria-label={isAr ? 'تصفية المهام المجدولة' : 'Filter scheduled tasks'}
              aria-expanded={filterOpen}
              className={cn(
                'inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
                statusFilter !== 'all'
                  ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              )}
            >
              <ListFilter className="h-[15px] w-[15px]" strokeWidth={1.75} />
            </button>

            {filterOpen && (
              <div className="popover-surface absolute top-9 end-0 z-40 w-[148px] rounded-[12px] p-1">
                {(['all', 'enabled', 'paused'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt);
                      setFilterOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span>{isAr ? FILTER_LABELS[opt].ar : FILTER_LABELS[opt].en}</span>
                    {statusFilter === opt && <Check className="h-3 w-3 text-[#FF6700]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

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
      </header>

      {/* Reused ScheduledTab body */}
      <div className="flex flex-1 flex-col overflow-y-auto">
        <ScheduledTab
          layout={layout}
          scheduledTasks={filteredTasks}
          agents={agents}
          folders={folders}
          allLabels={taskLabels}
          onCreateLabel={onAddLabel}
          isRtl={isAr}
          onCreateScheduledTask={(payload) => {
            onCreateScheduledTask({
              ...payload,
              agentId: payload.agentId ?? agent.id,
            });
            onNotify(isAr ? 'تم إنشاء المهمة المجدولة' : 'Scheduled task created');
          }}
          onToggleScheduledTask={onToggleScheduledTask}
          onDeleteScheduledTask={onDeleteScheduledTask}
        />
      </div>
    </div>
  );
}
