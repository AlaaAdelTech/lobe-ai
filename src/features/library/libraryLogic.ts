/**
 * @file src/features/library/libraryLogic.ts
 * @description Pure, deterministic utilities for the Axoz Library module:
 * panel resizing/clamping math, sorting, filtering, formatting, cover presets, and export serializers.
 */

import type {
  AttachmentGroup,
  DriveCategory,
  DriveFileItem,
  DriveImageSource,
  KnowledgeBaseCoverPreset,
  LibraryAttachmentItem,
  LibraryDoc,
  LibrarySortConfig,
  WorkArtifactItem,
  WorksTab,
} from './types';

export const KB_COVER_PRESETS: KnowledgeBaseCoverPreset[] = [
  {
    id: 'sunset-peach',
    label: 'Sunset Peach',
    cssGradient: 'linear-gradient(115deg, #f8d46b 0%, #f5b47c 50%, #f49782 100%)',
  },
  {
    id: 'sky-breeze',
    label: 'Sky Breeze',
    cssGradient: 'linear-gradient(135deg, #8ec5ff 0%, #b5d9ff 55%, #d6ecff 100%)',
  },
  {
    id: 'lavender-mist',
    label: 'Lavender Mist',
    cssGradient: 'linear-gradient(135deg, #f2b7dc 0%, #c8b6f2 55%, #a8c5ff 100%)',
  },
  {
    id: 'warm-mint',
    label: 'Warm Mint',
    cssGradient: 'linear-gradient(115deg, #f6d591 0%, #d4eedc 55%, #bef1ee 100%)',
  },
  {
    id: 'amber-coral',
    label: 'Amber Coral',
    cssGradient: 'linear-gradient(135deg, #fbd268 0%, #f79b6f 55%, #f58a7b 100%)',
  },
  {
    id: 'aqua-jade',
    label: 'Aqua Jade',
    cssGradient: 'linear-gradient(135deg, #5ef0b4 0%, #6ce2cc 55%, #7fc8f8 100%)',
  },
  {
    id: 'lime-meadow',
    label: 'Lime Meadow',
    cssGradient: 'linear-gradient(135deg, #d7f56f 0%, #a5ef84 55%, #7ce29e 100%)',
  },
  {
    id: 'cobalt-violet',
    label: 'Cobalt Violet',
    cssGradient: 'linear-gradient(120deg, #5b8df6 0%, #6f5cd1 55%, #7e4fb8 100%)',
  },
];

export const KB_DEFAULT_COVER_ID = 'warm-mint';

export function getCoverGradient(presetId: string): string {
  return (
    KB_COVER_PRESETS.find((preset) => preset.id === presetId)?.cssGradient ??
    KB_COVER_PRESETS[0].cssGradient
  );
}

/**
 * Computes a clamped pane width and whether the pane should snap-collapse when dragged below threshold.
 */
export function computeResizablePaneState(params: {
  startWidth: number;
  deltaX: number;
  side: 'inline-start' | 'inline-end';
  isRtl: boolean;
  minWidth: number;
  maxWidth: number;
  collapseThreshold: number;
}): { width: number; shouldCollapse: boolean } {
  const { startWidth, deltaX, side, isRtl, minWidth, maxWidth, collapseThreshold } = params;

  // In LTR, inline-start is left (drag right = +deltaX grows pane) and inline-end is right (drag left = -deltaX grows pane).
  // In RTL, inline-start is right (drag left = -deltaX grows pane) and inline-end is left (drag right = +deltaX grows pane).
  const growsOnPositiveDelta = (side === 'inline-start' && !isRtl) || (side === 'inline-end' && isRtl);
  const rawWidth = startWidth + (growsOnPositiveDelta ? deltaX : -deltaX);

  if (rawWidth < collapseThreshold) {
    return { width: minWidth, shouldCollapse: true };
  }

  return {
    width: Math.max(minWidth, Math.min(maxWidth, Math.round(rawWidth))),
    shouldCollapse: false,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatShortClockOrDate(iso: string, locale: 'ar' | 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  return date.toLocaleDateString(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatRelativeAge(iso: string, locale: 'ar' | 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Math.max(0, Date.now() - date.getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return locale === 'ar' ? 'الآن' : 'just now';
  if (mins < 60) {
    return locale === 'ar' ? `منذ ${mins} د` : `${mins} minute${mins === 1 ? '' : 's'} ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return locale === 'ar' ? `منذ ${hours} س` : `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }
  const days = Math.floor(hours / 24);
  return locale === 'ar' ? `منذ ${days} ي` : `${days} day${days === 1 ? '' : 's'} ago`;
}

export function sortLibraryDocs(docs: LibraryDoc[], sort: LibrarySortConfig): LibraryDoc[] {
  const list = [...docs];
  const factor = sort.direction === 'asc' ? 1 : -1;

  list.sort((a, b) => {
    if (sort.field === 'name') {
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }) * factor;
    }
    if (sort.field === 'size') {
      return (a.sizeBytes - b.sizeBytes) * factor;
    }
    if (sort.field === 'date') {
      return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * factor;
    }
    return (a.orderIndex - b.orderIndex) * factor;
  });

  return list;
}

export function sortDriveFiles(files: DriveFileItem[], sort: LibrarySortConfig): DriveFileItem[] {
  const list = [...files];
  const factor = sort.direction === 'asc' ? 1 : -1;

  list.sort((a, b) => {
    if (sort.field === 'name') {
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) * factor;
    }
    if (sort.field === 'size') {
      return (a.sizeBytes - b.sizeBytes) * factor;
    }
    if (sort.field === 'date') {
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * factor;
    }
    return (a.orderIndex - b.orderIndex) * factor;
  });

  return list;
}

export function filterDriveFiles(
  files: DriveFileItem[],
  category: DriveCategory,
  imageSource: DriveImageSource,
  query: string
): DriveFileItem[] {
  const needle = query.trim().toLowerCase();
  return files.filter((file) => {
    const matchesCat = category === 'all' || file.category === category;
    const matchesSource =
      category !== 'images' || imageSource === 'all' || file.source === imageSource;
    const matchesQuery = !needle || file.name.toLowerCase().includes(needle);
    return matchesCat && matchesSource && matchesQuery;
  });
}

export function filterWorks(
  works: WorkArtifactItem[],
  tab: WorksTab,
  agentId: string | 'all'
): WorkArtifactItem[] {
  return works.filter((item) => {
    const matchesTab =
      tab === 'all' ||
      (tab === 'tasks' && item.kind === 'task') ||
      (tab === 'documents' && item.kind === 'document') ||
      (tab === 'canvas' && item.kind === 'canvas') ||
      (tab === 'artifacts' && item.kind === 'artifact');
    const matchesAgent = agentId === 'all' || item.agentId === agentId;
    return matchesTab && matchesAgent;
  });
}

export function groupAttachments(
  items: LibraryAttachmentItem[],
  filter: 'all' | AttachmentGroup
): Array<{ group: AttachmentGroup; items: LibraryAttachmentItem[]; totalBytes: number }> {
  const order: AttachmentGroup[] = ['chats', 'channel', 'page_images', 'avatars', 'ai_generations'];
  const groupsToShow = filter === 'all' ? order : [filter];

  return groupsToShow
    .map((group) => {
      const grouped = items.filter((item) => item.group === group);
      return {
        group,
        items: grouped,
        totalBytes: grouped.reduce((sum, curr) => sum + curr.sizeBytes, 0),
      };
    })
    .filter((entry) => entry.items.length > 0);
}

export function inferDriveCategoryFromFile(fileName: string, mimeType: string): Exclude<DriveCategory, 'all'> {
  const mime = mimeType.toLowerCase();
  const lower = fileName.toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/.test(lower)) return 'images';
  if (mime.startsWith('video/') || /\.(mp4|mov|webm|mkv)$/.test(lower)) return 'videos';
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|ogg)$/.test(lower)) return 'audio';
  if (/\.(md|txt|doc|docx|pdf|rtf)$/.test(lower)) return 'documents';
  return 'files';
}

export function exportDocAsFormat(
  doc: Pick<LibraryDoc, 'title' | 'content'>,
  format: 'markdown' | 'html' | 'txt'
): { filename: string; mimeType: string; body: string } {
  const safeName = (doc.title.trim() || 'untitled').replace(/[\\/:*?"<>|]/g, '-');
  if (format === 'markdown') {
    return {
      filename: `${safeName}.md`,
      mimeType: 'text/markdown;charset=utf-8',
      body: `# ${doc.title}\n\n${doc.content}`,
    };
  }
  if (format === 'html') {
    const escapedTitle = doc.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escapedBody = doc.content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    return {
      filename: `${safeName}.html`,
      mimeType: 'text/html;charset=utf-8',
      body: `<!doctype html><html><head><meta charset="utf-8"><title>${escapedTitle}</title></head><body><h1>${escapedTitle}</h1><p>${escapedBody}</p></body></html>`,
    };
  }
  return {
    filename: `${safeName}.txt`,
    mimeType: 'text/plain;charset=utf-8',
    body: `${doc.title}\n\n${doc.content}`,
  };
}

export function generatePageAgentDraft(params: {
  prompt: string;
  docTitle: string;
  docContent: string;
  locale: 'ar' | 'en';
}): { reply: string; suggestedContent: string } {
  const { prompt, docTitle, docContent, locale } = params;
  const cleanPrompt = prompt.trim();
  const baseTitle = docTitle.trim() || (locale === 'ar' ? 'مسودة جديدة' : 'Untitled draft');

  if (locale === 'ar') {
    const addition = `## ${cleanPrompt}\n\nإليك مسودة أولية مرتبة مرتبطة بمستند «${baseTitle}»:\n- تحديد الهدف الرئيسي والجمهور المستهدف بوضوح.\n- تقسيم المحتوى إلى أقسام قصيرة قابلة للتنفيذ والمراجعة.\n- إضافة خطوات عملية ومؤشرات نجاح قابلة للقياس.`;
    return {
      reply: `أعددت لك مقترحاً منظماً بناءً على طلبك حول **${baseTitle}**. يمكنك تطبيقه مباشرة داخل الصفحة أو تعديله كما يناسبك.`,
      suggestedContent: docContent.trim() ? `${docContent.trim()}\n\n${addition}` : addition,
    };
  }

  const addition = `## ${cleanPrompt}\n\nStructured draft section for "${baseTitle}":\n- Clarify the core goal and intended audience.\n- Break ideas into scannable, actionable sections.\n- Close with concrete next steps and clear review criteria.`;
  return {
    reply: `I drafted a structured section tailored to **${baseTitle}**. You can insert it directly into the page or keep iterating.`,
    suggestedContent: docContent.trim() ? `${docContent.trim()}\n\n${addition}` : addition,
  };
}

export interface FileTypeBadgeMeta {
  label: string;
  bgClass: string;
  textClass: string;
}

/**
 * Resolves a concise uppercase file-type badge (e.g. TXT, PDF, MD, PNG) for Drive & Home rows.
 */
export function getFileTypeBadgeMeta(fileName: string, mimeType = ''): FileTypeBadgeMeta {
  const lower = fileName.trim().toLowerCase();
  const extMatch = lower.match(/\.([a-z0-9]{1,6})$/);
  const ext = extMatch ? extMatch[1] : '';

  if (ext === 'txt' || mimeType === 'text/plain') {
    return { label: 'TXT', bgClass: 'bg-slate-600 dark:bg-slate-500', textClass: 'text-white' };
  }
  if (ext === 'md' || ext === 'markdown' || mimeType === 'text/markdown') {
    return { label: 'MD', bgClass: 'bg-sky-600 dark:bg-sky-500', textClass: 'text-white' };
  }
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return { label: 'PDF', bgClass: 'bg-rose-600 dark:bg-rose-500', textClass: 'text-white' };
  }
  if (ext === 'doc' || ext === 'docx' || mimeType.includes('word')) {
    return { label: 'DOC', bgClass: 'bg-blue-600 dark:bg-blue-500', textClass: 'text-white' };
  }
  if (ext === 'csv' || ext === 'xls' || ext === 'xlsx') {
    return { label: ext.toUpperCase(), bgClass: 'bg-emerald-600 dark:bg-emerald-500', textClass: 'text-white' };
  }
  if (ext === 'json') {
    return { label: 'JSON', bgClass: 'bg-amber-600 dark:bg-amber-500', textClass: 'text-white' };
  }
  if (ext === 'zip' || ext === 'rar' || ext === '7z') {
    return { label: 'ZIP', bgClass: 'bg-violet-600 dark:bg-violet-500', textClass: 'text-white' };
  }
  if (mimeType.startsWith('image/') || /^(png|jpe?g|webp|gif|svg)$/.test(ext)) {
    return {
      label: ext ? ext.slice(0, 3).toUpperCase() : 'IMG',
      bgClass: 'bg-[#1d78f2]',
      textClass: 'text-white',
    };
  }
  if (mimeType.startsWith('video/') || /^(mp4|mov|webm|mkv)$/.test(ext)) {
    return { label: 'VID', bgClass: 'bg-purple-600', textClass: 'text-white' };
  }
  if (mimeType.startsWith('audio/') || /^(mp3|wav|m4a|ogg)$/.test(ext)) {
    return { label: 'AUD', bgClass: 'bg-amber-500', textClass: 'text-white' };
  }
  return {
    label: ext ? ext.slice(0, 4).toUpperCase() : 'FILE',
    bgClass: 'bg-slate-500',
    textClass: 'text-white',
  };
}

/**
 * Determines whether a Drive file should display the active "Chunking" indexing pill.
 * Newly uploaded documents remain in chunking state briefly unless explicitly marked ready.
 */
export function resolveDriveFileProcessingStatus(
  file: Pick<DriveFileItem, 'processingStatus' | 'category' | 'createdAt'>,
  nowMs: number = Date.now()
): 'chunking' | 'ready' {
  if (file.processingStatus === 'ready') return 'ready';
  if (file.processingStatus === 'chunking') return 'chunking';
  if (file.category === 'documents' || file.category === 'files') {
    const createdMs = new Date(file.createdAt).getTime();
    if (Number.isFinite(createdMs) && nowMs - createdMs >= 0 && nowMs - createdMs < 15 * 60_000) {
      return 'chunking';
    }
  }
  return 'ready';
}

/**
 * Formats a concise human relative timestamp matching "a few seconds ago" / "منذ ثوانٍ".
 */
export function formatRelativeTimestamp(
  iso: string,
  locale: 'ar' | 'en',
  nowMs: number = Date.now()
): string {
  const dateMs = new Date(iso).getTime();
  if (!Number.isFinite(dateMs)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - dateMs) / 1000));
  if (diffSec < 60) {
    return locale === 'ar' ? 'منذ ثوانٍ' : 'a few seconds ago';
  }
  const mins = Math.floor(diffSec / 60);
  if (mins === 1) {
    return locale === 'ar' ? 'منذ دقيقة' : 'a minute ago';
  }
  if (mins < 60) {
    return locale === 'ar' ? `منذ ${mins} د` : `${mins} minutes ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours === 1) {
    return locale === 'ar' ? 'منذ ساعة' : 'an hour ago';
  }
  if (hours < 24) {
    return locale === 'ar' ? `منذ ${hours} س` : `${hours} hours ago`;
  }
  const days = Math.floor(hours / 24);
  if (days === 1) {
    return locale === 'ar' ? 'أمس' : 'yesterday';
  }
  return locale === 'ar' ? `منذ ${days} ي` : `${days} days ago`;
}

export interface LibraryHomeEntry {
  id: string;
  kind: 'doc' | 'drive';
  title: string;
  locationLabel: string;
  creator: string;
  createdByMe: boolean;
  createdAt: string;
  updatedAt: string;
  mimeType?: string;
}

/**
 * Combines Library pages (My docs / KB docs) and uploaded Drive files into a unified,
 * deterministically sorted Home table matching reference screen 3-library-after.
 */
export function buildLibraryHomeEntries(params: {
  docs: LibraryDoc[];
  driveFiles: DriveFileItem[];
  tab: 'recent' | 'mine';
  sortAsc: boolean;
  currentUserName?: string;
  untitledLabel?: string;
}): LibraryHomeEntry[] {
  const {
    docs,
    driveFiles,
    tab,
    sortAsc,
    currentUserName = 'Alaa',
    untitledLabel = 'Untitled',
  } = params;

  const docEntries: LibraryHomeEntry[] = docs
    .filter((doc) => (tab === 'mine' ? doc.createdByMe : true))
    .map((doc) => ({
      id: doc.id,
      kind: 'doc',
      title: doc.title.trim() || untitledLabel,
      locationLabel: doc.locationLabel,
      creator: doc.creator,
      createdByMe: doc.createdByMe,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }));

  const driveEntries: LibraryHomeEntry[] = driveFiles
    .filter((file) => {
      if (file.kbId !== null) return false;
      if (tab === 'mine') {
        const fileCreator = file.creator || currentUserName;
        return fileCreator === currentUserName;
      }
      return true;
    })
    .map((file) => ({
      id: file.id,
      kind: 'drive',
      title: file.name,
      locationLabel: 'Drive',
      creator: file.creator || currentUserName,
      createdByMe: (file.creator || currentUserName) === currentUserName,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
      mimeType: file.mimeType,
    }));

  return [...docEntries, ...driveEntries].sort((a, b) => {
    const diff = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
    if (diff !== 0) return sortAsc ? diff : -diff;
    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
  });
}

/**
 * Cursor-aware check for whether typing "/" should open the editor slash command menu.
 * Triggers when "/" is typed at the start of input, start of a line, or after whitespace.
 */
export function detectSlashTrigger(text: string, cursorPos: number): number {
  const safeCursor = Math.max(0, Math.min(text.length, cursorPos));
  if (safeCursor === 0) return -1;
  const prevChar = text[safeCursor - 1];
  if (prevChar !== '/') return -1;
  if (safeCursor === 1) return 0;
  const beforeSlash = text[safeCursor - 2];
  if (beforeSlash === '\n' || beforeSlash === ' ' || beforeSlash === '\t') {
    return safeCursor - 1;
  }
  return -1;
}

/**
 * Removes the slash character at triggerIndex and inserts the selected snippet cleanly.
 */
export function applySlashSnippetAtCursor(params: {
  text: string;
  triggerIndex: number | null;
  cursorPos: number;
  snippet: string;
}): { nextText: string; nextCursor: number } {
  const { text, triggerIndex, cursorPos, snippet } = params;
  if (triggerIndex !== null && triggerIndex >= 0 && triggerIndex < text.length && text[triggerIndex] === '/') {
    const before = text.slice(0, triggerIndex);
    const after = text.slice(triggerIndex + 1);
    const needsNewline = before.length > 0 && !before.endsWith('\n') && snippet.startsWith('#');
    const insertion = needsNewline ? `\n${snippet}` : snippet;
    return {
      nextText: `${before}${insertion}${after}`,
      nextCursor: before.length + insertion.length,
    };
  }
  const safeCursor = Math.max(0, Math.min(text.length, cursorPos));
  const before = text.slice(0, safeCursor);
  const after = text.slice(safeCursor);
  const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
  const insertion = `${prefix}${snippet}`;
  return {
    nextText: `${before}${insertion}${after}`,
    nextCursor: before.length + insertion.length,
  };
}

/**
 * Validates Knowledge Base creation input cleanly for empty/whitespace names.
 */
export function validateKnowledgeBaseDraft(name: string): { valid: boolean; cleanName: string } {
  const cleanName = name.trim();
  return { valid: cleanName.length > 0, cleanName };
}
