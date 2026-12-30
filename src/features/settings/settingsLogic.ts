/**
 * @file src/features/settings/settingsLogic.ts
 * @description Pure logic helpers for Zinok Settings (search, providers, tools, stats, import validation).
 */

import type { Agent, Conversation } from '../../types/workspace';
import { createInitialSettingsExtendedState, SETTINGS_SEARCH_INDEX } from './catalogData';
import type {
  ProviderEntry,
  SettingsExtendedState,
  SettingsSearchEntry,
  ToolServiceItem,
  TrashRecordItem,
  UsageStatisticsSnapshot,
  WorkspaceLabelItem,
  WorkspaceLabelScope,
} from './types';

/**
 * Matches settings search entries against a free-text query using keywords and localized labels.
 */
export function filterSettingsSearchEntries(
  query: string,
  translate: (key: string) => string,
  entries: readonly SettingsSearchEntry[] = SETTINGS_SEARCH_INDEX
): SettingsSearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return entries.filter((entry) => {
    const title = translate(entry.titleKey).toLowerCase();
    const path = translate(entry.pathKey).toLowerCase();
    if (title.includes(q) || path.includes(q)) return true;
    return entry.keywords.some((kw) => kw.toLowerCase().includes(q));
  });
}

/**
 * Filters providers by query and splits them cleanly into enabled and disabled lists.
 */
export function partitionProviders(
  providers: readonly ProviderEntry[],
  query: string
): { enabled: ProviderEntry[]; disabled: ProviderEntry[] } {
  const q = query.trim().toLowerCase();
  const matches = q
    ? providers.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.description.en.toLowerCase().includes(q) ||
          p.description.ar.includes(q)
      )
    : providers;
  return {
    enabled: matches.filter((p) => p.enabled),
    disabled: matches.filter((p) => !p.enabled),
  };
}

/**
 * Reorders items inside one tool category ('search' or 'reader') while keeping the other category intact.
 */
export function moveToolWithinCategory(
  tools: readonly ToolServiceItem[],
  id: string,
  direction: -1 | 1
): ToolServiceItem[] {
  const target = tools.find((t) => t.id === id);
  if (!target) return [...tools];
  const sameCategory = tools.filter((t) => t.category === target.category);
  const idx = sameCategory.findIndex((t) => t.id === id);
  const nextIdx = idx + direction;
  if (idx < 0 || nextIdx < 0 || nextIdx >= sameCategory.length) {
    return [...tools];
  }
  const reordered = [...sameCategory];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(nextIdx, 0, moved);

  let cursor = 0;
  return tools.map((t) => {
    if (t.category !== target.category) return t;
    const item = reordered[cursor];
    cursor += 1;
    return item;
  });
}

/**
 * Filters labels by scope and optional search string.
 */
export function filterWorkspaceLabels(
  labels: readonly WorkspaceLabelItem[],
  scope: WorkspaceLabelScope,
  query: string
): WorkspaceLabelItem[] {
  const q = query.trim().toLowerCase();
  return labels.filter((l) => l.scope === scope && (!q || l.name.toLowerCase().includes(q)));
}

/**
 * Filters trash items by kind and project name.
 */
export function filterTrashItems(
  items: readonly TrashRecordItem[],
  kind: 'all' | TrashRecordItem['kind'],
  projectFilter: string
): TrashRecordItem[] {
  return items.filter((item) => {
    if (kind !== 'all' && item.kind !== kind) return false;
    if (projectFilter !== 'all' && (item.projectName || '') !== projectFilter) return false;
    return true;
  });
}

/**
 * Formats a hotkey array into readable keycaps (e.g. ['Ctrl', 'K']).
 */
export function formatHotkeyDisplay(keys: readonly string[]): string {
  return keys.join(' + ');
}

/**
 * Validates and extracts a safe SettingsExtendedState backup object from parsed JSON.
 */
export function parseSettingsBackupJson(rawText: string): {
  ok: boolean;
  data?: Partial<SettingsExtendedState>;
  error?: 'invalid_json' | 'invalid_shape';
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'invalid_shape' };
  }
  const obj = parsed as Record<string, unknown>;
  const root =
    obj.settingsExtended && typeof obj.settingsExtended === 'object'
      ? (obj.settingsExtended as Record<string, unknown>)
      : obj;

  const allowedKeys: Array<keyof SettingsExtendedState> = [
    'profile',
    'appearance',
    'conversation',
    'hotkeys',
    'providers',
    'serviceModels',
    'tools',
    'labels',
    'memoryPrefs',
    'environments',
    'vaultSecrets',
    'oauthApps',
    'labs',
  ];

  const extracted: Partial<SettingsExtendedState> = {};
  let foundAny = false;
  for (const key of allowedKeys) {
    if (key in root && root[key] !== undefined && root[key] !== null) {
      // Shallow structural check for array fields
      if (
        ['providers', 'tools', 'labels', 'environments', 'vaultSecrets', 'oauthApps'].includes(key) &&
        !Array.isArray(root[key])
      ) {
        continue;
      }
      (extracted as Record<string, unknown>)[key] = root[key];
      foundAny = true;
    }
  }
  if (!foundAny) {
    return { ok: false, error: 'invalid_shape' };
  }
  return { ok: true, data: extracted };
}

/**
 * Merges persisted settingsExtended state safely with current defaults.
 */
export function normalizeSettingsExtended(
  raw?: Partial<SettingsExtendedState> | null
): SettingsExtendedState {
  const defaults = createInitialSettingsExtendedState();
  if (!raw || typeof raw !== 'object') return defaults;

  return {
    profile: { ...defaults.profile, ...(raw.profile ?? {}) },
    appearance: { ...defaults.appearance, ...(raw.appearance ?? {}) },
    conversation: { ...defaults.conversation, ...(raw.conversation ?? {}) },
    hotkeys: raw.hotkeys && typeof raw.hotkeys === 'object' ? { ...defaults.hotkeys, ...raw.hotkeys } : defaults.hotkeys,
    providers: Array.isArray(raw.providers) && raw.providers.length > 0 ? raw.providers : defaults.providers,
    serviceModels: { ...defaults.serviceModels, ...(raw.serviceModels ?? {}) },
    tools: Array.isArray(raw.tools) && raw.tools.length > 0 ? raw.tools : defaults.tools,
    labels: Array.isArray(raw.labels) ? raw.labels : defaults.labels,
    memoryPrefs: { ...defaults.memoryPrefs, ...(raw.memoryPrefs ?? {}) },
    environments: Array.isArray(raw.environments) ? raw.environments : defaults.environments,
    vaultSecrets: Array.isArray(raw.vaultSecrets) ? raw.vaultSecrets : defaults.vaultSecrets,
    oauthApps: Array.isArray(raw.oauthApps) ? raw.oauthApps : defaults.oauthApps,
    labs: { ...defaults.labs, ...(raw.labs ?? {}) },
    trashItems: Array.isArray(raw.trashItems) ? raw.trashItems : defaults.trashItems,
  };
}

/**
 * Computes real usage statistics from actual workspace agents and conversations.
 */
export function computeUsageStatistics(params: {
  agents: readonly Agent[];
  conversations: readonly Conversation[];
  selectedMonth?: string; // YYYY-MM
  now?: Date;
}): UsageStatisticsSnapshot {
  const now = params.now ?? new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const lastMonthDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const lastMonthPrefix = `${lastMonthDate.getUTCFullYear()}-${String(lastMonthDate.getUTCMonth() + 1).padStart(2, '0')}`;

  const modelCounts = new Map<string, number>();
  const agentTopics = new Map<string, number>();
  const dailyCounts = new Map<string, number>();
  const callLogs: UsageStatisticsSnapshot['callLogs'] = [];
  let messagesCount = 0;
  let lastMonthTopics = 0;
  let lastMonthMessages = 0;

  for (const conv of params.conversations) {
    if (conv.updatedAt.startsWith(lastMonthPrefix)) {
      lastMonthTopics += 1;
    }
    agentTopics.set(conv.agentId, (agentTopics.get(conv.agentId) ?? 0) + 1);

    for (const msg of conv.messages) {
      messagesCount += 1;
      const day = msg.timestamp ? msg.timestamp.slice(0, 10) : todayIso;
      dailyCounts.set(day, (dailyCounts.get(day) ?? 0) + 1);
      if (msg.timestamp?.startsWith(lastMonthPrefix)) {
        lastMonthMessages += 1;
      }
      if (msg.role === 'assistant') {
        const modelKey = msg.modelId || conv.modelId || 'unknown';
        modelCounts.set(modelKey, (modelCounts.get(modelKey) ?? 0) + 1);
        const msgMonth = msg.timestamp ? msg.timestamp.slice(0, 7) : currentMonth;
        if (!params.selectedMonth || msgMonth === params.selectedMonth) {
          callLogs.push({
            id: msg.id,
            timestamp: msg.timestamp || now.toISOString(),
            modelId: modelKey,
            provider: inferProviderFromModel(modelKey),
            topicTitle: conv.title,
            type: 'chat',
          });
        }
      }
    }
  }

  callLogs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  // Build 52-week (364-day) heatmap ending today
  const heatmap: UsageStatisticsSnapshot['heatmap'] = [];
  let peakDailyMessages = 0;
  for (let i = 363; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const dateKey = d.toISOString().slice(0, 10);
    const count = dailyCounts.get(dateKey) ?? 0;
    if (count > peakDailyMessages) peakDailyMessages = count;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
    heatmap.push({ date: dateKey, count, level });
  }

  const activeDaysCount = Array.from(dailyCounts.values()).filter((c) => c > 0).length;

  // Streaks
  let longestStreak = 0;
  let running = 0;
  for (const cell of heatmap) {
    if (cell.count > 0) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }
  let currentStreak = 0;
  for (let i = heatmap.length - 1; i >= 0; i -= 1) {
    if (heatmap[i].count > 0) {
      currentStreak += 1;
    } else if (i === heatmap.length - 1) {
      // Allow yesterday to still count if no messages yet today
      continue;
    } else {
      break;
    }
  }

  const modelRanks = Array.from(modelCounts.entries())
    .map(([id, count]) => ({ id, label: id, count }))
    .sort((a, b) => b.count - a.count);

  const agentRanks = Array.from(agentTopics.entries())
    .map(([id, topics]) => {
      const found = params.agents.find((a) => a.id === id);
      return {
        id,
        name: found?.name ?? id,
        color: found?.color ?? '#FF6700',
        topics,
      };
    })
    .sort((a, b) => b.topics - a.topics);

  const topicRanks = [...params.conversations]
    .map((c) => ({ id: c.id, title: c.title, messages: c.messages.length }))
    .sort((a, b) => b.messages - a.messages)
    .slice(0, 5);

  return {
    agentsCount: params.agents.length,
    topicsCount: params.conversations.length,
    messagesCount,
    lastMonthTopics,
    lastMonthMessages,
    activeDaysCount,
    currentStreak,
    longestStreak,
    peakDailyMessages,
    heatmap,
    modelRanks,
    agentRanks,
    topicRanks,
    callLogs,
    activeModelsCount: modelCounts.size,
  };
}

function inferProviderFromModel(modelId: string): string {
  const lower = modelId.toLowerCase();
  if (lower.includes('deepseek')) return 'DeepSeek';
  if (lower.includes('claude')) return 'Anthropic';
  if (lower.includes('gemini')) return 'Google';
  if (lower.includes('gpt') || lower.includes('openai')) return 'OpenAI';
  if (lower.includes('glm')) return 'ZhiPu';
  if (lower.includes('kimi')) return 'Moonshot';
  if (lower.includes('qwen')) return 'Qwen';
  return 'Zinok Cloud';
}
