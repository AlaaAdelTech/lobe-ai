/**
 * @file src/features/library/components/LibraryHomeView.tsx
 * @description Library Home view with 3 quick-action cards, Recently updated / Created by me tabs, and document table.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDownUp, FilePlus2, FileText, Folder, HardDrive, Upload } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { buildLibraryHomeEntries, formatShortClockOrDate } from '../libraryLogic';
import type { DriveFileItem, LibraryDoc } from '../types';
import { FileTypeBadge, KnowledgeBaseIcon, LibraryAddMenu } from './LibraryPrimitives';
import { PixelMosaicLogo } from '../../../components/BrandMarks';

interface LibraryHomeViewProps {
  docs: LibraryDoc[];
  driveFiles?: DriveFileItem[];
  currentUserName?: string;
  locale: 'ar' | 'en';
  onNewPage: () => void;
  onUploadFile: () => void;
  onUploadFolder: () => void;
  onNewKb: () => void;
  onOpenDoc: (docId: string) => void;
  onOpenDrive?: () => void;
}

export function LibraryHomeView({
  docs,
  driveFiles = [],
  currentUserName,
  locale,
  onNewPage,
  onUploadFile,
  onUploadFolder,
  onNewKb,
  onOpenDoc,
  onOpenDrive,
}: LibraryHomeViewProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<'recent' | 'mine'>('recent');
  const [sortAsc, setSortAsc] = useState(false);

  const visibleEntries = buildLibraryHomeEntries({
    docs,
    driveFiles,
    tab,
    sortAsc,
    currentUserName,
    untitledLabel: t('libraryModule.common.untitled'),
  });

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Section Header */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5">
        <h1 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('libraryModule.common.home')}
        </h1>

        <LibraryAddMenu
          label={t('libraryModule.common.add')}
          newPageLabel={t('libraryModule.addMenu.newPage')}
          newKbLabel={t('libraryModule.addMenu.newKb')}
          uploadFileLabel={t('libraryModule.addMenu.uploadFile')}
          uploadFolderLabel={t('libraryModule.addMenu.uploadFolder')}
          onNewPage={onNewPage}
          onNewKb={onNewKb}
          onUploadFile={onUploadFile}
          onUploadFolder={onUploadFolder}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
        {/* 3 Quick Action Cards */}
        <div className="grid gap-3.5 md:grid-cols-3">
          <button
            type="button"
            onClick={onNewPage}
            className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-start transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff3e8] text-[#FF6700] dark:bg-[#FF6700]/15">
              <FilePlus2 className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {t('libraryModule.home.newPageTitle')}
              </div>
              <div className="mt-0.5 truncate text-[12px] text-[var(--ink-muted)]">
                {t('libraryModule.home.newPageDesc')}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onUploadFile}
            className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-start transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff3e8] text-[#FF6700] dark:bg-[#FF6700]/15">
              <Upload className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {t('libraryModule.home.uploadTitle')}
              </div>
              <div className="mt-0.5 truncate text-[12px] text-[var(--ink-muted)]">
                {t('libraryModule.home.uploadDesc')}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onNewKb}
            className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-start transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff3e8] dark:bg-[#FF6700]/15">
              <KnowledgeBaseIcon className="h-5 w-5 text-[#FF6700]" />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {t('libraryModule.home.newKbTitle')}
              </div>
              <div className="mt-0.5 truncate text-[12px] text-[var(--ink-muted)]">
                {t('libraryModule.home.newKbDesc')}
              </div>
            </div>
          </button>
        </div>

        {/* Underline Tabs */}
        <div className="mt-7 flex items-center gap-6 border-b border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setTab('recent')}
            className={cn(
              'relative pb-2.5 text-[13px] font-medium transition-colors whitespace-nowrap',
              tab === 'recent'
                ? 'text-[#FF6700] font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            {t('libraryModule.home.recentlyUpdated')}
            {tab === 'recent' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#FF6700]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('mine')}
            className={cn(
              'relative pb-2.5 text-[13px] font-medium transition-colors whitespace-nowrap',
              tab === 'mine'
                ? 'text-[#FF6700] font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            )}
          >
            {t('libraryModule.home.createdByMe')}
            {tab === 'mine' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#FF6700]"
              />
            )}
          </button>
        </div>

        {/* Table */}
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-start text-[12px] font-medium text-[var(--ink-muted)]">
                <th className="py-2.5 pe-4 text-start font-medium">
                  {t('libraryModule.home.colTitle')}
                </th>
                <th className="py-2.5 pe-4 text-start font-medium">
                  {t('libraryModule.home.colLocation')}
                </th>
                <th className="py-2.5 pe-4 text-start font-medium">
                  <button
                    type="button"
                    onClick={() => setSortAsc((prev) => !prev)}
                    className="inline-flex items-center gap-1 hover:text-[var(--ink-primary)]"
                  >
                    <span>{t('libraryModule.home.colCreator')}</span>
                    <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pe-4 text-start font-medium">
                  {t('libraryModule.home.colCreated')}
                </th>
                <th className="py-2.5 text-start font-medium">
                  {t('libraryModule.home.colUpdated')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]/70">
              {visibleEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[13px] text-[var(--ink-muted)]">
                    {t('libraryModule.home.empty')}
                  </td>
                </tr>
              ) : (
                visibleEntries.map((entry) => {
                  const isDrive = entry.kind === 'drive';
                  const locationText = isDrive
                    ? t('libraryModule.common.drive')
                    : entry.locationLabel;
                  return (
                    <tr
                      key={`${entry.kind}-${entry.id}`}
                      onClick={() => (isDrive ? onOpenDrive?.() : onOpenDoc(entry.id))}
                      className="cursor-pointer transition-colors hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="py-3 pe-4">
                        <div className="flex items-center gap-2.5">
                          {isDrive ? (
                            <FileTypeBadge fileName={entry.title} mimeType={entry.mimeType} />
                          ) : (
                            <FileText className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                          )}
                          <span dir="auto" className="truncate font-medium text-[var(--ink-primary)]">
                            {entry.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pe-4 text-[var(--ink-secondary)]">
                        <span className="inline-flex items-center gap-1.5">
                          {isDrive ? (
                            <HardDrive className="h-3.5 w-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                          ) : (
                            <Folder className="h-3.5 w-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />
                          )}
                          <span dir="auto">{locationText}</span>
                        </span>
                      </td>
                      <td className="py-3 pe-4">
                        <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                          <PixelMosaicLogo className="h-5 w-5 rounded-full" />
                          <span dir="auto">{entry.creator}</span>
                        </span>
                      </td>
                      <td className="py-3 pe-4 text-[var(--ink-secondary)] tabular-nums">
                        {formatShortClockOrDate(entry.createdAt, locale)}
                      </td>
                      <td className="py-3 text-[var(--ink-secondary)] tabular-nums">
                        {formatShortClockOrDate(entry.updatedAt, locale)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
