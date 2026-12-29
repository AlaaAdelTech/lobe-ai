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
