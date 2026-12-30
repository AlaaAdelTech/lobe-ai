/**
 * @file src/features/library/components/DriveView.tsx
 * @description Full Library Drive view: All/Documents/Images/Videos/Audio/Files tabs plus
 * External Channels (Market install + consent approval) and Storage Quota Overview with
 * live progress bars, upload target picker, and cross-channel Move/Copy transfers.
 */

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  Cloud,
  FileText,
  Film,
  HardDrive,
  Image as ImageIcon,
  Music,
  Paperclip,
  PieChart,
  Search,
  Trash2,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import {
  filterDriveFiles,
  formatRelativeTimestamp,
  resolveDriveFileProcessingStatus,
  sortDriveFiles,
} from '../libraryLogic';
import {
  computeStorageSummary,
  filterVisibleDriveFiles,
  formatStorageSize,
  getEffectiveProvider,
  getProviderMeta,
} from '../storageLogic';
import type {
  DriveCategory,
  DriveFileItem,
  DriveImageSource,
  DriveViewTab,
  ExternalStorageProviderId,
  LibrarySortConfig,
  LibraryViewMode,
  StorageChannelState,
  StorageProviderId,
} from '../types';
import { PixelMosaicLogo } from '../../../components/BrandMarks';
import {
  FileTypeBadge,
  LibraryAddMenu,
  LibrarySortPopover,
  LibraryViewModeMenu,
  TactileDropActionCard,
} from './LibraryPrimitives';
import {
  DriveChannelsPanel,
  DriveStorageOverview,
  DriveTransferModal,
  StorageProgressBar,
  StorageProviderBadge,
} from './DriveStoragePanels';

interface DriveViewProps {
  initialTab?: DriveViewTab;
  files: DriveFileItem[];
  attachmentsBytes: number;
  installedStorageIds: ExternalStorageProviderId[];
  storageChannels: Record<ExternalStorageProviderId, StorageChannelState>;
  sort: LibrarySortConfig;
  isRtl: boolean;
  locale: 'ar' | 'en';
  onChangeSort: (sort: LibrarySortConfig) => void;
  onCreateKb: () => void;
  onUploadFile: (provider: StorageProviderId) => void;
  onUploadFolder: (provider: StorageProviderId) => void;
  onDropFiles: (files: FileList, provider: StorageProviderId) => void;
  onDeleteFiles: (ids: string[]) => void;
  onGoToMarket: (providerId: ExternalStorageProviderId) => void;
  onApproveConsent: (providerId: ExternalStorageProviderId) => void;
  onRevokeConsent: (providerId: ExternalStorageProviderId) => void;
  onSyncChannel: (providerId: ExternalStorageProviderId) => void;
  onTransferFile: (payload: {
    fileId: string;
    targetProvider: StorageProviderId;
    mode: 'move' | 'copy';
  }) => void;
}

export function DriveView({
  initialTab = 'all',
  files,
  attachmentsBytes,
  installedStorageIds,
  storageChannels,
  sort,
  isRtl,
  locale,
  onChangeSort,
  onCreateKb,
  onUploadFile,
  onUploadFolder,
  onDropFiles,
  onDeleteFiles,
  onGoToMarket,
  onApproveConsent,
  onRevokeConsent,
  onSyncChannel,
  onTransferFile,
}: DriveViewProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<DriveViewTab>(initialTab);
  const [providerFilter, setProviderFilter] = useState<'all' | StorageProviderId>('all');
  const [uploadTarget, setUploadTarget] = useState<StorageProviderId>('axoz');
  const [imageSource, setImageSource] = useState<DriveImageSource>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<LibraryViewMode>('list');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [transferFile, setTransferFile] = useState<DriveFileItem | null>(null);

  const summary = useMemo(
    () =>
      computeStorageSummary({
        files,
        attachmentsBytes,
        installedIds: installedStorageIds,
        channels: storageChannels,
      }),
    [files, attachmentsBytes, installedStorageIds, storageChannels]
  );

  const connectedTargets = useMemo(
    () => [
      summary.axoz,
      ...summary.externalChannels.filter((c) => c.status === 'connected'),
    ],
    [summary]
  );

  const pendingConsentCount = summary.externalChannels.filter(
    (c) => c.status === 'pending_consent'
  ).length;

  const fileCategories: Array<{ id: DriveCategory; label: string }> = [
    { id: 'all', label: t('libraryModule.drive.all') },
    { id: 'documents', label: t('libraryModule.drive.documents') },
    { id: 'images', label: t('libraryModule.drive.images') },
    { id: 'videos', label: t('libraryModule.drive.videos') },
    { id: 'audio', label: t('libraryModule.drive.audio') },
    { id: 'files', label: t('libraryModule.drive.files') },
  ];

  const sourceChips: Array<{ id: DriveImageSource; label: string }> = [
    { id: 'all', label: t('libraryModule.drive.srcAll') },
    { id: 'ai', label: t('libraryModule.drive.srcAi') },
    { id: 'uploaded', label: t('libraryModule.drive.srcUploaded') },
    { id: 'acceptance', label: t('libraryModule.drive.srcAcceptance') },
  ];

  const isSpecialTab = activeTab === 'channels' || activeTab === 'storage';
  const currentCategory: DriveCategory = isSpecialTab ? 'all' : activeTab;

  const visibleByChannel = useMemo(
    () =>
      filterVisibleDriveFiles(files, installedStorageIds, storageChannels, providerFilter),
    [files, installedStorageIds, storageChannels, providerFilter]
  );

  const filtered = sortDriveFiles(
    filterDriveFiles(visibleByChannel, currentCategory, imageSource, query),
    sort
  );
  const allSelected = filtered.length > 0 && filtered.every((f) => selectedIds.includes(f.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((f) => f.id));
    }
  };

  const getFileIcon = (item: DriveFileItem) => {
    if (item.category === 'images') return <ImageIcon className="h-4 w-4 shrink-0 text-[#1d78f2]" />;
    if (item.category === 'videos') return <Film className="h-4 w-4 shrink-0 text-purple-500" />;
    if (item.category === 'audio') return <Music className="h-4 w-4 shrink-0 text-amber-500" />;
    if (item.category === 'documents') return <FileText className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />;
    return <Paperclip className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />;
  };

  const safeUploadTarget: StorageProviderId = connectedTargets.some(
    (item) => item.providerId === uploadTarget
  )
    ? uploadTarget
    : 'axoz';

  const handleBrowseChannel = (providerId: StorageProviderId) => {
    setProviderFilter(providerId);
    setActiveTab('all');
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
        if (e.dataTransfer.files?.length) onDropFiles(e.dataTransfer.files, safeUploadTarget);
      }}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-0.5 rounded-xl bg-[var(--surface-sidebar)] p-1">
          {fileCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveTab(cat.id);
                setSelectedIds([]);
              }}
              className={cn(
                'rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
                activeTab === cat.id
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              )}
            >
              {cat.label}
            </button>
          ))}

          <span className="mx-1 h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setActiveTab('channels')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
              activeTab === 'channels'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            <Cloud className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{t('libraryModule.drive.tabChannels')}</span>
            {pendingConsentCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF6700] px-1 text-[10px] font-bold text-white tabular-nums">
                {pendingConsentCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition whitespace-nowrap',
              activeTab === 'storage'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            <PieChart className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>{t('libraryModule.drive.tabStorage')}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isSpecialTab && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onDeleteFiles(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/5 px-2.5 text-[12px] font-medium text-rose-600 hover:bg-rose-500/12"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t('libraryModule.common.delete')} ({selectedIds.length})</span>
            </button>
          )}

          {!isSpecialTab && (
            <>
              {searchOpen ? (
                <div className="flex h-8 w-44 items-center gap-1.5 rounded-lg border border-[#FF6700] bg-[var(--surface-card)] px-2.5">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onBlur={() => {
                      if (!query.trim()) setSearchOpen(false);
                    }}
                    placeholder={t('libraryModule.common.searchFiles')}
                    className="w-full min-w-0 bg-transparent text-[12.5px] text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label={t('libraryModule.common.search')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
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

              <LibraryViewModeMenu
                mode={viewMode}
                onChange={setViewMode}
                listLabel={t('libraryModule.viewMode.list')}
                gridLabel={t('libraryModule.viewMode.grid')}
              />
            </>
          )}

          <LibraryAddMenu
            label={t('libraryModule.common.add')}
            newKbLabel={t('libraryModule.addMenu.newKb')}
            uploadFileLabel={t('libraryModule.addMenu.uploadFile')}
            uploadFolderLabel={t('libraryModule.addMenu.uploadFolder')}
            onNewKb={onCreateKb}
            onUploadFile={() => onUploadFile(safeUploadTarget)}
            onUploadFolder={() => onUploadFolder(safeUploadTarget)}
          />
        </div>
      </div>

      {/* Compact Storage Strip + Channel Filter Pills on File Tabs */}
      {!isSpecialTab && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)]/60 bg-[var(--surface-subtle)]/35 px-5 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setProviderFilter('all')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[12px] font-medium transition',
                providerFilter === 'all'
                  ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
              )}
            >
              {t('libraryModule.drive.allSources')}
            </button>

            {connectedTargets.map((target) => (
              <button
                key={target.providerId}
                type="button"
                onClick={() => setProviderFilter(target.providerId)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium transition',
                  providerFilter === target.providerId
                    ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: target.meta.accentColor }}
                />
                <span>{locale === 'ar' ? target.meta.nameAr : target.meta.name}</span>
              </button>
            ))}

            {pendingConsentCount > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('channels')}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-medium text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
              >
                <Cloud className="h-3 w-3" />
                <span>
                  {pendingConsentCount} {t('libraryModule.drive.statusPending')}
                </span>
              </button>
            )}
          </div>

          {/* Clickable compact quota bar leading to full Storage Overview */}
          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className="flex items-center gap-2.5 rounded-lg px-2 py-1 text-[11.5px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)]"
          >
            <HardDrive className="h-3.5 w-3.5 text-[#FF6700]" />
            <span dir="ltr" className="tabular-nums font-medium">
              {formatStorageSize(summary.axoz.usedBytes)} / {formatStorageSize(summary.axoz.quotaBytes)}
            </span>
            <div className="hidden w-20 sm:block">
              <StorageProgressBar percent={summary.axoz.percent} color="#FF6700" heightClass="h-1.5" />
            </div>
            <span dir="ltr" className="font-semibold text-[#FF6700] tabular-nums">
              {summary.axoz.percent.toFixed(0)}%
            </span>
          </button>
        </div>
      )}

      {/* Images Source Filter Row */}
      {activeTab === 'images' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)]/60 px-5 py-2">
          <div className="flex items-center gap-2.5 text-[12.5px] text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded accent-[#FF6700]"
            />
            <span className="tabular-nums">
              {t('libraryModule.drive.totalItems', { count: filtered.length })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {sourceChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setImageSource(chip.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-[12px] font-medium transition',
                  imageSource === chip.id
                    ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {activeTab === 'storage' ? (
          <DriveStorageOverview
            summary={summary}
            locale={locale}
            onGoToMarket={onGoToMarket}
            onApproveConsent={onApproveConsent}
            onBrowseChannel={handleBrowseChannel}
            onUploadToChannel={onUploadFile}
          />
        ) : activeTab === 'channels' ? (
          <DriveChannelsPanel
            summary={summary}
            storageChannels={storageChannels}
            locale={locale}
            onGoToMarket={onGoToMarket}
            onApproveConsent={onApproveConsent}
            onRevokeConsent={onRevokeConsent}
            onSyncChannel={onSyncChannel}
            onBrowseChannel={handleBrowseChannel}
            onUploadToChannel={onUploadFile}
          />
        ) : filtered.length === 0 ? (
          activeTab === 'images' && imageSource !== 'all' ? (
            <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
              <ImageIcon className="mb-3 h-9 w-9 text-[var(--ink-muted)]/70" strokeWidth={1.6} />
              <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                {t('libraryModule.drive.emptySourceTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setImageSource('all')}
                className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
              >
                {t('libraryModule.drive.showAllSources')}
              </button>
            </div>
          ) : (
            <div
              className={cn(
                'mx-auto flex max-w-2xl flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-14 text-center transition',
                isDragOver
                  ? 'border-[#FF6700] bg-[#FF6700]/5'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/35'
              )}
            >
              <h2 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                {t('libraryModule.kb.dragFilesTitle')}
              </h2>
              <p className="mt-1 text-[12px] text-[var(--ink-muted)]">{t('libraryModule.kb.or')}</p>

              {/* Upload destination picker when multiple channels are connected */}
              {connectedTargets.length > 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[12px]">
                  <span className="text-[var(--ink-muted)]">
                    {t('libraryModule.drive.targetUploadLabel')}
                  </span>
                  {connectedTargets.map((target) => (
                    <button
                      key={target.providerId}
                      type="button"
                      onClick={() => setUploadTarget(target.providerId)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition',
                        safeUploadTarget === target.providerId
                          ? 'border-[#FF6700] bg-[#FF6700]/10 text-[#FF6700]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)]'
                      )}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: target.meta.accentColor }}
                      />
                      <span>{locale === 'ar' ? target.meta.nameAr : target.meta.name}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-4 sm:grid-cols-3">
                <TactileDropActionCard
                  label={t('libraryModule.kb.createKb')}
                  tone="purple"
                  onClick={onCreateKb}
                />
                <TactileDropActionCard
                  label={t('libraryModule.kb.uploadFile')}
                  tone="amber"
                  onClick={() => onUploadFile(safeUploadTarget)}
                />
                <TactileDropActionCard
                  label={t('libraryModule.kb.uploadFolder')}
                  tone="blue"
                  onClick={() => onUploadFolder(safeUploadTarget)}
                />
              </div>
            </div>
          )
        ) : activeTab === 'images' || viewMode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((item) => {
              const checked = selectedIds.includes(item.id);
              const providerId = getEffectiveProvider(item);
              const meta = getProviderMeta(providerId);
              return (
                <div
                  key={item.id}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl border bg-[var(--surface-card)] transition',
                    checked
                      ? 'border-[#FF6700] ring-1 ring-[#FF6700]/40'
                      : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                  )}
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[var(--surface-sidebar)]">
                    {item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      getFileIcon(item)
                    )}
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={item.name}
                      className="absolute start-2.5 top-2.5 h-4 w-4 rounded accent-[#FF6700]"
                    />
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                      {item.name}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <StorageProviderBadge
                        providerId={providerId}
                        label={locale === 'ar' ? meta.nameAr : meta.name}
                        color={meta.accentColor}
                      />
                      <span dir="ltr" className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                        {formatStorageSize(item.sizeBytes)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      {providerId !== 'axoz' ? (
                        <button
                          type="button"
                          onClick={() =>
                            onTransferFile({
                              fileId: item.id,
                              targetProvider: 'axoz',
                              mode: 'move',
                            })
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FF6700]/10 px-2 text-[11px] font-medium text-[#FF6700] hover:bg-[#FF6700]/18"
                        >
                          <ArrowDownToLine className="h-3 w-3" />
                          <span>{t('libraryModule.drive.pullToAxoz')}</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                          {formatRelativeTimestamp(item.createdAt, locale)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setTransferFile(item)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        <span>{t('libraryModule.drive.moveTo')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-start text-[12px] font-medium text-[var(--ink-muted)]">
                  <th className="w-10 py-2.5 ps-2 text-start">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label={t('libraryModule.drive.all')}
                      className="h-4 w-4 rounded accent-[#FF6700]"
                    />
                  </th>
                  <th className="py-2.5 pe-4 text-start font-medium">
                    {t('libraryModule.drive.colFile')}
                  </th>
                  <th className="py-2.5 pe-4 text-start font-medium">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSort({
                          field: 'date',
                          direction: sort.field === 'date' && sort.direction === 'desc' ? 'asc' : 'desc',
                        })
                      }
                      className="inline-flex items-center gap-1 hover:text-[var(--ink-primary)]"
                    >
                      <span>{t('libraryModule.drive.colCreatedAt')}</span>
                      <span aria-hidden="true">
                        {sort.field === 'date' && sort.direction === 'asc' ? '↑' : '↓'}
                      </span>
                    </button>
                  </th>
                  <th className="py-2.5 pe-4 text-start font-medium">
                    {t('libraryModule.drive.colCreator')}
                  </th>
                  <th className="py-2.5 pe-4 text-start font-medium">
                    {t('libraryModule.drive.colSource')}
                  </th>
                  <th className="py-2.5 pe-4 text-start font-medium">
                    {t('libraryModule.sort.size')}
                  </th>
                  <th className="py-2.5 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]/70">
                {filtered.map((item) => {
                  const providerId = getEffectiveProvider(item);
                  const meta = getProviderMeta(providerId);
                  const status = resolveDriveFileProcessingStatus(item);
                  const creatorName = item.creator || 'Alaa';
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="py-3 ps-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item.id)}
                          onChange={() => toggleSelect(item.id)}
                          aria-label={item.name}
                          className="h-4 w-4 rounded accent-[#FF6700]"
                        />
                      </td>
                      <td className="py-3 pe-4">
                        <div className="flex min-w-0 items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            {item.previewUrl ? (
                              <img
                                src={item.previewUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="h-6 w-6 shrink-0 rounded object-cover"
                              />
                            ) : (
                              <FileTypeBadge fileName={item.name} mimeType={item.mimeType} />
                            )}
                            <span dir="auto" className="truncate font-medium text-[var(--ink-primary)]">
                              {item.name}
                            </span>
                          </div>
                          {status === 'chunking' && (
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sky-500/12 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-sky-500 animate-pulse"
                                aria-hidden="true"
                              />
                              <span>{t('libraryModule.drive.chunking')}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pe-4 text-[var(--ink-secondary)] whitespace-nowrap">
                        {formatRelativeTimestamp(item.createdAt, locale)}
                      </td>
                      <td className="py-3 pe-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                          <PixelMosaicLogo className="h-5 w-5 rounded-full" />
                          <span dir="auto">{creatorName}</span>
                        </span>
                      </td>
                      <td className="py-3 pe-4">
                        <StorageProviderBadge
                          providerId={providerId}
                          label={locale === 'ar' ? meta.nameAr : meta.name}
                          color={meta.accentColor}
                        />
                      </td>
                      <td className="py-3 pe-4 text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                        <span dir="ltr">{formatStorageSize(item.sizeBytes)}</span>
                      </td>
                      <td className="py-3 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {providerId !== 'axoz' && (
                            <button
                              type="button"
                              onClick={() =>
                                onTransferFile({
                                  fileId: item.id,
                                  targetProvider: 'axoz',
                                  mode: 'move',
                                })
                              }
                              className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FF6700]/10 px-2.5 text-[11.5px] font-medium text-[#FF6700] hover:bg-[#FF6700]/18 whitespace-nowrap"
                            >
                              <ArrowDownToLine className="h-3.5 w-3.5" />
                              <span>{t('libraryModule.drive.pullToAxoz')}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setTransferFile(item)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[11.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] whitespace-nowrap"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            <span>{t('libraryModule.drive.moveTo')}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Cross-channel Move / Copy Modal */}
      <DriveTransferModal
        file={transferFile}
        availableTargets={connectedTargets}
        locale={locale}
        onClose={() => setTransferFile(null)}
        onConfirm={onTransferFile}
      />
    </div>
  );
}
