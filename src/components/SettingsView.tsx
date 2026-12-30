/**
 * @file src/components/SettingsView.tsx
 * @description Full-bleed two-pane (and three-pane for Provider) Zinok Settings workspace
 * covering all 21 settings pages, live search with breadcrumbs, collapsible System & developer
 * group (collapsed by default), and cross-links to Skills and MCP servers.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppWindow,
  ArrowUpRight,
  BarChart3,
  Box,
  Brain,
  ChevronDown,
  ChevronRight,
  Cpu,
  Database,
  FlaskConical,
  Gauge,
  HelpCircle,
  Home,
  Info,
  Keyboard,
  LaptopMinimal,
  Layers,
  Menu,
  MessageSquare,
  Palette,
  Plug,
  Search,
  Settings,
  Sparkles,
  Tag,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import '../features/settings/i18n';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { filterSettingsSearchEntries } from '../features/settings/settingsLogic';
import type { SettingsTab } from '../features/settings/types';
import { ProfileSection } from '../features/settings/components/ProfileSection';
import { AppearanceSection } from '../features/settings/components/AppearanceSection';
import { ConversationSection } from '../features/settings/components/ConversationSection';
import { HotkeysSection } from '../features/settings/components/HotkeysSection';
import { ProviderSection } from '../features/settings/components/ProviderSection';
import { ServiceModelSection } from '../features/settings/components/ServiceModelSection';
import { ToolsSection } from '../features/settings/components/ToolsSection';
import { LabelsSection } from '../features/settings/components/LabelsSection';
import { MemorySettingsSection } from '../features/settings/components/MemorySettingsSection';
import { DevicesSection } from '../features/settings/components/DevicesSection';
import { SubscriptionAccountsSection } from '../features/settings/components/SubscriptionAccountsSection';
import { EnvironmentsVaultSection } from '../features/settings/components/EnvironmentsVaultSection';
import { StatisticsSection } from '../features/settings/components/StatisticsSection';
import { StorageSection } from '../features/settings/components/StorageSection';
import { TrashSection } from '../features/settings/components/TrashSection';
import { OAuthAppsSection } from '../features/settings/components/OAuthAppsSection';
import { LabsSection } from '../features/settings/components/LabsSection';
import { AboutSection } from '../features/settings/components/AboutSection';
import { cn } from '../utils/cn';

const TAB_ICON_MAP: Record<SettingsTab, typeof Settings> = {
  profile: Settings,
  appearance: Palette,
  conversation: MessageSquare,
  hotkeys: Keyboard,
  provider: Cpu,
  'service-model': Sparkles,
  tools: Wrench,
  labels: Tag,
  memory: Brain,
  devices: LaptopMinimal,
  'subscription-accounts': Gauge,
  'environments-vault': Box,
  statistics: BarChart3,
  storage: Database,
  trash: Trash2,
  'oauth-apps': AppWindow,
  labs: FlaskConical,
  about: Info,
};

export function SettingsView() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  const {
    settings,
    authUser,
    activeSettingsTab,
    setActiveSettingsTab,
    setActiveView,
    setMarketTab,
    setModal,
  } = useWorkspaceStore();

  const [query, setQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Collapsible groups: all main groups open, System & developer collapsed by default
  const [systemExpanded, setSystemExpanded] = useState(
    activeSettingsTab === 'oauth-apps' ||
      activeSettingsTab === 'labs' ||
      activeSettingsTab === 'about'
  );

  const searchResults = filterSettingsSearchEntries(query, t);
  const profileLabel =
    authUser?.displayName || settings.displayName || t('settingsModule.nav.profile');

  function selectTab(tab: SettingsTab) {
    setActiveSettingsTab(tab);
    if (tab === 'oauth-apps' || tab === 'labs' || tab === 'about') {
      setSystemExpanded(true);
    }
    setQuery('');
    setMobileNavOpen(false);
  }

  function handleToggleLanguage() {
    void i18n.changeLanguage(isRtl ? 'en' : 'ar');
  }

  const pageTitleMap: Record<SettingsTab, string> = {
    profile: t('settingsModule.profile.title'),
    appearance: t('settingsModule.appearance.title'),
    conversation: t('settingsModule.conversation.title'),
    hotkeys: t('settingsModule.hotkeys.title'),
    provider: t('settingsModule.provider.title'),
    'service-model': t('settingsModule.serviceModel.title'),
    tools: t('settingsModule.tools.title'),
    labels: t('settingsModule.labels.title'),
    memory: t('settingsModule.memory.title'),
    devices: t('settingsModule.devices.title'),
    'subscription-accounts': t('settingsModule.subscriptions.title'),
    'environments-vault': t('settingsModule.environments.title'),
    statistics: t('settingsModule.statistics.title'),
    storage: t('settingsModule.storage.title'),
    trash: t('settingsModule.trash.title'),
    'oauth-apps': t('settingsModule.oauth.title'),
    labs: t('settingsModule.labs.title'),
    about: t('settingsModule.about.title'),
  };

  function renderNavItem(
    tab: SettingsTab,
    label: string,
    Icon?: typeof Settings,
    hideIcon = false
  ) {
    const active = activeSettingsTab === tab;
    return (
      <button
        key={tab}
        type="button"
        onClick={() => selectTab(tab)}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition',
          active
            ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
        )}
      >
        {!hideIcon && Icon && (
          <Icon className="h-[15px] w-[15px] shrink-0 opacity-85" strokeWidth={1.75} />
        )}
        <span className="truncate">{label}</span>
      </button>
    );
  }

  function renderExternalNavItem(
    label: string,
    Icon: typeof Settings,
    onClick: () => void
  ) {
    return (
      <button
        key={label}
        type="button"
        onClick={() => {
          setMobileNavOpen(false);
          onClick();
        }}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Icon className="h-[15px] w-[15px] shrink-0 opacity-85" strokeWidth={1.75} />
          <span className="truncate">{label}</span>
        </span>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
      </button>
    );
  }

  function renderSidebar() {
    return (
      <div className="flex h-full flex-col justify-between px-3 py-3.5">
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Top breadcrumb + language switcher */}
          <div className="mb-3 flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              aria-label={t('settingsModule.backHome')}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-[13px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Home className="h-4 w-4 shrink-0" strokeWidth={1.7} />
              <ChevronRight
                className={cn('h-3.5 w-3.5 shrink-0 opacity-60', isRtl && 'rotate-180')}
              />
              <span className="truncate text-[var(--ink-primary)]">
                {t('settingsModule.breadcrumb')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleLanguage}
              className="inline-flex h-6 shrink-0 items-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            >
              {t('settingsModule.switchLang')}
            </button>
          </div>

          {/* Search settings input */}
          <div className="relative mb-3">
            <Search
              className={cn(
                'pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]',
                isRtl ? 'right-2.5' : 'left-2.5'
              )}
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('settingsModule.searchPlaceholder')}
              aria-label={t('settingsModule.searchPlaceholder')}
              className={cn(
                'h-8 w-full rounded-lg bg-[var(--surface-hover)] text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--border-strong)]',
                isRtl ? 'pr-8 pl-7' : 'pl-8 pr-7'
              )}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('settingsModule.clearSearch')}
                className={cn(
                  'absolute top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]',
                  isRtl ? 'left-1.5' : 'right-1.5'
                )}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Scrollable navigation or live search results */}
          <nav
            aria-label={t('settingsModule.breadcrumb')}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto pe-0.5"
          >
            {query.trim() ? (
              searchResults.length === 0 ? (
                <div className="px-2 py-8 text-center text-[12.5px] text-[var(--ink-muted)]">
                  {t('settingsModule.noSearchResults')}
                </div>
              ) : (
                <div className="space-y-0.5">
                  {searchResults.map((entry) => {
                    const Icon = TAB_ICON_MAP[entry.tab] ?? Settings;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => selectTab(entry.tab)}
                        className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-start transition hover:bg-[var(--surface-hover)]"
                      >
                        <Icon
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                          strokeWidth={1.7}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                            {t(entry.titleKey)}
                          </div>
                          <div className="truncate text-[11px] text-[var(--ink-muted)]">
                            {t(entry.pathKey)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              <>
                {/* Account */}
                <div>
                  <div className="mb-1 flex items-center gap-1 px-2 text-[11.5px] font-medium text-[var(--ink-muted)]">
                    <span>{t('settingsModule.groups.account')}</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </div>
                  <div className="space-y-0.5">
                    {renderNavItem('profile', profileLabel, undefined, true)}
                    {renderNavItem('appearance', t('settingsModule.nav.appearance'), Palette)}
                    {renderNavItem('conversation', t('settingsModule.nav.conversation'), MessageSquare)}
                    {renderNavItem('hotkeys', t('settingsModule.nav.hotkeys'), Keyboard)}
                  </div>
                </div>

                {/* Agent */}
                <div>
                  <div className="mb-1 flex items-center gap-1 px-2 text-[11.5px] font-medium text-[var(--ink-muted)]">
                    <span>{t('settingsModule.groups.agent')}</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </div>
                  <div className="space-y-0.5">
                    {renderNavItem('provider', t('settingsModule.nav.provider'), Cpu)}
                    {renderNavItem('service-model', t('settingsModule.nav.serviceModel'), Sparkles)}
                    {renderExternalNavItem(t('settingsModule.nav.skills'), Layers, () =>
                      setActiveView('skills')
                    )}
                    {renderNavItem('tools', t('settingsModule.nav.tools'), Wrench)}
                    {renderNavItem('labels', t('settingsModule.nav.labels'), Tag)}
                    {renderNavItem('memory', t('settingsModule.nav.memory'), Brain)}
                  </div>
                </div>

                {/* Runtime */}
                <div>
                  <div className="mb-1 flex items-center gap-1 px-2 text-[11.5px] font-medium text-[var(--ink-muted)]">
                    <span>{t('settingsModule.groups.runtime')}</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </div>
                  <div className="space-y-0.5">
                    {renderNavItem('devices', t('settingsModule.nav.devices'), LaptopMinimal)}
                    {renderNavItem(
                      'subscription-accounts',
                      t('settingsModule.nav.subscriptionAccounts'),
                      Gauge
                    )}
                    {renderNavItem(
                      'environments-vault',
                      t('settingsModule.nav.environmentsVault'),
                      Box
                    )}
                  </div>
                </div>

                {/* Connections */}
                <div>
                  <div className="mb-1 flex items-center gap-1 px-2 text-[11.5px] font-medium text-[var(--ink-muted)]">
                    <span>{t('settingsModule.groups.connections')}</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </div>
                  <div className="space-y-0.5">
                    {renderExternalNavItem(t('settingsModule.nav.mcpServers'), Plug, () => {
                      setMarketTab('mcp');
                      setActiveView('market');
                    })}
                  </div>
                </div>

                {/* Data & developer */}
                <div>
                  <div className="mb-1 flex items-center gap-1 px-2 text-[11.5px] font-medium text-[var(--ink-muted)]">
                    <span>{t('settingsModule.groups.data')}</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </div>
                  <div className="space-y-0.5">
                    {renderNavItem('statistics', t('settingsModule.nav.statistics'), BarChart3)}
                    {renderNavItem('storage', t('settingsModule.nav.storage'), Database)}
                    {renderNavItem('trash', t('settingsModule.nav.trash'), Trash2)}
                  </div>
                </div>

                {/* System & developer (collapsed by default) */}
                <div>
                  <button
                    type="button"
                    aria-expanded={systemExpanded}
                    onClick={() => setSystemExpanded((v) => !v)}
                    className="mb-1 flex w-full items-center gap-1 px-2 py-0.5 text-[11.5px] font-medium text-[var(--ink-muted)] transition hover:text-[var(--ink-primary)]"
                  >
                    <span>{t('settingsModule.groups.system')}</span>
                    <ChevronRight
                      className={cn(
                        'h-3 w-3 opacity-70 transition-transform',
                        systemExpanded && 'rotate-90',
                        isRtl && !systemExpanded && 'rotate-180'
                      )}
                    />
                  </button>
                  {systemExpanded && (
                    <div className="space-y-0.5">
                      {renderNavItem('oauth-apps', t('settingsModule.nav.oauthApps'), AppWindow)}
                      {renderNavItem('labs', t('settingsModule.nav.labs'), FlaskConical)}
                      {renderNavItem('about', t('settingsModule.nav.about'), Info)}
                    </div>
                  )}
                </div>
              </>
            )}
          </nav>
        </div>

        {/* Footer icons */}
        <div className="flex items-center gap-1 pt-2.5">
          <button
            type="button"
            onClick={() => setModal('help', true)}
            aria-label={t('settingsModule.help')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => selectTab('profile')}
            aria-label={t('settingsModule.settings')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    );
  }

  function renderActiveSection() {
    switch (activeSettingsTab) {
      case 'profile':
        return <ProfileSection />;
      case 'appearance':
        return <AppearanceSection />;
      case 'conversation':
        return <ConversationSection />;
      case 'hotkeys':
        return <HotkeysSection />;
      case 'provider':
        return <ProviderSection />;
      case 'service-model':
        return <ServiceModelSection />;
      case 'tools':
        return <ToolsSection />;
      case 'labels':
        return <LabelsSection />;
      case 'memory':
        return <MemorySettingsSection />;
      case 'devices':
        return <DevicesSection />;
      case 'subscription-accounts':
        return <SubscriptionAccountsSection />;
      case 'environments-vault':
        return <EnvironmentsVaultSection />;
      case 'statistics':
        return <StatisticsSection />;
      case 'storage':
        return <StorageSection />;
      case 'trash':
        return <TrashSection />;
      case 'oauth-apps':
        return <OAuthAppsSection />;
      case 'labs':
        return <LabsSection />;
      case 'about':
        return <AboutSection />;
    }
  }

  const isProviderTab = activeSettingsTab === 'provider';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="flex h-full w-full bg-[var(--surface-sidebar)]"
    >
      {/* Desktop settings sidebar */}
      <aside className="hidden w-[228px] shrink-0 lg:block">{renderSidebar()}</aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/35 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="h-full w-[256px] bg-[var(--surface-sidebar)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end px-3 pt-2.5">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={t('settingsModule.close')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100%-42px)]">{renderSidebar()}</div>
          </aside>
        </div>
      )}

      {/* Main rounded pane */}
      <div className="flex min-w-0 flex-1 flex-col p-0 lg:p-2">
        <div className="flex h-full min-w-0 flex-col overflow-hidden bg-[var(--surface-card)] lg:rounded-2xl lg:border lg:border-[var(--border-hairline)]">
          {/* Mobile header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t('settingsModule.breadcrumb')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
              {pageTitleMap[activeSettingsTab]}
            </span>
            <button
              type="button"
              onClick={() => setActiveView('home')}
              aria-label={t('settingsModule.backHome')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              <Home className="h-4 w-4" />
            </button>
          </div>

          {isProviderTab ? (
            <div className="min-h-0 flex-1">{renderActiveSection()}</div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8">
              <div className="mx-auto max-w-[920px]">
                <h1 className="mb-5 hidden text-center text-[15px] font-semibold text-[var(--ink-primary)] lg:block">
                  {pageTitleMap[activeSettingsTab]}
                </h1>
                {renderActiveSection()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
