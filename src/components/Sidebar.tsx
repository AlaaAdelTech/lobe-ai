import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  ListChecks,
  Library,
  Layers,
  MessagesSquare,
  BrainCircuit,
  LayoutGrid,
  MoreHorizontal,
  SlidersHorizontal,
  Search,
  ChevronDown,
  Plus,
  Settings,
  HelpCircle,
  Trash2,
  X,
  Folder,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import type { SidebarNavId, SidebarSectionId } from '../types/workspace';
import { getHiddenNavItems, getVisibleNavItems } from '../utils/sidebarConfig';
import { AxozLogo, PixelMosaicLogo } from './BrandMarks';
import { cn } from '../utils/cn';
import { useResizablePane } from '../features/library/hooks/useResizablePane';
import {
  CollapsedPaneRailButton,
  ResizablePaneHandle,
} from '../features/library/components/ResizablePaneHandle';

const NAV_META: Record<SidebarNavId, { label: string; icon: typeof ListChecks }> = {
  tasks: { label: 'المهام والأهداف', icon: ListChecks },
  library: { label: 'المكتبة', icon: Library },
  skills: { label: 'Skills', icon: Layers },
  inbox: { label: 'خدمة العملاء', icon: MessagesSquare },
  memory: { label: 'الذاكرة', icon: BrainCircuit },
  market: { label: 'السوق', icon: LayoutGrid },
};

/**
 * Primary RTL workspace sidebar whose navigation items and collapsible
 * sections dynamically reflect the persisted Customize sidebar layout.
 */
export function Sidebar() {
  const {
    activeView,
    activeAgentId,
    activeConversationId,
    agents,
    folders,
    conversations,
    agentsCollapsed,
    sidebarLayout,
    isMobileSidebarOpen,
    mainSidebarWidth,
    mainSidebarCollapsed,
    setActiveView,
    selectAgent,
    startNewChat,
    openConversation,
    deleteConversation,
    deleteAgent,
    toggleAgentsCollapsed,
    setModal,
    setMainSidebarWidth,
    setMainSidebarCollapsed,
  } = useWorkspaceStore();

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
    defaultWidth: 248,
    collapseThreshold: 120,
  });

  const [moreOpen, setMoreOpen] = useState(false);
  const [moreAnchor, setMoreAnchor] = useState<{ top: number; left: number; isMobile: boolean } | null>(null);
  const [openSections, setOpenSections] = useState<Partial<Record<SidebarSectionId, boolean>>>({
    agents: true,
    recents: true,
  });

  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const morePopoverRef = useRef<HTMLDivElement>(null);

  const visibleNavItems = getVisibleNavItems(sidebarLayout);
  const hiddenNavItems = getHiddenNavItems(sidebarLayout);
  const isActiveViewInMore = hiddenNavItems.some((item) => item.id === activeView);

  // Close the More flyout when clicking outside or pressing Escape.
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

  const toggleMoreMenu = () => {
    if (moreOpen) {
      setMoreOpen(false);
      return;
    }
    const rect = moreBtnRef.current?.getBoundingClientRect();
    if (rect) {
      const isDesktop = window.innerWidth >= 1024;
      setMoreAnchor({
        top: isDesktop ? Math.min(rect.top - 4, window.innerHeight - 210) : rect.bottom + 6,
        left: isDesktop ? Math.max(12, rect.left - 236) : Math.max(12, rect.left),
        isMobile: !isDesktop,
      });
    }
    setMoreOpen(true);
  };

  const toggleSection = (id: SidebarSectionId) => {
    if (id === 'agents') {
      toggleAgentsCollapsed();
      return;
    }
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderSection = (sectionId: SidebarSectionId) => {
    if (sectionId === 'agents') {
      return (
        <div key="agents" className="mt-5">
          <button
            type="button"
            onClick={() => toggleSection('agents')}
            aria-expanded={!agentsCollapsed}
            className="mb-1 flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-secondary)]"
          >
            <span>الوكيل</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-150',
                agentsCollapsed && 'rotate-90'
              )}
            />
          </button>

          <AnimatePresence initial={false}>
            {!agentsCollapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-0.5 overflow-hidden"
              >
                {agents.map((agent) => {
                  const isActive = activeView === 'home' && activeAgentId === agent.id;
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
                        onClick={() => selectAgent(agent.id)}
                        className="flex flex-1 items-center gap-2.5 overflow-hidden rounded-md py-1 text-right text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
                      >
                        <AxozLogo color={agent.color} size="xs" />
                        <span className="truncate">{agent.name}</span>
                      </button>

                      {!agent.isDefault && (
                        <button
                          type="button"
                          onClick={() => deleteAgent(agent.id)}
                          aria-label={`حذف الوكيل ${agent.name}`}
                          className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] opacity-0 transition hover:bg-red-500/10 hover:text-red-600 group-hover:opacity-100"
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
                  <span>إضافة وكيل</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    if (sectionId === 'recents') {
      if (conversations.length === 0) return null;
      const expanded = openSections.recents ?? true;
      return (
        <div key="recents" className="mt-5">
          <div className="mb-1 flex items-center justify-between px-2.5 text-[12px] font-medium text-[var(--ink-muted)]">
            <button
              type="button"
              onClick={() => toggleSection('recents')}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1.5 hover:text-[var(--ink-secondary)]"
            >
              <span>الأخيرة</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-150',
                  !expanded && 'rotate-90'
                )}
              />
            </button>
            <button
              type="button"
              onClick={startNewChat}
              className="rounded p-0.5 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              aria-label="محادثة جديدة"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          {expanded && (
            <div className="flex flex-col gap-0.5">
              {conversations.slice(0, 6).map((conv) => {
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
                      className="flex-1 truncate text-right text-[12.5px]"
                    >
                      {conv.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteConversation(conv.id)}
                      aria-label={`حذف المحادثة ${conv.title}`}
                      className="mr-1 inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] opacity-0 transition hover:text-red-600 group-hover:opacity-100"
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

    if (sectionId === 'projects') {
      const expanded = openSections.projects ?? false;
      return (
        <div key="projects" className="mt-4">
          <button
            type="button"
            onClick={() => toggleSection('projects')}
            aria-expanded={expanded}
            className="mb-1 flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-secondary)]"
          >
            <span>المشاريع</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-150',
                !expanded && 'rotate-90'
              )}
            />
          </button>
          {expanded && (
            <div className="flex flex-col gap-0.5">
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setActiveView('library')}
                  className="flex h-8 w-full items-center gap-2 rounded-[9px] px-2.5 text-right text-[12.5px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  <span className="truncate">{folder.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (sectionId === 'favorites') {
      const expanded = openSections.favorites ?? false;
      return (
        <div key="favorites" className="mt-4">
          <button
            type="button"
            onClick={() => toggleSection('favorites')}
            aria-expanded={expanded}
            className="mb-1 flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-secondary)]"
          >
            <span>المفضلة</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-150',
                !expanded && 'rotate-90'
              )}
            />
          </button>
          {expanded && (
            <p className="px-2.5 py-1 text-[12px] text-[var(--ink-muted)]">
              لا توجد عناصر مفضلة بعد.
            </p>
          )}
        </div>
      );
    }

    if (sectionId === 'channels') {
      const expanded = openSections.channels ?? false;
      return (
        <div key="channels" className="mt-4">
          <button
            type="button"
            onClick={() => toggleSection('channels')}
            aria-expanded={expanded}
            className="mb-1 flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-secondary)]"
          >
            <span>القنوات</span>
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-150',
                !expanded && 'rotate-90'
              )}
            />
          </button>
          {expanded && (
            <p className="px-2.5 py-1 text-[12px] text-[var(--ink-muted)]">
              لا توجد قنوات مفعّلة حالياً.
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  const sidebarContent = (
    <div
      className="flex h-full w-full flex-col justify-between bg-[var(--surface-sidebar)] text-[var(--ink-primary)] select-none"
      aria-label="الشريط الجانبي"
    >
      {/* Top scrollable section */}
      <div className="flex flex-1 flex-col overflow-y-auto px-3 pt-3.5 pb-4">
        {/* Top-right mosaic brand badge */}
        <div className="mb-3 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={startNewChat}
            className="inline-flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
            aria-label="العودة إلى الرئيسية وبدء محادثة جديدة"
          >
            <PixelMosaicLogo />
          </button>

          <button
            type="button"
            onClick={() => setModal('mobileSidebar', false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] lg:hidden"
            aria-label="إغلاق القائمة الجانبية"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Minimal Search Trigger */}
        <button
          type="button"
          onClick={() => setModal('search', true)}
          className="group mb-2 flex h-9 w-full items-center justify-between rounded-[10px] px-2.5 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          aria-label="البحث في مساحة العمل"
        >
          <span className="inline-flex items-center gap-2.5">
            <Search className="h-4 w-4 shrink-0" />
            <span className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              بحث سريع...
            </span>
          </span>
          <span className="font-mono text-[11px] opacity-0 transition-opacity group-hover:opacity-80">
            ⌘K
          </span>
        </button>

        {/* Primary Navigation (Home fixed first + dynamic visible items) */}
        <nav className="flex flex-col gap-0.5" aria-label="التنقل الرئيسي">
          <button
            type="button"
            onClick={() => setActiveView('home')}
            aria-current={activeView === 'home' ? 'page' : undefined}
            className={cn(
              'relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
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
            <span className="truncate">الرئيسية</span>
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
                  'relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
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
                <span className="truncate">{meta.label}</span>
              </button>
            );
          })}

          {/* More trigger (highlights when popover is open or current view lives inside More) */}
          <button
            ref={moreBtnRef}
            type="button"
            onClick={toggleMoreMenu}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            className={cn(
              'flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
              moreOpen || isActiveViewInMore
                ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <MoreHorizontal className="h-[17px] w-[17px] shrink-0" strokeWidth={1.75} />
            <span>More</span>
          </button>
        </nav>

        {/* Dynamic ordered collapsible sections (only visible ones render) */}
        {sidebarLayout.sections
          .filter((section) => section.visible)
          .map((section) => renderSection(section.id))}
      </div>

      {/* Bottom utility icons */}
      <div className="flex items-center justify-start gap-1.5 border-t border-transparent px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setModal('settings', true)}
          aria-label="الإعدادات"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
        >
          <Settings className="h-[16px] w-[16px]" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => setModal('help', true)}
          aria-label="المساعدة والاختصارات"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
        >
          <HelpCircle className="h-[16px] w-[16px]" strokeWidth={1.75} />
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
            ariaLabel="إظهار الشريط الجانبي"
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
            ariaLabel="اسحب لتغيير عرض الشريط الجانبي أو إخفائه"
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

      {/* Fixed-position More flyout popover so it never clips inside scroll container */}
      <AnimatePresence>
        {moreOpen && moreAnchor && (
          <motion.div
            ref={morePopoverRef}
            role="menu"
            aria-label="خيارات إضافية"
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
                    'flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-right text-[13.5px] font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span>{meta.label}</span>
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
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-right text-[13.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
            >
              <SlidersHorizontal
                className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                strokeWidth={1.75}
              />
              <span>تخصيص الشريط الجانبي</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
