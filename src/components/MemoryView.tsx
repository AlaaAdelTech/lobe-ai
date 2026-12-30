/**
 * @file src/components/MemoryView.tsx
 * @description Full-bleed two-pane Zinok Memory workspace covering Home, Identities,
 * Preferences, Contexts, Activities, global Search palette trigger, and Memory Analysis dialog.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Brain,
  CalendarClock,
  CalendarPlus,
  ChevronRight,
  Folder,
  HeartPulse,
  HelpCircle,
  Home,
  LayoutGrid,
  List,
  Menu,
  Network,
  Search,
  Settings,
  Target,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import '../features/memory/i18n';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import {
  CONTEXT_CATEGORIES,
  filterMemoriesForTab,
  resolveMemoryLayer,
} from '../features/memory/memoryLogic';
import type {
  MemoryAnalysisRange,
  MemoryContextType,
  MemoryLayer,
  MemoryTab,
  MemoryViewMode,
} from '../features/memory/types';
import { MemoryEmptyState } from '../features/memory/components/MemoryEmptyState';
import { MemoryListView } from '../features/memory/components/MemoryListView';
import { RequestMemoryAnalysisModal } from '../features/memory/components/RequestMemoryAnalysisModal';
import { cn } from '../utils/cn';

const CONTEXT_ICON_MAP: Record<MemoryContextType, typeof Folder> = {
  projects: Folder,
  goals: Target,
  relationships: Users,
  events: CalendarClock,
  other: Network,
};

export function MemoryView() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  const {
    memories,
    setActiveView,
    setModal,
    deleteMemory,
    clearMemoriesByLayer,
    requestMemoryAnalysis,
    showToast,
  } = useWorkspaceStore();

  const [activeTab, setActiveTab] = useState<MemoryTab>('home');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<MemoryViewMode>('timeline');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [confirmClearLayer, setConfirmClearLayer] = useState<MemoryLayer | null>(null);

  const navItems: Array<{
    id: MemoryTab;
    label: string;
    icon: typeof Brain;
  }> = [
    { id: 'home', label: t('memoryModule.nav.home'), icon: Brain },
    { id: 'identities', label: t('memoryModule.nav.identities'), icon: UserRound },
    { id: 'preferences', label: t('memoryModule.nav.preferences'), icon: HeartPulse },
    { id: 'contexts', label: t('memoryModule.nav.contexts'), icon: Network },
    { id: 'activities', label: t('memoryModule.nav.activities'), icon: CalendarClock },
  ];

  const layerCount =
    activeTab === 'home'
      ? memories.length
      : memories.filter((m) => resolveMemoryLayer(m) === activeTab).length;
  const filteredItems = filterMemoriesForTab(memories, activeTab, query);

  function handleSelectTab(tab: MemoryTab) {
    setActiveTab(tab);
    setQuery('');
    setMobileNavOpen(false);
  }

  function handleToggleLanguage() {
    void i18n.changeLanguage(isRtl ? 'en' : 'ar');
  }

  function handleSubmitAnalysis(range: MemoryAnalysisRange) {
    const result = requestMemoryAnalysis(range);
    if (result.matchedConversationsCount === 0) {
      showToast(t('memoryModule.toasts.analyzedEmpty'));
    } else if (result.newMemories.length > 0) {
      showToast(
        t('memoryModule.toasts.analyzedAdded', {
          conversations: result.matchedConversationsCount,
          count: result.newMemories.length,
        })
      );
    } else {
      showToast(
        t('memoryModule.toasts.analyzedNoNew', {
          conversations: result.matchedConversationsCount,
        })
      );
    }
  }

  function handleDeleteMemory(id: string) {
    deleteMemory(id);
    showToast(t('memoryModule.toasts.deletedItem'));
  }

  function handleConfirmClear() {
    if (!confirmClearLayer) return;
    const sectionName = t(`memoryModule.nav.${confirmClearLayer}`);
    clearMemoriesByLayer(confirmClearLayer);
    setConfirmClearLayer(null);
    showToast(t('memoryModule.toasts.clearedLayer', { section: sectionName }));
  }

  function renderSidebarContent() {
    return (
      <div className="flex h-full flex-col justify-between px-3 py-3.5">
        <div>
          {/* Breadcrumb home -> Memory + language toggle */}
          <div className="mb-3 flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              aria-label={t('memoryModule.backHome')}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-[13px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Home className="h-4 w-4 shrink-0" strokeWidth={1.7} />
              <ChevronRight
                className={cn('h-3.5 w-3.5 shrink-0 opacity-60', isRtl && 'rotate-180')}
              />
              <span className="truncate text-[var(--ink-primary)]">
                {t('memoryModule.breadcrumb')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleLanguage}
              className="inline-flex h-6 shrink-0 items-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            >
              {t('memoryModule.switchLang')}
            </button>
          </div>

          {/* Search trigger opening global Command Palette */}
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setModal('search', true);
            }}
            className="mb-2.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="truncate">{t('memoryModule.search')}</span>
          </button>

          {/* Memory tabs */}
          <nav className="space-y-0.5" aria-label={t('memoryModule.breadcrumb')}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition',
                    isActive
                      ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Help / Settings footer */}
        <div className="flex items-center gap-1 pt-3">
          <button
            type="button"
            onClick={() => setModal('help', true)}
            aria-label={t('memoryModule.help')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setModal('settings', true)}
            aria-label={t('memoryModule.settings')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    );
  }

  // Preferences & Activities always show the top-end toolbar and centered keyword search bar
  const showUtilityToolbar =
    activeTab === 'preferences' ||
    activeTab === 'activities' ||
    (activeTab !== 'home' && layerCount > 0);
  const showToolbarAnalysisButton = activeTab !== 'activities';

  function renderUtilityToolbar(layer: MemoryLayer) {
    return (
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (layerCount > 0) setConfirmClearLayer(layer);
          }}
          disabled={layerCount === 0}
          aria-label={t('memoryModule.clearLayer')}
          title={t('memoryModule.clearLayer')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-500/80 transition hover:bg-red-500/10 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
        </button>

        {showToolbarAnalysisButton && (
          <button
            type="button"
            onClick={() => setAnalysisOpen(true)}
            aria-label={t('memoryModule.requestAnalysis')}
            title={t('memoryModule.requestAnalysis')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <CalendarPlus className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}

        <div className="flex items-center gap-0.5 rounded-lg p-0.5">
          {(
            [
              { id: 'timeline' as const, icon: CalendarClock, label: t('memoryModule.viewModes.timeline') },
              { id: 'grid' as const, icon: LayoutGrid, label: t('memoryModule.viewModes.grid') },
              { id: 'table' as const, icon: List, label: t('memoryModule.viewModes.table') },
            ] as const
          ).map((mode) => {
            const ModeIcon = mode.icon;
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                aria-label={mode.label}
                aria-pressed={active}
                title={mode.label}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg transition',
                  active
                    ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <ModeIcon className="h-4 w-4" strokeWidth={1.75} />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderMainBody() {
    // 1. Populated records view for any tab
    if (layerCount > 0) {
      return (
        <div className="mx-auto w-full max-w-[880px] pt-4 pb-10">
          {!showUtilityToolbar && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-0 flex-1 max-w-[460px]">
                <Search
                  className={cn(
                    'pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]',
                    isRtl ? 'right-3' : 'left-3'
                  )}
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('memoryModule.searchPlaceholder')}
                  aria-label={t('memoryModule.searchPlaceholder')}
                  className={cn(
                    'h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none',
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  )}
                />
              </div>
              <button
                type="button"
                onClick={() => setAnalysisOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90 whitespace-nowrap"
              >
                <CalendarPlus className="h-4 w-4" strokeWidth={1.8} />
                <span>{t('memoryModule.requestAnalysis')}</span>
              </button>
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="py-16 text-center text-[13.5px] text-[var(--ink-muted)]">
              {t('memoryModule.noSearchResults')}
            </div>
          ) : (
            <MemoryListView
              items={filteredItems}
              viewMode={viewMode}
              showLayerLabel={activeTab === 'home'}
              onDelete={handleDeleteMemory}
            />
          )}
        </div>
      );
    }

    // 2. Empty state for Contexts (5 category cards + Request memory analysis button)
    if (activeTab === 'contexts') {
      return (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
          <div className="flex w-full max-w-[760px] flex-col items-center text-center">
            <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
              {t('memoryModule.empty.contextsTitle')}
            </h2>
            <p className="mt-2 max-w-[460px] text-[13.5px] leading-[1.6] text-[var(--ink-secondary)]">
              {t('memoryModule.empty.contextsDesc')}
            </p>

            <div className="mt-7 grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CONTEXT_CATEGORIES.map((cat) => {
                const CatIcon = CONTEXT_ICON_MAP[cat.id];
                return (
                  <div
                    key={cat.id}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-start"
                  >
                    <div
                      className={cn(
                        'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        cat.iconBgClass,
                        cat.iconColorClass
                      )}
                    >
                      <CatIcon className="h-4 w-4" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                        {t(`memoryModule.contextCategories.${cat.id}.title`)}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[var(--ink-secondary)]">
                        {t(`memoryModule.contextCategories.${cat.id}.example`)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAnalysisOpen(true)}
              className="mt-8 inline-flex h-9 w-full max-w-[300px] items-center justify-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
            >
              <CalendarPlus className="h-4 w-4" strokeWidth={1.8} />
              <span>{t('memoryModule.requestAnalysis')}</span>
            </button>
          </div>
        </div>
      );
    }

    // 3. Empty states for Home, Identities, Preferences, Activities
    const emptyTitleMap: Record<Exclude<MemoryTab, 'contexts'>, string> = {
      home: t('memoryModule.empty.homeTitle'),
      identities: t('memoryModule.empty.identitiesTitle'),
      preferences: t('memoryModule.empty.preferencesTitle'),
      activities: t('memoryModule.empty.activitiesTitle'),
    };

    return (
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <MemoryEmptyState
          title={emptyTitleMap[activeTab]}
          description={t('memoryModule.empty.description')}
          showAction={activeTab !== 'activities'}
          onRequestAnalysis={() => setAnalysisOpen(true)}
        />
      </div>
    );
  }

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex h-full w-full bg-[var(--surface-sidebar)]">
      {/* Desktop sidebar */}
      <aside className="hidden w-[228px] shrink-0 lg:block">{renderSidebarContent()}</aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/35 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="h-full w-[248px] bg-[var(--surface-sidebar)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={t('memoryModule.close')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100%-44px)]">{renderSidebarContent()}</div>
          </aside>
        </div>
      )}

      {/* Main rounded content pane */}
      <div className="flex min-w-0 flex-1 flex-col p-0 lg:p-2">
        <div className="flex h-full min-w-0 flex-col overflow-hidden bg-[var(--surface-card)] lg:rounded-2xl lg:border lg:border-[var(--border-hairline)]">
          {/* Mobile header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t('memoryModule.breadcrumb')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {t(`memoryModule.nav.${activeTab}`)}
            </span>
            <button
              type="button"
              onClick={() => setModal('search', true)}
              aria-label={t('memoryModule.search')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto px-5 py-4 sm:px-8">
            {showUtilityToolbar && (
              <>
                {renderUtilityToolbar(activeTab)}
                <div className="mx-auto mt-6 w-full max-w-[740px]">
                  <div className="relative">
                    <Search
                      className={cn(
                        'pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]',
                        isRtl ? 'right-3.5' : 'left-3.5'
                      )}
                      strokeWidth={1.75}
                    />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('memoryModule.searchPlaceholder')}
                      aria-label={t('memoryModule.searchPlaceholder')}
                      className={cn(
                        'h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none',
                        isRtl ? 'pr-10 pl-3.5' : 'pl-10 pr-3.5'
                      )}
                    />
                  </div>
                </div>
              </>
            )}

            {renderMainBody()}
          </div>
        </div>
      </div>

      {/* Request memory analysis dialog */}
      <RequestMemoryAnalysisModal
        open={analysisOpen}
        onClose={() => setAnalysisOpen(false)}
        onSubmit={handleSubmitAnalysis}
      />

      {/* Confirm clear layer modal */}
      {confirmClearLayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
          onClick={() => setConfirmClearLayer(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            dir={isRtl ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-xl"
          >
            <h3 className="text-[15.5px] font-semibold text-[var(--ink-primary)]">
              {t('memoryModule.clearConfirmTitle')}
            </h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
              {t('memoryModule.clearConfirmDesc', {
                count: memories.filter((m) => resolveMemoryLayer(m) === confirmClearLayer).length,
                section: t(`memoryModule.nav.${confirmClearLayer}`),
              })}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearLayer(null)}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] px-4 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                {t('memoryModule.cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-red-600 px-4 text-[13px] font-medium text-white hover:bg-red-700"
              >
                {t('memoryModule.clearConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
