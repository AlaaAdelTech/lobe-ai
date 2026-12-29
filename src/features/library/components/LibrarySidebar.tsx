/**
 * @file src/features/library/components/LibrarySidebar.tsx
 * @description Sub-sidebars for the Library module:
 * 1) Primary Library navigation sidebar with hover My docs actions and doc context menu.
 * 2) Knowledge Base detail sidebar with KB switcher, search, sort, add, and file tree.
 * 3) Floating My docs slide-over panel with sort and close controls.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Copy,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  HelpCircle,
  Home,
  MoreHorizontal,
  Paperclip,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Settings,
  SquareArrowOutUpRight,
  SquarePen,
  Star,
  Trash2,
  X,
  ClipboardList,
  Library as LibraryIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../../utils/cn';
import { sortLibraryDocs } from '../libraryLogic';
import type {
  DriveFileItem,
  KnowledgeBaseFolder,
  KnowledgeBaseItem,
  LibraryDoc,
  LibrarySection,
  LibrarySortConfig,
  LibraryTabKind,
} from '../types';
import { KnowledgeBaseIcon, LibraryAddMenu, LibrarySortPopover } from './LibraryPrimitives';

interface LibrarySidebarProps {
  activeTarget: LibraryTabKind;
  isRtl: boolean;
  docs: LibraryDoc[];
  knowledgeBases: KnowledgeBaseItem[];
  kbFolders: KnowledgeBaseFolder[];
  driveFiles: DriveFileItem[];
  docsSort: LibrarySortConfig;
  kbSort: LibrarySortConfig;
  onChangeDocsSort: (sort: LibrarySortConfig) => void;
  onChangeKbSort: (sort: LibrarySortConfig) => void;
  onGoHomeWorkspace: () => void;
  onSelectSection: (section: LibrarySection) => void;
  onOpenDoc: (docId: string, inNewTab?: boolean) => void;
  onCreateDoc: (kbId?: string | null) => void;
  onRenameDoc: (docId: string, title: string) => void;
  onDuplicateDoc: (docId: string) => void;
  onToggleFavoriteDoc: (docId: string) => void;
  onDeleteDoc: (docId: string) => void;
  onOpenKb: (kbId: string, showSettings?: boolean) => void;
  onToggleFavoriteKb: (kbId: string) => void;
  onCreateKbFolder: (kbId: string) => void;
  onUploadFile: (kbId: string | null) => void;
  onUploadFolder: (kbId: string | null) => void;
  onConnectNotion: (kbId: string) => void;
  onOpenMyDocsPanel: () => void;
  onOpenHelp?: () => void;
  onOpenSettings?: () => void;
  onCloseMobile?: () => void;
}

export function LibrarySidebar({
  activeTarget,
  isRtl,
  docs,
  knowledgeBases,
  kbFolders,
  driveFiles,
  docsSort,
  kbSort,
  onChangeDocsSort,
  onChangeKbSort,
  onGoHomeWorkspace,
  onSelectSection,
  onOpenDoc,
  onCreateDoc,
  onRenameDoc,
  onDuplicateDoc,
  onToggleFavoriteDoc,
  onDeleteDoc,
  onOpenKb,
  onToggleFavoriteKb,
  onCreateKbFolder,
  onUploadFile,
  onUploadFolder,
  onConnectNotion,
  onOpenMyDocsPanel,
  onOpenHelp,
  onOpenSettings,
  onCloseMobile,
}: LibrarySidebarProps) {
  const { t } = useTranslation();
  const [recentKbsOpen, setRecentKbsOpen] = useState(true);
  const [myDocsOpen, setMyDocsOpen] = useState(true);
  const [docMenuId, setDocMenuId] = useState<string | null>(null);
  const [renamingDocId, setRenamingDocId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [kbSwitcherOpen, setKbSwitcherOpen] = useState(false);
  const [kbSearch, setKbSearch] = useState('');

  const menuRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);
  const kbSearchRef = useRef<HTMLInputElement>(null);

  const activeKb =
    activeTarget.type === 'kb'
      ? knowledgeBases.find((kb) => kb.id === activeTarget.kbId) ?? null
      : null;

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setDocMenuId(null);
      }
      if (switcherRef.current && !switcherRef.current.contains(target)) {
        setKbSwitcherOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Ctrl/Cmd + J focuses KB sidebar search input
  useEffect(() => {
    if (!activeKb) return;
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault();
        kbSearchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeKb]);

  const sortLabels = {
    sortTrigger: t('libraryModule.sort.trigger'),
    sortBy: t('libraryModule.sort.sortBy'),
    custom: t('libraryModule.sort.custom'),
    name: t('libraryModule.sort.name'),
    date: t('libraryModule.sort.date'),
    size: t('libraryModule.sort.size'),
    direction: t('libraryModule.sort.direction'),
    asc: t('libraryModule.sort.asc'),
    desc: t('libraryModule.sort.desc'),
  };

  const commitRename = (docId: string) => {
    const clean = renameDraft.trim();
    if (clean) onRenameDoc(docId, clean);
    setRenamingDocId(null);
  };

  // Dedicated Knowledge Base Sidebar mode
  if (activeKb) {
    const kbFiles = driveFiles.filter((f) => f.kbId === activeKb.id);
    const kbDocs = docs.filter((d) => d.kbId === activeKb.id);
    const folders = kbFolders.filter((f) => f.kbId === activeKb.id);
    const needle = kbSearch.trim().toLowerCase();

    const filteredFolders = folders.filter((f) => !needle || f.name.toLowerCase().includes(needle));
    const filteredDocs = kbDocs.filter((d) => !needle || d.title.toLowerCase().includes(needle));
    const filteredFiles = kbFiles.filter((f) => !needle || f.name.toLowerCase().includes(needle));
    const hasItems = filteredFolders.length > 0 || filteredDocs.length > 0 || filteredFiles.length > 0;
    const isTotallyEmpty = folders.length === 0 && kbDocs.length === 0 && kbFiles.length === 0;

    return (
      <div className="flex h-full w-full flex-col bg-[var(--surface-sidebar)] text-[var(--ink-primary)] select-none">
        {/* KB top header with back button, switcher, star, settings */}
        <div className="flex h-12 shrink-0 items-center justify-between gap-1 px-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectSection('kbs')}
              aria-label={t('libraryModule.common.back')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              {isRtl ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>

            <div className="relative min-w-0 flex-1" ref={switcherRef}>
              <button
                type="button"
                onClick={() => setKbSwitcherOpen((prev) => !prev)}
                className="flex max-w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-[13.5px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                <KnowledgeBaseIcon className="h-4 w-4" />
                <span className="truncate">{activeKb.name}</span>
                <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              </button>

              {kbSwitcherOpen && (
                <div className="popover-surface absolute start-0 top-full z-50 mt-1 w-52 rounded-xl p-1.5">
                  {knowledgeBases.map((kb) => (
                    <button
                      key={kb.id}
                      type="button"
                      onClick={() => {
                        onOpenKb(kb.id, false);
                        setKbSwitcherOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] transition',
                        kb.id === activeKb.id
                          ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <KnowledgeBaseIcon className="h-3.5 w-3.5" />
                      <span className="truncate">{kb.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => onToggleFavoriteKb(activeKb.id)}
              aria-label={t('libraryModule.docMenu.addFavorite')}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Star
                className={cn('h-3.5 w-3.5', activeKb.favorite && 'fill-amber-400 text-amber-500')}
                strokeWidth={1.8}
              />
            </button>
            <button
              type="button"
              onClick={() => onOpenKb(activeKb.id, true)}
              aria-label={t('libraryModule.kb.settings')}
              className={cn(
                'inline-flex h-7 w-7 items-center justify-center rounded-lg transition',
                activeTarget.type === 'kb' && activeTarget.showSettings
                  ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              )}
            >
              <Settings className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {/* Search + Sort + Add row */}
        <div className="flex shrink-0 items-center gap-1.5 px-2.5 pb-3">
          <div className="flex h-8 flex-1 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-active)]/50 px-2.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
            <input
              ref={kbSearchRef}
              type="text"
              value={kbSearch}
              onChange={(e) => setKbSearch(e.target.value)}
              placeholder={t('libraryModule.common.search')}
              className="w-full min-w-0 bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            <span className="hidden shrink-0 rounded bg-[var(--surface-active)] px-1 py-0.5 font-mono text-[10px] text-[var(--ink-muted)] sm:inline">
              Ctrl J
            </span>
          </div>

          <LibrarySortPopover
            value={kbSort}
            onChange={onChangeKbSort}
            isRtl={isRtl}
            labels={sortLabels}
            compact
          />

          <button
            type="button"
            onClick={() => onCreateDoc(activeKb.id)}
            aria-label={t('libraryModule.addMenu.newPage')}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* KB Tree or Empty State */}
        <div className="flex flex-1 flex-col overflow-y-auto px-2.5 pb-4">
          {isTotallyEmpty ? (
            <div className="flex flex-1 flex-col items-center justify-center px-3 text-center">
              <FolderPlus className="mb-2.5 h-8 w-8 text-[var(--ink-muted)]/70" strokeWidth={1.6} />
              <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {t('libraryModule.kb.nothingHereTitle')}
              </p>
              <p className="mt-1 text-[12px] text-[var(--ink-muted)]">
                {t('libraryModule.kb.nothingHereDesc')}
              </p>
              <div className="mt-4">
                <LibraryAddMenu
                  label={t('libraryModule.common.add')}
                  newPageLabel={t('libraryModule.addMenu.newPage')}
                  newFolderLabel={t('libraryModule.addMenu.newFolder')}
                  uploadFileLabel={t('libraryModule.addMenu.uploadFile')}
                  uploadFolderLabel={t('libraryModule.addMenu.uploadFolder')}
                  connectLabel={t('libraryModule.addMenu.connect')}
                  onNewPage={() => onCreateDoc(activeKb.id)}
                  onNewFolder={() => onCreateKbFolder(activeKb.id)}
                  onUploadFile={() => onUploadFile(activeKb.id)}
                  onUploadFolder={() => onUploadFolder(activeKb.id)}
                  onConnectNotion={() => onConnectNotion(activeKb.id)}
                  showConnect
                />
              </div>
            </div>
          ) : !hasItems ? (
            <p className="px-2 py-8 text-center text-[12px] text-[var(--ink-muted)]">
              {t('libraryModule.kb.noResults')}
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredFolders.map((folder) => (
                <div
                  key={folder.id}
                  className="flex h-8 items-center gap-2 rounded-lg px-2 text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Folder className="h-4 w-4 shrink-0 text-[#1d78f2]" strokeWidth={1.75} />
                  <span className="truncate">{folder.name}</span>
                </div>
              ))}
              {filteredDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onOpenDoc(doc.id)}
                  className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-start text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <FileText className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
                  <span className="truncate">{doc.title}</span>
                </button>
              ))}
              {filteredFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex h-8 items-center gap-2 rounded-lg px-2 text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  <Paperclip className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  <span className="truncate">{file.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Primary Library Sidebar mode
  const navItems: Array<{ id: LibrarySection; label: string; icon: typeof Home }> = [
    { id: 'home', label: t('libraryModule.common.home'), icon: Home },
    { id: 'drive', label: t('libraryModule.common.drive'), icon: HardDrive },
    { id: 'kbs', label: t('libraryModule.common.kbs'), icon: LibraryIcon },
    { id: 'works', label: t('libraryModule.common.works'), icon: ClipboardList },
    { id: 'attachments', label: t('libraryModule.common.attachments'), icon: Paperclip },
  ];

  const myDocs = sortLibraryDocs(
    docs.filter((doc) => doc.kbId === null),
    docsSort
  );
  const recentKbs = knowledgeBases.filter((kb) => !kb.isAgentKb).slice(0, 4);

  return (
    <div className="flex h-full w-full flex-col bg-[var(--surface-sidebar)] text-[var(--ink-primary)] select-none">
      {/* Breadcrumb header: Home > Library */}
      <div className="flex h-11 shrink-0 items-center justify-between px-3">
        <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-[var(--ink-muted)]">
          <button
            type="button"
            onClick={onGoHomeWorkspace}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            aria-label={isRtl ? 'العودة إلى الرئيسية' : 'Back to Zinok home'}
            title={isRtl ? 'العودة إلى الرئيسية' : 'Back to Zinok home'}
          >
            <Home className="h-3.5 w-3.5" strokeWidth={1.8} />
          </button>
          <span aria-hidden="true">{isRtl ? '‹' : '›'}</span>
          <span className="truncate font-medium text-[var(--ink-secondary)]">
            {t('libraryModule.common.library')}
          </span>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t('libraryModule.common.close')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable navigation sections */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-4">
        <nav className="space-y-0.5" aria-label={t('libraryModule.common.library')}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTarget.type === 'section' && activeTarget.section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={cn(
                  'flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-start text-[13px] transition-colors',
                  active
                    ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                    : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Icon
                  className={cn(
                    'h-[16px] w-[16px] shrink-0',
                    active ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                  )}
                  strokeWidth={active ? 2 : 1.75}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Recent knowledge bases */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setRecentKbsOpen((prev) => !prev)}
            className="mb-1 flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]"
          >
            <span>{t('libraryModule.nav.recentKbs')}</span>
            <ChevronDown
              className={cn(
                'h-3 w-3 transition-transform',
                !recentKbsOpen && (isRtl ? 'rotate-90' : '-rotate-90')
              )}
            />
          </button>

          {recentKbsOpen && (
            <div className="space-y-0.5">
              {recentKbs.map((kb) => (
                <button
                  key={kb.id}
                  type="button"
                  onClick={() => onOpenKb(kb.id, false)}
                  className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[13px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <KnowledgeBaseIcon className="h-4 w-4" />
                  <span className="truncate">{kb.name}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => onSelectSection('kbs')}
                className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12.5px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] rtl:rotate-180" />
                <span className="truncate">{t('libraryModule.nav.allKbs')}</span>
              </button>
            </div>
          )}
        </div>

        {/* My docs section with hover action bar */}
        <div className="mt-5">
          <div className="group/mydocs mb-1 flex items-center justify-between gap-1 rounded-lg px-2 py-1 transition-colors hover:bg-[var(--surface-hover)]">
            <button
              type="button"
              onClick={() => setMyDocsOpen((prev) => !prev)}
              className="flex min-w-0 flex-1 items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink-muted)] group-hover/mydocs:text-[var(--ink-secondary)]"
            >
              <span className="truncate">{t('libraryModule.nav.myDocs')}</span>
              <ChevronDown
                className={cn(
                  'h-3 w-3 shrink-0 transition-transform',
                  !myDocsOpen && (isRtl ? 'rotate-90' : '-rotate-90')
                )}
              />
            </button>

            <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/mydocs:opacity-100 focus-within:opacity-100">
              <LibrarySortPopover
                value={docsSort}
                onChange={onChangeDocsSort}
                isRtl={isRtl}
                labels={sortLabels}
                compact
              />
              <button
                type="button"
                onClick={onOpenMyDocsPanel}
                aria-label={t('libraryModule.nav.openPanel')}
                title={t('libraryModule.nav.openPanel')}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]"
              >
                <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onCreateDoc(null)}
                aria-label={t('libraryModule.nav.newDoc')}
                title={t('libraryModule.nav.newDoc')}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]"
              >
                <SquarePen className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {myDocsOpen && (
            <div className="space-y-0.5">
              {myDocs.length === 0 ? (
                <p className="px-2.5 py-2 text-[12px] text-[var(--ink-muted)]">
                  {t('libraryModule.nav.noDocs')}
                </p>
              ) : (
                myDocs.map((doc) => {
                  const isActive = activeTarget.type === 'doc' && activeTarget.docId === doc.id;
                  const menuOpen = docMenuId === doc.id;
                  const isRenaming = renamingDocId === doc.id;

                  return (
                    <div
                      key={doc.id}
                      className={cn(
                        'group/doc relative flex h-8 items-center justify-between gap-1 rounded-lg px-2 transition-colors',
                        isActive
                          ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      {isRenaming ? (
                        <input
                          type="text"
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => commitRename(doc.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(doc.id);
                            if (e.key === 'Escape') setRenamingDocId(null);
                          }}
                          className="w-full rounded border border-[#FF6700] bg-[var(--surface-card)] px-1.5 py-0.5 text-[12.5px] text-[var(--ink-primary)] focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenDoc(doc.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-start text-[12.5px]"
                        >
                          <FileText
                            className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">{doc.title}</span>
                        </button>
                      )}

                      {!isRenaming && (
                        <div className="relative shrink-0" ref={menuOpen ? menuRef : undefined}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDocMenuId((curr) => (curr === doc.id ? null : doc.id));
                            }}
                            aria-label={`${doc.title} options`}
                            className={cn(
                              'inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]',
                              menuOpen
                                ? 'opacity-100 bg-[var(--surface-active)]'
                                : 'opacity-0 group-hover/doc:opacity-100 focus:opacity-100'
                            )}
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </button>

                          {menuOpen && (
                            <div className="popover-surface absolute start-0 top-full z-50 mt-1 w-48 rounded-xl p-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setDocMenuId(null);
                                  onOpenDoc(doc.id, true);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <SquareArrowOutUpRight className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                                <span>{t('libraryModule.docMenu.openInNewTab')}</span>
                              </button>

                              <div className="my-1 border-t border-[var(--border-hairline)]" />

                              <button
                                type="button"
                                onClick={() => {
                                  setDocMenuId(null);
                                  onToggleFavoriteDoc(doc.id);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <Star
                                  className={cn(
                                    'h-3.5 w-3.5 text-[var(--ink-secondary)]',
                                    doc.favorite && 'fill-amber-400 text-amber-500'
                                  )}
                                />
                                <span>
                                  {doc.favorite
                                    ? t('libraryModule.docMenu.removeFavorite')
                                    : t('libraryModule.docMenu.addFavorite')}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDocMenuId(null);
                                  setRenameDraft(doc.title);
                                  setRenamingDocId(doc.id);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <Pencil className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                                <span>{t('libraryModule.docMenu.rename')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDocMenuId(null);
                                  onDuplicateDoc(doc.id);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <Copy className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                                <span>{t('libraryModule.docMenu.duplicate')}</span>
                              </button>

                              <div className="my-1 border-t border-[var(--border-hairline)]" />

                              <button
                                type="button"
                                onClick={() => {
                                  setDocMenuId(null);
                                  onDeleteDoc(doc.id);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] font-medium text-rose-600 hover:bg-rose-500/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{t('libraryModule.docMenu.delete')}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Subtle bottom utility icons matching standalone full-screen Library */}
      {(onOpenHelp || onOpenSettings) && (
        <div className="flex h-10 shrink-0 items-center gap-1 border-t border-[var(--border-hairline)]/60 px-2.5">
          {onOpenHelp && (
            <button
              type="button"
              onClick={onOpenHelp}
              aria-label={isRtl ? 'المساعدة والاختصارات' : 'Help & shortcuts'}
              title={isRtl ? 'المساعدة والاختصارات' : 'Help & shortcuts'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={isRtl ? 'الإعدادات' : 'Settings'}
              title={isRtl ? 'الإعدادات' : 'Settings'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Settings className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Floating / Docked My docs slide-over panel opened from the My docs hover bar. */
export function MyDocsFloatingPanel({
  open,
  width,
  docs,
  sort,
  isRtl,
  onChangeSort,
  onOpenDoc,
  onClose,
}: {
  open: boolean;
  width: number;
  docs: LibraryDoc[];
  sort: LibrarySortConfig;
  isRtl: boolean;
  onChangeSort: (sort: LibrarySortConfig) => void;
  onOpenDoc: (docId: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const sorted = sortLibraryDocs(
    docs.filter((doc) => doc.kbId === null),
    sort
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, x: isRtl ? 16 : -16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isRtl ? 16 : -16 }}
          transition={{ duration: 0.16 }}
          style={{ width }}
          className="absolute inset-y-0 start-0 z-30 flex max-w-[85vw] flex-col border-e border-[var(--border-hairline)] bg-[var(--surface-sidebar)] shadow-xl"
        >
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-3.5">
            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {t('libraryModule.nav.myDocs')}
            </span>
            <div className="flex items-center gap-0.5">
              <LibrarySortPopover
                value={sort}
                onChange={onChangeSort}
                isRtl={isRtl}
                compact
                labels={{
                  sortTrigger: t('libraryModule.sort.trigger'),
                  sortBy: t('libraryModule.sort.sortBy'),
                  custom: t('libraryModule.sort.custom'),
                  name: t('libraryModule.sort.name'),
                  date: t('libraryModule.sort.date'),
                  size: t('libraryModule.sort.size'),
                  direction: t('libraryModule.sort.direction'),
                  asc: t('libraryModule.sort.asc'),
                  desc: t('libraryModule.sort.desc'),
                }}
              />
              <button
                type="button"
                onClick={onClose}
                aria-label={t('libraryModule.common.close')}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {sorted.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  onOpenDoc(doc.id);
                  onClose();
                }}
                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-start text-[13px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <FileText className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
                <span className="truncate">{doc.title}</span>
              </button>
            ))}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
