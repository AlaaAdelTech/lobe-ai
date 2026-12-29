import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bot,
  Users,
  FilePlus2,
  ListChecks,
  Settings,
  Monitor,
  Sun,
  Moon,
  Palette,
  LayoutGrid,
  Image as ImageIcon,
  Library,
  FileText,
  BrainCircuit,
  Layers,
  Home,
  MessageSquare,
  MessagesSquare,
  File,
  Folder,
  Puzzle,
  Plug,
  ChevronDown,
  Clock,
  ArrowUpDown,
  CornerDownLeft,
  Check,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import {
  buildPaletteItems,
  cyclePrimaryFilterTab,
  MORE_PALETTE_TABS,
  PRIMARY_PALETTE_TABS,
  type PaletteFilterTab,
  type PaletteItem,
  type PaletteSortOrder,
  type PaletteTimeRange,
} from '../utils/commandPaletteLogic';
import { AxozLogo } from './BrandMarks';
import { cn } from '../utils/cn';
import type { NavView } from '../types/workspace';

const TAB_LABELS: Record<PaletteFilterTab, { ar: string; en: string }> = {
  all: { ar: 'الكل', en: 'All' },
  message: { ar: 'رسالة', en: 'Message' },
  topic: { ar: 'موضوع', en: 'Topic' },
  page: { ar: 'صفحة', en: 'Page' },
  file: { ar: 'ملف', en: 'File' },
  agent: { ar: 'وكيل', en: 'Agent' },
  task: { ar: 'مهمة', en: 'Task' },
  skill: { ar: 'مهارة', en: 'Skill' },
  project: { ar: 'مشروع', en: 'Project' },
  memory: { ar: 'ذاكرة', en: 'Memory' },
  mcp: { ar: 'MCP', en: 'MCP' },
};

const TIME_LABELS: Record<PaletteTimeRange, { ar: string; en: string }> = {
  all: { ar: 'كل الوقت', en: 'All time' },
  today: { ar: 'اليوم', en: 'Today' },
  '7d': { ar: 'آخر 7 أيام', en: 'Last 7 days' },
  '30d': { ar: 'آخر 30 يوماً', en: 'Last 30 days' },
};

const SORT_LABELS: Record<PaletteSortOrder, { ar: string; en: string }> = {
  newest: { ar: 'الأحدث', en: 'Newest' },
  oldest: { ar: 'الأقدم', en: 'Oldest' },
};

/**
 * Global Search & Command Palette (02-shell/03-search-command-palette).
 * Opened via sidebar magnifying glass or Cmd/Ctrl + K.
 */
export function CommandPaletteModal() {
  const {
    isSearchOpen,
    preferredLanguage,
    themeMode,
    agents,
    conversations,
    tasks,
    workTasks,
    library,
    libraryDocs,
    driveFiles,
    skills,
    folders,
    memories,
    setModal,
    setActiveView,
    selectAgent,
    openConversation,
    createLibraryDoc,
    useLibraryPrompt,
    setThemeMode,
    updateSettings,
    setMarketTab,
    openLibraryDrive,
    showToast,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<PaletteFilterTab>('all');
  const [timeRange, setTimeRange] = useState<PaletteTimeRange>('all');
  const [sortOrder, setSortOrder] = useState<PaletteSortOrder>('newest');
  const [activeIndex, setActiveIndex] = useState(0);
  const [openDropdown, setOpenDropdown] = useState<'more' | 'time' | 'sort' | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dropdownContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
    setQuery('');
    setActiveTab('all');
    setTimeRange('all');
    setSortOrder('newest');
    setActiveIndex(0);
    setOpenDropdown(null);
  }, [isSearchOpen]);

  useEffect(() => {
    if (!openDropdown) return;
    function onOutside(e: MouseEvent) {
      if (
        dropdownContainerRef.current &&
        !dropdownContainerRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [openDropdown]);

  const items = useMemo(
    () =>
      buildPaletteItems({
        query,
        filter: activeTab,
        timeRange,
        sortOrder,
        locale,
        data: {
          agents,
          conversations,
          tasks,
          workTasks,
          library,
          libraryDocs,
          driveFiles,
          skills,
          folders,
          memories,
        },
      }),
    [
      query,
      activeTab,
      timeRange,
      sortOrder,
      locale,
      agents,
      conversations,
      tasks,
      workTasks,
      library,
      libraryDocs,
      driveFiles,
      skills,
      folders,
      memories,
    ]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query, activeTab, timeRange, sortOrder]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-palette-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, items.length]);

  const cycleTheme = () => {
    const next = themeMode === 'system' ? 'light' : themeMode === 'light' ? 'dark' : 'system';
    setThemeMode(next);
    if (next === 'light' || next === 'dark') {
      updateSettings({ theme: next });
    }
    const label =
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
            : 'Theme set to Light';
    showToast(label);
  };

  const executeItem = (item: PaletteItem) => {
    setModal('search', false);

    if (item.id === 'act-create-agent') {
      setModal('addAgent', true);
      return;
    }
    if (item.id === 'act-create-group') {
      setMarketTab('agents');
      setActiveView('market');
      return;
    }
    if (item.id === 'act-create-page') {
      createLibraryDoc({ locale });
      setActiveView('library');
      return;
    }
    if (item.id === 'act-create-task') {
      setActiveView('tasks');
      return;
    }
    if (item.id === 'act-settings' || item.kind === 'setting') {
      setModal('settings', true);
      return;
    }
    if (item.id === 'act-theme') {
      cycleTheme();
      return;
    }
    if (item.kind === 'navigate' && item.payload) {
      setActiveView(item.payload as NavView);
      return;
    }
    if (item.kind === 'search-more') {
      setMarketTab(item.payload === 'integrations' ? 'integrations' : 'agents');
      setActiveView('market');
      return;
    }
    if (item.kind === 'agent' && item.payload) {
      selectAgent(item.payload);
      return;
    }
    if ((item.kind === 'topic' || item.kind === 'message') && item.payload) {
      openConversation(item.payload);
      return;
    }
    if (item.kind === 'page') {
      if (item.id.startsWith('lib-') && item.payload) {
        useLibraryPrompt(item.payload);
      } else {
        setActiveView('library');
      }
      return;
    }
    if (item.kind === 'file') {
      openLibraryDrive('drive-all');
      return;
    }
    if (item.kind === 'task') {
      setActiveView('tasks');
      return;
    }
    if (item.kind === 'skill') {
      setActiveView('skills');
      return;
    }
    if (item.kind === 'project') {
      setActiveView('library');
      return;
    }
    if (item.kind === 'memory') {
      setActiveView('memory');
    }
  };

  useEffect(() => {
    if (!isSearchOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (openDropdown) {
          setOpenDropdown(null);
        } else {
          setModal('search', false);
        }
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        setActiveTab((prev) => cyclePrimaryFilterTab(prev));
        setOpenDropdown(null);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          items.length === 0 ? 0 : (prev - 1 + items.length) % items.length
        );
        return;
      }
      if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        executeItem(items[activeIndex]);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const renderIcon = (item: PaletteItem) => {
    if (item.kind === 'agent' && item.agentColor) {
      return <AxozLogo color={item.agentColor} size="xs" />;
    }
    const cls = 'h-4 w-4 shrink-0 text-[var(--ink-secondary)]';
    switch (item.iconKey) {
      case 'bot':
        return <Bot className={cls} strokeWidth={1.75} />;
      case 'users':
        return <Users className={cls} strokeWidth={1.75} />;
      case 'file-plus':
        return <FilePlus2 className={cls} strokeWidth={1.75} />;
      case 'list-checks':
        return <ListChecks className={cls} strokeWidth={1.75} />;
      case 'settings':
        return <Settings className={cls} strokeWidth={1.75} />;
      case 'theme':
        return themeMode === 'dark' ? (
          <Moon className={cls} strokeWidth={1.75} />
        ) : themeMode === 'light' ? (
          <Sun className={cls} strokeWidth={1.75} />
        ) : (
          <Monitor className={cls} strokeWidth={1.75} />
        );
      case 'palette':
        return <Palette className={cls} strokeWidth={1.75} />;
      case 'market':
        return <LayoutGrid className={cls} strokeWidth={1.75} />;
      case 'generation':
        return <ImageIcon className={cls} strokeWidth={1.75} />;
      case 'library':
        return <Library className={cls} strokeWidth={1.75} />;
      case 'pages':
        return <FileText className={cls} strokeWidth={1.75} />;
      case 'memory':
        return <BrainCircuit className={cls} strokeWidth={1.75} />;
      case 'skills':
        return <Layers className={cls} strokeWidth={1.75} />;
      case 'home':
        return <Home className={cls} strokeWidth={1.75} />;
      case 'message':
        return <MessageSquare className={cls} strokeWidth={1.75} />;
      case 'topic':
        return <MessagesSquare className={cls} strokeWidth={1.75} />;
      case 'file':
        return <File className={cls} strokeWidth={1.75} />;
      case 'folder':
        return <Folder className={cls} strokeWidth={1.75} />;
      case 'mcp':
        return <Puzzle className={cls} strokeWidth={1.75} />;
      case 'connector':
        return <Plug className={cls} strokeWidth={1.75} />;
    }
  };

  const isMoreTabActive = MORE_PALETTE_TABS.includes(activeTab);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'لوحة البحث والأوامر' : 'Search and command palette'}
        >
          {/* Dim overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setModal('search', false)}
            className="absolute inset-0 bg-black/30 backdrop-blur-[1.5px]"
          />

          {/* Command Palette Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="popover-surface relative z-10 flex w-full max-w-[660px] flex-col overflow-hidden rounded-[20px]"
          >
            {/* 1. Search Input Header */}
            <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] px-4 py-3">
              <Search className="h-[17px] w-[17px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.85} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAr ? 'أدخل أمراً أو ابحث...' : 'Enter a command or search...'}
                aria-label={isAr ? 'أدخل أمراً أو ابحث' : 'Enter a command or search'}
                className="min-w-0 flex-1 bg-transparent text-[14.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setModal('search', false)}
                className="shrink-0 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--ink-muted)] transition hover:text-[var(--ink-primary)]"
              >
                ESC
              </button>
            </div>

            {/* 2. Filter Tabs + Time Range + Sort */}
            <div
              ref={dropdownContainerRef}
              className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3.5 py-2"
            >
              <div className="flex flex-wrap items-center gap-0.5" role="tablist" aria-label={isAr ? 'تصفية النتائج' : 'Filter results'}>
                {PRIMARY_PALETTE_TABS.map((tab) => {
                  const selected = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setActiveTab(tab);
                        setOpenDropdown(null);
                      }}
                      className={cn(
                        'rounded-[8px] px-2.5 py-1 text-[12.5px] transition-colors',
                        selected
                          ? 'border border-[var(--border-hairline)] bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                          : 'border border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      {isAr ? TAB_LABELS[tab].ar : TAB_LABELS[tab].en}
                    </button>
                  );
                })}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((d) => (d === 'more' ? null : 'more'))}
                    aria-expanded={openDropdown === 'more'}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[12.5px] transition-colors',
                      isMoreTabActive
                        ? 'border border-[var(--border-hairline)] bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                        : 'border border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <span>
                      {isMoreTabActive
                        ? isAr
                          ? TAB_LABELS[activeTab].ar
                          : TAB_LABELS[activeTab].en
                        : isAr
                          ? 'المزيد'
                          : 'More'}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </button>

                  {openDropdown === 'more' && (
                    <div className="popover-surface absolute top-8 start-0 z-30 w-[148px] rounded-xl p-1">
                      {MORE_PALETTE_TABS.map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab);
                            setOpenDropdown(null);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <span>{isAr ? TAB_LABELS[tab].ar : TAB_LABELS[tab].en}</span>
                          {activeTab === tab && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 text-[12px] text-[var(--ink-secondary)]">
                {/* Time range selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((d) => (d === 'time' ? null : 'time'))}
                    className="inline-flex items-center gap-1 rounded-[8px] px-2 py-1 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <Clock className="h-3.5 w-3.5 opacity-75" />
                    <span>{isAr ? TIME_LABELS[timeRange].ar : TIME_LABELS[timeRange].en}</span>
                  </button>
                  {openDropdown === 'time' && (
                    <div className="popover-surface absolute top-8 end-0 z-30 w-[136px] rounded-xl p-1">
                      {(Object.keys(TIME_LABELS) as PaletteTimeRange[]).map((range) => (
                        <button
                          key={range}
                          type="button"
                          onClick={() => {
                            setTimeRange(range);
                            setOpenDropdown(null);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <span>{isAr ? TIME_LABELS[range].ar : TIME_LABELS[range].en}</span>
                          {timeRange === range && <Check className="h-3 w-3 text-[#FF6700]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sort selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((d) => (d === 'sort' ? null : 'sort'))}
                    className="inline-flex items-center gap-1 rounded-[8px] px-2 py-1 hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 opacity-75" />
                    <span>{isAr ? SORT_LABELS[sortOrder].ar : SORT_LABELS[sortOrder].en}</span>
                  </button>
                  {openDropdown === 'sort' && (
                    <div className="popover-surface absolute top-8 end-0 z-30 w-[124px] rounded-xl p-1">
                      {(Object.keys(SORT_LABELS) as PaletteSortOrder[]).map((order) => (
                        <button
                          key={order}
                          type="button"
                          onClick={() => {
                            setSortOrder(order);
                            setOpenDropdown(null);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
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

            {/* 3. Scrollable Results List */}
            <div ref={listRef} className="max-h-[420px] overflow-y-auto px-2 py-2">
              {items.length === 0 ? (
                <div className="py-12 text-center text-[13.5px] text-[var(--ink-muted)]">
                  {query.trim()
                    ? isAr
                      ? `لا توجد نتائج مطابقة لـ «${query}»`
                      : `No matching results for "${query}"`
                    : isAr
                      ? 'لا توجد عناصر في هذا التصنيف بعد.'
                      : 'No items in this category yet.'}
                </div>
              ) : (
                items.map((item, idx) => {
                  const prev = items[idx - 1];
                  const showNavigateHeader =
                    !query.trim() &&
                    activeTab === 'all' &&
                    item.group === 'navigate' &&
                    prev?.group !== 'navigate';
                  const isActive = idx === activeIndex;

                  return (
                    <div key={item.id}>
                      {showNavigateHeader && (
                        <div className="px-3 pt-2.5 pb-1 text-[11.5px] font-medium text-[var(--ink-muted)]">
                          {isAr ? 'التنقل' : 'Navigate'}
                        </div>
                      )}
                      <button
                        type="button"
                        data-palette-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={cn(
                          'flex h-[40px] w-full items-center gap-3 rounded-[10px] px-3 text-start text-[13.5px] transition-colors',
                          isActive
                            ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                            : 'text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                        )}
                      >
                        {renderIcon(item)}
                        <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate font-medium">
                          {item.breadcrumb && (
                            <>
                              <span className="font-normal text-[var(--ink-muted)]">
                                {item.breadcrumb}
                              </span>
                              <span className="text-[var(--ink-muted)]">&gt;</span>
                            </>
                          )}
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.subtitle && item.kind !== 'search-more' && (
                          <span className="shrink-0 text-[11.5px] text-[var(--ink-muted)]">
                            {item.subtitle}
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* 4. Keyboard Hint Footer */}
            <div className="flex items-center justify-center gap-5 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2 text-[11.5px] text-[var(--ink-muted)]">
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
