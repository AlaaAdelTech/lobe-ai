/**
 * @file src/components/MarketView.tsx
 * @description Full-bleed two-pane Zinok Marketplace hosting Apps, App Detail, Skills catalog & import,
 * Agents, MCP servers (catalog + custom connectors), Connected apps, and Cloud Storage Integrations.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ArrowUpLeft,
  Bot,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Download,
  FileArchive,
  Github,
  HardDrive,
  HelpCircle,
  Home,
  LayoutGrid,
  Link2,
  Menu,
  Package,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import '../features/skills/i18n';
import '../features/marketplace/i18n';
import { MARKETPLACE_AGENTS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import {
  EXTERNAL_STORAGE_PROVIDERS,
  formatStorageSize,
} from '../features/library/storageLogic';
import type { ExternalStorageProviderId } from '../features/library/types';
import { ImportSkillModal } from '../features/skills/components/ImportSkillModal';
import {
  MARKET_APPS,
  MARKET_APP_CATEGORIES,
  MARKET_MCP_CATEGORIES,
  MARKET_MCP_SERVERS,
  MARKET_SKILL_CATALOG,
  MARKET_SKILL_CATEGORIES,
} from '../features/marketplace/catalogData';
import {
  filterAppsByCategory,
  filterMarketAgentsByBadge,
  filterMarketSkillsByCategory,
  filterMcpByCategory,
} from '../features/marketplace/marketplaceLogic';
import type {
  CustomMcpDraft,
  MarketAgentFilter,
  MarketAppItem,
  MarketSidebarTab,
  MarketSkillCatalogItem,
} from '../features/marketplace/types';
import { AddCustomMcpModal } from '../features/marketplace/components/AddCustomMcpModal';
import { AppDetailView } from '../features/marketplace/components/AppDetailView';
import { CreatorCtaBanner } from '../features/marketplace/components/CreatorCtaBanner';
import { AxozLogo } from './BrandMarks';
import { cn } from '../utils/cn';

export function MarketView() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  const {
    skills,
    installedMarketIds,
    installedStorageIds,
    installedAppIds,
    installedMcpServers,
    storageChannels,
    marketTab,
    highlightedIntegrationId,
    setActiveView,
    setMarketTab,
    setModal,
    openLibraryDrive,
    toggleInstallMarketAgent,
    toggleInstallStorageIntegration,
    toggleInstallMarketApp,
    addCustomMcpServer,
    toggleMcpServer,
    deleteMcpServer,
    addSkill,
    toggleSkill,
    deleteSkill,
    useSkillInComposer,
    showToast,
  } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [agentFilter, setAgentFilter] = useState<MarketAgentFilter>('all');
  const [skillsSubView, setSkillsSubView] = useState<'explore' | 'installed'>('explore');
  const [mcpSubView, setMcpSubView] = useState<'catalog' | 'installed'>('catalog');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Dropdown menus & modals
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [importMenuOpen, setImportMenuOpen] = useState(false);
  const [addMcpOpen, setAddMcpOpen] = useState(false);
  const [importSkillOpen, setImportSkillOpen] = useState(false);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const importMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
      if (importMenuRef.current && !importMenuRef.current.contains(e.target as Node)) {
        setImportMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedApp: MarketAppItem | null = selectedAppId
    ? MARKET_APPS.find((a) => a.id === selectedAppId) ?? null
    : null;

  function handleSelectTab(tab: MarketSidebarTab) {
    setSelectedAppId(null);
    setQuery('');
    setMarketTab(tab);
    setMobileNavOpen(false);
  }

  function handleToggleLanguage() {
    void i18n.changeLanguage(isRtl ? 'en' : 'ar');
  }

  function handleAddMcpDrafts(drafts: CustomMcpDraft[]) {
    let addedCount = 0;
    let duplicateCount = 0;
    let lastAddedName = '';
    for (const draft of drafts) {
      const res = addCustomMcpServer(draft);
      if (res.added) {
        addedCount += 1;
        lastAddedName = draft.name || draft.identifier;
      } else if (res.duplicate) {
        duplicateCount += 1;
      }
    }
    if (addedCount > 0) {
      showToast(
        addedCount === 1
          ? t('marketModule.mcp.addedToast', { name: lastAddedName })
          : `${addedCount} MCP servers added`
      );
      setMarketTab('mcp');
      setMcpSubView('installed');
    } else if (duplicateCount > 0) {
      showToast(t('marketModule.mcp.duplicateToast', { id: drafts[0].identifier }));
    }
  }

  function handleInstallCatalogSkill(item: MarketSkillCatalogItem) {
    const alreadyExists = skills.some((s) => s.name.toLowerCase() === item.name.toLowerCase());
    if (alreadyExists) {
      showToast(t('marketModule.skills.alreadyInstalled'));
      return;
    }
    const categoryMeta = MARKET_SKILL_CATEGORIES.find((c) => c.id === item.categoryId);
    addSkill({
      name: item.name,
      category: categoryMeta ? (isRtl ? categoryMeta.labelAr : categoryMeta.labelEn) : 'Marketplace',
      description: isRtl ? item.descriptionAr : item.descriptionEn,
      promptTemplate: item.promptTemplate,
      enabled: true,
      source: 'marketplace',
    });
    showToast(t('marketModule.skills.addedToast', { name: item.name }));
  }

  const appGroups = filterAppsByCategory(MARKET_APPS, MARKET_APP_CATEGORIES, query);
  const mcpGroups = filterMcpByCategory(MARKET_MCP_SERVERS, MARKET_MCP_CATEGORIES, query);
  const skillGroups = filterMarketSkillsByCategory(
    MARKET_SKILL_CATALOG,
    MARKET_SKILL_CATEGORIES,
    query
  );
  const filteredAgents = filterMarketAgentsByBadge(MARKETPLACE_AGENTS, agentFilter, query);
  const featuredAgent = MARKETPLACE_AGENTS.find((m) => m.featured);

  const filteredIntegrations = EXTERNAL_STORAGE_PROVIDERS.filter((provider) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      provider.name.toLowerCase().includes(q) ||
      provider.nameAr.includes(q) ||
      provider.descriptionAr.includes(q)
    );
  });

  const filteredInstalledSkills = skills.filter((skill) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      skill.name.toLowerCase().includes(q) ||
      skill.description.toLowerCase().includes(q) ||
      skill.category.toLowerCase().includes(q)
    );
  });

  const filteredInstalledMcp = installedMcpServers.filter((srv) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      srv.name.toLowerCase().includes(q) ||
      srv.identifier.toLowerCase().includes(q) ||
      srv.url.toLowerCase().includes(q) ||
      srv.description.toLowerCase().includes(q)
    );
  });

  const connectedAppsList = MARKET_APPS.filter((app) => installedAppIds.includes(app.id)).filter(
    (app) => {
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        app.name.toLowerCase().includes(q) ||
        app.descriptionEn.toLowerCase().includes(q) ||
        app.descriptionAr.includes(q)
      );
    }
  );
  const connectedStorageList = EXTERNAL_STORAGE_PROVIDERS.filter((p) =>
    installedStorageIds.includes(p.id as ExternalStorageProviderId)
  ).filter((p) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return p.name.toLowerCase().includes(q) || p.nameAr.includes(q);
  });
  const totalConnectedCount = installedAppIds.length + installedStorageIds.length;

  const navItems: Array<{
    id: MarketSidebarTab;
    label: string;
    icon: typeof LayoutGrid;
    count?: number;
  }> = [
    { id: 'apps', label: t('marketModule.nav.apps'), icon: LayoutGrid },
    { id: 'skills', label: t('marketModule.nav.skills'), icon: Box },
    { id: 'agents', label: t('marketModule.nav.agents'), icon: Bot },
    {
      id: 'mcp',
      label: t('marketModule.nav.mcp'),
      icon: Plug,
      count: installedMcpServers.length > 0 ? installedMcpServers.length : undefined,
    },
    {
      id: 'connected',
      label: t('marketModule.nav.connected'),
      icon: Cloud,
      count: totalConnectedCount > 0 ? totalConnectedCount : undefined,
    },
  ];

  function renderAddDropdown() {
    return (
      <div className="relative shrink-0" ref={addMenuRef}>
        <button
          type="button"
          onClick={() => setAddMenuOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={addMenuOpen}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90 whitespace-nowrap"
        >
          <span>{t('marketModule.common.add')}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-80" strokeWidth={2} />
        </button>

        {addMenuOpen && (
          <div
            role="menu"
            className="popover-surface absolute end-0 top-11 z-40 w-52 rounded-xl p-1.5 shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAddMenuOpen(false);
                setAddMcpOpen(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-[13px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              <Plug className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>{t('marketModule.common.addMcpServer')}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAddMenuOpen(false);
                setImportSkillOpen(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-[13px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              <Box className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.75} />
              <span>{t('marketModule.skills.importSkill')}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  function renderSidebarContent() {
    return (
      <div className="flex h-full flex-col justify-between px-3 py-3.5">
        <div>
          {/* Breadcrumb home -> Marketplace + language switcher */}
          <div className="mb-3 flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              aria-label={t('marketModule.backHome')}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-[13px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Home className="h-4 w-4 shrink-0" strokeWidth={1.7} />
              <ChevronRight
                className={cn('h-3.5 w-3.5 shrink-0 opacity-60', isRtl && 'rotate-180')}
              />
              <span className="truncate text-[var(--ink-primary)]">
                {t('marketModule.breadcrumb')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleLanguage}
              className="inline-flex h-6 shrink-0 items-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            >
              {t('marketModule.common.switchLang')}
            </button>
          </div>

          {/* Primary nav items */}
          <nav className="space-y-0.5" aria-label={t('marketModule.breadcrumb')}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                marketTab === item.id || (marketTab === 'integrations' && item.id === 'apps');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition',
                    isActive
                      ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="text-[11.5px] font-normal tabular-nums text-[var(--ink-muted)]">
                      {item.count}
                    </span>
                  )}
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
            aria-label={t('marketModule.common.help')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setModal('settings', true)}
            aria-label={t('marketModule.common.settings')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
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
                aria-label={t('marketModule.common.close')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main rounded content card matching reference */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-card)] lg:m-2 lg:rounded-2xl lg:border lg:border-[var(--border-hairline)]">
        {/* Mobile top bar */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label={t('marketModule.breadcrumb')}
            className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--ink-primary)]"
          >
            <Menu className="h-4 w-4" />
            <span>{t('marketModule.breadcrumb')}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleLanguage}
            className="rounded-md border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
          >
            {t('marketModule.common.switchLang')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {selectedApp ? (
            <AppDetailView
              app={selectedApp}
              isSaved={installedAppIds.includes(selectedApp.id)}
              isRtl={isRtl}
              onBack={() => setSelectedAppId(null)}
              onToggleSave={(id) => {
                const wasSaved = installedAppIds.includes(id);
                toggleInstallMarketApp(id);
                showToast(
                  wasSaved
                    ? t('marketModule.apps.removedToast', { name: selectedApp.name })
                    : t('marketModule.apps.addedToast', { name: selectedApp.name })
                );
              }}
            />
          ) : (
            <div className="mx-auto max-w-[920px] px-5 py-7 sm:px-10">
              {/* ========================= APPS TAB ========================= */}
              {marketTab === 'apps' && (
                <>
                  <header>
                    <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
                      {t('marketModule.apps.title')}
                    </h1>
                    <p dir="auto" className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                      {t('marketModule.apps.subtitle')}
                    </p>
                  </header>

                  <div className="mt-5 flex items-center gap-2.5">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('marketModule.apps.searchPlaceholder')}
                        aria-label={t('marketModule.apps.searchPlaceholder')}
                        className="h-9 w-full rounded-lg bg-[var(--surface-sidebar)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--border-strong)]"
                      />
                    </div>
                    {renderAddDropdown()}
                  </div>

                  {appGroups.length === 0 ? (
                    <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                      <LayoutGrid className="h-8 w-8 text-[var(--ink-muted)]/60" strokeWidth={1.5} />
                      <h2 className="mt-3 text-[14.5px] font-semibold text-[var(--ink-primary)]">
                        {t('marketModule.common.searchNoResults')}
                      </h2>
                      <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                        {t('marketModule.common.searchNoResultsDesc')}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-7 space-y-8">
                      {appGroups.map(({ category, items }) => (
                        <section key={category.id}>
                          <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink-primary)]">
                              <span>{isRtl ? category.labelAr : category.labelEn}</span>
                              <span className="text-[14px] font-normal tabular-nums text-[var(--ink-muted)]">
                                {category.totalCount}
                              </span>
                            </h2>
                            <ChevronRight
                              className={cn(
                                'h-4 w-4 text-[var(--ink-muted)]',
                                isRtl && 'rotate-180'
                              )}
                            />
                          </div>
                          <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                            {items.map((app) => {
                              const saved = installedAppIds.includes(app.id);
                              return (
                                <div
                                  key={app.id}
                                  className="group flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[var(--surface-hover)]/70"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAppId(app.id)}
                                    className="flex min-w-0 flex-1 items-center gap-3 text-start"
                                  >
                                    <span
                                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold shadow-xs"
                                      style={{ backgroundColor: app.iconBg, color: app.iconFg }}
                                    >
                                      {app.iconGlyph}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span
                                        dir="auto"
                                        className="block truncate text-[13.5px] font-semibold text-[var(--ink-primary)]"
                                      >
                                        {app.name}
                                      </span>
                                      <span
                                        dir="auto"
                                        className="block truncate text-[12.5px] text-[var(--ink-secondary)]"
                                      >
                                        {isRtl ? app.descriptionAr : app.descriptionEn}
                                      </span>
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      toggleInstallMarketApp(app.id);
                                      showToast(
                                        saved
                                          ? t('marketModule.apps.removedToast', { name: app.name })
                                          : t('marketModule.apps.addedToast', { name: app.name })
                                      );
                                    }}
                                    aria-label={
                                      saved
                                        ? `${t('marketModule.common.remove')} ${app.name}`
                                        : `${t('marketModule.common.add')} ${app.name}`
                                    }
                                    className={cn(
                                      'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition',
                                      saved
                                        ? 'text-emerald-600 hover:bg-emerald-500/10'
                                        : 'text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]'
                                    )}
                                  >
                                    {saved ? (
                                      <Check className="h-4 w-4" strokeWidth={2.2} />
                                    ) : (
                                      <Plus className="h-4 w-4" strokeWidth={1.8} />
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      ))}

                      {/* Storage integrations compact section */}
                      <section className="pt-2">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2">
                          <div>
                            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                              {t('marketModule.apps.storageSectionTitle')}
                            </h2>
                            <p className="mt-0.5 text-[12.5px] text-[var(--ink-secondary)]">
                              {t('marketModule.apps.storageSectionDesc')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectTab('integrations')}
                            className="text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                          >
                            {t('marketModule.nav.storage')} →
                          </button>
                        </div>
                        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                          {EXTERNAL_STORAGE_PROVIDERS.map((provider) => {
                            const id = provider.id as ExternalStorageProviderId;
                            const installed = installedStorageIds.includes(id);
                            return (
                              <div
                                key={provider.id}
                                className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[var(--surface-hover)]/70"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <span
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
                                    style={{ backgroundColor: provider.accentColor }}
                                  >
                                    <HardDrive className="h-4 w-4" strokeWidth={1.9} />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
                                      {isRtl ? provider.nameAr : provider.name}
                                    </div>
                                    <div className="truncate text-[12px] text-[var(--ink-muted)]">
                                      <span dir="ltr">{formatStorageSize(provider.quotaBytes)}</span>
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleInstallStorageIntegration(id)}
                                  className={cn(
                                    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition',
                                    installed
                                      ? 'text-emerald-600 hover:bg-emerald-500/10'
                                      : 'text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]'
                                  )}
                                  aria-label={provider.name}
                                >
                                  {installed ? (
                                    <Check className="h-4 w-4" strokeWidth={2.2} />
                                  ) : (
                                    <Plus className="h-4 w-4" strokeWidth={1.8} />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    </div>
                  )}
                </>
              )}

              {/* ===================== STORAGE INTEGRATIONS ===================== */}
              {marketTab === 'integrations' && (
                <>
                  <header className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
                        {t('marketModule.apps.storageSectionTitle')}
                      </h1>
                      <p className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                        {t('marketModule.apps.storageSectionDesc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openLibraryDrive('drive-channels')}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                    >
                      <ArrowRight className={cn('h-3.5 w-3.5', !isRtl && 'rotate-180')} />
                      <span>{t('marketModule.common.backToDrive')}</span>
                    </button>
                  </header>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {filteredIntegrations.map((provider) => {
                      const id = provider.id as ExternalStorageProviderId;
                      const installed = installedStorageIds.includes(id);
                      const approved = storageChannels[id]?.consentGranted ?? false;
                      const isHighlighted = highlightedIntegrationId === id;

                      return (
                        <article
                          key={provider.id}
                          className={cn(
                            'flex flex-col justify-between rounded-2xl border bg-[var(--surface-card)] p-5 transition-colors',
                            isHighlighted
                              ? 'border-[#FF6700] ring-2 ring-[#FF6700]/20'
                              : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                          )}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <span
                                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                                  style={{ backgroundColor: provider.accentColor }}
                                >
                                  <HardDrive className="h-5 w-5" strokeWidth={1.9} />
                                </span>
                                <div>
                                  <h3 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                                    {isRtl ? provider.nameAr : provider.name}
                                  </h3>
                                  <div className="text-[12px] text-[var(--ink-muted)]">
                                    <span dir="ltr">{provider.name}</span> ·{' '}
                                    <span dir="ltr" className="tabular-nums">
                                      {formatStorageSize(provider.quotaBytes)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              {installed && (
                                <span
                                  className={cn(
                                    'rounded-md px-2 py-0.5 text-[11px] font-medium',
                                    approved
                                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                  )}
                                >
                                  {approved
                                    ? t('marketModule.connected.statusApproved')
                                    : t('marketModule.connected.statusPending')}
                                </span>
                              )}
                            </div>
                            <p className="mt-3.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                              {provider.descriptionAr}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                            {installed ? (
                              <button
                                type="button"
                                onClick={() =>
                                  openLibraryDrive(approved ? 'drive-all' : 'drive-channels')
                                }
                                className="text-[12px] font-medium text-[#FF6700] hover:underline"
                              >
                                {t('marketModule.connected.openInDrive')}
                              </button>
                            ) : (
                              <span className="text-[12px] text-[var(--ink-muted)] tabular-nums" dir="ltr">
                                {formatStorageSize(provider.quotaBytes)}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleInstallStorageIntegration(id)}
                              className={cn(
                                'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[12.5px] font-medium transition whitespace-nowrap',
                                installed
                                  ? 'bg-[var(--surface-active)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                                  : 'bg-[var(--ink-primary)] text-[var(--surface-card)] hover:opacity-90'
                              )}
                            >
                              {installed ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  <span>{t('marketModule.common.installed')}</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="h-3.5 w-3.5" />
                                  <span>{t('marketModule.common.install')}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}

              {/* ========================= SKILLS TAB ========================= */}
              {marketTab === 'skills' && (
                <>
                  <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
                        {t('marketModule.skills.title')}
                      </h1>
                      <p dir="auto" className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                        {t('marketModule.skills.subtitle')}
                      </p>
                    </div>
                    <div className="inline-flex rounded-lg bg-[var(--surface-sidebar)] p-0.5">
                      <button
                        type="button"
                        onClick={() => setSkillsSubView('explore')}
                        className={cn(
                          'rounded-md px-3 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
                          skillsSubView === 'explore'
                            ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        {t('marketModule.skills.catalogTab')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSkillsSubView('installed')}
                        className={cn(
                          'rounded-md px-3 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
                          skillsSubView === 'installed'
                            ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        {t('marketModule.skills.installedTab')} ({skills.length})
                      </button>
                    </div>
                  </header>

                  <div className="mt-5 flex items-center gap-2.5">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('marketModule.skills.searchPlaceholder')}
                        aria-label={t('marketModule.skills.searchPlaceholder')}
                        className="h-9 w-full rounded-lg bg-[var(--surface-sidebar)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--border-strong)]"
                      />
                    </div>

                    <div className="relative shrink-0" ref={importMenuRef}>
                      <button
                        type="button"
                        onClick={() => setImportMenuOpen((v) => !v)}
                        aria-haspopup="menu"
                        aria-expanded={importMenuOpen}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90 whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5" strokeWidth={1.85} />
                        <span>{t('marketModule.skills.importSkill')}</span>
                        <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                      </button>
                      {importMenuOpen && (
                        <div
                          role="menu"
                          className="popover-surface absolute end-0 top-11 z-40 w-44 rounded-xl p-1.5 shadow-lg"
                        >
                          {[
                            { label: t('skillsModule.sourceGithub'), icon: Github },
                            { label: t('skillsModule.sourceLink'), icon: Link2 },
                            { label: t('skillsModule.sourceFile'), icon: FileArchive },
                          ].map((opt) => {
                            const OptIcon = opt.icon;
                            return (
                              <button
                                key={opt.label}
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setImportMenuOpen(false);
                                  setImportSkillOpen(true);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[13px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <OptIcon className="h-4 w-4 text-[var(--ink-secondary)]" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {skillsSubView === 'explore' ? (
                    skillGroups.length === 0 ? (
                      <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                        <Box className="h-8 w-8 text-[var(--ink-muted)]/60" strokeWidth={1.5} />
                        <h2 className="mt-3 text-[14.5px] font-semibold text-[var(--ink-primary)]">
                          {t('marketModule.common.searchNoResults')}
                        </h2>
                      </div>
                    ) : (
                      <div className="mt-7 space-y-8">
                        {skillGroups.map(({ category, items }) => (
                          <section key={category.id}>
                            <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink-primary)]">
                                <span>{isRtl ? category.labelAr : category.labelEn}</span>
                                <span className="text-[14px] font-normal tabular-nums text-[var(--ink-muted)]">
                                  {category.totalCount}
                                </span>
                              </h2>
                            </div>
                            <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                              {items.map((item) => {
                                const installed = skills.some(
                                  (s) => s.name.toLowerCase() === item.name.toLowerCase()
                                );
                                return (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[var(--surface-hover)]/70"
                                  >
                                    <div className="flex min-w-0 items-center gap-3">
                                      <span
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                                        style={{
                                          backgroundColor: item.iconBg,
                                          color: item.iconFg,
                                        }}
                                      >
                                        {item.iconGlyph}
                                      </span>
                                      <div className="min-w-0">
                                        <div
                                          dir="ltr"
                                          className={cn(
                                            'truncate font-mono text-[13px] font-semibold text-[var(--ink-primary)]',
                                            isRtl ? 'text-right' : 'text-left'
                                          )}
                                        >
                                          {item.name}
                                        </div>
                                        <div
                                          dir="auto"
                                          className="truncate text-[12.5px] text-[var(--ink-secondary)]"
                                        >
                                          {isRtl ? item.descriptionAr : item.descriptionEn}
                                        </div>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleInstallCatalogSkill(item)}
                                      aria-label={`${t('marketModule.common.install')} ${item.name}`}
                                      className={cn(
                                        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition',
                                        installed
                                          ? 'text-emerald-600'
                                          : 'text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]'
                                      )}
                                    >
                                      {installed ? (
                                        <Check className="h-4 w-4" strokeWidth={2.2} />
                                      ) : (
                                        <Plus className="h-4 w-4" strokeWidth={1.8} />
                                      )}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </section>
                        ))}
                      </div>
                    )
                  ) : filteredInstalledSkills.length === 0 ? (
                    <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                      <Package className="h-9 w-9 text-[var(--ink-muted)]/60" strokeWidth={1.4} />
                      <h2 className="mt-3 text-[15px] font-semibold text-[var(--ink-primary)]">
                        {t('marketModule.skills.emptyInstalledTitle')}
                      </h2>
                      <p className="mt-1.5 max-w-sm text-[13px] text-[var(--ink-muted)]">
                        {t('marketModule.skills.emptyInstalledDesc')}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                      {filteredInstalledSkills.map((skill) => (
                        <div
                          key={skill.id}
                          className="flex flex-wrap items-center justify-between gap-4 py-4"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3
                                dir="auto"
                                className="text-[14px] font-semibold text-[var(--ink-primary)]"
                              >
                                {skill.name}
                              </h3>
                              <span className="text-[12px] text-[var(--ink-muted)]">
                                {skill.category}
                                {skill.source && skill.source !== 'builtin' && ` · ${skill.source}`}
                              </span>
                            </div>
                            <p dir="auto" className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                              {skill.description}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <button
                              type="button"
                              onClick={() => useSkillInComposer(skill)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[#FF6700]"
                            >
                              <span>{t('skillsModule.trySkill')}</span>
                              <ArrowUpLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-90" />
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={skill.enabled}
                              aria-label={t('skillsModule.enableSkill')}
                              onClick={() => toggleSkill(skill.id)}
                              className={cn(
                                'inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-150',
                                skill.enabled
                                  ? 'justify-end bg-[#FF6700]'
                                  : 'justify-start bg-[var(--border-strong)]'
                              )}
                            >
                              <span className="inline-block h-5 w-5 rounded-full bg-white shadow-sm" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSkill(skill.id)}
                              aria-label={t('skillsModule.deleteSkill')}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ========================= AGENTS TAB ========================= */}
              {marketTab === 'agents' && (
                <>
                  <header>
                    <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
                      {t('marketModule.agents.title')}
                    </h1>
                    <p dir="auto" className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                      {t('marketModule.agents.subtitle')}
                    </p>
                  </header>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <div className="inline-flex rounded-lg bg-[var(--surface-sidebar)] p-0.5">
                      {(
                        [
                          { id: 'all', label: t('marketModule.agents.filterAll') },
                          { id: 'verified', label: t('marketModule.agents.filterVerified') },
                          { id: 'public', label: t('marketModule.agents.filterPublic') },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setAgentFilter(tab.id)}
                          className={cn(
                            'rounded-md px-3.5 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
                            agentFilter === tab.id
                              ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          )}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative min-w-[200px] flex-1">
                      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('marketModule.agents.searchPlaceholder')}
                        aria-label={t('marketModule.agents.searchPlaceholder')}
                        className="h-9 w-full rounded-lg bg-[var(--surface-sidebar)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--border-strong)]"
                      />
                    </div>
                  </div>

                  {featuredAgent && agentFilter === 'all' && !query.trim() && (
                    <section className="mt-6 flex flex-col justify-between gap-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-6 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-4">
                        <AxozLogo color={featuredAgent.color} size="md" animated className="h-14 w-14" />
                        <div>
                          <div className="text-[12px] text-[var(--ink-muted)]">
                            {t('marketModule.agents.featured')} · {featuredAgent.category} ·{' '}
                            {t('marketModule.agents.installs', { count: featuredAgent.installs })}
                          </div>
                          <h2 className="mt-1 font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                            {featuredAgent.name}
                          </h2>
                          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                            {featuredAgent.description}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleInstallMarketAgent(featuredAgent.id)}
                        className={cn(
                          'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-[13px] font-medium transition whitespace-nowrap',
                          installedMarketIds.includes(featuredAgent.id)
                            ? 'border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)]'
                            : 'bg-[var(--ink-primary)] text-[var(--surface-card)] hover:opacity-90'
                        )}
                      >
                        {installedMarketIds.includes(featuredAgent.id) ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>{t('marketModule.common.installed')}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>{t('marketModule.agents.installAgent')}</span>
                          </>
                        )}
                      </button>
                    </section>
                  )}

                  {filteredAgents.length === 0 ? (
                    <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                      <Bot className="h-8 w-8 text-[var(--ink-muted)]/60" strokeWidth={1.5} />
                      <h2 className="mt-3 text-[15px] font-semibold text-[var(--ink-primary)]">
                        {t('marketModule.agents.emptyTitle')}
                      </h2>
                      <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                        {t('marketModule.agents.emptyDesc')}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      {filteredAgents.map((agent) => {
                        const installed = installedMarketIds.includes(agent.id);
                        return (
                          <article
                            key={agent.id}
                            className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--border-strong)]"
                          >
                            <div>
                              <div className="flex items-center gap-3">
                                <AxozLogo color={agent.color} size="md" animated />
                                <div>
                                  <h3 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                                    {agent.name}
                                  </h3>
                                  <div className="text-[12px] text-[var(--ink-muted)]">
                                    {agent.author} · {agent.category}
                                  </div>
                                </div>
                              </div>
                              <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                                {agent.description}
                              </p>
                            </div>
                            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3.5">
                              <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                                {t('marketModule.agents.installs', { count: agent.installs })} ·{' '}
                                <span dir="ltr" className="font-mono">
                                  {agent.defaultModelId}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleInstallMarketAgent(agent.id)}
                                className={cn(
                                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium transition whitespace-nowrap',
                                  installed
                                    ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                                    : 'bg-[var(--ink-primary)] text-[var(--surface-card)] hover:opacity-90'
                                )}
                              >
                                {installed ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    <span>{t('marketModule.common.installed')}</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>{t('marketModule.common.install')}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  <CreatorCtaBanner />
                </>
              )}

              {/* ======================= MCP SERVERS TAB ======================= */}
              {marketTab === 'mcp' && (
                <>
                  <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
                        {t('marketModule.mcp.title')}
                      </h1>
                      <p dir="auto" className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                        {t('marketModule.mcp.subtitle')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {mcpSubView === 'installed' ? (
                        <>
                          <div className="relative w-44 sm:w-56">
                            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                            <input
                              type="text"
                              value={query}
                              onChange={(e) => setQuery(e.target.value)}
                              placeholder={t('marketModule.mcp.searchInstalledPlaceholder')}
                              aria-label={t('marketModule.mcp.searchInstalledPlaceholder')}
                              className="h-9 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-8 pe-3 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => showToast(t('marketModule.common.refreshedToast'))}
                            aria-label={t('marketModule.common.refresh')}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                          >
                            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddMcpOpen(true)}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-4 text-[12.5px] font-medium text-[var(--surface-card)] transition hover:opacity-90 whitespace-nowrap"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                            <span>{t('marketModule.mcp.customButton')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMcpSubView('catalog')}
                            className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                          >
                            {t('marketModule.common.catalog')}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setMcpSubView('installed');
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] whitespace-nowrap"
                        >
                          <Package className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                          <span>
                            {t('marketModule.mcp.installedButton')} ({installedMcpServers.length})
                          </span>
                        </button>
                      )}
                    </div>
                  </header>

                  {mcpSubView === 'catalog' ? (
                    <>
                      <div className="mt-5 flex items-center gap-2.5">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                          <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t('marketModule.mcp.searchPlaceholder')}
                            aria-label={t('marketModule.mcp.searchPlaceholder')}
                            className="h-9 w-full rounded-lg bg-[var(--surface-sidebar)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--border-strong)]"
                          />
                        </div>
                        {renderAddDropdown()}
                      </div>

                      {mcpGroups.length === 0 ? (
                        <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                          <Plug className="h-8 w-8 text-[var(--ink-muted)]/60" strokeWidth={1.5} />
                          <h2 className="mt-3 text-[14.5px] font-semibold text-[var(--ink-primary)]">
                            {t('marketModule.common.searchNoResults')}
                          </h2>
                        </div>
                      ) : (
                        <div className="mt-7 space-y-8">
                          {mcpGroups.map(({ category, items }) => (
                            <section key={category.id}>
                              <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                                <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink-primary)]">
                                  <span>{isRtl ? category.labelAr : category.labelEn}</span>
                                  <span className="text-[14px] font-normal tabular-nums text-[var(--ink-muted)]">
                                    {category.totalCountLabel}
                                  </span>
                                </h2>
                                <ChevronRight
                                  className={cn(
                                    'h-4 w-4 text-[var(--ink-muted)]',
                                    isRtl && 'rotate-180'
                                  )}
                                />
                              </div>

                              <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                                {items.map((srv) => {
                                  const installed = installedMcpServers.some(
                                    (s) => s.identifier.toLowerCase() === srv.identifier.toLowerCase()
                                  );
                                  return (
                                    <div
                                      key={srv.id}
                                      className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[var(--surface-hover)]/70"
                                    >
                                      <div className="flex min-w-0 items-center gap-3">
                                        <span
                                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                                          style={{
                                            backgroundColor: srv.iconBg,
                                            color: srv.iconFg,
                                          }}
                                        >
                                          {srv.iconGlyph}
                                        </span>
                                        <div className="min-w-0">
                                          <div
                                            dir="auto"
                                            className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]"
                                          >
                                            {srv.name}
                                          </div>
                                          <div
                                            dir="auto"
                                            className="truncate text-[12.5px] text-[var(--ink-secondary)]"
                                          >
                                            {isRtl ? srv.descriptionAr : srv.descriptionEn}
                                          </div>
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (installed) {
                                            setMcpSubView('installed');
                                            return;
                                          }
                                          handleAddMcpDrafts([
                                            {
                                              identifier: srv.identifier,
                                              name: srv.name,
                                              url: srv.endpointUrl,
                                              transport: 'http',
                                              authType: 'none',
                                              description: isRtl
                                                ? srv.descriptionAr
                                                : srv.descriptionEn,
                                              iconGlyph: srv.iconGlyph,
                                              iconBg: srv.iconBg,
                                              source: 'catalog',
                                            },
                                          ]);
                                        }}
                                        aria-label={`${t('marketModule.common.add')} ${srv.name}`}
                                        className={cn(
                                          'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition',
                                          installed
                                            ? 'text-emerald-600 hover:bg-emerald-500/10'
                                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]'
                                        )}
                                      >
                                        {installed ? (
                                          <Check className="h-4 w-4" strokeWidth={2.2} />
                                        ) : (
                                          <Plus className="h-4 w-4" strokeWidth={1.8} />
                                        )}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </section>
                          ))}
                        </div>
                      )}
                    </>
                  ) : filteredInstalledMcp.length === 0 ? (
                    <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
                      <Package className="h-10 w-10 text-[var(--ink-muted)]/60" strokeWidth={1.4} />
                      <h2 className="mt-4 text-[15px] font-semibold text-[var(--ink-primary)]">
                        {t('marketModule.mcp.emptyInstalledTitle')}
                      </h2>
                      <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-[var(--ink-muted)]">
                        {t('marketModule.mcp.emptyInstalledDesc')}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                      {filteredInstalledMcp.map((srv) => (
                        <div
                          key={srv.id}
                          className="flex flex-wrap items-center justify-between gap-4 py-4"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span
                              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                              style={{ backgroundColor: srv.iconBg || '#18181B' }}
                            >
                              {srv.iconGlyph || 'MC'}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3
                                  dir="auto"
                                  className="text-[14px] font-semibold text-[var(--ink-primary)]"
                                >
                                  {srv.name}
                                </h3>
                                <code
                                  dir="ltr"
                                  className="rounded bg-[var(--surface-sidebar)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]"
                                >
                                  {srv.identifier}
                                </code>
                                <span className="text-[11.5px] text-[var(--ink-muted)]">
                                  {srv.source === 'custom'
                                    ? t('marketModule.mcp.sourceCustom')
                                    : t('marketModule.mcp.sourceCatalog')}
                                </span>
                              </div>
                              <p
                                dir="ltr"
                                className="mt-0.5 truncate font-mono text-[12px] text-[var(--ink-muted)]"
                              >
                                {srv.url}
                              </p>
                              {srv.description && (
                                <p dir="auto" className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">
                                  {srv.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={srv.enabled}
                              aria-label={t('marketModule.mcp.enableServer')}
                              onClick={() => toggleMcpServer(srv.id)}
                              className={cn(
                                'inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-150',
                                srv.enabled
                                  ? 'justify-end bg-[#FF6700]'
                                  : 'justify-start bg-[var(--border-strong)]'
                              )}
                            >
                              <span className="inline-block h-5 w-5 rounded-full bg-white shadow-sm" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteMcpServer(srv.id);
                                showToast(t('marketModule.mcp.removedToast', { name: srv.name }));
                              }}
                              aria-label={t('marketModule.mcp.deleteServer')}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ===================== CONNECTED APPS TAB ===================== */}
              {marketTab === 'connected' && (
                <>
                  <header>
                    <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
                      {t('marketModule.connected.title')}
                    </h1>
                    <p dir="auto" className="mt-1 text-[13.5px] text-[var(--ink-secondary)]">
                      {t('marketModule.connected.subtitle')}
                    </p>
                  </header>

                  <div className="mt-5 flex items-center gap-2.5">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('marketModule.apps.searchPlaceholder')}
                        aria-label={t('marketModule.apps.searchPlaceholder')}
                        className="h-9 w-full rounded-lg bg-[var(--surface-sidebar)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--border-strong)]"
                      />
                    </div>
                    {renderAddDropdown()}
                  </div>

                  {connectedAppsList.length === 0 && connectedStorageList.length === 0 ? (
                    <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                      <Cloud className="h-9 w-9 text-[var(--ink-muted)]/60" strokeWidth={1.4} />
                      <h2 className="mt-3 text-[15px] font-semibold text-[var(--ink-primary)]">
                        {t('marketModule.connected.emptyTitle')}
                      </h2>
                      <p className="mt-1.5 max-w-sm text-[13px] text-[var(--ink-muted)]">
                        {t('marketModule.connected.emptyDesc')}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('apps')}
                        className="mt-4 inline-flex h-9 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        {t('marketModule.connected.browseApps')}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-6 space-y-3">
                      {connectedAppsList.map((app) => (
                        <div
                          key={app.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-4"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="flex h-10 w-10 items-center justify-center rounded-lg text-[13px] font-bold"
                              style={{ backgroundColor: app.iconBg, color: app.iconFg }}
                            >
                              {app.iconGlyph}
                            </span>
                            <div>
                              <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                                {app.name}
                              </div>
                              <div className="text-[12px] text-[var(--ink-muted)]">
                                {t('marketModule.connected.statusSaved')}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedAppId(app.id)}
                              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                            >
                              {t('marketModule.connected.viewDetails')}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleInstallMarketApp(app.id)}
                              className="inline-flex h-8 items-center rounded-lg px-3 text-[12.5px] font-medium text-rose-600 hover:bg-rose-500/10"
                            >
                              {t('marketModule.common.remove')}
                            </button>
                          </div>
                        </div>
                      ))}

                      {connectedStorageList.map((provider) => {
                        const id = provider.id as ExternalStorageProviderId;
                        const approved = storageChannels[id]?.consentGranted ?? false;
                        return (
                          <div
                            key={provider.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-4"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className="flex h-10 w-10 items-center justify-center rounded-lg text-white"
                                style={{ backgroundColor: provider.accentColor }}
                              >
                                <HardDrive className="h-5 w-5" />
                              </span>
                              <div>
                                <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                                  {isRtl ? provider.nameAr : provider.name}
                                </div>
                                <div className="text-[12px] text-[var(--ink-muted)]">
                                  {approved
                                    ? t('marketModule.connected.statusApproved')
                                    : t('marketModule.connected.statusPending')}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  openLibraryDrive(approved ? 'drive-all' : 'drive-channels')
                                }
                                className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] font-medium text-[#FF6700] hover:bg-[var(--surface-hover)]"
                              >
                                {t('marketModule.connected.openInDrive')}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleInstallStorageIntegration(id)}
                                className="inline-flex h-8 items-center rounded-lg px-3 text-[12.5px] font-medium text-rose-600 hover:bg-rose-500/10"
                              >
                                {t('marketModule.common.remove')}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <CreatorCtaBanner />
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <AddCustomMcpModal
        open={addMcpOpen}
        existingIdentifiers={installedMcpServers.map((s) => s.identifier)}
        onClose={() => setAddMcpOpen(false)}
        onAddServers={handleAddMcpDrafts}
      />

      <ImportSkillModal
        open={importSkillOpen}
        onClose={() => setImportSkillOpen(false)}
        onImport={(draft) => {
          addSkill(draft);
          showToast(t('skillsModule.import.importedToast', { name: draft.name }));
          setSkillsSubView('installed');
        }}
      />
    </div>
  );
}
