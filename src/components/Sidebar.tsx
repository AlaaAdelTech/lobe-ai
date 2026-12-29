import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  ListChecks,
  Library,
  Layers,
  Image as ImageIcon,
  MessagesSquare,
  BrainCircuit,
  LayoutGrid,
  MoreHorizontal,
  SlidersHorizontal,
  Search,
  ChevronDown,
  ChevronRight,
  Plus,
  Settings,
  HelpCircle,
  Trash2,
  X,
  Folder,
  LogIn,
  LogOut,
  Monitor,
  Sun,
  Moon,
  Download,
  BookOpen,
  Feather,
  History,
  MessageCircle,
  Code2,
  Hash,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  EyeOff,
  Check,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import type { SidebarNavId, SidebarSectionConfig, SidebarSectionId } from '../types/workspace';
import {
  getHiddenNavItems,
  getSectionLimit,
  getVisibleNavItems,
  hideSection,
  moveVisibleSection,
  SECTION_LIMIT_OPTIONS,
  setSectionLimit,
} from '../utils/sidebarConfig';
import { AxozLogo, PixelMosaicLogo } from './BrandMarks';
import { cn } from '../utils/cn';
import { useResizablePane } from '../features/library/hooks/useResizablePane';
import {
  CollapsedPaneRailButton,
  ResizablePaneHandle,
} from '../features/library/components/ResizablePaneHandle';

const NAV_META: Record<SidebarNavId, { ar: string; en: string; icon: typeof ListChecks }> = {
  tasks: { ar: 'المهام والأهداف', en: 'Tasks and goals', icon: ListChecks },
  library: { ar: 'المكتبة', en: 'Library', icon: Library },
  generation: { ar: 'التوليد', en: 'Generation', icon: ImageIcon },
  skills: { ar: 'المهارات', en: 'Skills', icon: Layers },
  memory: { ar: 'الذاكرة', en: 'Memory', icon: BrainCircuit },
  market: { ar: 'السوق', en: 'Marketplace', icon: LayoutGrid },
  inbox: { ar: 'خدمة العملاء', en: 'Inbox', icon: MessagesSquare },
};

/**
 * Primary workspace sidebar implementing the complete 02-shell suite:
 * 00-sidebar-overview, 01-more-menu, 02-customize-sidebar entry,
 * 03-search-command-palette trigger, 04-help-center popover,
 * 05-user-menu card with stats & theme toggle, and 06-sidebar-section-menu.
 */
export function Sidebar() {
  const {
    activeView,
    activeAgentId,
    activeConversationId,
    agents,
    folders,
    conversations,
    taskAgentTopics,
    pageAgentTopics,
    agentsCollapsed,
    sidebarLayout,
    isMobileSidebarOpen,
    mainSidebarWidth,
    mainSidebarCollapsed,
    settings,
    preferredLanguage,
    themeMode,
    authUser,
    setActiveView,
    openAgentPage,
    startNewChat,
    openConversation,
    deleteConversation,
    deleteAgent,
    addFolder,
    toggleAgentsCollapsed,
    updateSidebarSections,
    setModal,
    openHelpCenter,
    openAuth,
    signOut,
    setThemeMode,
    updateSettings,
    setMarketTab,
    showToast,
    setMainSidebarWidth,
    setMainSidebarCollapsed,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  const {
    isDragging: isMainSidebarDragging,
    startResize: startMainSidebarResize,
    resetWidth: resetMainSidebarWidth,
  } = useResizablePane({
    width: mainSidebarWidth,
    collapsed: mainSidebarCollapsed,
    onWidthChange: setMainSidebarWidth,
    onCollapsedChange: setMainSidebarCollapsed,
    side: 'inline-start',
    isRtl: true,
    minWidth: 196,
    maxWidth: 400,
    defaultWidth: 252,
    collapseThreshold: 120,
  });

  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [moreAnchor, setMoreAnchor] = useState<{ top: number; left: number; isMobile: boolean } | null>(null);
  const [accountAnchor, setAccountAnchor] = useState<{ top: number; left: number } | null>(null);
  const [sectionMenu, setSectionMenu] = useState<{
    id: SidebarSectionId;
    top: number;
    left: number;
    isMobile: boolean;
  } | null>(null);
  const [showLimitSubmenu, setShowLimitSubmenu] = useState(false);
  const [openSections, setOpenSections] = useState<Partial<Record<SidebarSectionId, boolean>>>({
    projects: true,
    agents: true,
    recents: true,
  });

  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const morePopoverRef = useRef<HTMLDivElement>(null);
  const accountBtnRef = useRef<HTMLButtonElement>(null);
  const accountPopoverRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);
  const sectionMenuRef = useRef<HTMLDivElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  const visibleNavItems = getVisibleNavItems(sidebarLayout);
  const hiddenNavItems = getHiddenNavItems(sidebarLayout);
  const visibleSections = sidebarLayout.sections.filter((s) => s.visible);
  const isActiveViewInMore = hiddenNavItems.some((item) => item.id === activeView);

  // Close More popover on outside click / Escape
  useEffect(() => {
    if (!moreOpen) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        morePopoverRef.current &&
        !morePopoverRef.current.contains(target) &&
        moreBtnRef.current &&
        !moreBtnRef.current.contains(target)
      ) {
        setMoreOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMoreOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen]);

  // Close Account popover on outside click / Escape
  useEffect(() => {
    if (!accountOpen) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        accountPopoverRef.current &&
        !accountPopoverRef.current.contains(target) &&
        accountBtnRef.current &&
        !accountBtnRef.current.contains(target)
      ) {
        setAccountOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setAccountOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountOpen]);

  // Close Help Center popover on outside click / Escape
  useEffect(() => {
    if (!helpOpen) return;
    function handleOutside(e: MouseEvent) {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setHelpOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setHelpOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [helpOpen]);

  // Close Section Options popover on outside click / Escape
  useEffect(() => {
    if (!sectionMenu) {
      setShowLimitSubmenu(false);
      return;
    }
    function handleOutside(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (
        sectionMenuRef.current &&
        !sectionMenuRef.current.contains(target) &&
        !target.closest('[data-section-menu-trigger="true"]')
      ) {
        setSectionMenu(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setSectionMenu(null);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sectionMenu]);

  useEffect(() => {
    if (creatingProject) {
      window.setTimeout(() => projectInputRef.current?.focus(), 40);
    }
  }, [creatingProject]);

  const toggleMoreMenu = () => {
    setSectionMenu(null);
    setAccountOpen(false);
    setHelpOpen(false);
    if (moreOpen) {
      setMoreOpen(false);
      return;
    }
    const rect = moreBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const isDesktop = window.innerWidth >= 1024;
      setMoreAnchor({
        top: isDesktop ? Math.min(rect.top - 4, window.innerHeight - 230) : rect.bottom + 6,
        left: isDesktop
          ? Math.max(12, rect.left - 232)
          : Math.max(12, Math.min(rect.left, window.innerWidth - 236)),
        isMobile: !isDesktop,
      });
    }
    setMoreOpen(true);
  };

  const toggleAccountMenu = () => {
    setMoreOpen(false);
    setHelpOpen(false);
    setSectionMenu(null);
    if (accountOpen) {
      setAccountOpen(false);
      return;
    }
    const rect = accountBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 264;
      const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
      setAccountAnchor({ top: rect.bottom + 6, left });
    }
    setAccountOpen(true);
  };

  const openSectionMenu = (e: React.MouseEvent<HTMLButtonElement>, id: SidebarSectionId) => {
    e.stopPropagation();
    setMoreOpen(false);
    setAccountOpen(false);
    setHelpOpen(false);
    if (sectionMenu?.id === id) {
      setSectionMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const isDesktop = window.innerWidth >= 1024;
    const menuWidth = 204;
    const left = isDesktop
      ? Math.max(12, rect.left - menuWidth - 8)
      : Math.max(12, Math.min(rect.left - menuWidth + rect.width, window.innerWidth - menuWidth - 12));
    const top = Math.max(12, Math.min(rect.bottom + 4, window.innerHeight - 250));
    setSectionMenu({ id, top, left, isMobile: !isDesktop });
    setShowLimitSubmenu(false);
  };

  const toggleSection = (id: SidebarSectionId) => {
    if (id === 'agents') {
      toggleAgentsCollapsed();
      return;
    }
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const cycleTheme = () => {
    const next = themeMode === 'system' ? 'light' : themeMode === 'light' ? 'dark' : 'system';
    setThemeMode(next);
    if (next === 'light' || next === 'dark') {
      updateSettings({ theme: next });
    }
    showToast(
      next === 'system'
        ? isAr
          ? 'تم تفعيل مظهر النظام'
          : 'Theme set to System'
        : next === 'dark'
          ? isAr
            ? 'تم تفعيل المظهر الداكن'
            : 'Theme set to Dark'
          : isAr
            ? 'تم تفعيل المظهر الفاتح'
            : 'Theme set to Light'
    );
  };

  const handleCreateProjectSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = newProjectName.trim();
    if (clean) {
      addFolder(clean);
    }
    setNewProjectName('');
    setCreatingProject(false);
  };

  const displayAccountName = authUser?.displayName || settings.displayName;
  const accountSubtitle = authUser?.email || (isAr ? 'مساحة عمل محلية' : 'Local workspace');
  const totalTopicsCount = conversations.length + taskAgentTopics.length + pageAgentTopics.length;
  const totalMessagesCount =
    conversations.reduce((acc, c) => acc + c.messages.length, 0) +
    taskAgentTopics.reduce((acc, t) => acc + t.messages.length, 0) +
    pageAgentTopics.reduce((acc, t) => acc + t.messages.length, 0);

  const JumpArrow = isAr ? ArrowLeft : ArrowRight;

  const renderSectionHeader = (params: {
    id: SidebarSectionId;
    label: string;
    expanded: boolean;
    onOpenView?: () => void;
    onAdd?: () => void;
    addAriaLabel?: string;
    openAriaLabel?: string;
  }) => {
    const { id, label, expanded, onOpenView, onAdd, addAriaLabel, openAriaLabel } = params;
    const isMenuOpen = sectionMenu?.id === id;

    return (
      <div
        className={cn(
          'group/header mb-1 flex h-8 items-center justify-between rounded-[8px] px-2 transition-colors',
          isMenuOpen ? 'bg-[var(--surface-hover)]' : 'hover:bg-[var(--surface-hover)]'
        )}
      >
        <button
          type="button"
          onClick={() => toggleSection(id)}
          aria-expanded={expanded}
          className="inline-flex min-w-0 flex-1 items-center gap-1.5 py-1 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
        >
          <span className="truncate">{label}</span>
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 shrink-0 transition-transform duration-150',
              !expanded && (isAr ? 'rotate-90' : '-rotate-90')
            )}
          />
        </button>

        <div
          className={cn(
            'flex shrink-0 items-center gap-0.5 transition-opacity duration-120',
            isMenuOpen
              ? 'opacity-100'
              : 'opacity-0 group-hover/header:opacity-100 focus-within:opacity-100'
          )}
        >
          {onOpenView && (
            <button
              type="button"
              onClick={onOpenView}
              aria-label={openAriaLabel || label}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]"
            >
              <JumpArrow className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
          <button
            type="button"
            data-section-menu-trigger="true"
            onClick={(e) => openSectionMenu(e, id)}
            aria-label={isAr ? `خيارات قسم ${label}` : `${label} section options`}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            className={cn(
              'inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]',
              isMenuOpen ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
            )}
          >
            <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.85} />
          </button>
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              aria-label={addAriaLabel || label}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderSection = (section: SidebarSectionConfig) => {
    const limit = getSectionLimit(section);
    const sliceItems = <T,>(arr: T[]) => (limit > 0 ? arr.slice(0, limit) : arr);

    if (section.id === 'projects') {
      const expanded = openSections.projects ?? true;
      const shownFolders = sliceItems(folders);
      return (
        <div key="projects" className="mt-3.5">
          {renderSectionHeader({
            id: 'projects',
            label: isAr ? 'المشاريع' : 'Projects',
            expanded,
            onOpenView: () => setActiveView('library'),
            openAriaLabel: isAr ? 'فتح المشاريع في المكتبة' : 'Open projects in Library',
            onAdd: () => {
              setOpenSections((prev) => ({ ...prev, projects: true }));
              setCreatingProject(true);
            },
            addAriaLabel: isAr ? 'إنشاء مشروع جديد' : 'Create new project',
          })}

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className="flex flex-col gap-0.5 overflow-hidden"
              >
                {creatingProject && (
                  <form onSubmit={handleCreateProjectSubmit} className="px-1 pb-1">
                    <input
                      ref={projectInputRef}
                      type="text"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      onBlur={() => {
                        if (!newProjectName.trim()) setCreatingProject(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setNewProjectName('');
                          setCreatingProject(false);
                        }
                      }}
                      placeholder={isAr ? 'اسم المشروع...' : 'Project name...'}
                      className="h-8 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                    />
                  </form>
                )}

                {shownFolders.length === 0 && !creatingProject ? (
                  <button
                    type="button"
                    onClick={() => setCreatingProject(true)}
                    className="flex h-9 w-full items-center gap-2 rounded-[10px] px-2.5 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {isAr ? 'أنشئ أول مشروع' : 'Create your first project'}
                    </span>
                  </button>
                ) : (
                  shownFolders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setActiveView('library')}
                      className="flex h-8 w-full items-center gap-2 rounded-[9px] px-2.5 text-start text-[12.5px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                      <span className="truncate">{folder.name}</span>
                    </button>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    if (section.id === 'agents') {
      const shownAgents = sliceItems(agents);
      return (
        <div key="agents" className="mt-3.5">
          {renderSectionHeader({
            id: 'agents',
            label: isAr ? 'الوكلاء' : 'Agents',
            expanded: !agentsCollapsed,
            onOpenView: () => {
              setMarketTab('agents');
              setActiveView('market');
            },
            openAriaLabel: isAr ? 'استكشاف الوكلاء في السوق' : 'Browse agents in Marketplace',
            onAdd: () => setModal('addAgent', true),
            addAriaLabel: isAr ? 'إضافة وكيل' : 'Add agent',
          })}

          <AnimatePresence initial={false}>
            {!agentsCollapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-0.5 overflow-hidden"
              >
                {shownAgents.map((agent) => {
                  const isActive =
                    (activeView === 'home' || activeView === 'agent') &&
                    activeAgentId === agent.id;
                  return (
                    <div
                      key={agent.id}
                      className={cn(
                        'group flex h-9 items-center justify-between rounded-[10px] px-2 transition-colors',
                        isActive
                          ? 'text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => openAgentPage(agent.id)}
                        className="flex flex-1 items-center gap-2.5 overflow-hidden rounded-md py-1 text-start text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
                      >
                        <AxozLogo color={agent.color} size="xs" />
                        <span className="truncate">{agent.name}</span>
                      </button>

                      {!agent.isDefault && (
                        <button
                          type="button"
                          onClick={() => deleteAgent(agent.id)}
                          aria-label={isAr ? `حذف الوكيل ${agent.name}` : `Delete agent ${agent.name}`}
                          className="ms-1 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] opacity-0 transition hover:bg-red-500/10 hover:text-red-600 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setModal('addAgent', true)}
                  className="mt-0.5 flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>{isAr ? 'إضافة وكيل' : 'Add agent'}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    if (section.id === 'recents') {
      if (conversations.length === 0) return null;
      const expanded = openSections.recents ?? true;
      const shownConversations = sliceItems(conversations);
      return (
        <div key="recents" className="mt-3.5">
          {renderSectionHeader({
            id: 'recents',
            label: isAr ? 'الأخيرة' : 'Recents',
            expanded,
            onOpenView: () => setModal('search', true),
            openAriaLabel: isAr ? 'البحث في المحادثات' : 'Search conversations',
            onAdd: startNewChat,
            addAriaLabel: isAr ? 'محادثة جديدة' : 'New conversation',
          })}

          {expanded && (
            <div className="flex flex-col gap-0.5">
              {shownConversations.map((conv) => {
                const isSelected = activeView === 'home' && activeConversationId === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={cn(
                      'group flex h-8 items-center justify-between rounded-[9px] px-2.5 transition-colors',
                      isSelected
                        ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => openConversation(conv.id)}
                      className="flex-1 truncate text-start text-[12.5px]"
                    >
                      {conv.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteConversation(conv.id)}
                      aria-label={isAr ? `حذف المحادثة ${conv.title}` : `Delete ${conv.title}`}
                      className="ms-1 inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] opacity-0 transition hover:text-red-600 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (section.id === 'favorites') {
      const expanded = openSections.favorites ?? false;
      return (
        <div key="favorites" className="mt-3.5">
          {renderSectionHeader({
            id: 'favorites',
            label: isAr ? 'المفضلة' : 'Favorites',
            expanded,
            onOpenView: () => setActiveView('library'),
          })}
          {expanded && (
            <p className="px-2.5 py-1 text-[12px] text-[var(--ink-muted)]">
              {isAr ? 'لا توجد عناصر مفضلة بعد.' : 'No favorites yet.'}
            </p>
          )}
        </div>
      );
    }

    if (section.id === 'channels') {
      const expanded = openSections.channels ?? false;
      return (
        <div key="channels" className="mt-3.5">
          {renderSectionHeader({
            id: 'channels',
            label: isAr ? 'القنوات' : 'Channels',
            expanded,
            onOpenView: () => setActiveView('inbox'),
          })}
          {expanded && (
            <p className="px-2.5 py-1 text-[12px] text-[var(--ink-muted)]">
              {isAr ? 'لا توجد قنوات مفعّلة حالياً.' : 'No active channels.'}
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  const activeSectionObj = sectionMenu
    ? sidebarLayout.sections.find((s) => s.id === sectionMenu.id)
    : undefined;
  const activeSectionLimit = getSectionLimit(activeSectionObj);
  const activeVisibleIdx = sectionMenu
    ? visibleSections.findIndex((s) => s.id === sectionMenu.id)
    : -1;
  const canMoveUp = activeVisibleIdx > 0;
  const canMoveDown = activeVisibleIdx >= 0 && activeVisibleIdx < visibleSections.length - 1;

  const sidebarContent = (
    <div
      className="flex h-full w-full flex-col justify-between bg-[var(--surface-sidebar)] text-[var(--ink-primary)] select-none"
      aria-label={isAr ? 'الشريط الجانبي' : 'Sidebar'}
    >
      {/* Top scrollable section */}
      <div className="flex flex-1 flex-col overflow-y-auto px-2.5 pt-3 pb-4">
        {/* (1) User account + (2) Search on one crisp header row */}
        <div className="mb-2.5 flex items-center justify-between gap-1 px-0.5">
          <div className="relative min-w-0 flex-1">
            <button
              ref={accountBtnRef}
              type="button"
              onClick={toggleAccountMenu}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-label={isAr ? 'حساب المستخدم' : 'User account'}
              className="flex h-9 max-w-full items-center gap-2 rounded-[10px] px-1.5 text-[13.5px] font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
            >
              {authUser?.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={displayAccountName}
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 shrink-0 rounded-[7px] border border-[var(--border-hairline)] object-cover"
                />
              ) : (
                <PixelMosaicLogo className="h-6 w-6 shrink-0" />
              )}
              <span className="truncate">{displayAccountName}</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-150',
                  accountOpen && 'rotate-180'
                )}
              />
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => setModal('search', true)}
              title={isAr ? 'بحث سريع (⌘K)' : 'Search (⌘K)'}
              aria-label={isAr ? 'البحث في مساحة العمل' : 'Search workspace'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
            >
              <Search className="h-[16px] w-[16px]" strokeWidth={1.85} />
            </button>

            <button
              type="button"
              onClick={() => setModal('mobileSidebar', false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] lg:hidden"
              aria-label={isAr ? 'إغلاق القائمة الجانبية' : 'Close sidebar'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* (3) Primary Navigation (Home fixed first + dynamic visible items) */}
        <nav className="flex flex-col gap-0.5" aria-label={isAr ? 'التنقل الرئيسي' : 'Primary navigation'}>
          <button
            type="button"
            onClick={() => setActiveView('home')}
            aria-current={activeView === 'home' ? 'page' : undefined}
            className={cn(
              'relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
              activeView === 'home'
                ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <Home
              className={cn(
                'h-[17px] w-[17px] shrink-0',
                activeView === 'home' ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'
              )}
              strokeWidth={activeView === 'home' ? 2.1 : 1.75}
            />
            <span className="truncate">{isAr ? 'الرئيسية' : 'Home'}</span>
          </button>

          {visibleNavItems.map((item) => {
            const meta = NAV_META[item.id];
            const Icon = meta.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                  isActive
                    ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Icon
                  className={cn(
                    'h-[17px] w-[17px] shrink-0',
                    isActive ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'
                  )}
                  strokeWidth={isActive ? 2.1 : 1.75}
                />
                <span className="truncate">{isAr ? meta.ar : meta.en}</span>
              </button>
            );
          })}

          {/* (4) More trigger */}
          <button
            ref={moreBtnRef}
            type="button"
            onClick={toggleMoreMenu}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            className={cn(
              'flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
              moreOpen || isActiveViewInMore
                ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <MoreHorizontal className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} />
            <span>{isAr ? 'المزيد' : 'More'}</span>
          </button>
        </nav>

        {/* Dynamic ordered collapsible sections (only visible ones render) */}
        {visibleSections.map((section) => renderSection(section))}
      </div>

      {/* Bottom utility icons matching reference: (5) Help center popover, (6) Settings */}
      <div className="flex items-center justify-start gap-1 border-t border-transparent px-3 py-2.5">
        <div className="relative" ref={helpRef}>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setAccountOpen(false);
              setSectionMenu(null);
              setHelpOpen((open) => !open);
            }}
            aria-expanded={helpOpen}
            aria-haspopup="menu"
            title={isAr ? 'مركز المساعدة' : 'Help center'}
            aria-label={isAr ? 'مركز المساعدة' : 'Help center'}
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
              helpOpen
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <HelpCircle className="h-[16px] w-[16px]" strokeWidth={1.75} />
          </button>

          {/* 04-help-center upward popover */}
          <AnimatePresence>
            {helpOpen && (
              <motion.div
                role="menu"
                dir={isAr ? 'rtl' : 'ltr'}
                aria-label={isAr ? 'قائمة مركز المساعدة' : 'Help center menu'}
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.14 }}
                className="popover-surface absolute bottom-10 right-0 left-auto z-50 w-[198px] rounded-[16px] p-1.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    openHelpCenter('docs');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <BookOpen className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{isAr ? 'التوثيق' : 'Documentation'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    openHelpCenter('contact');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Feather className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{isAr ? 'تواصل معنا' : 'Contact us'}</span>
                </button>

                <div className="my-1 border-t border-[var(--border-hairline)]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    openHelpCenter('changelog');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <History className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{isAr ? 'سجل التغييرات' : 'Changelog'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    openHelpCenter('download');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Download className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{isAr ? 'احصل على التطبيق' : 'Get app'}</span>
                </button>

                <div className="my-1 border-t border-[var(--border-hairline)]" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    openHelpCenter('community');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <MessageCircle className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>Discord</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setHelpOpen(false);
                    openHelpCenter('community');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Code2 className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>GitHub</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => setModal('settings', true)}
          title={isAr ? 'الإعدادات' : 'Settings'}
          aria-label={isAr ? 'الإعدادات' : 'Settings'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
        >
          <Settings className="h-[16px] w-[16px]" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent RTL right sidebar with smooth drag resize & snap-collapse */}
      {mainSidebarCollapsed ? (
        <div className="fixed right-3 top-3 z-30 hidden lg:block">
          <CollapsedPaneRailButton
            side="start"
            onClick={() => setMainSidebarCollapsed(false)}
            ariaLabel={isAr ? 'إظهار الشريط الجانبي' : 'Show sidebar'}
          />
        </div>
      ) : (
        <>
          <aside
            style={{ width: mainSidebarWidth }}
            className="hidden h-full shrink-0 border-l border-[var(--border-hairline)] lg:block"
          >
            {sidebarContent}
          </aside>
          <ResizablePaneHandle
            position="start"
            isDragging={isMainSidebarDragging}
            onPointerDown={startMainSidebarResize}
            onDoubleClick={resetMainSidebarWidth}
            ariaLabel={isAr ? 'اسحب لتغيير عرض الشريط الجانبي أو إخفائه' : 'Drag to resize or collapse sidebar'}
          />
        </>
      )}

      {/* Mobile slide-over RTL drawer */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setModal('mobileSidebar', false)}
              className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] lg:hidden"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 right-0 z-50 w-[268px] border-l border-[var(--border-hairline)] shadow-xl lg:hidden"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* 05-user-menu fixed popover (outside scroll container to prevent clipping) */}
      <AnimatePresence>
        {accountOpen && accountAnchor && (
          <motion.div
            ref={accountPopoverRef}
            role="menu"
            dir={isAr ? 'rtl' : 'ltr'}
            aria-label={isAr ? 'قائمة الحساب' : 'Account menu'}
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            style={{ top: accountAnchor.top, left: accountAnchor.left }}
            className="popover-surface fixed z-50 w-[264px] rounded-[18px] p-3 space-y-2.5"
          >
            {/* Profile header + Theme toggle icon */}
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {authUser?.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={displayAccountName}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 shrink-0 rounded-[9px] border border-[var(--border-hairline)] object-cover"
                  />
                ) : (
                  <PixelMosaicLogo className="h-9 w-9 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
                    {displayAccountName}
                  </div>
                  <div
                    dir={authUser?.email ? 'ltr' : undefined}
                    className="truncate text-start text-[11.5px] text-[var(--ink-muted)]"
                  >
                    {accountSubtitle}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={cycleTheme}
                title={
                  themeMode === 'system'
                    ? isAr
                      ? 'المظهر: النظام'
                      : 'Theme: System'
                    : themeMode === 'dark'
                      ? isAr
                        ? 'المظهر: داكن'
                        : 'Theme: Dark'
                      : isAr
                        ? 'المظهر: فاتح'
                        : 'Theme: Light'
                }
                aria-label={isAr ? 'تبديل المظهر' : 'Cycle theme'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                {themeMode === 'dark' ? (
                  <Moon className="h-4 w-4" strokeWidth={1.75} />
                ) : themeMode === 'light' ? (
                  <Sun className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Monitor className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            </div>

            {/* 3 Stat Tiles: Agents / Topics / Messages */}
            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-xl bg-[var(--surface-subtle)] px-2.5 py-2 text-start">
                <div className="text-[14px] font-semibold tabular-nums text-[var(--ink-primary)]">
                  {agents.length}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isAr ? 'الوكلاء' : 'Agents'}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] px-2.5 py-2 text-start">
                <div className="text-[14px] font-semibold tabular-nums text-[var(--ink-primary)]">
                  {totalTopicsCount}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isAr ? 'المواضيع' : 'Topics'}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] px-2.5 py-2 text-start">
                <div className="text-[14px] font-semibold tabular-nums text-[var(--ink-primary)]">
                  {totalMessagesCount}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  {isAr ? 'الرسائل' : 'Messages'}
                </div>
              </div>
            </div>

            {/* Actions: Settings / Get app / Sign out */}
            <div className="space-y-0.5 border-t border-[var(--border-hairline)] pt-1.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountOpen(false);
                  setModal('settings', true);
                }}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                <span>{isAr ? 'الإعدادات' : 'Settings'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountOpen(false);
                  openHelpCenter('download');
                }}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                <Download className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                <span>{isAr ? 'احصل على التطبيق' : 'Get app'}</span>
              </button>

              {authUser ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false);
                    signOut(locale);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <LogOut className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{isAr ? 'تسجيل الخروج' : 'Sign out'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false);
                    openAuth();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <LogIn className="h-4 w-4 text-[#FF6700]" strokeWidth={1.75} />
                  <span>{isAr ? 'تسجيل الدخول' : 'Sign in'}</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 01-more-menu flyout popover */}
      <AnimatePresence>
        {moreOpen && moreAnchor && (
          <motion.div
            ref={morePopoverRef}
            role="menu"
            dir={isAr ? 'rtl' : 'ltr'}
            aria-label={isAr ? 'خيارات إضافية' : 'More options'}
            initial={{ opacity: 0, scale: 0.96, x: moreAnchor.isMobile ? 0 : 8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.96, x: moreAnchor.isMobile ? 0 : 8 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            style={{ top: moreAnchor.top, left: moreAnchor.left }}
            className="popover-surface fixed z-50 w-[224px] rounded-[16px] p-1.5"
          >
            {hiddenNavItems.map((item) => {
              const meta = NAV_META[item.id];
              const Icon = meta.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setActiveView(item.id);
                    setMoreOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13.5px] font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{isAr ? meta.ar : meta.en}</span>
                </button>
              );
            })}

            {hiddenNavItems.length > 0 && (
              <div className="my-1 border-t border-[var(--border-hairline)]" />
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMoreOpen(false);
                setModal('mobileSidebar', false);
                setModal('customizeSidebar', true);
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              <SlidersHorizontal
                className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                strokeWidth={1.75}
              />
              <span>{isAr ? 'تخصيص الشريط الجانبي' : 'Customize sidebar'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 06-sidebar-section-menu popover */}
      <AnimatePresence>
        {sectionMenu && activeSectionObj && (
          <motion.div
            ref={sectionMenuRef}
            role="menu"
            dir={isAr ? 'rtl' : 'ltr'}
            aria-label={isAr ? 'خيارات القسم' : 'Section options'}
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.13 }}
            style={{ top: sectionMenu.top, left: sectionMenu.left }}
            className="popover-surface fixed z-50 w-[204px] rounded-[16px] p-1.5"
          >
            {/* Show count row + submenu */}
            <div className="relative">
              <button
                type="button"
                role="menuitem"
                onClick={() => setShowLimitSubmenu((open) => !open)}
                className="flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Hash className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{isAr ? 'إظهار' : 'Show'}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[12px] text-[var(--ink-muted)] tabular-nums">
                  <span>{activeSectionLimit === 0 ? (isAr ? 'الكل' : 'All') : activeSectionLimit}</span>
                  <ChevronRight className={cn('h-3.5 w-3.5', isAr && 'rotate-180')} />
                </span>
              </button>

              {showLimitSubmenu && (
                <div className="mt-0.5 space-y-0.5 rounded-[10px] bg-[var(--surface-subtle)] p-1">
                  {SECTION_LIMIT_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        updateSidebarSections(
                          setSectionLimit(sidebarLayout.sections, sectionMenu.id, opt)
                        );
                        setShowLimitSubmenu(false);
                        setSectionMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span>{opt === 0 ? (isAr ? 'الكل' : 'All') : opt}</span>
                      {activeSectionLimit === opt && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              role="menuitem"
              disabled={!canMoveUp}
              onClick={() => {
                updateSidebarSections(
                  moveVisibleSection(sidebarLayout.sections, sectionMenu.id, -1)
                );
                setSectionMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>{isAr ? 'تحريك لأعلى' : 'Move up'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={!canMoveDown}
              onClick={() => {
                updateSidebarSections(
                  moveVisibleSection(sidebarLayout.sections, sectionMenu.id, 1)
                );
                setSectionMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowDown className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>{isAr ? 'تحريك لأسفل' : 'Move down'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={Boolean(activeSectionObj.pinned)}
              onClick={() => {
                updateSidebarSections(hideSection(sidebarLayout.sections, sectionMenu.id));
                setSectionMenu(null);
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <EyeOff className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>{isAr ? 'إخفاء القسم' : 'Hide section'}</span>
            </button>

            <div className="my-1 border-t border-[var(--border-hairline)]" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setSectionMenu(null);
                setModal('customizeSidebar', true);
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>{isAr ? 'تخصيص الشريط الجانبي' : 'Customize sidebar'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
