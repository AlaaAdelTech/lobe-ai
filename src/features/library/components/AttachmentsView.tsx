/**
 * @file src/features/library/components/AttachmentsView.tsx
 * @description Attachments & generations management view with live category counts,
 * grouped file rows, preview modal, copy name, and delete actions.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Eye, Image as ImageIcon, MoreHorizontal, Paperclip, Trash2, X } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { AxozLogo } from '../../../components/BrandMarks';
import { formatBytes, groupAttachments } from '../libraryLogic';
import type { AttachmentGroup, LibraryAttachmentItem } from '../types';

interface AttachmentsViewProps {
  items: LibraryAttachmentItem[];
  onDelete: (id: string) => void;
  onToast: (message: string) => void;
}

export function AttachmentsView({ items, onDelete, onToast }: AttachmentsViewProps) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'all' | AttachmentGroup>('all');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<LibraryAttachmentItem | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuId) return;
    function onOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuId(null);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuId]);

  const counts = items.reduce<Record<AttachmentGroup, number>>(
    (acc, item) => {
      acc[item.group] = (acc[item.group] ?? 0) + 1;
      return acc;
    },
    { chats: 0, channel: 0, page_images: 0, avatars: 0, ai_generations: 0 }
  );

  const tabs: Array<{ id: 'all' | AttachmentGroup; label: string; count: number }> = [
    { id: 'all', label: t('libraryModule.attachments.all'), count: items.length },
    { id: 'chats', label: t('libraryModule.attachments.chats'), count: counts.chats },
    { id: 'channel', label: t('libraryModule.attachments.channel'), count: counts.channel },
    { id: 'page_images', label: t('libraryModule.attachments.page_images'), count: counts.page_images },
    { id: 'avatars', label: t('libraryModule.attachments.avatars'), count: counts.avatars },
    { id: 'ai_generations', label: t('libraryModule.attachments.ai_generations'), count: counts.ai_generations },
  ];

  const grouped = groupAttachments(items, filter);

  const copyName = async (name: string) => {
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    onToast(name);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--surface-canvas)]">
      {/* Header */}
      <div className="shrink-0 border-b border-[var(--border-hairline)] px-6 py-4">
        <h1 className="font-display text-[17px] font-bold text-[var(--ink-primary)]">
          {t('libraryModule.common.attachments')}
        </h1>
        <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
          {t('libraryModule.attachments.subtitle')}
        </p>

        {/* Segmented Filter Tabs with Counts */}
        <div className="mt-4 flex flex-wrap items-center gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1 w-fit max-w-full">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition whitespace-nowrap',
                filter === tab.id
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              )}
            >
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped File Rows */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {grouped.length === 0 ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
            <Paperclip className="mb-3 h-9 w-9 text-[var(--ink-muted)]/70" strokeWidth={1.6} />
            <p className="text-[13.5px] font-medium text-[var(--ink-secondary)]">
              {t('libraryModule.attachments.empty')}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map((section) => (
              <section key={section.group} className="space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <h2 className="font-semibold text-[var(--ink-primary)]">
                    {t(`libraryModule.attachments.${section.group}`)}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-[var(--ink-muted)] tabular-nums">
                    <span>{section.items.length}</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr">{formatBytes(section.totalBytes)}</span>
                  </span>
                </div>

                <div className="divide-y divide-[var(--border-hairline)]/70 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                  {section.items.map((item) => {
                    const isOpen = menuId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[var(--surface-subtle)]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-sidebar)]">
                            {item.previewUrl ? (
                              <img
                                src={item.previewUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : item.group === 'avatars' ? (
                              <AxozLogo size="sm" />
                            ) : item.kind === 'image' ? (
                              <ImageIcon className="h-4 w-4 text-[#1d78f2]" strokeWidth={1.75} />
                            ) : (
                              <Paperclip className="h-4 w-4 text-[var(--ink-muted)]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                              {item.name}
                            </div>
                            <div className="truncate text-[11.5px] text-[var(--ink-muted)]">
                              {item.usageLabel}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-4">
                          <span dir="ltr" className="hidden text-[12px] text-[var(--ink-muted)] tabular-nums sm:inline">
                            {formatBytes(item.sizeBytes)}
                          </span>
                          <span className="hidden text-[12px] text-[var(--ink-muted)] tabular-nums md:inline">
                            {item.createdAt}
                          </span>
                          <div className="relative" ref={isOpen ? menuRef : undefined}>
                            <button
                              type="button"
                              onClick={() => setMenuId((curr) => (curr === item.id ? null : item.id))}
                              aria-label={`${item.name} options`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {isOpen && (
                              <div className="popover-surface absolute end-0 top-full z-50 mt-1 w-40 rounded-xl p-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMenuId(null);
                                    setPreviewItem(item);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                                  <span>{t('libraryModule.attachments.preview')}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMenuId(null);
                                    copyName(item.name);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                                >
                                  <Copy className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                                  <span>{t('libraryModule.attachments.copyName')}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMenuId(null);
                                    onDelete(item.id);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-rose-600 hover:bg-rose-500/10"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>{t('libraryModule.common.delete')}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewItem(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="popover-surface w-full max-w-lg overflow-hidden rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {previewItem.name}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {previewItem.previewUrl && (
                <img
                  src={previewItem.previewUrl}
                  alt={previewItem.name}
                  referrerPolicy="no-referrer"
                  className="max-h-[60vh] w-full rounded-xl object-contain bg-[var(--surface-sidebar)]"
                />
              )}
              <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
                <span>{previewItem.usageLabel}</span>
                <span>{formatBytes(previewItem.sizeBytes)}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
