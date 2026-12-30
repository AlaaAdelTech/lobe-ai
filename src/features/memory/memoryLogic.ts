/**
 * @file src/features/memory/memoryLogic.ts
 * @description Pure filtering, grouping, validation, and conversation-analysis helpers for Zinok Memory.
 */

import type { Conversation, MemoryItem } from '../../types/workspace';
import type {
  ContextCategorySpec,
  MemoryAnalysisRange,
  MemoryContextType,
  MemoryLayer,
  MemoryTab,
} from './types';

export const CONTEXT_CATEGORIES: ContextCategorySpec[] = [
  {
    id: 'projects',
    iconBgClass: 'bg-blue-500/12',
    iconColorClass: 'text-blue-500',
  },
  {
    id: 'goals',
    iconBgClass: 'bg-emerald-500/12',
    iconColorClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'relationships',
    iconBgClass: 'bg-amber-500/14',
    iconColorClass: 'text-amber-500',
  },
  {
    id: 'events',
    iconBgClass: 'bg-orange-500/12',
    iconColorClass: 'text-orange-500',
  },
  {
    id: 'other',
    iconBgClass: 'bg-[var(--surface-hover)]',
    iconColorClass: 'text-[var(--ink-secondary)]',
  },
];

export const LAYER_TO_LEGACY_CATEGORY: Record<MemoryLayer, MemoryItem['category']> = {
  identities: 'سياق',
  preferences: 'تفضيل',
  contexts: 'مشروع',
  activities: 'ملاحظة',
};

/** Resolve the Memory layer for both new and legacy stored MemoryItem records. */
export function resolveMemoryLayer(item: MemoryItem): MemoryLayer {
  if (item.layer) return item.layer;
  switch (item.category) {
    case 'تفضيل':
      return 'preferences';
    case 'مشروع':
    case 'سياق':
      return 'contexts';
    case 'ملاحظة':
    default:
      return 'activities';
  }
}

/** Resolve the context sub-type for context memory items. */
export function resolveMemoryContextType(item: MemoryItem): MemoryContextType {
  if (item.contextType) return item.contextType;
  if (item.category === 'مشروع') return 'projects';
  return 'other';
}

/** Filter memories by active Memory tab and optional search query. */
export function filterMemoriesForTab(
  memories: MemoryItem[],
  tab: MemoryTab,
  query: string
): MemoryItem[] {
  const q = query.trim().toLowerCase();
  return memories.filter((item) => {
    if (tab !== 'home' && resolveMemoryLayer(item) !== tab) {
      return false;
    }
    if (!q) return true;
    const contextType = item.contextType ?? '';
    return (
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      contextType.toLowerCase().includes(q)
    );
  });
}

export interface MemoryDateGroup {
  date: string;
  items: MemoryItem[];
}

/** Group memories by ISO date (newest date first) for timeline rendering. */
export function groupMemoriesByDate(memories: MemoryItem[]): MemoryDateGroup[] {
  const sorted = [...memories].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const groups = new Map<string, MemoryItem[]>();
  for (const item of sorted) {
    const key = item.updatedAt.slice(0, 10) || '—';
    const existing = groups.get(key);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return Array.from(groups.entries()).map(([date, items]) => ({ date, items }));
}

export interface AnalysisRangeValidation {
  valid: boolean;
  errorKey: 'invalidRange' | null;
  hasRange: boolean;
}

/** Validate an optional inclusive start/end date range for memory analysis. */
export function validateAnalysisRange(range: MemoryAnalysisRange): AnalysisRangeValidation {
  const start = range.startDate.trim();
  const end = range.endDate.trim();
  if (!start && !end) {
    return { valid: true, errorKey: null, hasRange: false };
  }
  if (start && end && start > end) {
    return { valid: false, errorKey: 'invalidRange', hasRange: true };
  }
  return { valid: true, errorKey: null, hasRange: true };
}

/** Check whether an ISO timestamp falls inside an optional inclusive YYYY-MM-DD range. */
export function isConversationInRange(updatedAt: string, range: MemoryAnalysisRange): boolean {
  const start = range.startDate.trim();
  const end = range.endDate.trim();
  if (!start && !end) return true;
  const datePart = updatedAt.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return false;
  if (start && datePart < start) return false;
  if (end && datePart > end) return false;
  return true;
}

const IDENTITY_CUE =
  /\b(i am|i'm|my name is|i work as|i live in|my role is)\b|(اسمي|أنا\s|أعمل\s|أعيش\s|وظيفتي)/i;
const PREFERENCE_CUE =
  /\b(i prefer|i like|favorite|always use|please always|don't like|avoid)\b|(أفضل|أحب|المفضل|لا أحب|دائماً|دائما|تفضيل)/i;
const CONTEXT_PROJECT_CUE = /\b(project|launch|migration|build|app|website|repo)\b|(مشروع|تطوير|إطلاق|موقع|تطبيق)/i;
const CONTEXT_GOAL_CUE = /\b(goal|target|milestone|ielts|lose \d+|learn)\b|(هدف|خطة|أتعلم|تحقيق)/i;
const CONTEXT_REL_CUE = /\b(team|colleague|client|family|partner|manager)\b|(فريق|عميل|عائلة|زميل|مدير)/i;
const CONTEXT_EVENT_CUE = /\b(trip|meeting|interview|deadline|conference|event)\b|(رحلة|اجتماع|مقابلة|موعد|مؤتمر)/i;

function inferContextType(text: string): MemoryContextType {
  if (CONTEXT_GOAL_CUE.test(text)) return 'goals';
  if (CONTEXT_REL_CUE.test(text)) return 'relationships';
  if (CONTEXT_EVENT_CUE.test(text)) return 'events';
  if (CONTEXT_PROJECT_CUE.test(text)) return 'projects';
  return 'other';
}

function summarizeSnippet(text: string, maxLen = 140): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function buildTitleFromSnippet(text: string, maxLen = 48): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export interface MemoryAnalysisResult {
  newMemories: Array<Omit<MemoryItem, 'id' | 'updatedAt'>>;
  analyzedConversationIds: string[];
  matchedConversationsCount: number;
}

/**
 * Analyze unprocessed conversations within an optional date range and extract structured,
 * deduplicated Memory candidates without fabricating placeholder data.
 */
export function analyzeConversationsForMemories(
  conversations: Conversation[],
  existingMemories: MemoryItem[],
  range: MemoryAnalysisRange,
  processedConversationIds: string[] = []
): MemoryAnalysisResult {
  const processedSet = new Set(processedConversationIds);
  const existingKeys = new Set(
    existingMemories.map((m) => `${resolveMemoryLayer(m)}::${m.content.trim().toLowerCase()}`)
  );

  const candidates: Array<Omit<MemoryItem, 'id' | 'updatedAt'>> = [];
  const analyzedIds: string[] = [];
  let matchedCount = 0;

  for (const conv of conversations) {
    if (processedSet.has(conv.id)) continue;
    if (!isConversationInRange(conv.updatedAt, range)) continue;

    const userMessages = conv.messages.filter((m) => m.role === 'user' && m.content.trim().length > 0);
    if (userMessages.length === 0) continue;

    matchedCount += 1;
    analyzedIds.push(conv.id);

    let sawStructuredCue = false;

    for (const msg of userMessages) {
      const content = summarizeSnippet(msg.content);
      const lower = content.toLowerCase();

      if (IDENTITY_CUE.test(msg.content)) {
        sawStructuredCue = true;
        const key = `identities::${lower}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          candidates.push({
            title: buildTitleFromSnippet(content),
            content,
            category: LAYER_TO_LEGACY_CATEGORY.identities,
            layer: 'identities',
            sourceConversationId: conv.id,
          });
        }
      } else if (PREFERENCE_CUE.test(msg.content)) {
        sawStructuredCue = true;
        const key = `preferences::${lower}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          candidates.push({
            title: buildTitleFromSnippet(content),
            content,
            category: LAYER_TO_LEGACY_CATEGORY.preferences,
            layer: 'preferences',
            sourceConversationId: conv.id,
          });
        }
      } else if (
        CONTEXT_PROJECT_CUE.test(msg.content) ||
        CONTEXT_GOAL_CUE.test(msg.content) ||
        CONTEXT_REL_CUE.test(msg.content) ||
        CONTEXT_EVENT_CUE.test(msg.content)
      ) {
        sawStructuredCue = true;
        const key = `contexts::${lower}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          candidates.push({
            title: buildTitleFromSnippet(conv.title || content),
            content,
            category: LAYER_TO_LEGACY_CATEGORY.contexts,
            layer: 'contexts',
            contextType: inferContextType(msg.content),
            sourceConversationId: conv.id,
          });
        }
      }
    }

    if (!sawStructuredCue) {
      const firstPrompt = summarizeSnippet(userMessages[0].content);
      const key = `activities::${firstPrompt.toLowerCase()}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        candidates.push({
          title: buildTitleFromSnippet(conv.title || firstPrompt),
          content: firstPrompt,
          category: LAYER_TO_LEGACY_CATEGORY.activities,
          layer: 'activities',
          sourceConversationId: conv.id,
        });
      }
    }
  }

  return {
    newMemories: candidates,
    analyzedConversationIds: analyzedIds,
    matchedConversationsCount: matchedCount,
  };
}
