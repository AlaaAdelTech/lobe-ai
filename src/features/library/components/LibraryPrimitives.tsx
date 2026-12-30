/**
 * @file src/features/library/components/LibraryPrimitives.tsx
 * @description Shared UI controls for the Axoz Library module: Sort popover, View mode switcher,
 * Add dropdown with Connect -> Notion submenu, tactile upload cards, and gradient cover picker.
 */

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FolderPlus,
  FolderUp,
  ImagePlus,
  LayoutGrid,
  Link2,
  List,
  MoreHorizontal,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import { KB_COVER_PRESETS, getCoverGradient, getFileTypeBadgeMeta } from '../libraryLogic';
import type {
  LibrarySortConfig,
  LibrarySortDirection,
  LibrarySortField,
  LibraryViewMode,
} from '../types';

/** Blue stacked books glyph matching the Knowledge base icon across the reference screens. */
export function KnowledgeBaseIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('h-4 w-4 shrink-0 text-[#1d78f2]', className)}
      aria-hidden="true"
    >
      <path d="M5 4v16" />
      <path d="M9.5 4v16" />
      <path d="M14.5 5l4.2 14.5" />
    </svg>
  );
}

/** Compact rounded file-type badge (TXT, MD, PDF, DOC, etc.) matching Drive/Home upload rows. */
export function FileTypeBadge({
  fileName,
  mimeType,
  className,
}: {
  fileName: string;
  mimeType?: string;
  className?: string;
}) {
  const meta = getFileTypeBadgeMeta(fileName, mimeType);
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-[26px] shrink-0 items-center justify-center rounded px-1 font-mono text-[9px] font-bold tracking-tight uppercase select-none',
        meta.bgClass,
        meta.textClass,
        className
      )}
      aria-hidden="true"
    >
      {meta.label}
    </span>
  );
}

/** Tactile file/folder/KB quick-action cards used inside Drive & KB empty dropzones. */
export function TactileDropActionCard({
  label,
  tone,
  onClick,
}: {
  label: string;
  tone: 'amber' | 'blue' | 'purple';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex h-[132px] w-full flex-col items-center justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-sidebar)] px-4 pt-4 pb-0 text-center transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
    >
      <span className="relative z-10 text-[13.5px] font-medium text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]">
        {label}
      </span>

      {/* Soft ambient glow beneath the badge */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -bottom-3 h-16 w-24 rounded-full blur-2xl opacity-35 transition-opacity group-hover:opacity-55',
          tone === 'amber' && 'bg-amber-400',
          tone === 'blue' && 'bg-blue-500',
          tone === 'purple' && 'bg-fuchsia-500'
        )}
      />

      {tone === 'amber' && (
        <span className="relative z-10 flex h-12 w-12 translate-y-2 items-center justify-center rounded-t-xl rounded-tr-[18px] bg-gradient-to-br from-[#f6b128] to-[#df8300] text-white shadow-md transition-transform duration-150 group-hover:translate-y-1">
          <ArrowUp className="h-5 w-5" strokeWidth={2.3} />
        </span>
      )}

      {tone === 'blue' && (
        <span className="relative z-10 flex h-10 w-14 translate-y-2 items-center justify-center rounded-t-xl bg-gradient-to-b from-[#1e88ff] to-[#005fe0] text-white shadow-md transition-transform duration-150 group-hover:translate-y-1">
          <span
            aria-hidden="true"
            className="absolute -top-1.5 start-0 h-2 w-5 rounded-t-md bg-[#1e88ff]"
          />
          <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
        </span>
      )}

      {tone === 'purple' && (
        <span className="relative z-10 flex h-10 w-14 translate-y-2 items-center justify-center rounded-t-xl bg-gradient-to-b from-[#c45de0] to-[#9c32be] text-white shadow-md transition-transform duration-150 group-hover:translate-y-1">
          <span
            aria-hidden="true"
            className="absolute -top-1.5 start-0 h-2 w-5 rounded-t-md bg-[#c45de0]"
          />
          <Plus className="h-4 w-4" strokeWidth={2.5} />
        </span>
      )}
    </button>
  );
}

/** Shared Sort dropdown matching the SORT BY / SORT DIRECTION reference popover. */
export function LibrarySortPopover({
  value,
  onChange,
  isRtl,
  labels,
  compact = false,
}: {
  value: LibrarySortConfig;
  onChange: (next: LibrarySortConfig) => void;
  isRtl: boolean;
  labels: {
    sortTrigger: string;
    sortBy: string;
    custom: string;
    name: string;
    date: string;
    size: string;
    direction: string;
    asc: string;
    desc: string;
  };
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const fields: Array<{ id: LibrarySortField; label: string }> = [
    { id: 'custom', label: labels.custom },
    { id: 'name', label: labels.name },
    { id: 'date', label: labels.date },
    { id: 'size', label: labels.size },
  ];

  const directions: Array<{ id: LibrarySortDirection; label: string }> = [
    { id: 'asc', label: labels.asc },
    { id: 'desc', label: labels.desc },
  ];

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={labels.sortTrigger}
        aria-expanded={open}
        className={cn(
          'inline-flex items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
          compact ? 'h-6 w-6' : 'h-8 w-8',
          open && 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
        )}
      >
        <ArrowDownUp className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} strokeWidth={1.75} />
      </button>

      {open && (
        <div
          className={cn(
            'popover-surface absolute top-full z-50 mt-1.5 w-48 rounded-xl p-1.5',
            isRtl ? 'start-0' : 'end-0'
          )}
        >
          <div className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-semibold tracking-wider text-[var(--ink-muted)]">
            {labels.sortBy}
          </div>
          {fields.map((field) => (
            <button
              key={field.id}
              type="button"
              onClick={() => {
                onChange({ ...value, field: field.id });
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                {value.field === field.id && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
              </span>
              <span>{field.label}</span>
            </button>
          ))}

          <div className="my-1.5 border-t border-[var(--border-hairline)]" />

          <div className="px-2.5 pt-0.5 pb-1 text-[10.5px] font-semibold tracking-wider text-[var(--ink-muted)]">
            {labels.direction}
          </div>
          {directions.map((dir) => (
            <button
              key={dir.id}
              type="button"
              onClick={() => {
                onChange({ ...value, direction: dir.id });
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                {value.direction === dir.id && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
              </span>
              <span>{dir.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Shared List/Grid view toggle dropdown. */
export function LibraryViewModeMenu({
  mode,
  onChange,
  listLabel,
  gridLabel,
}: {
  mode: LibraryViewMode;
  onChange: (next: LibraryViewMode) => void;
  listLabel: string;
  gridLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={mode === 'list' ? listLabel : gridLabel}
        aria-expanded={open}
        className={cn(
          'inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
          open && 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
        )}
      >
        {mode === 'list' ? (
          <List className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
        )}
        <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div className="popover-surface absolute end-0 top-full z-50 mt-1.5 w-40 rounded-xl p-1.5">
          <button
            type="button"
            onClick={() => {
              onChange('list');
              setOpen(false);
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
          >
            <span className="inline-flex items-center gap-2">
              <List className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
              <span>{listLabel}</span>
            </span>
            {mode === 'list' && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
          </button>
          <button
            type="button"
            onClick={() => {
              onChange('grid');
              setOpen(false);
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
          >
            <span className="inline-flex items-center gap-2">
              <LayoutGrid className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
              <span>{gridLabel}</span>
            </span>
            {mode === 'grid' && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
          </button>
        </div>
      )}
    </div>
  );
}

/** Shared orange "+ Add" dropdown with optional "Connect... -> Notion" submenu. */
export function LibraryAddMenu({
  label,
  newPageLabel,
  newFolderLabel,
  uploadFileLabel,
  uploadFolderLabel,
  connectLabel,
  newKbLabel,
  onNewPage,
  onNewFolder,
  onUploadFile,
  onUploadFolder,
  onNewKb,
  onConnectNotion,
  showConnect = false,
}: {
  label: string;
  newPageLabel?: string;
  newFolderLabel?: string;
  uploadFileLabel: string;
  uploadFolderLabel: string;
  connectLabel?: string;
  newKbLabel?: string;
  onNewPage?: () => void;
  onNewFolder?: () => void;
  onUploadFile: () => void;
  onUploadFolder: () => void;
  onNewKb?: () => void;
  onConnectNotion?: () => void;
  showConnect?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
        setConnectOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3.5 text-[12.5px] font-medium text-white shadow-sm transition hover:bg-[#e85d00] whitespace-nowrap"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
        <span>{label}</span>
      </button>

      {open && (
        <div className="popover-surface absolute end-0 top-full z-50 mt-1.5 w-48 rounded-xl p-1.5">
          {onNewPage && newPageLabel && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNewPage();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              <FilePlus2 className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.7} />
              <span>{newPageLabel}</span>
            </button>
          )}
          {onNewFolder && newFolderLabel && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNewFolder();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              <FolderPlus className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.7} />
              <span>{newFolderLabel}</span>
            </button>
          )}
          {onNewKb && newKbLabel && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNewKb();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              <KnowledgeBaseIcon className="h-4 w-4" />
              <span>{newKbLabel}</span>
            </button>
          )}

          {(onNewPage || onNewFolder || onNewKb) && (
            <div className="my-1 border-t border-[var(--border-hairline)]" />
          )}

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onUploadFile();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
          >
            <Upload className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.7} />
            <span>{uploadFileLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onUploadFolder();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
          >
            <FolderUp className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.7} />
            <span>{uploadFolderLabel}</span>
          </button>

          {showConnect && connectLabel && onConnectNotion && (
            <>
              <div className="my-1 border-t border-[var(--border-hairline)]" />
              <div
                className="relative"
                onMouseEnter={() => setConnectOpen(true)}
                onMouseLeave={() => setConnectOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setConnectOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Link2 className="h-4 w-4 text-[var(--ink-secondary)]" strokeWidth={1.7} />
                    <span>{connectLabel}</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)] rtl:rotate-180" />
                </button>

                {connectOpen && (
                  <div className="popover-surface absolute end-full top-0 z-50 me-1.5 w-40 rounded-xl p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setConnectOpen(false);
                        onConnectNotion();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[var(--border-strong)] bg-[var(--surface-card)] font-serif text-[12px] font-bold">
                        N
                      </span>
                      <span>Notion</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Shared Knowledge Base "..." overflow menu with Delete action. */
export function KbMoreMenu({
  deleteLabel,
  onDelete,
}: {
  deleteLabel: string;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="More options"
        aria-expanded={open}
        className={cn(
          'inline-flex h-8 items-center gap-0.5 rounded-lg px-1.5 text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
          open && 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
        )}
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-hairline)]">
          <MoreHorizontal className="h-3.5 w-3.5" />
        </span>
        <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div className="popover-surface absolute end-0 top-full z-50 mt-1.5 w-52 rounded-xl p-1.5">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
            <span>{deleteLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/** Shared gradient cover selector used by Create KB Modal and KB Settings. */
export function CoverPicker({
  presetId,
  customCoverUrl,
  onSelectPreset,
  onUploadImage,
  onUseDefault,
  uploadLabel,
  hintLabel,
  useDefaultLabel,
}: {
  presetId: string;
  customCoverUrl: string | null;
  onSelectPreset: (id: string) => void;
  onUploadImage: (dataUrl: string) => void;
  onUseDefault?: () => void;
  uploadLabel: string;
  hintLabel?: string;
  useDefaultLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div className="space-y-3">
      {/* Live cover preview */}
      <div
        className="h-20 w-full overflow-hidden rounded-xl border border-[var(--border-hairline)]"
        style={
          customCoverUrl
            ? undefined
            : { background: getCoverGradient(presetId) }
        }
      >
        {customCoverUrl && (
          <img
            src={customCoverUrl}
            alt="Cover preview"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {/* 4x2 curated gradient swatch grid */}
      <div className="grid grid-cols-4 gap-2">
        {KB_COVER_PRESETS.map((preset) => {
          const active = !customCoverUrl && presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-label={preset.label}
              title={preset.label}
              style={{ background: preset.cssGradient }}
              className={cn(
                'h-9 w-full rounded-lg transition hover:scale-[1.02]',
                active
                  ? 'ring-2 ring-[#FF6700] ring-offset-2 ring-offset-[var(--surface-card)]'
                  : 'border border-black/5'
              )}
            />
          );
        })}
      </div>

      {/* Upload row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
        >
          <ImagePlus className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
          <span>{uploadLabel}</span>
        </button>

        {useDefaultLabel && onUseDefault ? (
          <button
            type="button"
            onClick={onUseDefault}
            className="text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {useDefaultLabel}
          </button>
        ) : (
          hintLabel && (
            <span className="text-[11.5px] text-[var(--ink-muted)]">{hintLabel}</span>
          )
        )}
      </div>
    </div>
  );
}
