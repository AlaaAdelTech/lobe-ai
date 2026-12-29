import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpDown,
  Bot,
  CalendarClock,
  Check,
  Clock,
  CornerDownLeft,
  ListTodo,
  MessageSquare,
  MessageSquarePlus,
  MessagesSquare,
  Search,
  Settings,
  Boxes,
  Target,
  X,
} from 'lucide-react';
import type { Agent, Conversation, TaskItem } from '../../../types/workspace';
import type { GoalItem, WorkTaskItem } from '../../tasks/types';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  AGENT_SEARCH_SCOPES,
  cycleAgentSearchScope,
  searchAgentRecords,
} from '../agentsLogic';
import type {
  AgentSearchResult,
  AgentSearchScope,
  AgentSearchSortOrder,
  AgentSearchTimeRange,
  AgentWorkspaceSection,
} from '../types';

const SCOPE_LABELS: Record<AgentSearchScope, { ar: string; en: string }> = {
  all: { ar: 'الكل', en: 'All' },
  topic: { ar: 'موضوع', en: 'Topic' },
  message: { ar: 'رسالة', en: 'Message' },
  task: { ar: 'مهمة', en: 'Task' },
  goal: { ar: 'هدف', en: 'Goal' },
};

const TIME_LABELS: Record<AgentSearchTimeRange, { ar: string; en: string }> = {
  all: { ar: 'كل الوقت', en: 'All time' },
  today: { ar: 'اليوم', en: 'Today' },
  '7d': { ar: 'آخر 7 أيام', en: 'Last 7 days' },
  '30d': { ar: 'آخر 30 يوماً', en: 'Last 30 days' },
};

const SORT_LABELS: Record<AgentSearchSortOrder, { ar: string; en: string }> = {
  newest: { ar: 'الأحدث', en: 'Newest' },
  oldest: { ar: 'الأقدم', en: 'Oldest' },
};

interface QuickCommand {
  id: string;
  labelAr: string;
  labelEn: string;
  keywords: string;
  icon: 'new-topic' | 'tasks' | 'scheduled' | 'skills' | 'settings';
  action: 'new-topic' | AgentWorkspaceSection;
}

const AGENT_QUICK_COMMANDS: QuickCommand[] = [
  {
    id: 'cmd-new-topic',
    labelAr: 'بدء موضوع جديد',
    labelEn: 'Start new topic',
    keywords: 'new topic chat start موضوع جديد محادثة',
    icon: 'new-topic',
    action: 'new-topic',
  },
  {
    id: 'cmd-tasks',
    labelAr: 'المهام والأهداف',
    labelEn: 'Tasks and goals',
    keywords: 'tasks goals todo مهام أهداف',
    icon: 'tasks',
    action: 'tasks',
  },
  {
    id: 'cmd-scheduled',
    labelAr: 'المهام المجدولة',
    labelEn: 'Scheduled',
    keywords: 'scheduled cron recurring جدولة دورية',
    icon: 'scheduled',
    action: 'scheduled',
  },
  {
    id: 'cmd-skills',
    labelAr: 'المهارات',
    labelEn: 'Skills',
    keywords: 'skills tools plugins مهارات أدوات',
    icon: 'skills',
    action: 'skills',
  },
  {
    id: 'cmd-settings',
    labelAr: 'إعدادات الوكيل',
    labelEn: 'Agent settings',
    keywords: 'settings profile engine statistics إعدادات الوكيل',
    icon: 'settings',
    action: 'settings',
  },
];

interface AgentSearchModalProps {
  open: boolean;
  agent: Agent;
  conversations: readonly Conversation[];
  tasks: readonly TaskItem[];
  workTasks: readonly WorkTaskItem[];
  goals: readonly GoalItem[];
  isAr: boolean;
  onClose: () => void;
  onSelectTopic: (topicId: string) => void;
  onStartNewTopic: () => void;
  onSelectSection: (section: AgentWorkspaceSection) => void;
}

export function AgentSearchModal({
  open,
  agent,
  conversations,
  tasks,
  workTasks,
  goals,
  isAr,
  onClose,
  onSelectTopic,
  onStartNewTopic,
  onSelectSection,
}: AgentSearchModalProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<AgentSearchScope>('topic');
  const [scopedToAgent, setScopedToAgent] = useState(true);
  const [timeRange, setTimeRange] = useState<AgentSearchTimeRange>('all');
  const [sortOrder, setSortOrder] = useState<AgentSearchSortOrder>('newest');
  const [activeIndex, setActiveIndex] = useState(0);
  const [openDropdown, setOpenDropdown] = useState<'time' | 'sort' | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Reset modal state on open/close so entry matches the reference state cleanly
  useEffect(() => {
    if (open) {
      setQuery('');
      setScope('topic');
      setScopedToAgent(true);
      setTimeRange('all');
      setSortOrder('newest');
      setActiveIndex(0);
      setOpenDropdown(null);
      const t = window.setTimeout(() => inputRef.current?.focus(), 25);
      return () => window.clearTimeout(t);
    }
  }, [open, agent.id]);

  // Close open time/sort popover on outside click
  useEffect(() => {
    if (!openDropdown) return;
    function onOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [openDropdown]);

  const trimmedQuery = query.trim();
  const isCommandMode = trimmedQuery.startsWith('>');
  const commandQuery = isCommandMode ? trimmedQuery.slice(1).trim().toLowerCase() : '';

  const commands = useMemo(() => {
    if (!isCommandMode) return [];
    if (!commandQuery) return AGENT_QUICK_COMMANDS;
    return AGENT_QUICK_COMMANDS.filter((cmd) => {
      const label = isAr ? cmd.labelAr : cmd.labelEn;
      return (
        label.toLowerCase().includes(commandQuery) ||
        cmd.keywords.toLowerCase().includes(commandQuery)
      );
    });
  }, [isCommandMode, commandQuery, isAr]);

  const results = useMemo(() => {
    if (!trimmedQuery || isCommandMode) return [];
    return searchAgentRecords({
      agentId: agent.id,
      conversations,
      tasks,
      workTasks,
      goals,
      query: trimmedQuery,
      scope,
      scopedToAgent,
      timeRange,
      sortOrder,
    });
  }, [
    trimmedQuery,
    isCommandMode,
    agent.id,
    conversations,
    tasks,
    workTasks,
    goals,
    scope,
    scopedToAgent,
    timeRange,
    sortOrder,
  ]);

  const itemCount = isCommandMode ? commands.length : results.length;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope, scopedToAgent, timeRange, sortOrder]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-agent-search-index="${activeIndex}"]`
    );
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, itemCount]);

  const executeResult = (res: AgentSearchResult) => {
    if (res.kind === 'topic' || res.kind === 'message') {
      onSelectTopic(res.targetId);
    } else {
      onSelectSection('tasks');
    }
    onClose();
  };

  const executeCommand = (cmd: QuickCommand) => {
    if (cmd.action === 'new-topic') {
      onStartNewTopic();
    } else {
      onSelectSection(cmd.action);
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (openDropdown) {
          setOpenDropdown(null);
        } else {
          onClose();
        }
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        setScope((prev) => cycleAgentSearchScope(prev));
        setOpenDropdown(null);
        return;
      }
      if (e.key === 'Backspace' && query === '' && scopedToAgent) {
        if (document.activeElement === inputRef.current) {
          setScopedToAgent(false);
        }
        return;
      }
      if (e.key === 'ArrowDown' && itemCount > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % itemCount);
        return;
      }
      if (e.key === 'ArrowUp' && itemCount > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + itemCount) % itemCount);
        return;
      }
      if (e.key === 'Enter' && itemCount > 0) {
        e.preventDefault();
        if (isCommandMode && commands[activeIndex]) {
          executeCommand(commands[activeIndex]);
        } else if (!isCommandMode && results[activeIndex]) {
          executeResult(results[activeIndex]);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const renderResultIcon = (kind: AgentSearchResult['kind']) => {
    const cls = 'h-4 w-4 shrink-0 text-[var(--ink-muted)]';
    switch (kind) {
      case 'topic':
        return <MessagesSquare className={cls} strokeWidth={1.75} />;
      case 'message':
        return <MessageSquare className={cls} strokeWidth={1.75} />;
      case 'task':
        return <ListTodo className={cls} strokeWidth={1.75} />;
      case 'goal':
        return <Target className={cls} strokeWidth={1.75} />;
    }
  };

  const renderCommandIcon = (icon: QuickCommand['icon']) => {
    const cls = 'h-4 w-4 shrink-0 text-[var(--ink-muted)]';
    switch (icon) {
      case 'new-topic':
        return <MessageSquarePlus className={cls} strokeWidth={1.75} />;
      case 'tasks':
        return <ListTodo className={cls} strokeWidth={1.75} />;
      case 'scheduled':
        return <CalendarClock className={cls} strokeWidth={1.75} />;
      case 'skills':
        return <Boxes className={cls} strokeWidth={1.75} />;
      case 'settings':
        return <Settings className={cls} strokeWidth={1.75} />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? `بحث في ${agent.name}` : `Search ${agent.name}`}
        >
          {/* Dim Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
          />

          {/* Search Panel Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="popover-surface relative z-10 flex w-full max-w-[660px] flex-col rounded-[16px]"
          >
            {/* 1. Input Header with Removable Agent Scope Chip + ESC */}
            <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5">
              <Search
                className="h-[16px] w-[16px] shrink-0 text-[var(--ink-muted)]"
                strokeWidth={1.85}
              />

              {scopedToAgent && (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-[3px] text-[12.5px] font-medium text-[var(--ink-primary)]">
                  <AxozLogo color={agent.color} size="xs" className="h-[15px] w-[15px]" />
                  <span className="max-w-[160px] truncate">{agent.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setScopedToAgent(false);
                      inputRef.current?.focus();
                    }}
                    aria-label={isAr ? `إزالة نطاق ${agent.name}` : `Remove ${agent.name} scope`}
                    className="inline-flex h-4 w-4 items-center justify-center rounded text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-3 w-3" strokeWidth={2} />
                  </button>
                </span>
              )}

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  scopedToAgent
                    ? isAr
                      ? `ابحث في ${agent.name}...`
                      : `Search in ${agent.name}...`
                    : isAr
                      ? 'ابحث في الرسائل والمواضيع والمستندات والمهام...'
                      : 'Search messages, topics, docs, tasks, and more...'
                }
                aria-label={
                  scopedToAgent
                    ? isAr
                      ? `ابحث في ${agent.name}`
                      : `Search in ${agent.name}`
                    : isAr
                      ? 'ابحث في مساحة العمل'
                      : 'Search workspace'
                }
                className="min-w-0 flex-1 bg-transparent text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />

              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? 'إغلاق البحث' : 'Close search'}
                className="shrink-0 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
              >
                ESC
              </button>
            </div>

            {/* 2. Filter Tabs + Time Range / This agent / Sort */}
            <div
              ref={dropdownRef}
              className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 py-1.5"
            >
              <div
                className="flex flex-wrap items-center gap-0.5"
                role="tablist"
                aria-label={isAr ? 'تصفية النتائج' : 'Filter results'}
              >
                {AGENT_SEARCH_SCOPES.map((tab) => {
                  const selected = scope === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setScope(tab);
                        setOpenDropdown(null);
                      }}
                      className={cn(
                        'rounded-[7px] px-2.5 py-[3px] text-[12.5px] transition-colors',
                        selected
                          ? 'border border-[var(--border-hairline)] bg-[var(--surface-card)] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                          : 'border border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      {isAr ? SCOPE_LABELS[tab].ar : SCOPE_LABELS[tab].en}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 text-[12px]">
                {/* Time range selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((d) => (d === 'time' ? null : 'time'))}
                    aria-expanded={openDropdown === 'time'}
                    className="inline-flex items-center gap-1 rounded-[7px] px-2 py-[3px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <Clock className="h-3.5 w-3.5 opacity-75" strokeWidth={1.8} />
                    <span>{isAr ? TIME_LABELS[timeRange].ar : TIME_LABELS[timeRange].en}</span>
                  </button>

                  {openDropdown === 'time' && (
                    <div className="popover-surface absolute top-8 end-0 z-30 w-[138px] rounded-[12px] p-1">
                      {(Object.keys(TIME_LABELS) as AgentSearchTimeRange[]).map((range) => (
                        <button
                          key={range}
                          type="button"
                          onClick={() => {
                            setTimeRange(range);
                            setOpenDropdown(null);
                          }}
                          className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <span>{isAr ? TIME_LABELS[range].ar : TIME_LABELS[range].en}</span>
                          {timeRange === range && <Check className="h-3 w-3 text-[#FF6700]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* This agent scope toggle chip */}
                <button
                  type="button"
                  onClick={() => {
                    setScopedToAgent((prev) => !prev);
                    setOpenDropdown(null);
                    inputRef.current?.focus();
                  }}
                  aria-pressed={scopedToAgent}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-[7px] px-2 py-[3px] transition-colors',
                    scopedToAgent
                      ? 'border border-[var(--border-hairline)] bg-[var(--surface-card)] font-semibold text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                      : 'border border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Bot className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>{isAr ? 'هذا الوكيل' : 'This agent'}</span>
                </button>

                {/* Sort selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((d) => (d === 'sort' ? null : 'sort'))}
                    aria-expanded={openDropdown === 'sort'}
                    className="inline-flex items-center gap-1 rounded-[7px] px-2 py-[3px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 opacity-75" strokeWidth={1.8} />
                    <span>{isAr ? SORT_LABELS[sortOrder].ar : SORT_LABELS[sortOrder].en}</span>
                  </button>

                  {openDropdown === 'sort' && (
                    <div className="popover-surface absolute top-8 end-0 z-30 w-[124px] rounded-[12px] p-1">
                      {(Object.keys(SORT_LABELS) as AgentSearchSortOrder[]).map((order) => (
                        <button
                          key={order}
                          type="button"
                          onClick={() => {
                            setSortOrder(order);
                            setOpenDropdown(null);
                          }}
                          className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <span>{isAr ? SORT_LABELS[order].ar : SORT_LABELS[order].en}</span>
                          {sortOrder === order && <Check className="h-3 w-3 text-[#FF6700]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Body: Empty prompt / Quick commands / Search results */}
            <div ref={listRef} className="max-h-[360px] min-h-[124px] overflow-y-auto px-2 py-2">
              {!trimmedQuery ? (
                <div className="flex h-[108px] items-center justify-center px-4 text-center text-[13px] text-[var(--ink-muted)]">
                  {isAr
                    ? 'ابحث في الرسائل والمواضيع والمستندات والمهام والمزيد. اكتب > للأوامر.'
                    : 'Search messages, topics, docs, tasks, and more. Type > for commands.'}
                </div>
              ) : isCommandMode ? (
                commands.length === 0 ? (
                  <div className="flex h-[108px] items-center justify-center px-4 text-center text-[13px] text-[var(--ink-muted)]">
                    {isAr ? 'لا توجد أوامر مطابقة' : 'No matching commands'}
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {commands.map((cmd, idx) => (
                      <button
                        key={cmd.id}
                        type="button"
                        data-agent-search-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeCommand(cmd)}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] transition-colors',
                          idx === activeIndex
                            ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                            : 'text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                        )}
                      >
                        {renderCommandIcon(cmd.icon)}
                        <span className="truncate">{isAr ? cmd.labelAr : cmd.labelEn}</span>
                      </button>
                    ))}
                  </div>
                )
              ) : results.length === 0 ? (
                <div className="flex h-[108px] items-center justify-center px-4 text-center text-[13px] text-[var(--ink-muted)]">
                  {isAr
                    ? `لا توجد نتائج مطابقة لـ «${trimmedQuery}»`
                    : `No matching results for "${trimmedQuery}"`}
                </div>
              ) : (
                <div className="space-y-0.5">
                  {results.map((res, idx) => (
                    <button
                      key={res.id}
                      type="button"
                      data-agent-search-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => executeResult(res)}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-[10px] px-3 py-2 text-start transition-colors',
                        idx === activeIndex
                          ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                          : 'text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <span className="mt-0.5">{renderResultIcon(res.kind)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                          {res.title}
                        </div>
                        {res.snippet && (
                          <div className="mt-0.5 truncate text-[12px] text-[var(--ink-muted)]">
                            {res.snippet}
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 text-[11px] text-[var(--ink-muted)]">
                        {isAr ? SCOPE_LABELS[res.kind].ar : SCOPE_LABELS[res.kind].en}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Keyboard Hint Footer */}
            <div className="flex items-center justify-center gap-4 rounded-b-[16px] border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 px-4 py-2 text-[11.5px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <CornerDownLeft className="h-3 w-3" />
                <span>{isAr ? 'فتح' : 'Open'}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <ArrowUpDown className="h-3 w-3" />
                <span>{isAr ? 'تحديد' : 'Select'}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="font-mono text-[11px]">Tab</span>
                <span>{isAr ? 'تصفية' : 'Filter'}</span>
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
