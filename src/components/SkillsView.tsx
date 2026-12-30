/**
 * @file src/components/SkillsView.tsx
 * @description Two-pane Skills workspace matching 07-skills reference screens:
 * Library (with Assistants count expansion, Grid/List toggle, search, agent assignment),
 * Install skills (32 Marketplace categories + Import skill dropdown), and ImportSkillModal.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpLeft,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileUp,
  GitBranch,
  HelpCircle,
  Languages,
  LayoutGrid,
  Link2,
  List,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import '../features/skills/i18n';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { cn } from '../utils/cn';
import { AxozLogo } from './BrandMarks';
import { ImportSkillModal } from '../features/skills/components/ImportSkillModal';
import {
  SKILL_INSTALL_CATEGORIES,
  countSkillsForAgent,
  filterSkillCategories,
  filterSkillsByView,
  type SkillImportTab,
} from '../features/skills/skillsLogic';

type SkillsPane = 'library' | 'install';

export function SkillsView() {
  const { t, i18n } = useTranslation();
  const locale: 'ar' | 'en' = i18n.language?.startsWith('en') ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const {
    skills,
    agents,
    toggleSkill,
    toggleSkillAgent,
    addSkill,
    deleteSkill,
    useSkillInComposer,
    setActiveView,
    setModal,
    showToast,
  } = useWorkspaceStore();

  const [pane, setPane] = useState<SkillsPane>('library');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [agentsExpanded, setAgentsExpanded] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [query, setQuery] = useState('');
  const [installQuery, setInstallQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);

  const [importMenuOpen, setImportMenuOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importInitialTab, setImportInitialTab] = useState<SkillImportTab>('github');

  // Inline custom skill form state
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(SKILL_INSTALL_CATEGORIES[4].labelEn);
  const [description, setDescription] = useState('');
  const [promptTemplate, setPromptTemplate] = useState('');
  const [error, setError] = useState('');

  const importMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!importMenuOpen) return;
    function onOutside(event: MouseEvent) {
      if (importMenuRef.current && !importMenuRef.current.contains(event.target as Node)) {
        setImportMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [importMenuOpen]);

  const filteredSkills = filterSkillsByView({
    skills,
    query,
    selectedAgentId,
  });

  const filteredCategories = filterSkillCategories(SKILL_INSTALL_CATEGORIES, installQuery);
  const selectedAgent = selectedAgentId ? agents.find((a) => a.id === selectedAgentId) ?? null : null;

  const openImportModal = (tab: SkillImportTab) => {
    setImportInitialTab(tab);
    setImportMenuOpen(false);
    setImportModalOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !promptTemplate.trim()) {
      setError(t('skillsModule.createError'));
      return;
    }
    addSkill({
      name: name.trim(),
      category,
      description: description.trim() || name.trim(),
      promptTemplate: promptTemplate.trim(),
      enabled: true,
      agentIds: selectedAgentId ? [selectedAgentId] : [],
      source: 'custom',
    });
    setName('');
    setDescription('');
    setPromptTemplate('');
    setError('');
    setShowForm(false);
  };

  const handleImported = (draft: Parameters<typeof addSkill>[0]) => {
    addSkill(draft);
    showToast(t('skillsModule.import.importedToast', { name: draft.name }));
    setPane('library');
    setSelectedAgentId(null);
  };

  const toggleLocale = () => {
    i18n.changeLanguage(locale === 'ar' ? 'en' : 'ar');
  };

  const headerTitle =
    pane === 'install'
      ? t('skillsModule.installSkills')
      : selectedAgent
        ? selectedAgent.name
        : t('skillsModule.library');

  const headerCount =
    pane === 'install' ? null : selectedAgent ? countSkillsForAgent(skills, selectedAgent.id) : skills.length;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--surface-sidebar)] px-2.5 py-3">
      {/* Back + Title */}
      <button
        type="button"
        onClick={() => setActiveView('home')}
        className="mb-3 flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13.5px] font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
      >
        {isRtl ? (
          <ChevronRight className="h-4 w-4 text-[var(--ink-muted)]" />
        ) : (
          <ChevronLeft className="h-4 w-4 text-[var(--ink-muted)]" />
        )}
        <span>{t('skillsModule.title')}</span>
      </button>

      {/* Primary Links */}
      <nav className="space-y-0.5">
        <button
          type="button"
          onClick={() => {
            setPane('library');
            setSelectedAgentId(null);
            setMobileSidebarOpen(false);
          }}
          className={cn(
            'flex h-8.5 w-full items-center justify-between rounded-lg px-2.5 text-[13px] transition',
            pane === 'library' && selectedAgentId === null
              ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          )}
        >
          <span className="inline-flex items-center gap-2.5">
            <Box className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>{t('skillsModule.library')}</span>
          </span>
          <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">{skills.length}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPane('install');
            setSelectedAgentId(null);
            setMobileSidebarOpen(false);
          }}
          className={cn(
            'flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition',
            pane === 'install'
              ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          )}
        >
          <Store className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{t('skillsModule.installSkills')}</span>
        </button>
      </nav>

      {/* Assistants Section with collapsible N more */}
      <div className="mt-5 flex-1 overflow-y-auto">
        <div className="mb-1.5 px-2.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
          {t('skillsModule.assistants')}
        </div>

        {!agentsExpanded ? (
          <button
            type="button"
            onClick={() => setAgentsExpanded(true)}
            aria-expanded={false}
            className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-[12.5px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <span>{t('skillsModule.moreAgents', { count: agents.length })}</span>
          </button>
        ) : (
          <div className="space-y-0.5">
            {agents.map((agent) => {
              const count = countSkillsForAgent(skills, agent.id);
              const active = pane === 'library' && selectedAgentId === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => {
                    setPane('library');
                    setSelectedAgentId(agent.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={cn(
                    'flex h-8.5 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-[12.5px] transition',
                    active
                      ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AxozLogo color={agent.color} size="xs" />
                    <span dir="auto" className="truncate">
                      {agent.name}
                    </span>
                  </span>
                  <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">{count}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setAgentsExpanded(false)}
              className="mt-1 flex h-7 w-full items-center gap-2 rounded-lg px-2.5 text-[11.5px] text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <span>{t('skillsModule.lessAgents')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Utilities */}
      <div className="mt-auto flex items-center gap-1 border-t border-[var(--border-hairline)]/60 pt-2">
        <button
          type="button"
          onClick={() => setModal('help', true)}
          aria-label="Help center"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => setModal('settings', true)}
          aria-label="Settings"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Settings className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative flex h-full w-full overflow-hidden bg-[var(--surface-sidebar)]">
      {/* Desktop Sidebar */}
      <aside className="hidden h-full w-[240px] shrink-0 border-e border-[var(--border-hairline)] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: isRtl ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? '100%' : '-100%' }}
              transition={{ duration: 0.2 }}
              className="fixed inset-y-0 start-0 z-50 w-[256px] border-e border-[var(--border-hairline)] shadow-xl lg:hidden"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Surface */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)] lg:rounded-ss-2xl lg:border-s lg:border-t lg:border-[var(--border-hairline)]">
        {/* Header */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label={t('skillsModule.title')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>

            <h1 dir="auto" className="truncate text-[14.5px] font-semibold text-[var(--ink-primary)]">
              {headerTitle}
            </h1>
            {headerCount !== null && (
              <span className="text-[13px] font-medium text-[var(--ink-muted)] tabular-nums">
                {headerCount}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {pane === 'library' && (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3 text-[12.5px] font-medium text-white transition hover:bg-[#e85d00] whitespace-nowrap"
              >
                {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{showForm ? t('skillsModule.cancel') : t('skillsModule.newSkill')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleLocale}
              aria-label="Toggle language"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11px] font-semibold text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{locale === 'ar' ? 'EN' : 'AR'}</span>
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {pane === 'install' ? (
            <div className="mx-auto max-w-[960px]">
              {/* Install Skills Toolbar */}
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={installQuery}
                    onChange={(e) => setInstallQuery(e.target.value)}
                    placeholder={t('skillsModule.searchSkills')}
                    aria-label={t('skillsModule.searchSkills')}
                    className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:bg-[var(--surface-card)] focus:outline-none"
                  />
                </div>

                {/* Import skill dropdown matching 1-install-page + 1-menu */}
                <div className="relative" ref={importMenuRef}>
                  <button
                    type="button"
                    onClick={() => setImportMenuOpen((prev) => !prev)}
                    aria-expanded={importMenuOpen}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] whitespace-nowrap"
                  >
                    <span>{t('skillsModule.importSkill')}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  </button>

                  {importMenuOpen && (
                    <div className="popover-surface absolute end-0 top-full z-40 mt-1.5 w-44 rounded-xl p-1.5">
                      <button
                        type="button"
                        onClick={() => openImportModal('github')}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <GitBranch className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                        <span>{t('skillsModule.import.tabGithub')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openImportModal('link')}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <Link2 className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                        <span>{t('skillsModule.import.tabLink')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openImportModal('file')}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <FileUp className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                        <span>{t('skillsModule.import.tabFile')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 32 Skill Categories List */}
              <div className="divide-y divide-[var(--border-hairline)]">
                {filteredCategories.map((cat) => {
                  const isOpen = expandedCategoryId === cat.id;
                  const label = locale === 'ar' ? cat.labelAr : cat.labelEn;
                  return (
                    <div key={cat.id}>
                      <button
                        type="button"
                        onClick={() => setExpandedCategoryId(isOpen ? null : cat.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-3 py-4 text-start transition hover:bg-[var(--surface-subtle)]/70 px-1 rounded-lg"
                      >
                        <span className="text-[14px] font-semibold text-[var(--ink-primary)]">
                          {label}
                        </span>
                        {isRtl ? (
                          <ChevronLeft
                            className={cn(
                              'h-4 w-4 text-[var(--ink-muted)] transition-transform',
                              isOpen && '-rotate-90'
                            )}
                          />
                        ) : (
                          <ChevronRight
                            className={cn(
                              'h-4 w-4 text-[var(--ink-muted)] transition-transform',
                              isOpen && 'rotate-90'
                            )}
                          />
                        )}
                      </button>

                      {isOpen && (
                        <div className="mb-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 p-4">
                          <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                            {t('skillsModule.categoryEmptyHint')}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => openImportModal('github')}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3 text-[12px] font-medium text-[var(--surface-card)] hover:opacity-90"
                            >
                              <GitBranch className="h-3.5 w-3.5" />
                              <span>{t('skillsModule.import.tabGithub')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openImportModal('link')}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                            >
                              <Link2 className="h-3.5 w-3.5" />
                              <span>{t('skillsModule.import.tabLink')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openImportModal('file')}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                            >
                              <FileUp className="h-3.5 w-3.5" />
                              <span>{t('skillsModule.import.tabFile')}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[1040px]">
              {/* Inline Create Custom Skill Form */}
              <AnimatePresence>
                {showForm && (
                  <motion.form
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.16 }}
                    onSubmit={handleCreate}
                    className="mb-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-5 space-y-4"
                  >
                    <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                      {t('skillsModule.createModalTitle')}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="skill-create-name"
                          className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]"
                        >
                          {t('skillsModule.nameLabel')}
                        </label>
                        <input
                          id="skill-create-name"
                          type="text"
                          dir="auto"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (error) setError('');
                          }}
                          placeholder={t('skillsModule.namePlaceholder')}
                          className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="skill-create-category"
                          className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]"
                        >
                          {t('skillsModule.categoryLabel')}
                        </label>
                        <select
                          id="skill-create-category"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                        >
                          {SKILL_INSTALL_CATEGORIES.map((cat) => (
                            <option key={cat.id} value={locale === 'ar' ? cat.labelAr : cat.labelEn}>
                              {locale === 'ar' ? cat.labelAr : cat.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="skill-create-desc"
                          className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]"
                        >
                          {t('skillsModule.descriptionLabel')}
                        </label>
                        <input
                          id="skill-create-desc"
                          type="text"
                          dir="auto"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder={t('skillsModule.descriptionPlaceholder')}
                          className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="skill-create-prompt"
                          className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]"
                        >
                          {t('skillsModule.promptLabel')}
                        </label>
                        <textarea
                          id="skill-create-prompt"
                          dir="auto"
                          value={promptTemplate}
                          onChange={(e) => {
                            setPromptTemplate(e.target.value);
                            if (error) setError('');
                          }}
                          rows={2}
                          placeholder={t('skillsModule.promptPlaceholder')}
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                        />
                        {error && (
                          <p role="alert" className="mt-1 text-[12px] text-rose-600">
                            {error}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowForm(false)}
                        className="h-9 rounded-xl px-4 text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                      >
                        {t('skillsModule.cancel')}
                      </button>
                      <button
                        type="submit"
                        className="h-9 rounded-xl bg-[#FF6700] px-5 text-[13px] font-medium text-white hover:bg-[#e85d00]"
                      >
                        {t('skillsModule.addSkill')}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Toolbar: Search + Grid/List Toggle */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('skillsModule.searchSkills')}
                    aria-label={t('skillsModule.searchSkills')}
                    className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>

                <div className="inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-sidebar)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label={t('skillsModule.gridView')}
                    aria-pressed={viewMode === 'grid'}
                    className={cn(
                      'inline-flex h-7 w-8 items-center justify-center rounded-lg transition',
                      viewMode === 'grid'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label={t('skillsModule.listView')}
                    aria-pressed={viewMode === 'list'}
                    className={cn(
                      'inline-flex h-7 w-8 items-center justify-center rounded-lg transition',
                      viewMode === 'list'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Empty State or Skills Grid/List */}
              {filteredSkills.length === 0 ? (
                <div className="flex min-h-[360px] flex-col items-center justify-center px-4 text-center">
                  <Box className="h-9 w-9 text-[var(--ink-muted)]/60" strokeWidth={1.5} />
                  <p className="mt-3 max-w-xs text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
                    {query.trim()
                      ? t('skillsModule.emptySearchDesc')
                      : selectedAgent
                        ? t('skillsModule.emptyAgentDesc')
                        : t('skillsModule.emptyLibraryDesc')}
                  </p>
                  {!query.trim() && (
                    <button
                      type="button"
                      onClick={() => setPane('install')}
                      className="mt-5 inline-flex h-9 items-center justify-center rounded-xl bg-[var(--ink-primary)] px-4 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
                    >
                      {t('skillsModule.installSkills')}
                    </button>
                  )}
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredSkills.map((skill) => (
                    <article
                      key={skill.id}
                      className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 transition hover:border-[var(--border-strong)]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 dir="auto" className="truncate text-[14.5px] font-semibold text-[var(--ink-primary)]">
                              {skill.name}
                            </h2>
                            <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
                              {skill.category} · {t('skillsModule.usageCount', { count: skill.usageCount })}
                            </div>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={skill.enabled}
                            aria-label={t('skillsModule.enableSkill')}
                            onClick={() => toggleSkill(skill.id)}
                            className={cn(
                              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors',
                              skill.enabled ? 'justify-end bg-[#FF6700]' : 'justify-start bg-[var(--border-strong)]'
                            )}
                          >
                            <span className="inline-block h-4 w-4 rounded-full bg-white shadow transition-transform" />
                          </button>
                        </div>

                        <p dir="auto" className="mt-2.5 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                          {skill.description}
                        </p>

                        {/* Assign Agents row */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {agents.map((agent) => {
                            const assigned = Array.isArray(skill.agentIds) && skill.agentIds.includes(agent.id);
                            return (
                              <button
                                key={agent.id}
                                type="button"
                                onClick={() => toggleSkillAgent(skill.id, agent.id)}
                                aria-pressed={assigned}
                                aria-label={t('skillsModule.assignAgentAria', { name: agent.name })}
                                className={cn(
                                  'inline-flex h-6 items-center gap-1 rounded-md border px-1.5 text-[11px] transition',
                                  assigned
                                    ? 'border-[#FF6700]/40 bg-[#FF6700]/10 font-medium text-[#FF6700]'
                                    : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                                )}
                              >
                                <AxozLogo color={agent.color} size="xs" />
                                <span dir="auto" className="max-w-[90px] truncate">
                                  {agent.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5">
                        <button
                          type="button"
                          onClick={() => useSkillInComposer(skill)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[#FF6700]"
                        >
                          <span>{t('skillsModule.trySkill')}</span>
                          <ArrowUpLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-90" />
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteSkill(skill.id)}
                          aria-label={t('skillsModule.deleteSkill')}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                  {filteredSkills.map((skill) => (
                    <div
                      key={skill.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-1 py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 dir="auto" className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                            {skill.name}
                          </h2>
                          <span className="text-[12px] text-[var(--ink-muted)]">
                            {skill.category} · {t('skillsModule.usageCount', { count: skill.usageCount })}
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
                            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-150',
                            skill.enabled ? 'justify-end bg-[#FF6700]' : 'justify-start bg-[var(--border-strong)]'
                          )}
                        >
                          <span className="inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150" />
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
            </div>
          )}
        </div>
      </div>

      {/* Shared Import Skill Modal */}
      <ImportSkillModal
        open={importModalOpen}
        initialTab={importInitialTab}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImported}
      />
    </div>
  );
}
