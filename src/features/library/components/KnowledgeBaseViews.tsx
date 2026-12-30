/**
 * @file src/features/library/components/KnowledgeBaseViews.tsx
 * @description Knowledge Bases Overview, Detail View (empty dropzone + List/Grid populated tree),
 * and Settings View (Basic information, CoverPicker, Save changes, Danger Zone delete).
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bot,
  ChevronRight,
  FileText,
  Folder,
  FolderPlus,
  Paperclip,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import {
  formatBytes,
  formatRelativeAge,
  formatShortClockOrDate,
  getCoverGradient,
  KB_DEFAULT_COVER_ID,
  resolveDriveFileProcessingStatus,
  sortDriveFiles,
} from '../libraryLogic';
import type {
  DriveFileItem,
  KnowledgeBaseFolder,
  KnowledgeBaseItem,
  LibraryDoc,
  LibrarySortConfig,
  LibraryViewMode,
} from '../types';
import {
  CoverPicker,
  FileTypeBadge,
  KbMoreMenu,
  KnowledgeBaseIcon,
  LibraryAddMenu,
  LibrarySortPopover,
  LibraryViewModeMenu,
  TactileDropActionCard,
} from './LibraryPrimitives';

/* =========================================================================
 * 1. Knowledge Bases Overview
 * ========================================================================= */
interface KnowledgeBasesOverviewProps {
  knowledgeBases: KnowledgeBaseItem[];
  locale: 'ar' | 'en';
  onCreateKbModal: () => void;
  onOpenKb: (kbId: string) => void;
}

export function KnowledgeBasesOverview({
  knowledgeBases,
  locale,
  onCreateKbModal,
  onOpenKb,
}: KnowledgeBasesOverviewProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'mine' | 'agent'>('mine');
  const [query, setQuery] = useState('');

  const filtered = knowledgeBases.filter((kb) => {
    const matchesTab = tab === 'agent' ? kb.isAgentKb : !kb.isAgentKb;
    const needle = query.trim().toLowerCase();
    const matchesQuery =
      !needle || kb.name.toLowerCase().includes(needle) || kb.description.toLowerCase().includes(needle);
    return matchesTab && matchesQuery;
  });

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-2.5">
        <div className="inline-flex rounded-xl bg-[var(--surface-sidebar)] p-1">
          <button
            type="button"
            onClick={() => setTab('mine')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
              tab === 'mine'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            {t('libraryModule.kb.myKbs')}
          </button>
          <button
            type="button"
            onClick={() => setTab('agent')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
              tab === 'agent'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            {t('libraryModule.kb.agentKbs')}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex h-8 w-52 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 focus-within:border-[#FF6700]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('libraryModule.kb.searchPlaceholder')}
              className="w-full min-w-0 bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onCreateKbModal}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3.5 text-[12.5px] font-medium text-white shadow-sm transition hover:bg-[#e85d00] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>{t('libraryModule.kb.newKb')}</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {tab === 'agent' && filtered.length === 0 ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
            <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-sidebar)] text-[var(--ink-muted)]">
              <Bot className="h-6 w-6" strokeWidth={1.6} />
            </div>
            <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
              {t('libraryModule.kb.noAgentKbsTitle')}
            </h2>
            <p className="mt-1 max-w-xs text-[12.5px] text-[var(--ink-muted)]">
              {t('libraryModule.kb.noAgentKbsDesc')}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((kb) => (
              <button
                key={kb.id}
                type="button"
                onClick={() => onOpenKb(kb.id)}
                className="group overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] text-start transition hover:border-[var(--border-strong)] hover:shadow-sm"
              >
                <div
                  className="h-28 w-full overflow-hidden"
                  style={
                    kb.customCoverUrl
                      ? undefined
                      : { background: getCoverGradient(kb.coverPresetId) }
                  }
                >
                  {kb.customCoverUrl && (
                    <img
                      src={kb.customCoverUrl}
                      alt={kb.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="p-3.5">
                  <div className="flex items-center gap-2">
                    <KnowledgeBaseIcon className="h-4 w-4" />
                    <span className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
                      {kb.name}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[12px] text-[var(--ink-muted)]">
                    {kb.description || t('libraryModule.kb.noDescription')}
                  </p>
                  <div className="mt-2.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
                    {t('libraryModule.kb.updated', {
                      time: formatRelativeAge(kb.updatedAt, locale),
                    })}
                  </div>
                </div>
              </button>
            ))}

            {/* Dashed New KB Card */}
            {tab === 'mine' && (
              <button
                type="button"
                onClick={onCreateKbModal}
                className="flex min-h-[208px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/50 p-5 text-[var(--ink-secondary)] transition hover:border-[#FF6700] hover:bg-[var(--surface-hover)] hover:text-[#FF6700]"
              >
                <Plus className="h-5 w-5" />
                <span className="text-[13px] font-medium">{t('libraryModule.kb.newKb')}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
 * 2. Knowledge Base Detail View
 * ========================================================================= */
interface KnowledgeBaseDetailViewProps {
  kb: KnowledgeBaseItem;
  folders: KnowledgeBaseFolder[];
  docs: LibraryDoc[];
  files: DriveFileItem[];
  sort: LibrarySortConfig;
  isRtl: boolean;
  locale: 'ar' | 'en';
  onChangeSort: (sort: LibrarySortConfig) => void;
  onDeleteKb: (kbId: string) => void;
  onCreateDoc: (kbId: string) => void;
  onOpenDoc: (docId: string) => void;
  onCreateFolder: (kbId: string, name: string) => void;
  onUploadFile: (kbId: string) => void;
  onUploadFolder: (kbId: string) => void;
  onDropFiles: (kbId: string, files: FileList) => void;
  onConnectNotion: (kbId: string) => void;
  onDeleteFile?: (fileId: string) => void;
}

export function KnowledgeBaseDetailView({
  kb,
  folders,
  docs,
  files,
  sort,
  isRtl,
  locale,
  onChangeSort,
  onDeleteKb,
  onCreateDoc,
  onOpenDoc,
  onCreateFolder,
  onUploadFile,
  onUploadFolder,
  onDropFiles,
  onConnectNotion,
  onDeleteFile,
}: KnowledgeBaseDetailViewProps) {
  const { t } = useTranslation();
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<LibraryViewMode>('list');
  const [isDragOver, setIsDragOver] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderDraft, setFolderDraft] = useState('');

  const kbFolders = folders.filter((f) => f.kbId === kb.id);
  const kbDocs = docs.filter((d) => d.kbId === kb.id);
  const kbFiles = sortDriveFiles(
    files.filter((f) => f.kbId === kb.id),
    sort
  );

  const needle = query.trim().toLowerCase();
  const visibleFolders = kbFolders.filter((f) => !needle || f.name.toLowerCase().includes(needle));
  const visibleDocs = kbDocs.filter((d) => !needle || d.title.toLowerCase().includes(needle));
  const visibleFiles = kbFiles.filter((f) => !needle || f.name.toLowerCase().includes(needle));

  const isEmpty = kbFolders.length === 0 && kbDocs.length === 0 && kbFiles.length === 0;

  const commitFolder = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = folderDraft.trim();
    if (!clean) return;
    onCreateFolder(kb.id, clean);
    setFolderDraft('');
    setNewFolderOpen(false);
  };

  return (
    <div
      className="flex h-full flex-col overflow-hidden bg-[var(--surface-canvas)]"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files?.length) onDropFiles(kb.id, e.dataTransfer.files);
      }}
    >
      {/* Top Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5">
        <div className="flex min-w-0 items-center gap-2 text-[13.5px] font-semibold text-[var(--ink-primary)]">
          <span className="truncate">{kb.name}</span>
          {kb.connectedSources.includes('notion') && (
            <span className="rounded bg-[var(--surface-active)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-secondary)]">
              Notion
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {searchExpanded ? (
            <div className="flex h-8 w-52 items-center gap-1.5 rounded-lg border border-[#FF6700] bg-[var(--surface-card)] px-2.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onBlur={() => {
                  if (!query.trim()) setSearchExpanded(false);
                }}
                placeholder={t('libraryModule.common.searchFiles')}
                className="w-full min-w-0 bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchExpanded(true)}
              aria-label={t('libraryModule.common.search')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}

          <LibrarySortPopover
            value={sort}
            onChange={onChangeSort}
            isRtl={isRtl}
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

          <KbMoreMenu
            deleteLabel={t('libraryModule.kb.deleteKb')}
            onDelete={() => onDeleteKb(kb.id)}
          />

          <LibraryViewModeMenu
            mode={viewMode}
            onChange={setViewMode}
            listLabel={t('libraryModule.viewMode.list')}
            gridLabel={t('libraryModule.viewMode.grid')}
          />

          <LibraryAddMenu
            label={t('libraryModule.common.add')}
            newPageLabel={t('libraryModule.addMenu.newPage')}
            newFolderLabel={t('libraryModule.addMenu.newFolder')}
            uploadFileLabel={t('libraryModule.addMenu.uploadFile')}
            uploadFolderLabel={t('libraryModule.addMenu.uploadFolder')}
            connectLabel={t('libraryModule.addMenu.connect')}
            onNewPage={() => onCreateDoc(kb.id)}
            onNewFolder={() => setNewFolderOpen(true)}
            onUploadFile={() => onUploadFile(kb.id)}
            onUploadFolder={() => onUploadFolder(kb.id)}
            onConnectNotion={() => onConnectNotion(kb.id)}
            showConnect
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-10">
        {/* KB Identity Heading */}
        <div className="mb-8 flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10">
            <KnowledgeBaseIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-[24px] font-bold text-[var(--ink-primary)]">
              {kb.name}
            </h1>
            {kb.description && (
              <p className="mt-0.5 text-[13px] text-[var(--ink-muted)]">{kb.description}</p>
            )}
          </div>
        </div>

        {/* Inline new folder creator */}
        {newFolderOpen && (
          <form onSubmit={commitFolder} className="mb-5 flex max-w-md items-center gap-2">
            <FolderPlus className="h-4 w-4 shrink-0 text-[#1d78f2]" />
            <input
              type="text"
              autoFocus
              value={folderDraft}
              onChange={(e) => setFolderDraft(e.target.value)}
              placeholder={t('libraryModule.kb.folderPromptPlaceholder')}
              className="h-8 flex-1 rounded-lg border border-[#FF6700] bg-[var(--surface-card)] px-2.5 text-[13px] text-[var(--ink-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="h-8 rounded-lg bg-[#FF6700] px-3 text-[12px] font-medium text-white hover:bg-[#e85d00]"
            >
              {t('libraryModule.kb.createFolder')}
            </button>
            <button
              type="button"
              onClick={() => setNewFolderOpen(false)}
              className="h-8 rounded-lg px-2 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
            >
              {t('libraryModule.common.close')}
            </button>
          </form>
        )}

        {isEmpty ? (
          <div
            className={cn(
              'mx-auto flex max-w-2xl flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-12 text-center transition',
              isDragOver
                ? 'border-[#FF6700] bg-[#FF6700]/5'
                : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/35'
            )}
          >
            <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {t('libraryModule.kb.dragFilesTitle')}
            </h2>
            <p className="mt-1 text-[12px] text-[var(--ink-muted)]">
              {t('libraryModule.kb.or')}
            </p>
            <div className="mt-6 grid w-full max-w-md grid-cols-1 gap-4 sm:grid-cols-2">
              <TactileDropActionCard
                label={t('libraryModule.kb.uploadFile')}
                tone="amber"
                onClick={() => onUploadFile(kb.id)}
              />
              <TactileDropActionCard
                label={t('libraryModule.kb.uploadFolder')}
                tone="blue"
                onClick={() => onUploadFolder(kb.id)}
              />
            </div>
          </div>
        ) : visibleFolders.length === 0 && visibleDocs.length === 0 && visibleFiles.length === 0 ? (
          <div className="flex min-h-[36vh] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-hairline)] px-6 py-10 text-center">
            <Search className="mb-2.5 h-6 w-6 text-[var(--ink-muted)]" strokeWidth={1.6} />
            <p className="text-[13.5px] font-medium text-[var(--ink-secondary)]">
              {t('libraryModule.kb.noResults')}
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleFolders.map((folder) => (
              <div
                key={folder.id}
                className="flex items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4"
              >
                <Folder className="h-5 w-5 shrink-0 text-[#1d78f2]" strokeWidth={1.75} />
                <span dir="auto" className="truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {folder.name}
                </span>
              </div>
            ))}
            {visibleDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onOpenDoc(doc.id)}
                className="flex flex-col items-start gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-start transition hover:border-[var(--border-strong)]"
              >
                <FileText className="h-5 w-5 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                <span dir="auto" className="w-full truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {doc.title.trim() || t('libraryModule.common.untitled')}
                </span>
                <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                  {formatShortClockOrDate(doc.updatedAt, locale)}
                </span>
              </button>
            ))}
            {visibleFiles.map((file) => {
              const status = resolveDriveFileProcessingStatus(file);
              return (
                <div
                  key={file.id}
                  className="group relative flex flex-col gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <FileTypeBadge fileName={file.name} mimeType={file.mimeType} />
                    {onDeleteFile && (
                      <button
                        type="button"
                        onClick={() => onDeleteFile(file.id)}
                        aria-label={t('libraryModule.drive.deleteFileAria', { name: file.name })}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] opacity-0 transition hover:bg-rose-500/10 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <span dir="auto" className="truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {file.name}
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                      {formatBytes(file.sizeBytes)}
                    </span>
                    {status === 'chunking' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10.5px] font-medium text-sky-700 dark:text-sky-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse" aria-hidden="true" />
                        <span>{t('libraryModule.drive.chunking')}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]/70 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
            {visibleFolders.map((folder) => (
              <div key={folder.id} className="flex items-center justify-between px-4 py-3 text-[13px]">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Folder className="h-4 w-4 shrink-0 text-[#1d78f2]" strokeWidth={1.75} />
                  <span dir="auto" className="truncate font-medium text-[var(--ink-primary)]">{folder.name}</span>
                </div>
                <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                  {formatShortClockOrDate(folder.createdAt, locale)}
                </span>
              </div>
            ))}
            {visibleDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onOpenDoc(doc.id)}
                className="flex w-full items-center justify-between px-4 py-3 text-start text-[13px] transition hover:bg-[var(--surface-subtle)]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                  <span dir="auto" className="truncate font-medium text-[var(--ink-primary)]">
                    {doc.title.trim() || t('libraryModule.common.untitled')}
                  </span>
                </div>
                <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                  {formatShortClockOrDate(doc.updatedAt, locale)}
                </span>
              </button>
            ))}
            {visibleFiles.map((file) => {
              const status = resolveDriveFileProcessingStatus(file);
              return (
                <div key={file.id} className="group flex items-center justify-between gap-3 px-4 py-3 text-[13px]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileTypeBadge fileName={file.name} mimeType={file.mimeType} />
                    <span dir="auto" className="truncate font-medium text-[var(--ink-primary)]">{file.name}</span>
                    {status === 'chunking' && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10.5px] font-medium text-sky-700 dark:text-sky-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse" aria-hidden="true" />
                        <span>{t('libraryModule.drive.chunking')}</span>
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span dir="ltr" className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                      {formatBytes(file.sizeBytes)}
                    </span>
                    {onDeleteFile && (
                      <button
                        type="button"
                        onClick={() => onDeleteFile(file.id)}
                        aria-label={t('libraryModule.drive.deleteFileAria', { name: file.name })}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] opacity-0 transition hover:bg-rose-500/10 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
 * 3. Knowledge Base Settings View
 * ========================================================================= */
interface KnowledgeBaseSettingsViewProps {
  kb: KnowledgeBaseItem;
  onBackToKb: (kbId: string) => void;
  onSaveKb: (kbId: string, partial: Partial<KnowledgeBaseItem>) => void;
  onDeleteKb: (kbId: string) => void;
  onToast: (message: string) => void;
}

export function KnowledgeBaseSettingsView({
  kb,
  onBackToKb,
  onSaveKb,
  onDeleteKb,
  onToast,
}: KnowledgeBaseSettingsViewProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(kb.name);
  const [description, setDescription] = useState(kb.description);
  const [coverPresetId, setCoverPresetId] = useState(kb.coverPresetId);
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(kb.customCoverUrl);

  useEffect(() => {
    setName(kb.name);
    setDescription(kb.description);
    setCoverPresetId(kb.coverPresetId);
    setCustomCoverUrl(kb.customCoverUrl);
  }, [kb.id, kb.name, kb.description, kb.coverPresetId, kb.customCoverUrl]);

  const isDirty =
    name.trim() !== kb.name ||
    description.trim() !== kb.description ||
    coverPresetId !== kb.coverPresetId ||
    customCoverUrl !== kb.customCoverUrl;

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !isDirty) return;
    onSaveKb(kb.id, {
      name: name.trim(),
      description: description.trim(),
      coverPresetId,
      customCoverUrl,
    });
    onToast(t('libraryModule.kb.savedToast'));
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Breadcrumb Header */}
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-[var(--border-hairline)] px-5 text-[13px]">
        <button
          type="button"
          onClick={() => onBackToKb(kb.id)}
          className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        >
          {kb.name}
        </button>
        <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)] rtl:rotate-180" />
        <span className="font-semibold text-[var(--ink-primary)]">
          {t('libraryModule.kb.settings')}
        </span>
      </div>

      {/* Centered Settings Forms */}
      <div className="flex-1 overflow-y-auto px-5 py-8">
        <div className="mx-auto max-w-[680px] space-y-6">
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 space-y-5"
          >
            <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
              {t('libraryModule.kb.basicInfo')}
            </h2>

            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                {t('libraryModule.kb.nameLabel')}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                {t('libraryModule.kb.descLabel')}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('libraryModule.kbModal.descriptionPlaceholder')}
                className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-2 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                {t('libraryModule.kb.coverLabel')}
              </label>
              <CoverPicker
                presetId={coverPresetId}
                customCoverUrl={customCoverUrl}
                onSelectPreset={(id) => {
                  setCoverPresetId(id);
                  setCustomCoverUrl(null);
                }}
                onUploadImage={setCustomCoverUrl}
                onUseDefault={() => {
                  setCoverPresetId(KB_DEFAULT_COVER_ID);
                  setCustomCoverUrl(null);
                }}
                uploadLabel={t('libraryModule.kbModal.uploadImage')}
                useDefaultLabel={t('libraryModule.kb.useDefault')}
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={!isDirty || !name.trim()}
                className="inline-flex h-9 items-center rounded-lg bg-[#FF6700] px-4 text-[13px] font-medium text-white transition hover:bg-[#e85d00] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {t('libraryModule.kb.saveChanges')}
              </button>
            </div>
          </form>

          {/* Manage / Danger Zone */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
            <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
              {t('libraryModule.kb.manage')}
            </h2>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {t('libraryModule.kb.deleteKb')}
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                  {t('libraryModule.kb.deleteWarning')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDeleteKb(kb.id)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/5 px-3.5 text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-500/12"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('libraryModule.common.delete')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
