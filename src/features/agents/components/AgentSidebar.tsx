import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Boxes,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  HelpCircle,
  ListTodo,
  MessageSquarePlus,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { Agent, Conversation } from '../../../types/workspace';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import { filterAgentsForSwitcher } from '../agentsLogic';
import type { AgentWorkspaceSection } from '../types';

interface AgentSidebarProps {
  agent: Agent;
  agents: Agent[];
  topics: Conversation[];
  activeTopicId: string | null;
  activeSection: AgentWorkspaceSection;
  isAr: boolean;
  onBack: () => void;
  onSwitchAgent: (agentId: string) => void;
  onAddAgent: () => void;
  onStartNewTopic: () => void;
  onSelectTopic: (topicId: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onOpenSearch: () => void;
  onSelectSection: (section: AgentWorkspaceSection) => void;
  onOpenHelp: () => void;
  onOpenWorkspaceSettings: () => void;
  onCloseMobile?: () => void;
}

export function AgentSidebar({
  agent,
  agents,
  topics,
  activeTopicId,
  activeSection,
  isAr,
  onBack,
  onSwitchAgent,
  onAddAgent,
  onStartNewTopic,
  onSelectTopic,
  onDeleteTopic,
  onOpenSearch,
  onSelectSection,
  onOpenHelp,
  onOpenWorkspaceSettings,
  onCloseMobile,
}: AgentSidebarProps) {
  const [topicsOpen, setTopicsOpen] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');
  const switcherRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredAgents = filterAgentsForSwitcher(agents, switcherQuery);

  useEffect(() => {
    if (!switcherOpen) {
      setSwitcherQuery('');
      return;
    }
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 20);
    function handleOutside(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSwitcherOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [switcherOpen]);

  const BackIcon = isAr ? ChevronRight : ChevronLeft;

  const navItemClass = (isActive: boolean) =>
    cn(
      'flex h-[34px] w-full items-center gap-2.5 rounded-[9px] px-2.5 text-start text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
      isActive
        ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
        : 'font-normal text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
    );

  return (
    <aside
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? `شريط الوكيل ${agent.name}` : `${agent.name} sidebar`}
      className="flex h-full w-[252px] shrink-0 flex-col border-e border-[var(--border-hairline)] bg-[var(--surface-sidebar)] select-none"
    >
      {/* Top Header: Back + Agent Switcher */}
      <div className="relative flex h-[52px] items-center justify-between gap-1 px-2.5" ref={switcherRef}>
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <button
            type="button"
            onClick={onBack}
            aria-label={isAr ? 'العودة للرئيسية' : 'Back to home'}
            title={isAr ? 'العودة للرئيسية' : 'Back to home'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          >
            <BackIcon className="h-4 w-4" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => setSwitcherOpen((open) => !open)}
            aria-expanded={switcherOpen}
            aria-haspopup="dialog"
            aria-label={isAr ? 'تبديل الوكيل' : 'Switch agent'}
            className={cn(
              'flex min-w-0 flex-1 items-center gap-2 rounded-[9px] px-1.5 py-1 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
              switcherOpen ? 'bg-[var(--surface-active)]' : 'hover:bg-[var(--surface-hover)]'
            )}
          >
            <AxozLogo color={agent.color} size="xs" />
            <span className="truncate font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {agent.name}
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.8} />
          </button>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={isAr ? 'إغلاق القائمة' : 'Close sidebar'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Searchable Agent Switcher Popover */}
        <AnimatePresence>
          {switcherOpen && (
            <motion.div
              role="dialog"
              aria-label={isAr ? 'اختيار وكيل' : 'Select agent'}
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.13 }}
              className="popover-surface absolute top-[48px] start-2.5 z-50 w-[232px] overflow-hidden rounded-[14px]"
            >
              <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-2.5 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={switcherQuery}
                  onChange={(e) => setSwitcherQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث عن وكيل...' : 'Search agent...'}
                  aria-label={isAr ? 'بحث في الوكلاء' : 'Search agents'}
                  className="w-full bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
              </div>

              <div className="max-h-[220px] overflow-y-auto p-1.5 space-y-0.5">
                {filteredAgents.length === 0 ? (
                  <p className="px-2 py-4 text-center text-[12px] text-[var(--ink-muted)]">
                    {isAr ? 'لا يوجد وكلاء مطابقون' : 'No matching agents'}
                  </p>
                ) : (
                  filteredAgents.map((item) => {
                    const isCurrent = item.id === agent.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSwitchAgent(item.id);
                          setSwitcherOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-start text-[12.5px] transition-colors',
                          isCurrent
                            ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        <AxozLogo color={item.color} size="xs" />
                        <span className="truncate">{item.name}</span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="border-t border-[var(--border-hairline)] p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    onAddAgent();
                  }}
                  className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-start text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إضافة وكيل' : 'Add agent'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Primary Agent Navigation */}
      <div className="flex-1 overflow-y-auto px-2 py-1">
        <nav className="space-y-0.5" aria-label={isAr ? 'تنقل الوكيل' : 'Agent navigation'}>
          <button
            type="button"
            onClick={onStartNewTopic}
            className={navItemClass(activeSection === 'chat' && !activeTopicId)}
          >
            <MessageSquarePlus className="h-[16px] w-[16px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <span className="truncate">{isAr ? 'بدء موضوع جديد' : 'Start new topic'}</span>
          </button>

          <button type="button" onClick={onOpenSearch} className={navItemClass(false)}>
            <Search className="h-[16px] w-[16px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <span className="truncate">{isAr ? 'بحث' : 'Search'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('tasks')}
            className={navItemClass(activeSection === 'tasks')}
          >
            <ListTodo className="h-[16px] w-[16px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <span className="truncate">{isAr ? 'المهام والأهداف' : 'Tasks and goals'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('scheduled')}
            className={navItemClass(activeSection === 'scheduled')}
          >
            <CalendarClock className="h-[16px] w-[16px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <span className="truncate">{isAr ? 'المجدولة' : 'Scheduled'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('skills')}
            className={navItemClass(activeSection === 'skills')}
          >
            <Boxes className="h-[16px] w-[16px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <span className="truncate">{isAr ? 'المهارات' : 'Skills'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('settings')}
            className={navItemClass(activeSection === 'settings')}
          >
            <Settings className="h-[16px] w-[16px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <span className="truncate">{isAr ? 'الإعدادات' : 'Settings'}</span>
          </button>
        </nav>

        {/* Topics Section */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setTopicsOpen((open) => !open)}
            aria-expanded={topicsOpen}
            className="flex w-full items-center gap-1 rounded-md px-2 py-1 text-start text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
          >
            <span>{isAr ? 'المواضيع' : 'Topics'}</span>
            <ChevronDown
              className={cn(
                'h-3 w-3 transition-transform duration-150',
                !topicsOpen && (isAr ? 'rotate-90' : '-rotate-90')
              )}
            />
          </button>

          <AnimatePresence initial={false}>
            {topicsOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className="mt-1 space-y-0.5 overflow-hidden"
              >
                {topics.map((topic) => {
                  const isActive = activeSection === 'chat' && activeTopicId === topic.id;
                  return (
                    <div
                      key={topic.id}
                      className={cn(
                        'group flex h-[32px] items-center justify-between rounded-[8px] px-2 transition-colors',
                        isActive
                          ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-start text-[12.5px] focus-visible:outline-none"
                      >
                        <span className="truncate font-medium">{topic.title}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTopic(topic.id)}
                        aria-label={isAr ? `حذف الموضوع ${topic.title}` : `Delete topic ${topic.title}`}
                        className="ms-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--ink-muted)] opacity-0 transition hover:bg-red-500/10 hover:text-red-600 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={onStartNewTopic}
                  className="flex h-[32px] w-full items-center gap-2 rounded-[8px] px-2 text-start text-[12.5px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>{isAr ? 'بدء موضوع جديد' : 'Start new topic'}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer Icons matching the reference bottom bar */}
      <div className="flex items-center gap-1 border-t border-[var(--border-hairline)]/60 px-2.5 py-2">
        <button
          type="button"
          onClick={onOpenHelp}
          aria-label={isAr ? 'مركز المساعدة' : 'Help center'}
          title={isAr ? 'مركز المساعدة' : 'Help center'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <HelpCircle className="h-[15px] w-[15px]" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onOpenWorkspaceSettings}
          aria-label={isAr ? 'إعدادات مساحة العمل' : 'Workspace settings'}
          title={isAr ? 'إعدادات مساحة العمل' : 'Workspace settings'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Settings className="h-[15px] w-[15px]" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );
}
