/**
 * @file src/components/LibraryView.tsx
 * @description Tabbed Library workspace shell hosting resizable/snap-collapsible sidebars,
 * browser-style tab strip, Home, Drive, Knowledge Bases, Works, Attachments, and Page Editor.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  FileText,
  Home,
  Languages,
  PanelLeftOpen,
  Plus,
  X,
} from 'lucide-react';
import '../features/library/i18n';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { cn } from '../utils/cn';
import { useResizablePane } from '../features/library/hooks/useResizablePane';
import {
  CollapsedPaneRailButton,
  ResizablePaneHandle,
} from '../features/library/components/ResizablePaneHandle';
import {
  LibrarySidebar,
  MyDocsFloatingPanel,
} from '../features/library/components/LibrarySidebar';
import { LibraryHomeView } from '../features/library/components/LibraryHomeView';
import { PageEditorView } from '../features/library/components/PageEditorView';
import {
  KnowledgeBaseDetailView,
  KnowledgeBasesOverview,
  KnowledgeBaseSettingsView,
} from '../features/library/components/KnowledgeBaseViews';
import { DriveView } from '../features/library/components/DriveView';
import { WorksView } from '../features/library/components/WorksView';
import { AttachmentsView } from '../features/library/components/AttachmentsView';
import { CreateKnowledgeBaseModal } from '../features/library/components/CreateKnowledgeBaseModal';
import { KnowledgeBaseIcon } from '../features/library/components/LibraryPrimitives';
import type {
  LibrarySection,
  LibrarySortConfig,
  LibraryTab,
  LibraryTabKind,
  StorageProviderId,
} from '../features/library/types';

function targetKey(target: LibraryTabKind): string {
  if (target.type === 'section') return `sec:${target.section}`;
  if (target.type === 'doc') return `doc:${target.docId}`;
  return `kb:${target.kbId}:${target.showSettings ? 'settings' : 'view'}`;
}

export function LibraryView() {
  const { t, i18n } = useTranslation();
  const locale: 'ar' | 'en' = i18n.language?.startsWith('en') ? 'en' : 'ar';
  const isRtl = locale === 'ar';

  const {
    agents,
    libraryDocs,
    knowledgeBases,
    kbFolders,
    driveFiles,
    libraryAttachments,
    pageAgentTopics,
    librarySidebarWidth,
    librarySidebarCollapsed,
    pageAgentDrawerWidth,
    pageAgentDrawerOpen,
    myDocsPanelWidth,
    installedStorageIds,
    storageChannels,
    libraryLaunchTarget,
    clearLibraryLaunchTarget,
    setActiveView,
    setModal,
    openMarketForStorageIntegration,
    showToast,
    createLibraryDoc,
    updateLibraryDoc,
    renameLibraryDoc,
    duplicateLibraryDoc,
    toggleFavoriteLibraryDoc,
    deleteLibraryDoc,
    restoreDocVersion,
    createKnowledgeBase,
    updateKnowledgeBase,
    toggleFavoriteKnowledgeBase,
    deleteKnowledgeBase,
    connectKbNotion,
    createKbFolder,
    addDriveFiles,
    deleteDriveFiles,
    deleteLibraryAttachment,
    approveStorageChannelConsent,
    revokeStorageChannelConsent,
    syncStorageChannel,
    transferDriveFileAction,
    createPageAgentTopic,
    sendPageAgentMessage,
    setLibrarySidebarWidth,
    setLibrarySidebarCollapsed,
    setPageAgentDrawerWidth,
    setPageAgentDrawerOpen,
  } = useWorkspaceStore();

  // Browser-like tabs & navigation history
  const [tabs, setTabs] = useState<LibraryTab[]>([
    { id: 'tab-home', title: t('libraryModule.common.home'), target: { type: 'section', section: 'home' } },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-home');
  const [historyStack, setHistoryStack] = useState<LibraryTabKind[]>([
    { type: 'section', section: 'home' },
  ]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [historyMenuOpen, setHistoryMenuOpen] = useState(false);

  // UI state
  const [docsSort, setDocsSort] = useState<LibrarySortConfig>({ field: 'custom', direction: 'asc' });
  const [kbSort, setKbSort] = useState<LibrarySortConfig>({ field: 'custom', direction: 'asc' });
  const [driveSort, setDriveSort] = useState<LibrarySortConfig>({ field: 'date', direction: 'desc' });
  const [createKbOpen, setCreateKbOpen] = useState(false);
  const [myDocsPanelOpen, setMyDocsPanelOpen] = useState(false);
  const [mobileLibSidebarOpen, setMobileLibSidebarOpen] = useState(false);
  const [pendingUploadKbId, setPendingUploadKbId] = useState<string | null>(null);
  const [pendingUploadProvider, setPendingUploadProvider] = useState<StorageProviderId>('axoz');
  const [driveInitialTab, setDriveInitialTab] = useState<'all' | 'channels'>('all');
  const [driveLaunchNonce, setDriveLaunchNonce] = useState(0);

  useEffect(() => {
    if (!libraryLaunchTarget) return;
    const nextDriveTab = libraryLaunchTarget === 'drive-channels' ? 'channels' : 'all';
    setDriveInitialTab(nextDriveTab);
    setDriveLaunchNonce((n) => n + 1);
    const existing = tabs.find(
      (tab) => tab.target.type === 'section' && tab.target.section === 'drive'
    );
    if (existing) {
      setActiveTabId(existing.id);
    } else {
      const nextId = `tab-drive-${Date.now()}`;
      setTabs((prev) => [
        ...prev,
        {
          id: nextId,
          title: t('libraryModule.common.drive'),
          target: { type: 'section', section: 'drive' },
        },
      ]);
      setActiveTabId(nextId);
    }
    clearLibraryLaunchTarget();
  }, [libraryLaunchTarget, clearLibraryLaunchTarget, tabs, t]);

  const attachmentsBytes = useMemo(
    () => libraryAttachments.reduce((sum, item) => sum + item.sizeBytes, 0),
    [libraryAttachments]
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!historyMenuOpen) return;
    function onOutside(event: MouseEvent) {
      if (historyRef.current && !historyRef.current.contains(event.target as Node)) {
        setHistoryMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [historyMenuOpen]);

  // Smooth draggable & snap-collapsible Library sidebar
  const {
    isDragging: isLibSidebarDragging,
    startResize: startLibSidebarResize,
    resetWidth: resetLibSidebarWidth,
  } = useResizablePane({
    width: librarySidebarWidth,
    collapsed: librarySidebarCollapsed,
    onWidthChange: setLibrarySidebarWidth,
    onCollapsedChange: setLibrarySidebarCollapsed,
    side: 'inline-start',
    isRtl,
    minWidth: 204,
    maxWidth: 420,
    defaultWidth: 256,
    collapseThreshold: 128,
  });

  const activeTab = useMemo(
    () => tabs.find((tab) => tab.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const getTabTitle = useCallback(
    (target: LibraryTabKind): string => {
      if (target.type === 'section') {
        const map: Record<LibrarySection, string> = {
          home: t('libraryModule.common.home'),
          drive: t('libraryModule.common.drive'),
          kbs: t('libraryModule.common.kbs'),
          works: t('libraryModule.common.works'),
          attachments: t('libraryModule.common.attachments'),
        };
        return map[target.section];
      }
      if (target.type === 'doc') {
        const doc = libraryDocs.find((d) => d.id === target.docId);
        return doc?.title || t('libraryModule.common.untitled');
      }
      const kb = knowledgeBases.find((k) => k.id === target.kbId);
      return kb?.name || t('libraryModule.common.kbs');
    },
    [knowledgeBases, libraryDocs, t]
  );

  const pushHistory = useCallback(
    (target: LibraryTabKind) => {
      setHistoryStack((prev) => {
        const trimmed = prev.slice(0, historyIdx + 1);
        const last = trimmed[trimmed.length - 1];
        if (last && targetKey(last) === targetKey(target)) return trimmed;
        const next = [...trimmed, target];
        setHistoryIdx(next.length - 1);
        return next;
      });
    },
    [historyIdx]
  );

  const navigateTarget = useCallback(
    (target: LibraryTabKind, options?: { newTab?: boolean; skipHistory?: boolean }) => {
      const title = getTabTitle(target);
      if (options?.newTab) {
        const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setTabs((prev) => [...prev, { id: newId, title, target }]);
        setActiveTabId(newId);
      } else {
        setTabs((prev) =>
          prev.map((tab) => (tab.id === activeTabId ? { ...tab, title, target } : tab))
        );
      }
      if (!options?.skipHistory) pushHistory(target);
      setMobileLibSidebarOpen(false);
    },
    [activeTabId, getTabTitle, pushHistory]
  );

  const handleCloseTab = (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (tabs.length <= 1) return;
    const idx = tabs.findIndex((tab) => tab.id === id);
    const remaining = tabs.filter((tab) => tab.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      const fallback = remaining[Math.max(0, idx - 1)] ?? remaining[0];
      setActiveTabId(fallback.id);
    }
  };

  const handleGoBack = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    navigateTarget(historyStack[nextIdx], { skipHistory: true });
  };

  const handleGoForward = () => {
    if (historyIdx >= historyStack.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    navigateTarget(historyStack[nextIdx], { skipHistory: true });
  };

  const handleCreateDoc = (kbId: string | null = null, openNewTab = false) => {
    const docId = createLibraryDoc({ kbId, locale });
    navigateTarget({ type: 'doc', docId }, { newTab: openNewTab });
  };

  const handleDeleteDoc = (docId: string) => {
    deleteLibraryDoc(docId);
    setTabs((prev) => {
      const filtered = prev.filter((tab) => !(tab.target.type === 'doc' && tab.target.docId === docId));
      if (filtered.length === 0) {
        const homeTab: LibraryTab = {
          id: 'tab-home',
          title: t('libraryModule.common.home'),
          target: { type: 'section', section: 'home' },
        };
        setActiveTabId(homeTab.id);
        return [homeTab];
      }
      if (!filtered.some((tab) => tab.id === activeTabId)) {
        setActiveTabId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleDeleteKb = (kbId: string) => {
    deleteKnowledgeBase(kbId);
    navigateTarget({ type: 'section', section: 'kbs' });
  };

  const ingestFileList = (
    fileList: FileList | null,
    kbId: string | null,
    provider: StorageProviderId = 'axoz'
  ) => {
    if (!fileList || fileList.length === 0) return;
    const arr = Array.from(fileList);
    Promise.all(
      arr.map(
        (file) =>
          new Promise<{ name: string; size: number; type: string; previewUrl?: string }>((resolve) => {
            if (file.type.startsWith('image/') && file.size <= 1_500_000) {
              const reader = new FileReader();
              reader.onload = () =>
                resolve({
                  name: file.name,
                  size: file.size,
                  type: file.type,
                  previewUrl: typeof reader.result === 'string' ? reader.result : undefined,
                });
              reader.onerror = () => resolve({ name: file.name, size: file.size, type: file.type });
              reader.readAsDataURL(file);
            } else {
              resolve({ name: file.name, size: file.size, type: file.type });
            }
          })
      )
    ).then((payload) => {
      addDriveFiles(payload, kbId, provider);
      showToast(t('libraryModule.drive.uploadedToast', { count: payload.length }));
    });
  };

  const triggerFileUpload = (kbId: string | null, provider: StorageProviderId = 'axoz') => {
    setPendingUploadKbId(kbId);
    setPendingUploadProvider(provider);
    fileInputRef.current?.click();
  };

  const triggerFolderUpload = (kbId: string | null, provider: StorageProviderId = 'axoz') => {
    setPendingUploadKbId(kbId);
    setPendingUploadProvider(provider);
    folderInputRef.current?.click();
  };

  const toggleLocale = () => {
    const next = locale === 'ar' ? 'en' : 'ar';
    i18n.changeLanguage(next);
  };

  const activeTarget = activeTab.target;
  const activeDoc =
    activeTarget.type === 'doc'
      ? libraryDocs.find((d) => d.id === activeTarget.docId) ?? null
      : null;
  const activeKb =
    activeTarget.type === 'kb'
      ? knowledgeBases.find((k) => k.id === activeTarget.kbId) ?? null
      : null;

  const sidebarProps = {
    activeTarget,
    isRtl,
    docs: libraryDocs,
    knowledgeBases,
    kbFolders,
    driveFiles,
    docsSort,
    kbSort,
    onChangeDocsSort: setDocsSort,
    onChangeKbSort: setKbSort,
    onGoHomeWorkspace: () => setActiveView('home'),
    onSelectSection: (section: LibrarySection) => navigateTarget({ type: 'section', section }),
    onOpenDoc: (docId: string, inNewTab?: boolean) =>
      navigateTarget({ type: 'doc', docId }, { newTab: inNewTab }),
    onCreateDoc: (kbId?: string | null) => handleCreateDoc(kbId ?? null),
    onRenameDoc: renameLibraryDoc,
    onDuplicateDoc: (docId: string) => {
      const copyId = duplicateLibraryDoc(docId);
      if (copyId) navigateTarget({ type: 'doc', docId: copyId });
    },
    onToggleFavoriteDoc: toggleFavoriteLibraryDoc,
    onDeleteDoc: handleDeleteDoc,
    onOpenKb: (kbId: string, showSettings?: boolean) =>
      navigateTarget({ type: 'kb', kbId, showSettings }),
    onToggleFavoriteKb: toggleFavoriteKnowledgeBase,
    onCreateKbFolder: (kbId: string) => {
      createKbFolder(kbId, locale === 'ar' ? 'مجلد جديد' : 'New folder');
    },
    onUploadFile: triggerFileUpload,
    onUploadFolder: triggerFolderUpload,
    onConnectNotion: (kbId: string) => {
      connectKbNotion(kbId);
      showToast(t('libraryModule.addMenu.notionConnected'));
    },
    onOpenMyDocsPanel: () => setMyDocsPanelOpen(true),
    onOpenHelp: () => setModal('help', true),
    onOpenSettings: () => setModal('settings', true),
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="relative flex h-full w-full overflow-hidden bg-[var(--surface-sidebar)]">
      {/* Hidden Real File & Folder Upload Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          ingestFileList(e.target.files, pendingUploadKbId, pendingUploadProvider);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          ingestFileList(e.target.files, pendingUploadKbId, pendingUploadProvider);
          e.target.value = '';
        }}
      />

      {/* Desktop Resizable & Snap-Collapsible Library Sidebar */}
      {!librarySidebarCollapsed && (
        <>
          <aside
            style={{ width: librarySidebarWidth }}
            className="hidden h-full shrink-0 lg:block"
          >
            <LibrarySidebar {...sidebarProps} />
          </aside>

          <ResizablePaneHandle
            position="start"
            isDragging={isLibSidebarDragging}
            onPointerDown={startLibSidebarResize}
            onDoubleClick={resetLibSidebarWidth}
            ariaLabel={t('libraryModule.common.resizeSidebar')}
          />
        </>
      )}

      {/* Mobile Slide-Over Library Sidebar */}
      <AnimatePresence>
        {mobileLibSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileLibSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: isRtl ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? '100%' : '-100%' }}
              transition={{ duration: 0.2 }}
              className="fixed inset-y-0 start-0 z-50 w-[268px] border-e border-[var(--border-hairline)] shadow-xl lg:hidden"
            >
              <LibrarySidebar {...sidebarProps} onCloseMobile={() => setMobileLibSidebarOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area with Browser-Style Top Tab Bar */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Tab Strip */}
        <div className="flex h-11 shrink-0 items-center justify-between gap-2 bg-[var(--surface-sidebar)] px-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            {/* Mobile Library Drawer Button */}
            <button
              type="button"
              onClick={() => setMobileLibSidebarOpen(true)}
              aria-label={t('libraryModule.common.expandSidebar')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {/* Reopen button when Library Sidebar is collapsed/locked */}
            {librarySidebarCollapsed && (
              <CollapsedPaneRailButton
                side="end"
                onClick={() => setLibrarySidebarCollapsed(false)}
                ariaLabel={t('libraryModule.common.expandSidebar')}
                className="h-7 w-7 shrink-0"
              />
            )}

            {/* Back / Forward / History */}
            <button
              type="button"
              onClick={handleGoBack}
              disabled={historyIdx <= 0}
              aria-label={t('libraryModule.common.back')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-35"
            >
              {isRtl ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleGoForward}
              disabled={historyIdx >= historyStack.length - 1}
              aria-label={t('libraryModule.common.forward')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-35"
            >
              {isRtl ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
            </button>

            <div className="relative" ref={historyRef}>
              <button
                type="button"
                onClick={() => setHistoryMenuOpen((prev) => !prev)}
                aria-label={t('libraryModule.common.history')}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)]"
              >
                <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>

              {historyMenuOpen && (
                <div className="popover-surface absolute start-0 top-full z-50 mt-1.5 max-h-64 w-56 overflow-y-auto rounded-xl p-1.5">
                  {historyStack
                    .slice()
                    .reverse()
                    .map((entry, idx) => (
                      <button
                        key={`${targetKey(entry)}-${idx}`}
                        type="button"
                        onClick={() => {
                          setHistoryMenuOpen(false);
                          navigateTarget(entry);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <Clock className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
                        <span className="truncate">{getTabTitle(entry)}</span>
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="mx-1 h-4 w-px shrink-0 bg-[var(--border-hairline)]" />

            {/* Open Tabs */}
            <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
              {tabs.map((tab) => {
                const isActive = tab.id === activeTabId;
                const liveTitle = getTabTitle(tab.target);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    className={cn(
                      'group flex h-8 max-w-[180px] shrink-0 items-center gap-2 rounded-lg px-2.5 text-[12.5px] transition',
                      isActive
                        ? 'bg-[var(--surface-card)] font-medium text-[var(--ink-primary)] shadow-sm border border-[var(--border-hairline)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    {tab.target.type === 'section' && tab.target.section === 'home' ? (
                      <Home className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                    ) : tab.target.type === 'kb' ? (
                      <KnowledgeBaseIcon className="h-3.5 w-3.5" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                    )}
                    <span className="truncate">{liveTitle}</span>
                    {tabs.length > 1 && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => handleCloseTab(tab.id, e)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCloseTab(tab.id, e as unknown as React.MouseEvent);
                        }}
                        aria-label={t('libraryModule.common.closeTab')}
                        className="inline-flex h-4 w-4 items-center justify-center rounded opacity-60 hover:bg-[var(--surface-active)] hover:opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleCreateDoc(null, true)}
                aria-label={t('libraryModule.common.newTab')}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Language Toggle AR / EN */}
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11px] font-semibold text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            aria-label="Toggle language"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{locale === 'ar' ? 'EN' : 'AR'}</span>
          </button>
        </div>

        {/* Floating My docs slide-over panel */}
        <MyDocsFloatingPanel
          open={myDocsPanelOpen}
          width={myDocsPanelWidth}
          docs={libraryDocs}
          sort={docsSort}
          isRtl={isRtl}
          onChangeSort={setDocsSort}
          onOpenDoc={(docId) => navigateTarget({ type: 'doc', docId })}
          onClose={() => setMyDocsPanelOpen(false)}
        />

        {/* Active View Surface */}
        <div className="min-h-0 flex-1 overflow-hidden bg-[var(--surface-canvas)] lg:rounded-ss-2xl lg:border-s lg:border-t lg:border-[var(--border-hairline)]">
          {activeTarget.type === 'section' && activeTarget.section === 'home' && (
            <LibraryHomeView
              docs={libraryDocs}
              driveFiles={driveFiles}
              locale={locale}
              onNewPage={() => handleCreateDoc(null)}
              onUploadFile={() => triggerFileUpload(null)}
              onUploadFolder={() => triggerFolderUpload(null)}
              onNewKb={() => setCreateKbOpen(true)}
              onOpenDoc={(docId) => navigateTarget({ type: 'doc', docId })}
              onOpenDrive={() => navigateTarget({ type: 'section', section: 'drive' })}
            />
          )}

          {activeTarget.type === 'section' && activeTarget.section === 'drive' && (
            <DriveView
              key={`drive-${driveLaunchNonce}`}
              initialTab={driveInitialTab}
              files={driveFiles}
              attachmentsBytes={attachmentsBytes}
              installedStorageIds={installedStorageIds}
              storageChannels={storageChannels}
              sort={driveSort}
              isRtl={isRtl}
              locale={locale}
              onChangeSort={setDriveSort}
              onCreateKb={() => setCreateKbOpen(true)}
              onUploadFile={(provider) => triggerFileUpload(null, provider)}
              onUploadFolder={(provider) => triggerFolderUpload(null, provider)}
              onDropFiles={(files, provider) => ingestFileList(files, null, provider)}
              onDeleteFiles={deleteDriveFiles}
              onGoToMarket={(providerId) => openMarketForStorageIntegration(providerId)}
              onApproveConsent={approveStorageChannelConsent}
              onRevokeConsent={revokeStorageChannelConsent}
              onSyncChannel={syncStorageChannel}
              onTransferFile={transferDriveFileAction}
            />
          )}

          {activeTarget.type === 'section' && activeTarget.section === 'kbs' && (
            <KnowledgeBasesOverview
              knowledgeBases={knowledgeBases}
              locale={locale}
              onCreateKbModal={() => setCreateKbOpen(true)}
              onOpenKb={(kbId) => navigateTarget({ type: 'kb', kbId, showSettings: false })}
            />
          )}

          {activeTarget.type === 'section' && activeTarget.section === 'works' && <WorksView />}

          {activeTarget.type === 'section' && activeTarget.section === 'attachments' && (
            <AttachmentsView
              items={libraryAttachments}
              onDelete={deleteLibraryAttachment}
              onToast={showToast}
            />
          )}

          {activeTarget.type === 'kb' && activeKb && activeTarget.showSettings && (
            <KnowledgeBaseSettingsView
              kb={activeKb}
              onBackToKb={(kbId) => navigateTarget({ type: 'kb', kbId, showSettings: false })}
              onSaveKb={updateKnowledgeBase}
              onDeleteKb={handleDeleteKb}
              onToast={showToast}
            />
          )}

          {activeTarget.type === 'kb' && activeKb && !activeTarget.showSettings && (
            <KnowledgeBaseDetailView
              kb={activeKb}
              folders={kbFolders}
              docs={libraryDocs}
              files={driveFiles}
              sort={kbSort}
              isRtl={isRtl}
              locale={locale}
              onChangeSort={setKbSort}
              onDeleteKb={handleDeleteKb}
              onCreateDoc={(kbId) => handleCreateDoc(kbId)}
              onOpenDoc={(docId) => navigateTarget({ type: 'doc', docId })}
              onCreateFolder={createKbFolder}
              onUploadFile={(kbId) => triggerFileUpload(kbId)}
              onUploadFolder={(kbId) => triggerFolderUpload(kbId)}
              onDropFiles={(kbId, files) => ingestFileList(files, kbId)}
              onDeleteFile={(fileId) => deleteDriveFiles([fileId])}
              onConnectNotion={(kbId) => {
                connectKbNotion(kbId);
                showToast(t('libraryModule.addMenu.notionConnected'));
              }}
            />
          )}

          {activeTarget.type === 'doc' && activeDoc && (
            <PageEditorView
              doc={activeDoc}
              agents={agents}
              topics={pageAgentTopics}
              isRtl={isRtl}
              locale={locale}
              drawerOpen={pageAgentDrawerOpen}
              drawerWidth={pageAgentDrawerWidth}
              onDrawerOpenChange={setPageAgentDrawerOpen}
              onDrawerWidthChange={setPageAgentDrawerWidth}
              onBack={() => navigateTarget({ type: 'section', section: 'home' })}
              onUpdateDoc={updateLibraryDoc}
              onToggleFavorite={toggleFavoriteLibraryDoc}
              onDuplicateDoc={(docId) => {
                const copyId = duplicateLibraryDoc(docId);
                if (copyId) navigateTarget({ type: 'doc', docId: copyId });
              }}
              onDeleteDoc={handleDeleteDoc}
              onRestoreVersion={restoreDocVersion}
              onSendAgentMessage={sendPageAgentMessage}
              onCreateAgentTopic={createPageAgentTopic}
              onConnectMarket={() => setActiveView('market')}
              onToast={showToast}
            />
          )}
        </div>
      </div>

      {/* Create Knowledge Base Modal */}
      <CreateKnowledgeBaseModal
        open={createKbOpen}
        onClose={() => setCreateKbOpen(false)}
        onCreate={(payload) => {
          const kbId = createKnowledgeBase(payload);
          navigateTarget({ type: 'kb', kbId, showSettings: false });
        }}
      />
    </div>
  );
}
