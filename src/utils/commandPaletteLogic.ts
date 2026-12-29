import type {
  Agent,
  Conversation,
  LibraryItem,
  MemoryItem,
  SkillItem,
  TaskItem,
  WorkspaceFolder,
} from '../types/workspace';
import type { WorkTaskItem } from '../features/tasks/types';
import type { DriveFileItem, LibraryDoc } from '../features/library/types';

export type PaletteFilterTab =
  | 'all'
  | 'message'
  | 'topic'
  | 'page'
  | 'file'
  | 'agent'
  | 'task'
  | 'skill'
  | 'project'
  | 'memory'
  | 'mcp';

export type PaletteTimeRange = 'all' | 'today' | '7d' | '30d';
export type PaletteSortOrder = 'newest' | 'oldest';

export const PRIMARY_PALETTE_TABS: readonly PaletteFilterTab[] = [
  'all',
  'message',
  'topic',
  'page',
  'file',
  'agent',
  'task',
];

export const MORE_PALETTE_TABS: readonly PaletteFilterTab[] = [
  'skill',
  'project',
  'memory',
  'mcp',
];

export type PaletteItemKind =
  | 'action'
  | 'navigate'
  | 'setting'
  | 'search-more'
  | 'message'
  | 'topic'
  | 'page'
  | 'file'
  | 'agent'
  | 'task'
  | 'skill'
  | 'project'
  | 'memory';

export interface PaletteItem {
  id: string;
  kind: PaletteItemKind;
  group: 'actions' | 'navigate' | 'search-more' | 'results';
  label: string;
  subtitle?: string;
  breadcrumb?: string;
  keywords: string;
  timestampMs?: number;
  iconKey:
    | 'bot'
    | 'users'
    | 'file-plus'
    | 'list-checks'
    | 'settings'
    | 'theme'
    | 'palette'
    | 'market'
    | 'generation'
    | 'library'
    | 'pages'
    | 'memory'
    | 'skills'
    | 'home'
    | 'message'
    | 'topic'
    | 'file'
    | 'folder'
    | 'mcp'
    | 'connector';
  agentColor?: string;
  payload?: string;
}

export interface PaletteDataSource {
  agents: Agent[];
  conversations: Conversation[];
  tasks: TaskItem[];
  workTasks: WorkTaskItem[];
  library: LibraryItem[];
  libraryDocs: LibraryDoc[];
  driveFiles: DriveFileItem[];
  skills: SkillItem[];
  folders: WorkspaceFolder[];
  memories: MemoryItem[];
}

export function cyclePrimaryFilterTab(current: PaletteFilterTab): PaletteFilterTab {
  const idx = PRIMARY_PALETTE_TABS.indexOf(current);
  if (idx < 0 || idx === PRIMARY_PALETTE_TABS.length - 1) {
    return PRIMARY_PALETTE_TABS[0];
  }
  return PRIMARY_PALETTE_TABS[idx + 1];
}

export function isWithinTimeRange(
  timestampMs: number | undefined,
  range: PaletteTimeRange,
  nowMs: number
): boolean {
  if (range === 'all' || timestampMs === undefined || !Number.isFinite(timestampMs)) {
    return true;
  }
  const dayMs = 24 * 60 * 60 * 1000;
  const diff = nowMs - timestampMs;
  if (range === 'today') return diff <= dayMs;
  if (range === '7d') return diff <= 7 * dayMs;
  if (range === '30d') return diff <= 30 * dayMs;
  return true;
}

function parseDateMs(value?: string): number | undefined {
  if (!value) return undefined;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : undefined;
}

function matchesQuery(q: string, fields: Array<string | undefined>): boolean {
  if (!q) return true;
  return fields.some((field) => field && field.toLowerCase().includes(q));
}

export function buildStaticPaletteCommands(locale: 'ar' | 'en'): PaletteItem[] {
  const isAr = locale === 'ar';
  return [
    // Actions
    {
      id: 'act-create-agent',
      kind: 'action',
      group: 'actions',
      label: isAr ? 'إنشاء وكيل جديد' : 'Create new agent',
      keywords: 'create new agent bot assistant إنشاء وكيل مساعد',
      iconKey: 'bot',
    },
    {
      id: 'act-create-group',
      kind: 'action',
      group: 'actions',
      label: isAr ? 'إنشاء مجموعة جديدة' : 'Create new group',
      keywords: 'create new group team agents إنشاء مجموعة فريق',
      iconKey: 'users',
    },
    {
      id: 'act-create-page',
      kind: 'action',
      group: 'actions',
      label: isAr ? 'إنشاء صفحة جديدة' : 'Create new page',
      keywords: 'create new page doc document note إنشاء صفحة مستند',
      iconKey: 'file-plus',
    },
    {
      id: 'act-create-task',
      kind: 'action',
      group: 'actions',
      label: isAr ? 'إنشاء مهمة جديدة' : 'Create new task',
      keywords: 'create new task goal todo إنشاء مهمة هدف',
      iconKey: 'list-checks',
    },
    {
      id: 'act-settings',
      kind: 'action',
      group: 'actions',
      label: isAr ? 'الإعدادات' : 'Settings',
      keywords: 'settings preferences account workspace إعدادات تفضيلات حساب',
      iconKey: 'settings',
    },
    {
      id: 'act-theme',
      kind: 'action',
      group: 'actions',
      label: isAr ? 'المظهر' : 'Theme',
      keywords: 'theme appearance dark light system mode سمة مظهر داكن فاتح',
      iconKey: 'theme',
    },
    // Navigate
    {
      id: 'nav-market',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'السوق' : 'Marketplace',
      keywords: 'marketplace store agents integrations plugins سوق متجر تكاملات',
      iconKey: 'market',
      payload: 'market',
    },
    {
      id: 'nav-generation',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'التوليد' : 'Generation',
      keywords: 'generation image video studio توليد صور فيديو',
      iconKey: 'generation',
      payload: 'generation',
    },
    {
      id: 'nav-library',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'المكتبة' : 'Library',
      keywords: 'library drive files knowledge base مكتبة ملفات درايف معرفة',
      iconKey: 'library',
      payload: 'library',
    },
    {
      id: 'nav-pages',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'الصفحات' : 'Pages',
      keywords: 'pages documents notes wiki صفحات مستندات ملاحظات',
      iconKey: 'pages',
      payload: 'library',
    },
    {
      id: 'nav-memory',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'الذاكرة' : 'Memory',
      keywords: 'memory context notes preferences ذاكرة سياق تفضيلات',
      iconKey: 'memory',
      payload: 'memory',
    },
    {
      id: 'nav-agents',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'الوكلاء' : 'Agents',
      keywords: 'agents assistants chat وكلاء مساعدين',
      iconKey: 'bot',
      payload: 'home',
    },
    {
      id: 'nav-tasks',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'المهام والأهداف' : 'Tasks and goals',
      keywords: 'tasks goals scheduled مهام أهداف جدولة',
      iconKey: 'list-checks',
      payload: 'tasks',
    },
    {
      id: 'nav-skills',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'المهارات' : 'Skills',
      keywords: 'skills prompts tools مهارات أدوات قوالب',
      iconKey: 'skills',
      payload: 'skills',
    },
    {
      id: 'nav-home',
      kind: 'navigate',
      group: 'navigate',
      label: isAr ? 'الرئيسية' : 'Home',
      keywords: 'home chat start رئيسية محادثة',
      iconKey: 'home',
      payload: 'home',
    },
    // Settings deep links (shown when searching)
    {
      id: 'set-appearance',
      kind: 'setting',
      group: 'results',
      breadcrumb: isAr ? 'الإعدادات' : 'Settings',
      label: isAr ? 'المظهر والسمة' : 'Appearance',
      keywords: 'settings appearance theme dark light system color font إعدادات مظهر سمة داكن فاتح',
      iconKey: 'palette',
    },
    {
      id: 'set-account',
      kind: 'setting',
      group: 'results',
      breadcrumb: isAr ? 'الإعدادات' : 'Settings',
      label: isAr ? 'الحساب والاسم' : 'Account & profile',
      keywords: 'settings account profile name sign in google إعدادات حساب ملف شخصي',
      iconKey: 'settings',
    },
  ];
}

export function buildPaletteItems(params: {
  query: string;
  filter: PaletteFilterTab;
  timeRange: PaletteTimeRange;
  sortOrder: PaletteSortOrder;
  locale: 'ar' | 'en';
  data: PaletteDataSource;
  nowMs?: number;
}): PaletteItem[] {
  const { query, filter, timeRange, sortOrder, locale, data, nowMs = Date.now() } = params;
  const isAr = locale === 'ar';
  const rawQuery = query.trim();
  const q = rawQuery.toLowerCase();
  const statics = buildStaticPaletteCommands(locale);

  // Empty query on "All" tab mirrors the crisp command palette default layout
  if (!q && filter === 'all') {
    return statics.filter((item) => item.group === 'actions' || item.group === 'navigate');
  }

  const results: PaletteItem[] = [];

  // Search-more quick shortcuts when user enters a query
  if (q && (filter === 'all' || filter === 'mcp')) {
    results.push({
      id: `more-mcp-${q}`,
      kind: 'search-more',
      group: 'search-more',
      label: isAr
        ? `البحث عن خادم MCP إضافي لـ "${rawQuery}"`
        : `Search more MCP server with "${rawQuery}"`,
      keywords: q,
      iconKey: 'mcp',
      payload: 'integrations',
    });
    results.push({
      id: `more-connector-${q}`,
      kind: 'search-more',
      group: 'search-more',
      label: isAr
        ? `البحث عن موصّل إضافي لـ "${rawQuery}"`
        : `Search more Connector with "${rawQuery}"`,
      keywords: q,
      iconKey: 'connector',
      payload: 'integrations',
    });
  }
  if (q && (filter === 'all' || filter === 'agent')) {
    results.push({
      id: `more-agent-${q}`,
      kind: 'search-more',
      group: 'search-more',
      label: isAr
        ? `البحث عن وكيل إضافي لـ "${rawQuery}"`
        : `Search more Agent with "${rawQuery}"`,
      keywords: q,
      iconKey: 'bot',
      payload: 'agents',
    });
  }

  // Matching settings breadcrumbs & actions/navigation when tab is 'all'
  if (filter === 'all') {
    for (const item of statics) {
      if (item.kind === 'setting') {
        if (q && matchesQuery(q, [item.label, item.breadcrumb, item.keywords])) {
          results.push(item);
        }
      }
    }
    for (const item of statics) {
      if (item.kind === 'action' || item.kind === 'navigate') {
        if (q && matchesQuery(q, [item.label, item.keywords])) {
          results.push(item);
        }
      }
    }
  }

  const entities: PaletteItem[] = [];

  if (filter === 'all' || filter === 'agent') {
    for (const agent of data.agents) {
      if (matchesQuery(q, [agent.name, agent.role])) {
        entities.push({
          id: `agent-${agent.id}`,
          kind: 'agent',
          group: 'results',
          label: agent.name,
          subtitle: agent.role,
          keywords: `${agent.name} ${agent.role}`,
          iconKey: 'bot',
          agentColor: agent.color,
          payload: agent.id,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'topic') {
    for (const conv of data.conversations) {
      const ts = parseDateMs(conv.updatedAt);
      if (!isWithinTimeRange(ts, timeRange, nowMs)) continue;
      if (matchesQuery(q, [conv.title])) {
        entities.push({
          id: `topic-${conv.id}`,
          kind: 'topic',
          group: 'results',
          label: conv.title,
          subtitle: isAr ? 'محادثة' : 'Topic',
          keywords: conv.title,
          timestampMs: ts,
          iconKey: 'topic',
          payload: conv.id,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'message') {
    for (const conv of data.conversations) {
      for (const msg of conv.messages) {
        const ts = parseDateMs(msg.timestamp);
        if (!isWithinTimeRange(ts, timeRange, nowMs)) continue;
        if (matchesQuery(q, [msg.content])) {
          entities.push({
            id: `msg-${conv.id}-${msg.id}`,
            kind: 'message',
            group: 'results',
            label: msg.content.slice(0, 72) + (msg.content.length > 72 ? '…' : ''),
            subtitle: conv.title,
            keywords: msg.content,
            timestampMs: ts,
            iconKey: 'message',
            payload: conv.id,
          });
        }
      }
    }
  }

  if (filter === 'all' || filter === 'page') {
    for (const doc of data.libraryDocs) {
      const ts = parseDateMs(doc.updatedAt);
      if (!isWithinTimeRange(ts, timeRange, nowMs)) continue;
      if (matchesQuery(q, [doc.title, doc.content, doc.locationLabel])) {
        entities.push({
          id: `page-${doc.id}`,
          kind: 'page',
          group: 'results',
          label: doc.title,
          subtitle: doc.locationLabel,
          keywords: `${doc.title} ${doc.locationLabel}`,
          timestampMs: ts,
          iconKey: 'pages',
          payload: doc.id,
        });
      }
    }
    for (const item of data.library) {
      const ts = parseDateMs(item.updatedAt);
      if (!isWithinTimeRange(ts, timeRange, nowMs)) continue;
      if (matchesQuery(q, [item.title, item.excerpt, item.folderName])) {
        entities.push({
          id: `lib-${item.id}`,
          kind: 'page',
          group: 'results',
          label: item.title,
          subtitle: item.category,
          keywords: `${item.title} ${item.excerpt}`,
          timestampMs: ts,
          iconKey: 'library',
          payload: item.content,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'file') {
    for (const file of data.driveFiles) {
      const ts = parseDateMs(file.updatedAt);
      if (!isWithinTimeRange(ts, timeRange, nowMs)) continue;
      if (matchesQuery(q, [file.name, file.category])) {
        entities.push({
          id: `file-${file.id}`,
          kind: 'file',
          group: 'results',
          label: file.name,
          subtitle: file.category,
          keywords: `${file.name} ${file.category}`,
          timestampMs: ts,
          iconKey: 'file',
          payload: file.id,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'task') {
    for (const task of data.workTasks) {
      const ts = parseDateMs(task.createdAt);
      if (!isWithinTimeRange(ts, timeRange, nowMs)) continue;
      if (matchesQuery(q, [task.title, task.instruction, task.key])) {
        entities.push({
          id: `wtask-${task.id}`,
          kind: 'task',
          group: 'results',
          label: task.title,
          subtitle: task.key,
          keywords: `${task.title} ${task.key}`,
          timestampMs: ts,
          iconKey: 'list-checks',
          payload: task.id,
        });
      }
    }
    for (const task of data.tasks) {
      if (matchesQuery(q, [task.title, task.description, task.folderName])) {
        entities.push({
          id: `task-${task.id}`,
          kind: 'task',
          group: 'results',
          label: task.title,
          subtitle: task.folderName,
          keywords: `${task.title} ${task.description}`,
          iconKey: 'list-checks',
          payload: task.id,
        });
      }
    }
  }

  if (filter === 'skill' || (q && filter === 'all')) {
    for (const skill of data.skills) {
      if (matchesQuery(q, [skill.name, skill.description, skill.category])) {
        entities.push({
          id: `skill-${skill.id}`,
          kind: 'skill',
          group: 'results',
          label: skill.name,
          subtitle: skill.category,
          keywords: `${skill.name} ${skill.description}`,
          iconKey: 'skills',
          payload: skill.id,
        });
      }
    }
  }

  if (filter === 'project' || (q && filter === 'all')) {
    for (const folder of data.folders) {
      if (matchesQuery(q, [folder.name, folder.path])) {
        entities.push({
          id: `proj-${folder.id}`,
          kind: 'project',
          group: 'results',
          label: folder.name,
          subtitle: folder.path,
          keywords: `${folder.name} ${folder.path}`,
          iconKey: 'folder',
          payload: folder.id,
        });
      }
    }
  }

  if (filter === 'memory' || (q && filter === 'all')) {
    for (const mem of data.memories) {
      const ts = parseDateMs(mem.updatedAt);
      if (!isWithinTimeRange(ts, timeRange, nowMs)) continue;
      if (matchesQuery(q, [mem.title, mem.content, mem.category])) {
        entities.push({
          id: `mem-${mem.id}`,
          kind: 'memory',
          group: 'results',
          label: mem.title,
          subtitle: mem.category,
          keywords: `${mem.title} ${mem.content}`,
          timestampMs: ts,
          iconKey: 'memory',
          payload: mem.id,
        });
      }
    }
  }

  entities.sort((a, b) => {
    const ta = a.timestampMs ?? 0;
    const tb = b.timestampMs ?? 0;
    if (ta === tb) return 0;
    return sortOrder === 'newest' ? tb - ta : ta - tb;
  });

  // When filtering with an empty query on a specific tab, show matching entities directly
  return [...results, ...entities];
}
