import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Boxes,
  CalendarClock,
  Check,
  Copy,
  FileText,
  LayoutGrid,
  Library,
  ListTodo,
  Menu,
  MoreHorizontal,
  PanelLeft,
  PanelRight,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import { AxozLogo } from './BrandMarks';
import { MarkdownMessage } from './MarkdownMessage';
import { cn } from '../utils/cn';
import {
  buildAgentGreeting,
  filterAgentTopics,
  searchAgentRecords,
} from '../features/agents/agentsLogic';
import { AgentSidebar } from '../features/agents/components/AgentSidebar';
import { AgentWorkspacePanel } from '../features/agents/components/AgentWorkspacePanel';
import { AgentComposer } from '../features/agents/components/AgentComposer';
import { AgentSettingsView } from '../features/agents/components/AgentSettingsView';
import type {
  AgentEnvironmentId,
  AgentExecutionMode,
  AgentSearchScope,
  AgentWorkspaceSection,
} from '../features/agents/types';

const SEARCH_SCOPES: Array<{ id: AgentSearchScope; ar: string; en: string }> = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'topic', ar: 'المواضيع', en: 'Topic' },
  { id: 'message', ar: 'الرسائل', en: 'Message' },
  { id: 'task', ar: 'المهام', en: 'Task' },
  { id: 'goal', ar: 'الأهداف', en: 'Goal' },
];

export function AgentView() {
  const {
    agents,
    activeAgentId,
    conversations,
    activeConversationId,
    selectedModelId,
    reasoningEffort,
    composerDraft,
    composerAttachments,
    isGenerating,
    settings,
    preferredLanguage,
    tasks,
    workTasks,
    goals,
    scheduledTasks,
    skills,
    knowledgeBases,
    libraryDocs,
    setActiveView,
    openAgentPage,
    startAgentNewTopic,
    openAgentTopic,
    renameConversation,
    deleteConversation,
    setSelectedModelId,
    setReasoningEffort,
    setComposerDraft,
    addAttachment,
    removeAttachment,
    sendMessage,
    regenerateLastReply,
    toggleSkill,
    setModal,
    openHelpCenter,
    showToast,
    updateAgent,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  const activeAgent = agents.find((a) => a.id === activeAgentId) ?? agents[0];
  const agentTopics = useMemo(
    () => filterAgentTopics(conversations, activeAgent.id),
    [conversations, activeAgent.id]
  );
  const activeTopic =
    agentTopics.find((c) => c.id === activeConversationId) ?? null;

  const [section, setSection] = useState<AgentWorkspaceSection>('chat');
  const [workspaceOpen, setWorkspaceOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<AgentSearchScope>('all');
  const [kbDrawerOpen, setKbDrawerOpen] = useState(false);
  const [topicMenuOpen, setTopicMenuOpen] = useState(false);
  const [renamingTopic, setRenamingTopic] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [environment, setEnvironment] = useState<AgentEnvironmentId>('auto');
  const [executionMode, setExecutionMode] = useState<AgentExecutionMode>('manual');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const topicMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSection((prev) => (prev === 'settings' ? 'settings' : 'chat'));
    setRenamingTopic(false);
    setTopicMenuOpen(false);
    setEnvironment(activeAgent.environment ?? 'auto');
  }, [activeAgent.id, activeAgent.environment]);

  useEffect(() => {
    if (section === 'chat' && activeTopic) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [section, activeTopic?.messages.length, isGenerating]);

  useEffect(() => {
    if (!topicMenuOpen) return;
    function onOutside(e: MouseEvent) {
      if (topicMenuRef.current && !topicMenuRef.current.contains(e.target as Node)) {
        setTopicMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [topicMenuOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const t = window.setTimeout(() => searchInputRef.current?.focus(), 20);
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSearchOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [searchOpen]);

  const greeting = buildAgentGreeting(activeAgent, isAr ? 'ar' : 'en');
  const enabledSkillsCount = skills.filter((s) => s.enabled).length;

  const searchResults = useMemo(
    () =>
      searchAgentRecords({
        agentId: activeAgent.id,
        conversations,
        tasks,
        workTasks,
        goals,
        query: searchQuery,
        scope: searchScope,
      }),
    [activeAgent.id, conversations, tasks, workTasks, goals, searchQuery, searchScope]
  );

  const agentTasks = useMemo(
    () => [
      ...tasks.filter((t) => t.agentId === activeAgent.id && t.kind === 'task'),
      ...workTasks
        .filter((wt) => wt.agentId === activeAgent.id)
        .map((wt) => ({
          id: wt.id,
          title: wt.title,
          description: wt.instruction,
          status: wt.status,
        })),
    ],
    [tasks, workTasks, activeAgent.id]
  );

  const agentGoals = useMemo(
    () =>
      goals.filter(
        (g) => g.mainAgentId === activeAgent.id || g.executorAgentId === activeAgent.id
      ),
    [goals, activeAgent.id]
  );

  const agentScheduled = useMemo(
    () => scheduledTasks.filter((s) => s.agentId === activeAgent.id),
    [scheduledTasks, activeAgent.id]
  );

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const commitTopicRename = () => {
    if (!activeTopic) return;
    const trimmed = renameDraft.trim();
    if (trimmed) {
      renameConversation(activeTopic.id, trimmed);
    }
    setRenamingTopic(false);
  };

  const PanelToggleIcon = isAr ? PanelLeft : PanelRight;
  const headerTitle =
    section === 'chat'
      ? activeTopic?.title ?? (isAr ? 'موضوع جديد' : 'New topic')
      : section === 'tasks'
        ? isAr ? 'المهام والأهداف' : 'Tasks and goals'
        : section === 'scheduled'
          ? isAr ? 'المجدولة' : 'Scheduled'
          : section === 'skills'
            ? isAr ? 'المهارات' : 'Skills'
            : isAr ? 'إعدادات الوكيل' : 'Agent settings';

  const sidebarNode = (
    <AgentSidebar
      agent={activeAgent}
      agents={agents}
      topics={agentTopics}
      activeTopicId={activeTopic?.id ?? null}
      activeSection={section}
      isAr={isAr}
      onBack={() => setActiveView('home')}
      onSwitchAgent={(agentId) => {
        openAgentPage(agentId);
        setMobileSidebarOpen(false);
      }}
      onAddAgent={() => setModal('addAgent', true)}
      onStartNewTopic={() => {
        startAgentNewTopic();
        setSection('chat');
        setMobileSidebarOpen(false);
      }}
      onSelectTopic={(topicId) => {
        openAgentTopic(topicId);
        setSection('chat');
        setMobileSidebarOpen(false);
      }}
      onDeleteTopic={(topicId) => deleteConversation(topicId)}
      onOpenSearch={() => {
        setSearchOpen(true);
        setMobileSidebarOpen(false);
      }}
      onSelectSection={(nextSection) => {
        setSection(nextSection);
        setMobileSidebarOpen(false);
      }}
      onOpenHelp={() => openHelpCenter('docs')}
      onOpenWorkspaceSettings={() => setModal('settings', true)}
      onCloseMobile={mobileSidebarOpen ? () => setMobileSidebarOpen(false) : undefined}
    />
  );

  if (section === 'settings') {
    return (
      <AgentSettingsView
        agent={activeAgent}
        agents={agents}
        conversations={conversations}
        tasks={tasks}
        workTasks={workTasks}
        knowledgeBases={knowledgeBases}
        libraryDocs={libraryDocs}
        isAr={isAr}
        onBackToChat={() => setSection('chat')}
        onSwitchAgent={(agentId) => {
          openAgentPage(agentId);
          setSection('settings');
        }}
        onUpdateAgent={updateAgent}
        onOpenLibrary={() => setActiveView('library')}
        onOpenHelp={() => openHelpCenter('docs')}
        onOpenWorkspaceSettings={() => setModal('settings', true)}
        onNotify={showToast}
      />
    );
  }

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative flex h-full w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
    >
      {/* Desktop Dedicated Agent Sidebar */}
      <div className="hidden h-full lg:block">{sidebarNode}</div>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: isAr ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? '100%' : '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full shadow-xl"
            >
              {sidebarNode}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Agent Workspace Shell */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
        {/* Top Bar */}
        <header className="flex h-[52px] shrink-0 items-center justify-between gap-3 px-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label={isAr ? 'فتح شريط الوكيل' : 'Open agent sidebar'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            {renamingTopic && activeTopic ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitTopicRename();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  autoFocus
                  type="text"
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={commitTopicRename}
                  aria-label={isAr ? 'تسمية الموضوع' : 'Rename topic'}
                  className="h-7 rounded-md border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 text-[13.5px] font-semibold text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[#FF6700]/30"
                />
              </form>
            ) : (
              <h1 className="truncate font-display text-[14px] font-semibold text-[var(--ink-primary)]">
                {headerTitle}
              </h1>
            )}

            {section === 'chat' && (
              <div className="relative" ref={topicMenuRef}>
                <button
                  type="button"
                  onClick={() => setTopicMenuOpen((open) => !open)}
                  aria-label={isAr ? 'خيارات الموضوع' : 'Topic options'}
                  aria-expanded={topicMenuOpen}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>

                <AnimatePresence>
                  {topicMenuOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 4, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.12 }}
                      className="popover-surface absolute top-8 start-0 z-40 w-[184px] rounded-[12px] p-1"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          startAgentNewTopic();
                          setTopicMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <Plus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                        <span>{isAr ? 'موضوع جديد' : 'New topic'}</span>
                      </button>

                      {activeTopic && (
                        <>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setRenameDraft(activeTopic.title);
                              setRenamingTopic(true);
                              setTopicMenuOpen(false);
                            }}
                            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                            <span>{isAr ? 'إعادة تسمية' : 'Rename topic'}</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              deleteConversation(activeTopic.id);
                              setTopicMenuOpen(false);
                            }}
                            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] text-red-600 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{isAr ? 'حذف الموضوع' : 'Delete topic'}</span>
                          </button>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSection(section === 'skills' ? 'chat' : 'skills')}
              aria-label={isAr ? 'أدوات ومهارات مساحة العمل' : 'Workspace skills'}
              title={isAr ? 'المهارات' : 'Skills'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <LayoutGrid className="h-[16px] w-[16px]" strokeWidth={1.75} />
            </button>

            {section === 'chat' && (
              <button
                type="button"
                onClick={() => setWorkspaceOpen((open) => !open)}
                aria-label={isAr ? 'تبديل لوحة مساحة العمل' : 'Toggle workspace panel'}
                aria-pressed={workspaceOpen}
                title={isAr ? 'لوحة مساحة العمل' : 'Workspace panel'}
                className={cn(
                  'hidden h-8 w-8 items-center justify-center rounded-lg transition-colors xl:inline-flex',
                  workspaceOpen
                    ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <PanelToggleIcon className="h-[16px] w-[16px]" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </header>

        {/* Body */}
        {section === 'chat' ? (
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* Primary Chat Column */}
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden px-4 pb-4 sm:px-8">
              {/* Messages or Bottom-Aligned Hero Lockup */}
              <div className="flex-1 overflow-y-auto">
                {!activeTopic || activeTopic.messages.length === 0 ? (
                  <div className="mx-auto flex h-full w-full max-w-[760px] flex-col justify-end pb-7">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-3"
                    >
                      <AxozLogo color={activeAgent.color} size="md" animated className="h-12 w-12" />
                      <h2 className="font-display text-[22px] font-bold tracking-[-0.015em] text-[var(--ink-primary)] sm:text-[24px]">
                        {activeAgent.name}
                      </h2>
                      <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                        {greeting.prefix}
                        <strong className="font-semibold text-[var(--ink-primary)]">
                          {greeting.name}
                        </strong>
                        {greeting.suffix}
                      </p>
                    </motion.div>
                  </div>
                ) : (
                  <div className="mx-auto w-full max-w-[760px] space-y-6 py-4">
                    <AnimatePresence initial={false}>
                      {activeTopic.messages.map((msg, idx) => {
                        const isUser = msg.role === 'user';
                        const isLastAssistant =
                          !isUser && idx === activeTopic.messages.length - 1;
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className={isUser ? 'flex justify-start' : 'flex items-start gap-3'}
                          >
                            {!isUser && (
                              <AxozLogo color={activeAgent.color} size="sm" className="mt-0.5" />
                            )}

                            <div
                              className={
                                isUser
                                  ? 'max-w-[85%] rounded-2xl bg-[var(--surface-active)] px-4 py-3 text-[14px] leading-relaxed text-[var(--ink-primary)]'
                                  : 'min-w-0 flex-1'
                              }
                            >
                              {isUser ? (
                                <p dir="auto" className="whitespace-pre-wrap">
                                  {msg.content}
                                </p>
                              ) : (
                                <div>
                                  <div className="mb-1 flex items-center gap-2 text-[12px] text-[var(--ink-muted)]">
                                    <span className="font-semibold text-[var(--ink-primary)]">
                                      {activeAgent.name}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span dir="ltr" className="font-mono text-[11px]">
                                      {msg.modelId}
                                    </span>
                                  </div>
                                  <MarkdownMessage content={msg.content} />
                                  <div className="mt-2 flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(msg.id, msg.content)}
                                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                                    >
                                      {copiedId === msg.id ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                      ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                      )}
                                      <span>
                                        {copiedId === msg.id
                                          ? isAr ? 'تم النسخ' : 'Copied'
                                          : isAr ? 'نسخ' : 'Copy'}
                                      </span>
                                    </button>
                                    {isLastAssistant && !isGenerating && (
                                      <button
                                        type="button"
                                        onClick={regenerateLastReply}
                                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                                      >
                                        <RefreshCw className="h-3 w-3" />
                                        <span>{isAr ? 'إعادة التوليد' : 'Regenerate'}</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>

                    {isGenerating && (
                      <div className="flex items-center gap-3 text-[13px] text-[var(--ink-muted)]">
                        <AxozLogo color={activeAgent.color} size="sm" animated />
                        <span>{isAr ? 'جارٍ إعداد الإجابة...' : 'Preparing response...'}</span>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Pinned Composer */}
              <div className="mx-auto w-full max-w-[760px] shrink-0 pt-2">
                <AgentComposer
                  isAr={isAr}
                  agents={agents}
                  draft={composerDraft}
                  attachments={composerAttachments}
                  selectedModelId={selectedModelId}
                  reasoningEffort={reasoningEffort}
                  environment={environment}
                  executionMode={executionMode}
                  isGenerating={isGenerating}
                  enterToSend={settings.enterToSend}
                  onDraftChange={setComposerDraft}
                  onAddAttachment={addAttachment}
                  onRemoveAttachment={removeAttachment}
                  onSelectModel={setSelectedModelId}
                  onChangeEffort={setReasoningEffort}
                  onChangeEnvironment={setEnvironment}
                  onChangeMode={setExecutionMode}
                  onOpenSettings={() => setSection('settings')}
                  onSend={sendMessage}
                />
              </div>
            </div>

            {/* End-Side Floating Workspace Card */}
            {workspaceOpen && (
              <AgentWorkspacePanel
                isAr={isAr}
                activeTopic={activeTopic}
                activeSkillsCount={enabledSkillsCount}
                knowledgeBaseCount={knowledgeBases.length}
                onOpenSkills={() => setSection('skills')}
                onOpenKnowledgeBase={() => setKbDrawerOpen(true)}
                className="hidden xl:block"
              />
            )}
          </div>
        ) : section === 'tasks' ? (
          <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10">
            <div className="mx-auto max-w-[760px] space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[18px] font-semibold">
                    {isAr ? `مهام وأهداف ${activeAgent.name}` : `${activeAgent.name} tasks & goals`}
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'المهام والأهداف المسندة إلى هذا الوكيل.'
                      : 'Tasks and goals currently assigned to this agent.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('tasks')}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <ListTodo className="h-3.5 w-3.5" />
                  <span>{isAr ? 'فتح مركز المهام' : 'Open tasks hub'}</span>
                </button>
              </div>

              {agentTasks.length === 0 && agentGoals.length === 0 ? (
                <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-6 py-12 text-center">
                  <ListTodo className="mx-auto mb-2.5 h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                  <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'لا توجد مهام أو أهداف لهذا الوكيل بعد' : 'No tasks or goals assigned yet'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {agentTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
                    >
                      <div className="font-medium text-[13.5px] text-[var(--ink-primary)]">
                        {task.title}
                      </div>
                      {task.description && (
                        <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
                          {task.description}
                        </p>
                      )}
                    </div>
                  ))}
                  {agentGoals.map((goal) => (
                    <div
                      key={goal.id}
                      className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
                    >
                      <div className="font-medium text-[13.5px] text-[var(--ink-primary)]">
                        {goal.title}
                      </div>
                      <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
                        {goal.context}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : section === 'scheduled' ? (
          <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10">
            <div className="mx-auto max-w-[760px] space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[18px] font-semibold">
                    {isAr ? `المهام المجدولة — ${activeAgent.name}` : `Scheduled — ${activeAgent.name}`}
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'المهام الدورية والآلية التي يشغّلها هذا الوكيل.'
                      : 'Recurring and automated tasks run by this agent.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('tasks')}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إدارة الجدولة' : 'Manage schedule'}</span>
                </button>
              </div>

              {agentScheduled.length === 0 ? (
                <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-6 py-12 text-center">
                  <CalendarClock className="mx-auto mb-2.5 h-7 w-7 text-[var(--ink-muted)]" strokeWidth={1.5} />
                  <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {isAr ? 'لا توجد مهام مجدولة لهذا الوكيل' : 'No scheduled tasks for this agent'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {agentScheduled.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
                    >
                      <div className="font-medium text-[13.5px] text-[var(--ink-primary)]">
                        {item.title}
                      </div>
                      <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
                        {item.instruction}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : section === 'skills' ? (
          <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10">
            <div className="mx-auto max-w-[760px] space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[18px] font-semibold">
                    {isAr ? `مهارات ${activeAgent.name}` : `${activeAgent.name} skills`}
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                    {isAr
                      ? 'تحكم في المهارات المتاحة للوكيل أثناء العمل.'
                      : 'Enable or disable skills available to this agent.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('skills')}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Boxes className="h-3.5 w-3.5" />
                  <span>{isAr ? 'كل المهارات' : 'All skills'}</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="flex items-center justify-between gap-4 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[13.5px] text-[var(--ink-primary)]">
                        {skill.name}
                      </div>
                      <p className="mt-0.5 truncate text-[12.5px] text-[var(--ink-muted)]">
                        {skill.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        toggleSkill(skill.id);
                        showToast(
                          isAr
                            ? skill.enabled
                              ? `تم إيقاف ${skill.name}`
                              : `تم تفعيل ${skill.name}`
                            : skill.enabled
                              ? `Disabled ${skill.name}`
                              : `Enabled ${skill.name}`
                        );
                      }}
                      aria-pressed={skill.enabled}
                      className={cn(
                        'inline-flex h-7 shrink-0 items-center rounded-lg px-2.5 text-[12px] font-medium transition-colors',
                        skill.enabled
                          ? 'bg-[#FF6700]/12 text-[#FF6700]'
                          : 'bg-[var(--surface-active)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      {skill.enabled
                        ? isAr ? 'مفعّلة' : 'Enabled'
                        : isAr ? 'معطّلة' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Agent-Scoped Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 px-4 pt-[12vh] backdrop-blur-[1px]">
            <motion.div
              role="dialog"
              aria-label={isAr ? `بحث في ${activeAgent.name}` : `Search ${activeAgent.name}`}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="popover-surface w-full max-w-[540px] overflow-hidden rounded-[18px]"
            >
              <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] px-4 py-3">
                <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? `ابحث داخل مواضيع ومهام ${activeAgent.name}...`
                      : `Search ${activeAgent.name} topics, messages, and tasks...`
                  }
                  className="w-full bg-transparent text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label={isAr ? 'إغلاق البحث' : 'Close search'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] px-3 py-2">
                {SEARCH_SCOPES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSearchScope(item.id)}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors',
                      searchScope === item.id
                        ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    {isAr ? item.ar : item.en}
                  </button>
                ))}
              </div>

              <div className="max-h-[320px] overflow-y-auto p-2">
                {searchResults.length === 0 ? (
                  <div className="px-4 py-10 text-center text-[13px] text-[var(--ink-muted)]">
                    {isAr ? 'لا توجد نتائج مطابقة' : 'No matching results'}
                  </div>
                ) : (
                  searchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        if (res.kind === 'topic' || res.kind === 'message') {
                          openAgentTopic(res.targetId);
                          setSection('chat');
                        } else {
                          setSection('tasks');
                        }
                        setSearchOpen(false);
                      }}
                      className="flex w-full items-start gap-3 rounded-[10px] px-3 py-2.5 text-start transition-colors hover:bg-[var(--surface-hover)]"
                    >
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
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
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Workspace Knowledge Base Slide-Over Drawer */}
      <AnimatePresence>
        {kbDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[1px]">
            <div className="flex-1" onClick={() => setKbDrawerOpen(false)} />
            <motion.aside
              role="dialog"
              aria-label={isAr ? 'قاعدة معرفة الوكيل' : 'Agent knowledge base'}
              initial={{ x: isAr ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? '-100%' : '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-full w-full max-w-[340px] flex-col border-s border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl"
            >
              <div className="flex h-[52px] items-center justify-between border-b border-[var(--border-hairline)] px-4">
                <div className="flex items-center gap-2 font-display text-[14px] font-semibold">
                  <Library className="h-4 w-4 text-[var(--ink-muted)]" />
                  <span>{isAr ? 'قاعدة المعرفة' : 'Knowledge base'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setKbDrawerOpen(false);
                      setActiveView('library');
                    }}
                    aria-label={isAr ? 'إضافة مستند في المكتبة' : 'Add document in Library'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setKbDrawerOpen(false)}
                    aria-label={isAr ? 'إغلاق اللوحة' : 'Close panel'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {knowledgeBases.length === 0 ? (
                  <div className="py-16 text-center">
                    <Library className="mx-auto mb-3 h-8 w-8 text-[var(--ink-muted)]" strokeWidth={1.4} />
                    <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                      {isAr ? 'لا توجد مستندات بعد' : 'No documents yet'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setKbDrawerOpen(false);
                        setActiveView('library');
                      }}
                      className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3 text-[12.5px] font-medium text-white hover:bg-[#e85d00]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isAr ? 'إضافة من المكتبة' : 'Add from Library'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {knowledgeBases.map((kb) => (
                      <button
                        key={kb.id}
                        type="button"
                        onClick={() => {
                          setKbDrawerOpen(false);
                          setActiveView('library');
                        }}
                        className="flex w-full items-start gap-2.5 rounded-[12px] border border-[var(--border-hairline)] p-3 text-start transition-colors hover:bg-[var(--surface-hover)]"
                      >
                        <Library className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                            {kb.name}
                          </div>
                          {kb.description && (
                            <p className="mt-0.5 truncate text-[12px] text-[var(--ink-muted)]">
                              {kb.description}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
