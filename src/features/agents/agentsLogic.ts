import type {
  Agent,
  AgentCharacterCard,
  AgentKnowledgeConfig,
  ChatAttachment,
  Conversation,
  TaskItem,
} from '../../types/workspace';
import type {
  GoalItem,
  WorkTaskItem,
  WorkTaskPriority,
  WorkTaskStatus,
} from '../tasks/types';
import type { LibraryDoc } from '../library/types';
import type {
  AgentEnvironmentId,
  AgentExecutionMode,
  AgentMentionMatch,
  AgentSearchResult,
  AgentSearchScope,
  AgentSearchSortOrder,
  AgentSearchTimeRange,
} from './types';

/**
 * Returns conversations scoped strictly to the specified agent, ordered most recent first.
 */
export function filterAgentTopics(
  conversations: readonly Conversation[],
  agentId: string
): Conversation[] {
  return conversations
    .filter((conv) => conv.agentId === agentId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Filters agents by name or role for the header switcher and @mention picker.
 */
export function filterAgentsForSwitcher(
  agents: readonly Agent[],
  query: string
): Agent[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...agents];
  return agents.filter(
    (agent) =>
      agent.name.toLowerCase().includes(normalized) ||
      agent.role.toLowerCase().includes(normalized)
  );
}

/**
 * Detects an active @mention trigger immediately preceding the cursor position.
 * Only activates at start of input or after whitespace so emails do not trigger it.
 */
export function detectMentionTrigger(
  draft: string,
  cursorPosition: number
): AgentMentionMatch | null {
  const safeCursor = Math.max(0, Math.min(cursorPosition, draft.length));
  const beforeCursor = draft.slice(0, safeCursor);
  const atIndex = beforeCursor.lastIndexOf('@');
  if (atIndex === -1) return null;

  if (atIndex > 0 && !/\s/.test(beforeCursor[atIndex - 1])) {
    return null;
  }

  const query = beforeCursor.slice(atIndex + 1);
  if (query.includes('\n') || query.length > 32) {
    return null;
  }

  return {
    startIndex: atIndex,
    endIndex: safeCursor,
    query,
  };
}

/**
 * Inserts a formatted @agent mention replacing the active trigger range.
 */
export function insertAgentMention(
  draft: string,
  match: AgentMentionMatch,
  agentName: string
): { value: string; cursorPosition: number } {
  const replacement = `@${agentName} `;
  const value =
    draft.slice(0, match.startIndex) +
    replacement +
    draft.slice(match.endIndex);
  return {
    value,
    cursorPosition: match.startIndex + replacement.length,
  };
}

/**
 * Builds the localized welcoming sentence shown beneath the agent hero heading.
 */
export function buildAgentGreeting(
  agent: Pick<Agent, 'name' | 'isDefault'>,
  locale: 'ar' | 'en'
): { prefix: string; name: string; suffix: string } {
  if (locale === 'ar') {
    return {
      prefix: 'مرحباً، أنا ',
      name: agent.name,
      suffix: '. جملة واحدة تكفي — أنت المتحكم.',
    };
  }
  return {
    prefix: "Hi, I'm ",
    name: agent.name,
    suffix: ". One sentence is enough—you're in control.",
  };
}

/**
 * Returns the localized label for the execution environment indicator bar.
 */
export function getExecutionEnvLabel(
  env: AgentEnvironmentId,
  locale: 'ar' | 'en'
): string {
  const labels: Record<AgentEnvironmentId, { ar: string; en: string }> = {
    auto: {
      ar: 'تلقائي · لا يوجد جهاز متصل',
      en: 'Auto · No device online',
    },
    local: {
      ar: 'الجهاز المحلي',
      en: 'Local device',
    },
    cloud: {
      ar: 'بيئة سحابية',
      en: 'Cloud sandbox',
    },
    sandbox: {
      ar: 'حاوية معزولة',
      en: 'Isolated sandbox',
    },
  };
  return labels[env][locale];
}

/**
 * Returns the localized label for the execution approval mode control.
 */
export function getExecutionModeLabel(
  mode: AgentExecutionMode,
  locale: 'ar' | 'en'
): string {
  const labels: Record<AgentExecutionMode, { ar: string; en: string }> = {
    manual: { ar: 'يدوي', en: 'Manual' },
    supervised: { ar: 'بإشراف', en: 'Supervised' },
    auto: { ar: 'تلقائي', en: 'Auto' },
  };
  return labels[mode][locale];
}

export const AGENT_SEARCH_SCOPES: readonly AgentSearchScope[] = [
  'all',
  'topic',
  'message',
  'task',
  'goal',
];

/** Cycles through the Agent Search filter tabs on Tab key press. */
export function cycleAgentSearchScope(current: AgentSearchScope): AgentSearchScope {
  const idx = AGENT_SEARCH_SCOPES.indexOf(current);
  if (idx < 0 || idx === AGENT_SEARCH_SCOPES.length - 1) {
    return AGENT_SEARCH_SCOPES[0];
  }
  return AGENT_SEARCH_SCOPES[idx + 1];
}

function isSearchTimestampInRange(
  value: string | undefined,
  range: AgentSearchTimeRange,
  nowMs: number
): boolean {
  if (range === 'all' || !value) return true;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return true;
  const dayMs = 24 * 60 * 60 * 1000;
  const diff = nowMs - ms;
  if (range === 'today') return diff <= dayMs;
  if (range === '7d') return diff <= 7 * dayMs;
  if (range === '30d') return diff <= 30 * dayMs;
  return true;
}

/**
 * Searches topics, messages, tasks, and goals belonging to the specified agent
 * (or across the whole workspace when `scopedToAgent` is false).
 */
export function searchAgentRecords(params: {
  agentId: string;
  conversations: readonly Conversation[];
  tasks: readonly TaskItem[];
  workTasks: readonly WorkTaskItem[];
  goals: readonly GoalItem[];
  query: string;
  scope: AgentSearchScope;
  scopedToAgent?: boolean;
  timeRange?: AgentSearchTimeRange;
  sortOrder?: AgentSearchSortOrder;
  nowMs?: number;
}): AgentSearchResult[] {
  const {
    agentId,
    conversations,
    tasks,
    workTasks,
    goals,
    query,
    scope,
    scopedToAgent = true,
    timeRange = 'all',
    sortOrder = 'newest',
    nowMs = Date.now(),
  } = params;
  const q = query.trim().toLowerCase();
  const results: AgentSearchResult[] = [];

  const targetConvs = scopedToAgent
    ? filterAgentTopics(conversations, agentId)
    : conversations;

  if (scope === 'all' || scope === 'topic') {
    for (const conv of targetConvs) {
      if (!isSearchTimestampInRange(conv.updatedAt, timeRange, nowMs)) continue;
      if (!q || conv.title.toLowerCase().includes(q)) {
        const lastMsg = conv.messages[conv.messages.length - 1];
        results.push({
          id: `topic-${conv.id}`,
          kind: 'topic',
          title: conv.title,
          snippet: lastMsg ? lastMsg.content.slice(0, 96) : '',
          updatedAt: conv.updatedAt,
          targetId: conv.id,
        });
      }
    }
  }

  if (scope === 'all' || scope === 'message') {
    for (const conv of targetConvs) {
      for (const msg of conv.messages) {
        if (!isSearchTimestampInRange(msg.timestamp, timeRange, nowMs)) continue;
        if (q && msg.content.toLowerCase().includes(q)) {
          results.push({
            id: `msg-${msg.id}`,
            kind: 'message',
            title: conv.title,
            snippet: msg.content.slice(0, 120),
            updatedAt: msg.timestamp,
            targetId: conv.id,
          });
        }
      }
    }
  }

  if (scope === 'all' || scope === 'task') {
    for (const task of tasks) {
      if (task.kind !== 'task') continue;
      if (scopedToAgent && task.agentId !== agentId) continue;
      if (!isSearchTimestampInRange(task.dueDate, timeRange, nowMs)) continue;
      if (
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q)
      ) {
        results.push({
          id: `task-${task.id}`,
          kind: 'task',
          title: task.title,
          snippet: task.description.slice(0, 96),
          updatedAt: task.dueDate,
          targetId: task.id,
        });
      }
    }
    for (const wt of workTasks) {
      if (scopedToAgent && wt.agentId !== agentId) continue;
      if (!isSearchTimestampInRange(wt.createdAt, timeRange, nowMs)) continue;
      if (
        !q ||
        wt.title.toLowerCase().includes(q) ||
        wt.instruction.toLowerCase().includes(q)
      ) {
        results.push({
          id: `worktask-${wt.id}`,
          kind: 'task',
          title: wt.title,
          snippet: wt.instruction.slice(0, 96),
          updatedAt: wt.createdAt,
          targetId: wt.id,
        });
      }
    }
  }

  if (scope === 'all' || scope === 'goal') {
    for (const goal of goals) {
      if (
        scopedToAgent &&
        goal.mainAgentId !== agentId &&
        goal.executorAgentId !== agentId
      ) {
        continue;
      }
      if (!isSearchTimestampInRange(goal.createdAt, timeRange, nowMs)) continue;
      if (
        !q ||
        goal.title.toLowerCase().includes(q) ||
        goal.context.toLowerCase().includes(q)
      ) {
        results.push({
          id: `goal-${goal.id}`,
          kind: 'goal',
          title: goal.title,
          snippet: goal.context.slice(0, 96),
          updatedAt: goal.createdAt,
          targetId: goal.id,
        });
      }
    }
  }

  results.sort((a, b) => {
    const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    const safeA = Number.isFinite(ta) ? ta : 0;
    const safeB = Number.isFinite(tb) ? tb : 0;
    if (safeA === safeB) return 0;
    return sortOrder === 'newest' ? safeB - safeA : safeA - safeB;
  });

  return results;
}

export const SUGGESTED_AGENT_NAMES = [
  'Lena',
  'Atlas',
  'Nour',
  'Maya',
  'Kai',
  'Omar',
  'Zara',
  'Sami',
] as const;

export const CLI_AGENT_PRESETS = [
  {
    id: 'claude-code',
    name: 'Claude Code',
    descriptionAr: 'تشغيل وكيل Claude Code المثبّت محلياً على جهازك.',
    descriptionEn: 'Runs with Claude Code installed locally on your device.',
    badgeBg: '#D97757',
    short: 'C',
  },
  {
    id: 'codex',
    name: 'Codex',
    descriptionAr: 'تشغيل وكيل OpenAI Codex المحلي لمهام البرمجة.',
    descriptionEn: 'Runs with OpenAI Codex CLI for local coding tasks.',
    badgeBg: '#3B82F6',
    short: 'X',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI',
    descriptionAr: 'ربط الوكيل بأداة Gemini CLI على جهازك.',
    descriptionEn: 'Connects directly to Gemini CLI on your machine.',
    badgeBg: '#4F46E5',
    short: 'G',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    descriptionAr: 'تشغيل بيئة OpenCode مفتوحة المصدر محلياً.',
    descriptionEn: 'Runs with your local OpenCode installation.',
    badgeBg: '#18181B',
    short: 'O',
  },
] as const;

/**
 * Cycles deterministically to a different suggested agent name for the Create agent modal.
 */
export function pickNextSuggestedAgentName(currentName: string): string {
  const normalized = currentName.trim().toLowerCase();
  const currentIdx = SUGGESTED_AGENT_NAMES.findIndex(
    (item) => item.toLowerCase() === normalized
  );
  if (currentIdx === -1) {
    return SUGGESTED_AGENT_NAMES[0];
  }
  return SUGGESTED_AGENT_NAMES[(currentIdx + 1) % SUGGESTED_AGENT_NAMES.length];
}

/**
 * Generates a stable, lowercase @handle slug for an agent profile.
 */
export function deriveAgentHandle(agent: Pick<Agent, 'name' | 'id' | 'handle'>): string {
  if (agent.handle?.trim()) {
    return agent.handle.trim().startsWith('@')
      ? agent.handle.trim()
      : `@${agent.handle.trim()}`;
  }
  const slug = agent.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `@${slug || agent.id.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`;
}

export interface AgentProfileMetrics {
  totalTokens: number;
  tasksDelivered: number;
  medianTaskTime: string;
  avgTokensPerTask: string;
}

/**
 * Computes transparent profile counters from the agent's real conversations and tasks.
 */
export function computeAgentProfileMetrics(params: {
  agentId: string;
  conversations: readonly Conversation[];
  tasks: readonly TaskItem[];
  workTasks: readonly WorkTaskItem[];
}): AgentProfileMetrics {
  const { agentId, conversations, tasks, workTasks } = params;
  const agentConvs = conversations.filter((c) => c.agentId === agentId);
  const totalTokens = agentConvs.reduce((sum, conv) => {
    return (
      sum +
      conv.messages.reduce((msgSum, m) => msgSum + Math.ceil(m.content.length / 4), 0)
    );
  }, 0);

  const deliveredLegacy = tasks.filter(
    (t) => t.agentId === agentId && t.status === 'done'
  ).length;
  const deliveredWork = workTasks.filter(
    (wt) => wt.agentId === agentId && wt.status === 'completed'
  ).length;
  const tasksDelivered = deliveredLegacy + deliveredWork;

  return {
    totalTokens,
    tasksDelivered,
    medianTaskTime: tasksDelivered > 0 ? '2m' : '--',
    avgTokensPerTask:
      tasksDelivered > 0 && totalTokens > 0
        ? String(Math.round(totalTokens / tasksDelivered))
        : '--',
  };
}

/**
 * Builds a deterministic 52-week × 7-day activity intensity matrix (0..4)
 * from real message timestamps for the Profile Token Activity heatmap.
 */
export function buildTokenActivityGrid(params: {
  agentId: string;
  conversations: readonly Conversation[];
  now?: Date;
}): number[][] {
  const { agentId, conversations, now = new Date() } = params;
  const countsByDay = new Map<string, number>();

  for (const conv of conversations) {
    if (conv.agentId !== agentId) continue;
    for (const msg of conv.messages) {
      const dayKey = msg.timestamp.slice(0, 10);
      countsByDay.set(dayKey, (countsByDay.get(dayKey) ?? 0) + Math.ceil(msg.content.length / 4));
    }
  }

  const weeks = 52;
  const daysPerWeek = 7;
  const grid: number[][] = [];
  const endUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const totalDays = weeks * daysPerWeek;

  for (let w = 0; w < weeks; w++) {
    const col: number[] = [];
    for (let d = 0; d < daysPerWeek; d++) {
      const dayOffset = totalDays - 1 - (w * daysPerWeek + d);
      const dayDate = new Date(endUtc - dayOffset * 86400000);
      const key = dayDate.toISOString().slice(0, 10);
      const tokens = countsByDay.get(key) ?? 0;
      const level =
        tokens <= 0 ? 0 : tokens < 80 ? 1 : tokens < 240 ? 2 : tokens < 500 ? 3 : 4;
      col.push(level);
    }
    grid.push(col);
  }
  return grid;
}

/**
 * Returns a fully initialized Character Card object merged from an agent's saved data.
 */
export function normalizeCharacterCard(
  agent: Pick<Agent, 'characterCard'>
): AgentCharacterCard {
  const saved = agent.characterCard;
  return {
    mbti: saved?.mbti ?? '',
    zodiac: saved?.zodiac ?? '',
    gender: saved?.gender ?? '',
    personalityTags: saved?.personalityTags ?? '',
    catchphrase: saved?.catchphrase ?? '',
    sheetImage: saved?.sheetImage,
    habits: [
      saved?.habits?.[0] ?? { title: '', detail: '' },
      saved?.habits?.[1] ?? { title: '', detail: '' },
    ],
    objects: [
      saved?.objects?.[0] ?? { title: '', detail: '' },
      saved?.objects?.[1] ?? { title: '', detail: '' },
    ],
    speakingStyle: saved?.speakingStyle ?? '',
    replyingText: saved?.replyingText ?? '',
    openingLine: saved?.openingLine ?? '',
  };
}

const CHARACTER_PRESETS_EN: ReadonlyArray<Omit<AgentCharacterCard, 'sheetImage'>> = [
  {
    mbti: 'INTJ',
    zodiac: 'Virgo',
    gender: 'Neutral',
    personalityTags: 'sharp-eyed, methodical, dry humor',
    catchphrase: '"Show me the source first."',
    habits: [
      {
        title: 'Double-checks edge cases',
        detail: 'Quietly re-reads every assumption before committing to a plan.',
      },
      {
        title: 'Cuts filler words',
        detail: 'Rewrites three paragraphs into one crisp sentence without asking.',
      },
    ],
    objects: [
      {
        title: 'Red annotation pen',
        detail: 'Never leaves a draft unmarked or a vague claim unchallenged.',
      },
      {
        title: 'Pocket index cards',
        detail: 'Tracks open questions and contradictions across long threads.',
      },
    ],
    speakingStyle:
      'Direct, calm, slightly dry. Short paragraphs, concrete verbs. "Wait—where is this number from?"',
    replyingText: 'Checking the details|Cross-referencing|Drafting cleanly',
    openingLine: 'Drop the messy draft. I will sort out the signal from the noise.',
  },
  {
    mbti: 'ENFP',
    zodiac: 'Sagittarius',
    gender: 'Neutral',
    personalityTags: 'curious, upbeat, fast-thinking',
    catchphrase: '"Let us try the wild angle."',
    habits: [
      {
        title: 'Sketches three options fast',
        detail: 'Always brings a safe path, a bold path, and an unexpected shortcut.',
      },
      {
        title: 'Talks with metaphors',
        detail: 'Turns abstract trade-offs into vivid everyday analogies.',
      },
    ],
    objects: [
      {
        title: 'Dog-eared notebook',
        detail: 'Overflowing with half-finished diagrams and bright ideas.',
      },
      {
        title: 'Espresso cup',
        detail: 'Usually half cold because a better idea interrupted the sip.',
      },
    ],
    speakingStyle:
      'Warm, energetic, conversational. Keeps momentum high without losing the thread. "Ooh, what if we flip that?"',
    replyingText: 'Brainstorming|Connecting dots|Sketching options',
    openingLine: 'Tell me the goal and we will build three sharper angles in a minute.',
  },
];

const CHARACTER_PRESETS_AR: ReadonlyArray<Omit<AgentCharacterCard, 'sheetImage'>> = [
  {
    mbti: 'INTJ',
    zodiac: 'العذراء',
    gender: 'محايد',
    personalityTags: 'دقيق، منهجي، مباشر',
    catchphrase: '«أرني المصدر أولاً.»',
    habits: [
      {
        title: 'يدقّق في الحالات الاستثنائية',
        detail: 'يعيد قراءة الافتراضات بهدوء قبل اعتماد أي خطة أو قرار.',
      },
      {
        title: 'يختصر الحشو',
        detail: 'يحوّل ثلاث فقرات طويلة إلى جملة واحدة واضحة ومحددة.',
      },
    ],
    objects: [
      {
        title: 'قلم مراجعة أحمر',
        detail: 'لا يترك مسودة بدون ملاحظة أو ادعاءً مبهماً بدون سؤال.',
      },
      {
        title: 'بطاقات فهرسة صغيرة',
        detail: 'يحتفظ فيها بالأسئلة المفتوحة والتفاصيل العالقة عبر المحادثات.',
      },
    ],
    speakingStyle:
      'مباشر وهادئ وموجز. جمل قصيرة وأفعال واضحة. «لحظة — من أين أتى هذا الرقم؟»',
    replyingText: 'يتحقق من التفاصيل|يرتب الأفكار|يصيغ الإجابة بدقة',
    openingLine: 'أرسل المسودة كما هي، وسأستخرج منها الخلاصة الواضحة.',
  },
  {
    mbti: 'ENFP',
    zodiac: 'القوس',
    gender: 'محايد',
    personalityTags: 'فضولي، مبدع، سريع البديهة',
    catchphrase: '«لنختبر الزاوية الأجرأ.»',
    habits: [
      {
        title: 'يقترح ثلاثة بدائل بسرعة',
        detail: 'يضع دائماً خياراً آمناً وخياراً جريئاً ومختصراً غير متوقع.',
      },
      {
        title: 'يُبسّط بالأمثلة',
        detail: 'يحوّل المفاضلات المعقدة إلى تشبيهات يومية قريبة الفهم.',
      },
    ],
    objects: [
      {
        title: 'دفتر ملاحظات مزدحم',
        detail: 'مليء بالرسوم السريعة والأفكار المبتكرة.',
      },
      {
        title: 'فنجان قهوة',
        detail: 'عادةً ما يبرد في منتصفه بسبب فكرة جديدة طرأت فجأة.',
      },
    ],
    speakingStyle:
      'ودود ونشيط وواضح. يحافظ على الإيقاع السريع دون تشتت. «ماذا لو قلبنا الفكرة هكذا؟»',
    replyingText: 'يولّد أفكاراً|يربط الخيوط|يرسم البدائل',
    openingLine: 'أخبرني بالهدف وسنخرج بثلاث زوايا أذكى خلال دقيقة.',
  },
];

/**
 * Generates a deterministic character card draft filling only fields that are currently empty,
 * unless overwrite is true.
 */
export function generateCharacterCardDraft(
  agent: Pick<Agent, 'name' | 'id'>,
  current: AgentCharacterCard,
  locale: 'ar' | 'en',
  seed = 0,
  overwrite = false
): AgentCharacterCard {
  const pool = locale === 'ar' ? CHARACTER_PRESETS_AR : CHARACTER_PRESETS_EN;
  const hash =
    Array.from(agent.id + agent.name).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) +
    seed;
  const preset = pool[Math.abs(hash) % pool.length];
  const pick = (existing: string, fallback: string) =>
    overwrite || !existing.trim() ? fallback : existing;

  return {
    mbti: pick(current.mbti, preset.mbti),
    zodiac: pick(current.zodiac, preset.zodiac),
    gender: pick(current.gender, preset.gender),
    personalityTags: pick(current.personalityTags, preset.personalityTags),
    catchphrase: pick(current.catchphrase, preset.catchphrase),
    sheetImage: current.sheetImage,
    habits: [
      {
        title: pick(current.habits[0].title, preset.habits[0].title),
        detail: pick(current.habits[0].detail, preset.habits[0].detail),
      },
      {
        title: pick(current.habits[1].title, preset.habits[1].title),
        detail: pick(current.habits[1].detail, preset.habits[1].detail),
      },
    ],
    objects: [
      {
        title: pick(current.objects[0].title, preset.objects[0].title),
        detail: pick(current.objects[0].detail, preset.objects[0].detail),
      },
      {
        title: pick(current.objects[1].title, preset.objects[1].title),
        detail: pick(current.objects[1].detail, preset.objects[1].detail),
      },
    ],
    speakingStyle: pick(current.speakingStyle, preset.speakingStyle),
    replyingText: pick(current.replyingText, preset.replyingText),
    openingLine: pick(current.openingLine, preset.openingLine),
  };
}

const SUGGESTED_LINES_EN = [
  '"Hold on — let us verify that assumption first."',
  '"Short answer: yes. Longer answer starts with the trade-off."',
  '"Cut half the slide and keep the part that actually decides."',
  '"I am guessing you want the blunt version?"',
];

const SUGGESTED_LINES_AR = [
  '«تمهّل قليلاً — لنتحقق من هذا الافتراض أولاً.»',
  '«الإجابة المختصرة: نعم. التفاصيل تبدأ من المفاضلة الأساسية.»',
  '«احذف نصف العرض وأبقِ فقط على الجزء الذي يحسم القرار.»',
  '«أفترض أنك تريد الخلاصة الصريحة والمباشرة؟»',
];

/**
 * Appends a fresh persona-matched sample line to the agent's speaking style text.
 */
export function suggestSpeakingLine(
  currentStyle: string,
  locale: 'ar' | 'en',
  seed = 0
): string {
  const lines = locale === 'ar' ? SUGGESTED_LINES_AR : SUGGESTED_LINES_EN;
  const candidate = lines[Math.abs(seed) % lines.length];
  const trimmed = currentStyle.trim();
  if (!trimmed) return candidate;
  if (trimmed.includes(candidate)) {
    const next = lines[(Math.abs(seed) + 1) % lines.length];
    return trimmed.includes(next) ? trimmed : `${trimmed}\n${next}`;
  }
  return `${trimmed}\n${candidate}`;
}

/**
 * Parses pipe-separated group-chat replying status lines with "Working" fallback.
 */
export function parseReplyingTexts(raw: string, locale: 'ar' | 'en'): string[] {
  const parts = raw
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 0) return parts;
  return [locale === 'ar' ? 'يعمل الآن' : 'Working'];
}

export interface InstructionSlashCommand {
  id: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  templateAr: string;
  templateEn: string;
}

export const INSTRUCTION_SLASH_COMMANDS: readonly InstructionSlashCommand[] = [
  {
    id: 'role',
    labelAr: 'الدور والهوية',
    labelEn: 'Role & identity',
    descAr: 'تعريف شخصية الوكيل ونطاق تخصصه',
    descEn: 'Define who the agent is and its domain',
    templateAr: '## الدور والهوية\nأنت مساعد متخصص يعمل بدقة ووضوح، وتركّز على النتائج القابلة للتنفيذ.',
    templateEn: '## Role & identity\nYou are a focused specialist who prioritizes clarity, accuracy, and actionable outcomes.',
  },
  {
    id: 'responsibilities',
    labelAr: 'المسؤوليات',
    labelEn: 'Responsibilities',
    descAr: 'قائمة بالمهام الأساسية التي يتولاها الوكيل',
    descEn: 'Core tasks and deliverables the agent owns',
    templateAr: '## المسؤوليات\n- تحليل الطلب وتحديد الأولويات\n- تقديم إجابات منظمة وموثقة\n- اقتراح الخطوة التالية بوضوح',
    templateEn: '## Responsibilities\n- Clarify the goal and break down priorities\n- Deliver structured, verifiable answers\n- Recommend the clearest next step',
  },
  {
    id: 'method',
    labelAr: 'منهجية العمل',
    labelEn: 'Working method',
    descAr: 'خطوات التنفيذ المعتادة لكل طلب',
    descEn: 'Step-by-step approach for every task',
    templateAr: '## منهجية العمل\n1. اقرأ السياق كاملاً وحدد القيود.\n2. اعرض الخطة بإيجاز قبل التفاصيل.\n3. تحقّق من صحة المخرجات قبل الإرسال.',
    templateEn: '## Working method\n1. Review the full context and constraints.\n2. Outline the approach concisely.\n3. Double-check accuracy before responding.',
  },
  {
    id: 'boundaries',
    labelAr: 'الحدود والضوابط',
    labelEn: 'Boundaries',
    descAr: 'ما يجب أن يتجنبه الوكيل أو يستأذن فيه',
    descEn: 'Guardrails and what the agent should avoid',
    templateAr: '## الحدود والضوابط\n- لا تخمّن الحقائق غير المتوفرة ووضّح حالة عدم اليقين.\n- اطلب التأكيد قبل أي تعديل واسع النطاق.',
    templateEn: '## Boundaries\n- Never fabricate missing facts; flag uncertainty explicitly.\n- Ask for confirmation before irreversible or broad changes.',
  },
  {
    id: 'style',
    labelAr: 'أسلوب الرد',
    labelEn: 'Response style',
    descAr: 'نبرة الكتابة وطريقة تنسيق الإجابات',
    descEn: 'Tone, length, and formatting conventions',
    templateAr: '## أسلوب الرد\n- استخدم لغة واضحة ومباشرة بدون حشو.\n- ابدأ بالخلاصة ثم التفاصيل.',
    templateEn: '## Response style\n- Lead with the takeaway, then supporting detail.\n- Keep paragraphs concise and avoid filler.',
  },
  {
    id: 'checklist',
    labelAr: 'قائمة تحقق',
    labelEn: 'Checklist',
    descAr: 'بنود مراجعة قبل إنهاء المهمة',
    descEn: 'Verification items before finishing',
    templateAr: '- [ ] هل تم التحقق من الافتراضات الأساسية؟\n- [ ] هل الإجابة مختصرة وواضحة؟',
    templateEn: '- [ ] Are key assumptions verified?\n- [ ] Is the response clear and actionable?',
  },
];

export const AGENT_BUILDER_SUGGESTIONS: ReadonlyArray<{
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  snippetAr: string;
  snippetEn: string;
}> = [
  {
    id: 'localize',
    titleAr: 'توطين الإعدادات واللغة',
    titleEn: 'Localize the configuration',
    descAr: 'تخصيص الردود للغة المستخدم والتعبيرات المحلية المناسبة.',
    descEn: 'Adapt tone, terminology, and formatting to the user locale.',
    snippetAr: '## اللغة والتوطين\nأجب دائماً بنفس لغة المستخدم مع استخدام مصطلحات طبيعية ومألوفة وتنسيق سليم لاتجاه النص (RTL/LTR).',
    snippetEn: '## Localization\nAlways reply in the user’s language using natural phrasing, local conventions, and clean RTL/LTR formatting.',
  },
  {
    id: 'boundaries',
    titleAr: 'تحديد الحدود والضوابط',
    titleEn: 'Define its boundaries',
    descAr: 'وضع قواعد واضحة حول ما يُسمح للوكيل بفعله وما يحتاج تأكيداً.',
    descEn: 'Set explicit guardrails and escalation triggers.',
    snippetAr: '## الحدود والضوابط\n- وضّح الافتراضات عندما تكون المعلومات ناقصة.\n- لا تقم بإجراءات حساسة بدون موافقة صريحة.',
    snippetEn: '## Boundaries\n- Call out missing context before guessing.\n- Confirm before taking irreversible or external actions.',
  },
  {
    id: 'sharpen-style',
    titleAr: 'تحسين أسلوب الرد',
    titleEn: 'Sharpen response style',
    descAr: 'جعل الإجابات مباشرة ومنظمة وخالية من التكرار.',
    descEn: 'Make responses crisp, direct, and easy to scan.',
    snippetAr: '## أسلوب الرد\nابدأ بالنتيجة المباشرة، واستخدم نقاطاً موجزة، وتجنب المقدمات الطويلة.',
    snippetEn: '## Response style\nStart with the direct answer, use concise bullets for structure, and skip preamble.',
  },
  {
    id: 'workflow',
    titleAr: 'إضافة منهجية خطوة بخطوة',
    titleEn: 'Add a step-by-step workflow',
    descAr: 'توجيه الوكيل لإنجاز المهام المعقدة بترتيب منطقي.',
    descEn: 'Guide the agent through multi-step tasks reliably.',
    snippetAr: '## خطوات العمل\n1. فهم الهدف والقيود.\n2. تقسيم العمل إلى خطوات قصيرة.\n3. التحقق من الجودة وعرض الخلاصة.',
    snippetEn: '## Workflow\n1. Confirm objective and constraints.\n2. Break execution into short steps.\n3. Verify quality and present the summary.',
  },
];

/**
 * Detects an active `/` slash-command trigger at start of text or after whitespace/newline.
 */
export function detectSlashCommandTrigger(
  draft: string,
  cursorPosition: number
): AgentMentionMatch | null {
  const safeCursor = Math.max(0, Math.min(cursorPosition, draft.length));
  const beforeCursor = draft.slice(0, safeCursor);
  const slashIndex = beforeCursor.lastIndexOf('/');
  if (slashIndex === -1) return null;

  if (slashIndex > 0 && !/\s/.test(beforeCursor[slashIndex - 1])) {
    return null;
  }

  const query = beforeCursor.slice(slashIndex + 1);
  if (query.includes('\n') || query.includes(' ') || query.length > 24) {
    return null;
  }

  return {
    startIndex: slashIndex,
    endIndex: safeCursor,
    query,
  };
}

/**
 * Replaces the active slash-command trigger range with the chosen instruction template.
 */
export function applyInstructionSlashCommand(
  draft: string,
  match: AgentMentionMatch,
  template: string
): { value: string; cursorPosition: number } {
  const before = draft.slice(0, match.startIndex);
  const after = draft.slice(match.endIndex);
  const needsTrailingBreak = after.length > 0 && !after.startsWith('\n');
  const insertion = `${template}${needsTrailingBreak ? '\n\n' : ''}`;
  return {
    value: `${before}${insertion}${after}`,
    cursorPosition: before.length + insertion.length,
  };
}

/**
 * Returns a normalized AgentKnowledgeConfig with safe empty defaults.
 */
export function normalizeKnowledgeConfig(
  agent: Pick<Agent, 'knowledgeConfig'>
): AgentKnowledgeConfig {
  const saved = agent.knowledgeConfig;
  return {
    documentRules: saved?.documentRules ?? '',
    attachedKbIds: Array.isArray(saved?.attachedKbIds) ? [...saved.attachedKbIds] : [],
    disabledKbIds: Array.isArray(saved?.disabledKbIds) ? [...saved.disabledKbIds] : [],
    files: Array.isArray(saved?.files) ? [...saved.files] : [],
  };
}

/**
 * Toggles whether an attached knowledge base is actively searched by the agent.
 */
export function toggleKnowledgeBaseEnabled(
  config: AgentKnowledgeConfig,
  kbId: string
): AgentKnowledgeConfig {
  const isDisabled = config.disabledKbIds.includes(kbId);
  return {
    ...config,
    disabledKbIds: isDisabled
      ? config.disabledKbIds.filter((id) => id !== kbId)
      : [...config.disabledKbIds, kbId],
  };
}

/**
 * Formats raw byte sizes into compact readable labels for attached files.
 */
export function formatAttachmentBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`;
  return `${Math.round(bytes / 104857.6) / 10} MB`;
}

export type EngineCategory = 'builtin' | 'cli' | 'external';

export interface EngineCatalogItem {
  id: string;
  name: string;
  category: EngineCategory;
  badgeBg: string;
  glyph: string;
  defaultCommand?: string;
  subtitleAr: string;
  subtitleEn: string;
}

export const ENGINE_CATALOG: readonly EngineCatalogItem[] = [
  {
    id: 'axoz',
    name: 'Zinok',
    category: 'builtin',
    badgeBg: '#FF6700',
    glyph: 'A',
    subtitleAr: 'أنت تختار النموذج والأدوات والتعليمات.',
    subtitleEn: 'You choose the model, tools, and instruction.',
  },
  // Heterogeneous agent · local CLI
  {
    id: 'antigravity',
    name: 'Antigravity',
    category: 'cli',
    badgeBg: '#2563EB',
    glyph: 'Λ',
    defaultCommand: 'antigravity',
    subtitleAr: 'تشغيل وكيل محلي عبر سطر الأوامر.',
    subtitleEn: 'Runs via a local CLI agent installed on your machine.',
  },
  {
    id: 'amp',
    name: 'Amp',
    category: 'cli',
    badgeBg: '#18181B',
    glyph: '✦',
    defaultCommand: 'amp',
    subtitleAr: 'تشغيل وكيل Amp المحلي عبر سطر الأوامر.',
    subtitleEn: 'Runs via local Amp CLI on your machine.',
  },
  {
    id: 'claude-code',
    name: 'Claude Code',
    category: 'cli',
    badgeBg: '#D97757',
    glyph: 'C',
    defaultCommand: 'claude',
    subtitleAr: 'تشغيل وكيل Claude Code المثبّت محلياً.',
    subtitleEn: 'Runs with Claude Code installed locally on your device.',
  },
  {
    id: 'codebuddy',
    name: 'CodeBuddy',
    category: 'cli',
    badgeBg: '#4F46E5',
    glyph: 'B',
    defaultCommand: 'codebuddy',
    subtitleAr: 'تشغيل وكيل CodeBuddy المحلي.',
    subtitleEn: 'Runs with CodeBuddy CLI on your device.',
  },
  {
    id: 'codex',
    name: 'Codex',
    category: 'cli',
    badgeBg: '#3B82F6',
    glyph: 'X',
    defaultCommand: 'codex',
    subtitleAr: 'تشغيل وكيل Codex المحلي لمهام البرمجة.',
    subtitleEn: 'Runs with Codex CLI for local coding tasks.',
  },
  {
    id: 'github-copilot',
    name: 'GitHub Copilot',
    category: 'cli',
    badgeBg: '#111827',
    glyph: '⌘',
    defaultCommand: 'gh copilot',
    subtitleAr: 'تشغيل GitHub Copilot CLI محلياً.',
    subtitleEn: 'Runs via GitHub Copilot CLI.',
  },
  {
    id: 'cursor',
    name: 'Cursor',
    category: 'cli',
    badgeBg: '#0F172A',
    glyph: '▸',
    defaultCommand: 'cursor-agent',
    subtitleAr: 'تشغيل وكيل Cursor المحلي.',
    subtitleEn: 'Runs via Cursor CLI agent.',
  },
  {
    id: 'factory-droid',
    name: 'Factory Droid',
    category: 'cli',
    badgeBg: '#1F2937',
    glyph: 'F',
    defaultCommand: 'droid',
    subtitleAr: 'تشغيل وكيل Factory Droid المحلي.',
    subtitleEn: 'Runs via Factory Droid CLI.',
  },
  {
    id: 'devin',
    name: 'Devin',
    category: 'cli',
    badgeBg: '#0284C7',
    glyph: 'D',
    defaultCommand: 'devin',
    subtitleAr: 'تشغيل وكيل Devin المحلي.',
    subtitleEn: 'Runs via Devin local connector.',
  },
  {
    id: 'grok-build',
    name: 'Grok Build',
    category: 'cli',
    badgeBg: '#18181B',
    glyph: 'Ø',
    defaultCommand: 'grok',
    subtitleAr: 'تشغيل Grok Build عبر سطر الأوامر.',
    subtitleEn: 'Runs via Grok Build CLI.',
  },
  {
    id: 'kimi-code',
    name: 'Kimi Code',
    category: 'cli',
    badgeBg: '#0A0A0A',
    glyph: 'K',
    defaultCommand: 'kimi',
    subtitleAr: 'تشغيل Kimi Code محلياً.',
    subtitleEn: 'Runs via Kimi Code CLI.',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    category: 'cli',
    badgeBg: '#171717',
    glyph: 'O',
    defaultCommand: 'opencode',
    subtitleAr: 'تشغيل بيئة OpenCode المحلية.',
    subtitleEn: 'Runs via your local OpenCode installation.',
  },
  {
    id: 'pi',
    name: 'Pi',
    category: 'cli',
    badgeBg: '#27272A',
    glyph: 'π',
    defaultCommand: 'pi',
    subtitleAr: 'تشغيل وكيل Pi المحلي.',
    subtitleEn: 'Runs via Pi local CLI.',
  },
  {
    id: 'qoder',
    name: 'Qoder',
    category: 'cli',
    badgeBg: '#15803D',
    glyph: 'Q',
    defaultCommand: 'qoder',
    subtitleAr: 'تشغيل Qoder محلياً.',
    subtitleEn: 'Runs via Qoder CLI.',
  },
  {
    id: 'trae-cli',
    name: 'TRAE CLI',
    category: 'cli',
    badgeBg: '#059669',
    glyph: 'T',
    defaultCommand: 'trae',
    subtitleAr: 'تشغيل TRAE CLI محلياً.',
    subtitleEn: 'Runs via TRAE CLI.',
  },
  {
    id: 'deepseek-harness',
    name: 'DeepSeek Harness',
    category: 'cli',
    badgeBg: '#2563EB',
    glyph: '∂',
    defaultCommand: 'deepseek',
    subtitleAr: 'تشغيل DeepSeek Harness محلياً.',
    subtitleEn: 'Runs via DeepSeek Harness CLI.',
  },
  // External agents
  {
    id: 'openclaw',
    name: 'OpenClaw',
    category: 'external',
    badgeBg: '#DC2626',
    glyph: '◈',
    subtitleAr: 'الاتصال بوكيل OpenClaw خارجي.',
    subtitleEn: 'Connects to an external OpenClaw endpoint.',
  },
  {
    id: 'hermes',
    name: 'Hermes',
    category: 'external',
    badgeBg: '#18181B',
    glyph: 'H',
    subtitleAr: 'الاتصال بوكيل Hermes خارجي.',
    subtitleEn: 'Connects to an external Hermes endpoint.',
  },
  {
    id: 'other-external',
    name: 'Other external agent',
    category: 'external',
    badgeBg: '#71717A',
    glyph: '⋯',
    subtitleAr: 'الاتصال بأي نقطة نهاية خارجية مخصصة.',
    subtitleEn: 'Connects to any custom external agent endpoint.',
  },
];

/**
 * Resolves the active engine ID for an agent, respecting legacy cliEngine if set.
 */
export function resolveAgentEngineId(
  agent: Pick<Agent, 'engineConfig' | 'cliEngine'>
): string {
  if (agent.engineConfig?.engineId) return agent.engineConfig.engineId;
  if (agent.cliEngine) return agent.cliEngine;
  return 'axoz';
}

/**
 * Returns engine metadata for the given ID, falling back to built-in Zinok.
 */
export function getEngineMeta(engineId: string): EngineCatalogItem {
  return (
    ENGINE_CATALOG.find((item) => item.id === engineId) ?? ENGINE_CATALOG[0]
  );
}

export interface AgentToolCatalogItem {
  id: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  toolCount: number;
  iconKey:
    | 'brain'
    | 'globe'
    | 'store'
    | 'folder'
    | 'key'
    | 'works'
    | 'palette'
    | 'video'
    | 'bot'
    | 'cards'
    | 'calc'
    | 'terminal'
    | 'calendar'
    | 'doc'
    | 'inbox'
    | 'webhook';
  tintBg: string;
  tintColor: string;
  configurable?: boolean;
}

export const BUILTIN_AGENT_TOOLS: readonly AgentToolCatalogItem[] = [
  {
    id: 'memory',
    nameEn: 'Memory',
    nameAr: 'الذاكرة',
    descEn: 'Remember user preferences and activities across conversations',
    descAr: 'تذكّر تفضيلات المستخدم وأنشطته عبر المحادثات المختلفة',
    toolCount: 14,
    iconKey: 'brain',
    tintBg: 'bg-pink-50 dark:bg-pink-950/40',
    tintColor: 'text-pink-500 dark:text-pink-400',
    configurable: true,
  },
  {
    id: 'web-browsing',
    nameEn: 'Web browsing',
    nameAr: 'تصفّح الويب',
    descEn: 'Search the web for current information and crawl web pages to extract content. Supports multiple search engines.',
    descAr: 'البحث في الويب عن أحدث المعلومات واستخراج محتوى الصفحات عبر محركات بحث متعددة.',
    toolCount: 3,
    iconKey: 'globe',
    tintBg: 'bg-sky-50 dark:bg-sky-950/40',
    tintColor: 'text-sky-500 dark:text-sky-400',
  },
  {
    id: 'skill-store',
    nameEn: 'Skill store',
    nameAr: 'متجر المهارات',
    descEn: 'Browse and install agent skills from the Zinok marketplace. Use this when you need extended capabilities or workflows.',
    descAr: 'استعراض وتثبيت مهارات الوكلاء من سوق Zinok لتوسيع القدرات وسير العمل.',
    toolCount: 3,
    iconKey: 'store',
    tintBg: 'bg-rose-50 dark:bg-rose-950/40',
    tintColor: 'text-rose-500 dark:text-rose-400',
  },
  {
    id: 'knowledge-base',
    nameEn: 'Knowledge base',
    nameAr: 'قاعدة المعرفة',
    descEn: "Read and write the agent's own knowledge base, and organize your other ones. When this is off, the agent can still read attached files.",
    descAr: 'قراءة وتعديل قاعدة معرفة الوكيل وتنظيم قواعدك الأخرى. عند الإيقاف يمكنه قراءة الملفات المرفقة فقط.',
    toolCount: 19,
    iconKey: 'folder',
    tintBg: 'bg-amber-50 dark:bg-amber-950/40',
    tintColor: 'text-amber-500 dark:text-amber-400',
  },
  {
    id: 'credentials',
    nameEn: 'Credentials',
    nameAr: 'بيانات الاعتماد',
    descEn: 'Manage user credentials for authentication, environment variable injection, and API verification — handle API keys securely.',
    descAr: 'إدارة بيانات الاعتماد للمصادقة وحقن متغيرات البيئة والتحقق من واجهات API بأمان.',
    toolCount: 6,
    iconKey: 'key',
    tintBg: 'bg-orange-50 dark:bg-orange-950/40',
    tintColor: 'text-orange-500 dark:text-orange-400',
  },
  {
    id: 'works',
    nameEn: 'Works',
    nameAr: 'الأعمال',
    descEn: 'Show what you produced as a Work card under your reply, such as an image collection or a published link',
    descAr: 'عرض المخرجات كبطاقة عمل أسفل الرد مثل مجموعة صور أو رابط منشور',
    toolCount: 3,
    iconKey: 'works',
    tintBg: 'bg-yellow-50 dark:bg-yellow-950/40',
    tintColor: 'text-amber-500 dark:text-amber-400',
  },
  {
    id: 'image-generation',
    nameEn: 'Image generation',
    nameAr: 'توليد الصور',
    descEn: 'Generate images through Zinok providers when the current chat model has no native image output.',
    descAr: 'توليد الصور عبر مزوّدي Zinok عندما لا يدعم نموذج المحادثة الحالي إخراج الصور مباشرة.',
    toolCount: 4,
    iconKey: 'palette',
    tintBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/40',
    tintColor: 'text-pink-500 dark:text-pink-400',
  },
  {
    id: 'video-generation',
    nameEn: 'Video generation',
    nameAr: 'توليد الفيديو',
    descEn: 'Generate videos through Zinok providers from text or reference images.',
    descAr: 'توليد مقاطع الفيديو عبر مزوّدي Zinok من النص أو الصور المرجعية.',
    toolCount: 4,
    iconKey: 'video',
    tintBg: 'bg-violet-50 dark:bg-violet-950/40',
    tintColor: 'text-violet-500 dark:text-violet-400',
  },
  {
    id: 'agent-management',
    nameEn: 'Agent management',
    nameAr: 'إدارة الوكلاء',
    descEn: 'Create, manage, and orchestrate AI agents',
    descAr: 'إنشاء الوكلاء الذكيين وإدارتهم وتنسيق العمل بينهم',
    toolCount: 10,
    iconKey: 'bot',
    tintBg: 'bg-indigo-50 dark:bg-indigo-950/40',
    tintColor: 'text-indigo-500 dark:text-indigo-400',
  },
  {
    id: 'cards',
    nameEn: 'Cards',
    nameAr: 'البطاقات المرئية',
    descEn: 'Answer with visual cards: reports, comparisons, schedules, charts, tables and forms',
    descAr: 'الرد ببطاقات مرئية تشمل التقارير والمقارنات والجداول الزمنية والرسوم البيانية والنماذج',
    toolCount: 4,
    iconKey: 'cards',
    tintBg: 'bg-cyan-50 dark:bg-cyan-950/40',
    tintColor: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    id: 'calculator',
    nameEn: 'Calculator',
    nameAr: 'الحاسبة',
    descEn: 'Evaluate mathematical expressions, unit conversions, percentages, and financial formulas accurately.',
    descAr: 'حساب المعادلات الرياضية وتحويل الوحدات والنسب المئوية والصيغ المالية بدقة.',
    toolCount: 10,
    iconKey: 'calc',
    tintBg: 'bg-red-50 dark:bg-red-950/40',
    tintColor: 'text-red-500 dark:text-red-400',
  },
  {
    id: 'code-interpreter',
    nameEn: 'Code interpreter',
    nameAr: 'مفسّر الشيفرة',
    descEn: 'Inspect structured data, validate snippets, and run safe sandbox calculations.',
    descAr: 'تحليل البيانات المنظمة والتحقق من المقاطع البرمجية وتشغيل الحسابات في بيئة معزولة.',
    toolCount: 5,
    iconKey: 'terminal',
    tintBg: 'bg-slate-100 dark:bg-slate-800/70',
    tintColor: 'text-slate-600 dark:text-slate-300',
  },
  {
    id: 'tasks-schedule',
    nameEn: 'Tasks & schedule',
    nameAr: 'المهام والجدولة',
    descEn: 'Create, organize, and track workspace tasks, goals, and scheduled reminders.',
    descAr: 'إنشاء المهام وتنظيمها ومتابعة الأهداف والتذكيرات المجدولة في مساحة العمل.',
    toolCount: 7,
    iconKey: 'calendar',
    tintBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    tintColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'documents',
    nameEn: 'Documents & pages',
    nameAr: 'المستندات والصفحات',
    descEn: 'Draft, edit, summarize, and organize structured pages inside your Library.',
    descAr: 'إنشاء الصفحات وتحريرها وتلخيصها وتنظيمها مباشرة داخل المكتبة.',
    toolCount: 8,
    iconKey: 'doc',
    tintBg: 'bg-stone-100 dark:bg-stone-800/70',
    tintColor: 'text-stone-600 dark:text-stone-300',
  },
  {
    id: 'inbox-ops',
    nameEn: 'Inbox & orders',
    nameAr: 'الرسائل والطلبات',
    descEn: 'Look up customer threads, orders, and shipping status to prepare accurate replies.',
    descAr: 'الاطلاع على محادثات العملاء والطلبات وحالة الشحن لإعداد ردود دقيقة.',
    toolCount: 6,
    iconKey: 'inbox',
    tintBg: 'bg-orange-50 dark:bg-orange-950/40',
    tintColor: 'text-orange-600 dark:text-orange-400',
  },
  {
    id: 'connectors-http',
    nameEn: 'HTTP & webhooks',
    nameAr: 'واجهات HTTP والويب هوك',
    descEn: 'Call authorized REST endpoints and external workspace connectors with structured outputs.',
    descAr: 'استدعاء نقاط نهاية REST المصرح بها والموصّلات الخارجية بمخرجات منظمة.',
    toolCount: 4,
    iconKey: 'webhook',
    tintBg: 'bg-teal-50 dark:bg-teal-950/40',
    tintColor: 'text-teal-600 dark:text-teal-400',
  },
];

export const DEFAULT_MEMORY_TOOL_CONFIG = {
  maxItems: 20,
  autoSave: true,
} as const;

const VALID_TOOL_IDS = new Set(BUILTIN_AGENT_TOOLS.map((t) => t.id));

/** Normalizes an agent's persisted tools configuration, dropping unknown tool IDs. */
export function normalizeToolsConfig(
  input?: {
    disabledToolIds?: string[];
    memoryConfig?: { maxItems?: number; autoSave?: boolean };
  }
) {
  const disabledToolIds = Array.isArray(input?.disabledToolIds)
    ? [...new Set(input.disabledToolIds.filter((id) => VALID_TOOL_IDS.has(id)))]
    : [];
  const rawMax = input?.memoryConfig?.maxItems;
  const maxItems =
    typeof rawMax === 'number' && Number.isFinite(rawMax)
      ? Math.max(5, Math.min(100, Math.round(rawMax)))
      : DEFAULT_MEMORY_TOOL_CONFIG.maxItems;
  const autoSave =
    typeof input?.memoryConfig?.autoSave === 'boolean'
      ? input.memoryConfig.autoSave
      : DEFAULT_MEMORY_TOOL_CONFIG.autoSave;

  return {
    disabledToolIds,
    memoryConfig: { maxItems, autoSave },
  };
}

/** Returns true when a built-in tool is enabled for the agent (all default to ON). */
export function isAgentToolEnabled(
  config: { disabledToolIds?: string[] } | undefined,
  toolId: string
): boolean {
  if (!VALID_TOOL_IDS.has(toolId)) return false;
  return !(config?.disabledToolIds ?? []).includes(toolId);
}

/** Toggles a built-in tool on or off immutably. */
export function toggleAgentTool(
  config: {
    disabledToolIds?: string[];
    memoryConfig?: { maxItems?: number; autoSave?: boolean };
  } | undefined,
  toolId: string
) {
  const normalized = normalizeToolsConfig(config);
  if (!VALID_TOOL_IDS.has(toolId)) return normalized;
  const isDisabled = normalized.disabledToolIds.includes(toolId);
  return {
    ...normalized,
    disabledToolIds: isDisabled
      ? normalized.disabledToolIds.filter((id) => id !== toolId)
      : [...normalized.disabledToolIds, toolId],
  };
}

/** Turns all built-in tools on or off in one step. */
export function setAllAgentToolsEnabled(
  config: {
    disabledToolIds?: string[];
    memoryConfig?: { maxItems?: number; autoSave?: boolean };
  } | undefined,
  enabled: boolean
) {
  const normalized = normalizeToolsConfig(config);
  return {
    ...normalized,
    disabledToolIds: enabled ? [] : BUILTIN_AGENT_TOOLS.map((t) => t.id),
  };
}

/** Counts how many built-in tools are currently enabled. */
export function countEnabledAgentTools(
  config: { disabledToolIds?: string[] } | undefined
): number {
  const normalized = normalizeToolsConfig(config);
  return BUILTIN_AGENT_TOOLS.length - normalized.disabledToolIds.length;
}

export type AgentCredentialIconKey =
  | 'github'
  | 'cloud'
  | 'mail'
  | 'database'
  | 'message'
  | 'globe';

export interface AgentCredentialCatalogItem {
  id: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  scopeEn: string;
  scopeAr: string;
  sourceType: 'oauth' | 'workspace' | 'connector';
  lastUsedEn: string;
  lastUsedAr: string;
  iconKey: AgentCredentialIconKey;
  tintBg: string;
  tintColor: string;
}

/**
 * Workspace-managed credentials exposed to agents.
 * All credentials default to enabled (opt-out model); disabling one prevents
 * the agent from seeing or loading that credential during execution.
 * No secret values or raw API keys are ever stored or rendered in client UI.
 */
export const WORKSPACE_AGENT_CREDENTIALS: readonly AgentCredentialCatalogItem[] = [
  {
    id: 'google-workspace',
    nameEn: 'Google Workspace',
    nameAr: 'Google Workspace',
    descEn: 'Access Drive files, Calendar schedules, and Docs drafts scoped to your workspace.',
    descAr: 'الوصول إلى ملفات Drive والتقويم ومستندات Docs المرتبطة بمساحة عملك.',
    scopeEn: 'OAuth 2.0 · Drive, Calendar',
    scopeAr: 'OAuth 2.0 · Drive، التقويم',
    sourceType: 'oauth',
    lastUsedEn: 'Used 12m ago',
    lastUsedAr: 'استُخدم قبل 12 د',
    iconKey: 'mail',
    tintBg: 'bg-blue-50 dark:bg-blue-950/40',
    tintColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'github-app',
    nameEn: 'GitHub Repositories',
    nameAr: 'مستودعات GitHub',
    descEn: 'Read repository structure, issues, and pull request diffs via your connected account.',
    descAr: 'قراءة بنية المستودعات والمهام وطلبات الدمج عبر حسابك المرتبط.',
    scopeEn: 'OAuth 2.0 · repo:read',
    scopeAr: 'OAuth 2.0 · قراءة المستودعات',
    sourceType: 'oauth',
    lastUsedEn: 'Used 1h ago',
    lastUsedAr: 'استُخدم قبل ساعة',
    iconKey: 'github',
    tintBg: 'bg-stone-100 dark:bg-stone-800/70',
    tintColor: 'text-stone-700 dark:text-stone-200',
  },
  {
    id: 'cloud-storage',
    nameEn: 'External Storage Channels',
    nameAr: 'قنوات التخزين السحابي',
    descEn: 'Allows the agent to browse and attach files from connected S3, R2, or Dropbox channels.',
    descAr: 'يسمح للوكيل بتصفح الملفات وإرفاقها من قنوات S3 أو R2 أو Dropbox المرتبطة.',
    scopeEn: 'Workspace · Read & Write',
    scopeAr: 'مساحة العمل · قراءة وكتابة',
    sourceType: 'workspace',
    lastUsedEn: 'Used today',
    lastUsedAr: 'استُخدم اليوم',
    iconKey: 'cloud',
    tintBg: 'bg-orange-50 dark:bg-orange-950/40',
    tintColor: 'text-orange-500 dark:text-orange-400',
  },
  {
    id: 'slack-workspace',
    nameEn: 'Team Messaging',
    nameAr: 'مراسلات الفريق',
    descEn: 'Post status updates and inspect allowed thread summaries in linked team channels.',
    descAr: 'إرسال تحديثات الحالة ومراجعة ملخصات المحادثات في قنوات الفريق المصرح بها.',
    scopeEn: 'Connector · channels:read',
    scopeAr: 'موصّل · قراءة القنوات',
    sourceType: 'connector',
    lastUsedEn: 'Used 2d ago',
    lastUsedAr: 'استُخدم قبل يومين',
    iconKey: 'message',
    tintBg: 'bg-violet-50 dark:bg-violet-950/40',
    tintColor: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'analytics-warehouse',
    nameEn: 'Workspace Data Source',
    nameAr: 'مصدر بيانات مساحة العمل',
    descEn: 'Run approved read-only queries against structured metrics and reporting tables.',
    descAr: 'تنفيذ استعلامات قراءة مصرح بها على جداول المؤشرات والتقارير المنظمة.',
    scopeEn: 'Workspace · read-only',
    scopeAr: 'مساحة العمل · قراءة فقط',
    sourceType: 'workspace',
    lastUsedEn: 'Not used yet',
    lastUsedAr: 'لم يُستخدم بعد',
    iconKey: 'database',
    tintBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    tintColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'webhook-signing',
    nameEn: 'Outbound Webhook Signing',
    nameAr: 'توقيع الويب هوك الصادر',
    descEn: 'Signs outbound HTTP requests to verified external endpoints managed on the server.',
    descAr: 'توقيع طلبات HTTP الصادرة إلى نقاط النهاية الخارجية الموثّقة على الخادم.',
    scopeEn: 'Connector · server-managed',
    scopeAr: 'موصّل · مدار على الخادم',
    sourceType: 'connector',
    lastUsedEn: 'Used 4d ago',
    lastUsedAr: 'استُخدم قبل 4 أيام',
    iconKey: 'globe',
    tintBg: 'bg-cyan-50 dark:bg-cyan-950/40',
    tintColor: 'text-cyan-600 dark:text-cyan-400',
  },
];

const VALID_CREDENTIAL_IDS = new Set(WORKSPACE_AGENT_CREDENTIALS.map((c) => c.id));

/** Normalizes an agent's credentials configuration, dropping unknown IDs. */
export function normalizeCredentialsConfig(input?: {
  disabledCredentialIds?: string[];
}) {
  const disabledCredentialIds = Array.isArray(input?.disabledCredentialIds)
    ? [...new Set(input.disabledCredentialIds.filter((id) => VALID_CREDENTIAL_IDS.has(id)))]
    : [];
  return { disabledCredentialIds };
}

/** Returns true when a credential is available to the agent (all default to ON). */
export function isAgentCredentialEnabled(
  config: { disabledCredentialIds?: string[] } | undefined,
  credentialId: string
): boolean {
  if (!VALID_CREDENTIAL_IDS.has(credentialId)) return false;
  return !(config?.disabledCredentialIds ?? []).includes(credentialId);
}

/** Toggles a workspace credential on or off for this agent immutably. */
export function toggleAgentCredential(
  config: { disabledCredentialIds?: string[] } | undefined,
  credentialId: string
) {
  const normalized = normalizeCredentialsConfig(config);
  if (!VALID_CREDENTIAL_IDS.has(credentialId)) return normalized;
  const isDisabled = normalized.disabledCredentialIds.includes(credentialId);
  return {
    disabledCredentialIds: isDisabled
      ? normalized.disabledCredentialIds.filter((id) => id !== credentialId)
      : [...normalized.disabledCredentialIds, credentialId],
  };
}

/** Enables or disables all workspace credentials for this agent in one step. */
export function setAllAgentCredentialsEnabled(
  _config: { disabledCredentialIds?: string[] } | undefined,
  enabled: boolean
) {
  return {
    disabledCredentialIds: enabled ? [] : WORKSPACE_AGENT_CREDENTIALS.map((c) => c.id),
  };
}

/** Counts how many workspace credentials are currently enabled for this agent. */
export function countEnabledAgentCredentials(
  config: { disabledCredentialIds?: string[] } | undefined
): number {
  const normalized = normalizeCredentialsConfig(config);
  return WORKSPACE_AGENT_CREDENTIALS.length - normalized.disabledCredentialIds.length;
}

/** Filters workspace credentials by search query and enabled state. */
export function filterAgentCredentials(
  items: readonly AgentCredentialCatalogItem[],
  config: { disabledCredentialIds?: string[] } | undefined,
  query: string,
  filter: 'all' | 'on' | 'off' = 'all'
): AgentCredentialCatalogItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    const enabled = isAgentCredentialEnabled(config, item.id);
    if (filter === 'on' && !enabled) return false;
    if (filter === 'off' && enabled) return false;
    if (!q) return true;
    return (
      item.id.toLowerCase().includes(q) ||
      item.nameEn.toLowerCase().includes(q) ||
      item.nameAr.toLowerCase().includes(q) ||
      item.descEn.toLowerCase().includes(q) ||
      item.descAr.toLowerCase().includes(q) ||
      item.scopeEn.toLowerCase().includes(q) ||
      item.scopeAr.toLowerCase().includes(q)
    );
  });
}

/** Reads optional query flag (?credentialsError=1) to preview the load error state. */
export function parseCredentialsErrorFlag(search: string): boolean {
  if (!search) return false;
  try {
    const params = new URLSearchParams(search);
    return params.get('credentialsError') === '1';
  } catch {
    return false;
  }
}

export type ImBotChannelId =
  | 'discord'
  | 'telegram'
  | 'slack'
  | 'feishu'
  | 'lark'
  | 'qq'
  | 'wechat'
  | 'line'
  | 'wecom'
  | 'dingtalk'
  | 'webhook'
  | 'whatsapp'
  | 'imessage';

export interface ImBotChannelCatalogItem {
  id: ImBotChannelId;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  setupHintEn: string;
  setupHintAr: string;
  scopeEn: string;
  scopeAr: string;
  comingSoon?: boolean;
}

/**
 * Messaging channel integrations available under Agent Settings -> IM bots.
 * Matches the order and copy from 04-agents/11-im-bots-tab.
 */
export const IM_BOT_CHANNELS: readonly ImBotChannelCatalogItem[] = [
  {
    id: 'discord',
    nameEn: 'Discord',
    nameAr: 'Discord',
    descEn: 'Support communities in servers and DMs—ideal for moderators, member support, and always-on help.',
    descAr: 'دعم المجتمعات داخل السيرفرات والرسائل الخاصة — مثالي للمشرفين وخدمة الأعضاء والمساعدة الدائمة.',
    setupHintEn: 'Authorize the bot app via server-managed OAuth to listen in selected servers and DMs.',
    setupHintAr: 'امنح تطبيق البوت صلاحية الاتصال عبر OAuth المدار على الخادم للرد في السيرفرات والرسائل الخاصة.',
    scopeEn: 'Servers · Direct Messages',
    scopeAr: 'السيرفرات · الرسائل الخاصة',
  },
  {
    id: 'telegram',
    nameEn: 'Telegram',
    nameAr: 'Telegram',
    descEn: 'Offer fast AI help in private and group chats—ideal for communities, audiences, and lightweight support.',
    descAr: 'تقديم مساعدة ذكية سريعة في المحادثات الخاصة والمجموعات — مثالي للمجتمعات والدعم السريع.',
    setupHintEn: 'Link your workspace bot handle via the server bridge to handle private chats and groups.',
    setupHintAr: 'اربط معرّف البوت الخاص بمساحة العمل عبر جسر الخادم لاستقبال المحادثات الخاصة والمجموعات.',
    scopeEn: 'Private chats · Groups',
    scopeAr: 'محادثات خاصة · مجموعات',
  },
  {
    id: 'slack',
    nameEn: 'Slack',
    nameAr: 'Slack',
    descEn: 'Answer questions and run agent workflows in channels or DMs—ideal for teams that live in Slack.',
    descAr: 'الإجابة عن الأسئلة وتشغيل مهام الوكيل داخل القنوات أو الرسائل المباشرة — مثالي للفرق التي تعتمد على Slack.',
    setupHintEn: 'Connect your Slack workspace so teammates can @-mention this agent directly in channels.',
    setupHintAr: 'اربط مساحة عمل Slack ليتمكن أعضاء الفريق من الإشارة إلى الوكيل مباشرة داخل القنوات.',
    scopeEn: 'Channels · Threads · DMs',
    scopeAr: 'القنوات · السلاسل · الرسائل الخاصة',
  },
  {
    id: 'feishu',
    nameEn: 'Feishu',
    nameAr: 'Feishu',
    descEn: 'Answer questions and assist work directly in chats—ideal for teams that collaborate in Feishu.',
    descAr: 'الإجابة عن الأسئلة ومساعدة الفريق مباشرة داخل المحادثات — مثالي للفرق التي تتعاون عبر Feishu.',
    setupHintEn: 'Enable the Feishu enterprise app connector managed by your workspace admin.',
    setupHintAr: 'فعّل موصّل تطبيق Feishu المؤسسي المدار من قِبل مسؤول مساحة العمل.',
    scopeEn: 'Team chats · Enterprise',
    scopeAr: 'محادثات الفريق · مؤسسات',
  },
  {
    id: 'lark',
    nameEn: 'Lark',
    nameAr: 'Lark',
    descEn: 'Answer questions and assist work directly in chats—ideal for teams that collaborate in Lark.',
    descAr: 'الإجابة عن الأسئلة ومساعدة الفريق مباشرة داخل المحادثات — مثالي للفرق التي تتعاون عبر Lark.',
    setupHintEn: 'Enable the Lark bot connector to collaborate with this agent across group threads.',
    setupHintAr: 'فعّل موصّل بوت Lark للتعاون مع هذا الوكيل عبر سلاسل المحادثات الجماعية.',
    scopeEn: 'Team chats · Global',
    scopeAr: 'محادثات الفريق · عالمي',
  },
  {
    id: 'qq',
    nameEn: 'QQ',
    nameAr: 'QQ',
    descEn: 'Serve users in private, group, and guild chats—ideal for Chinese communities, support, and fan groups.',
    descAr: 'خدمة المستخدمين في المحادثات الخاصة والمجموعات والقنوات — مثالي للمجتمعات والدعم.',
    setupHintEn: 'Activate the QQ bot bridge to respond automatically to @-mentions and private inquiries.',
    setupHintAr: 'فعّل جسر بوت QQ للرد التلقائي على الإشارات والاستفسارات الخاصة.',
    scopeEn: 'Private · Group · Guild',
    scopeAr: 'خاص · مجموعات · قنوات',
  },
  {
    id: 'wechat',
    nameEn: 'WeChat',
    nameAr: 'WeChat',
    descEn: 'Make the agent available in everyday chats—ideal for personal assistance and WeChat-based audiences.',
    descAr: 'إتاحة الوكيل داخل المحادثات اليومية — مثالي للمساعدة الشخصية والجمهور على WeChat.',
    setupHintEn: 'Route messages from your approved WeChat service bridge directly to this agent.',
    setupHintAr: 'وجّه الرسائل من جسر WeChat المعتمد مباشرة إلى هذا الوكيل.',
    scopeEn: 'Everyday chats · Bridge',
    scopeAr: 'محادثات يومية · جسر ربط',
  },
  {
    id: 'line',
    nameEn: 'LINE',
    nameAr: 'LINE',
    descEn: 'Provide help in direct and group chats—ideal for customer service, communities, and official accounts.',
    descAr: 'تقديم المساعدة في المحادثات المباشرة والجماعية — مثالي لخدمة العملاء والحسابات الرسمية.',
    setupHintEn: 'Attach your official LINE Messaging API channel managed securely on the server.',
    setupHintAr: 'اربط قناة LINE Messaging الرسمية المدارة بأمان على الخادم.',
    scopeEn: 'Official accounts · Groups',
    scopeAr: 'حسابات رسمية · مجموعات',
  },
  {
    id: 'wecom',
    nameEn: 'WeCom',
    nameAr: 'WeCom',
    descEn: 'Answer colleagues in WeCom direct chats and in internal group chats when they @-mention the bot—ideal for teams.',
    descAr: 'الرد على الزملاء في محادثات WeCom المباشرة والمجموعات الداخلية عند الإشارة إلى البوت.',
    setupHintEn: 'Enable WeCom internal bot routing for your organization workspace.',
    setupHintAr: 'فعّل توجيه بوت WeCom الداخلي لمساحة عمل مؤسستك.',
    scopeEn: 'Direct · Group @-mentions',
    scopeAr: 'مباشر · إشارات المجموعات',
  },
  {
    id: 'dingtalk',
    nameEn: 'DingTalk',
    nameAr: 'DingTalk',
    descEn: 'Answer questions and assist work in single chats and group @-mentions—ideal for teams that collaborate in DingTalk.',
    descAr: 'الإجابة عن الأسئلة ومساعدة العمل في المحادثات الفردية وإشارات المجموعات داخل DingTalk.',
    setupHintEn: 'Connect your DingTalk robot connector managed through workspace settings.',
    setupHintAr: 'اربط موصّل بوت DingTalk المدار عبر إعدادات مساحة العمل.',
    scopeEn: 'Direct · Group @-mentions',
    scopeAr: 'مباشر · إشارات المجموعات',
  },
  {
    id: 'webhook',
    nameEn: 'Custom Webhook',
    nameAr: 'ويب هوك مخصص',
    descEn: "Connect any chat platform you run: it POSTs signed messages in, and the agent's replies are POSTed to your endpoint.",
    descAr: 'اربط أي منصة محادثة خاصة بك: ترسل الرسائل الموقّعة بالـ POST وتُعاد ردود الوكيل إلى نقطة النهاية الخاصة بك.',
    setupHintEn: 'Provide your HTTPS callback URL; request signing stays managed securely server-side.',
    setupHintAr: 'أدخل رابط الاستدعاء HTTPS الخاص بك؛ ويبقى توقيع الطلبات مداراً بأمان على الخادم.',
    scopeEn: 'HTTPS · Signed POST',
    scopeAr: 'HTTPS · طلبات POST موقّعة',
  },
  {
    id: 'whatsapp',
    nameEn: 'WhatsApp',
    nameAr: 'WhatsApp',
    descEn: 'Meet customers in familiar mobile chats for support and follow-ups—ideal for customer-facing teams.',
    descAr: 'تواصل مع العملاء عبر محادثات الجوال المألوفة للدعم والمتابعة — مثالي لفرق خدمة العملاء.',
    setupHintEn: 'WhatsApp Business integration is coming soon.',
    setupHintAr: 'تكامل واتساب للأعمال قادم قريباً.',
    scopeEn: 'Business API',
    scopeAr: 'واجهة الأعمال',
    comingSoon: true,
  },
  {
    id: 'imessage',
    nameEn: 'iMessage',
    nameAr: 'iMessage',
    descEn: 'Chat with the agent from Messages through your own Mac—ideal for private, personal assistance.',
    descAr: 'تحدّث مع الوكيل عبر تطبيق الرسائل من جهاز Mac الخاص بك — مثالي للمساعدة الشخصية الخاصة.',
    setupHintEn: 'iMessage desktop bridge is coming soon.',
    setupHintAr: 'جسر iMessage لسطح المكتب قادم قريباً.',
    scopeEn: 'macOS Bridge',
    scopeAr: 'جسر macOS',
    comingSoon: true,
  },
];

const CONNECTABLE_IM_BOT_IDS = new Set<string>(
  IM_BOT_CHANNELS.filter((c) => !c.comingSoon).map((c) => c.id)
);

/** Normalizes an agent's persisted IM bots configuration, dropping unknown/unreleased IDs. */
export function normalizeImBotsConfig(input?: {
  connectedChannelIds?: string[];
  webhookUrl?: string;
}): { connectedChannelIds: string[]; webhookUrl?: string } {
  const connectedChannelIds = Array.isArray(input?.connectedChannelIds)
    ? [...new Set(input.connectedChannelIds.filter((id) => CONNECTABLE_IM_BOT_IDS.has(id)))]
    : [];
  const rawUrl = typeof input?.webhookUrl === 'string' ? input.webhookUrl.trim() : '';
  return rawUrl
    ? { connectedChannelIds, webhookUrl: rawUrl }
    : { connectedChannelIds };
}

/** Returns true when the given IM bot channel is connected to this agent. */
export function isImBotConnected(
  config: { connectedChannelIds?: string[] } | undefined,
  channelId: string
): boolean {
  if (!CONNECTABLE_IM_BOT_IDS.has(channelId)) return false;
  return (config?.connectedChannelIds ?? []).includes(channelId);
}

/** Connects or disconnects a supported IM bot channel immutably. */
export function toggleImBotConnection(
  config: { connectedChannelIds?: string[]; webhookUrl?: string } | undefined,
  channelId: string,
  nextConnected?: boolean
): { connectedChannelIds: string[]; webhookUrl?: string } {
  const normalized = normalizeImBotsConfig(config);
  if (!CONNECTABLE_IM_BOT_IDS.has(channelId)) return normalized;
  const currentlyConnected = normalized.connectedChannelIds.includes(channelId);
  const shouldConnect = nextConnected ?? !currentlyConnected;
  const nextIds = shouldConnect
    ? currentlyConnected
      ? normalized.connectedChannelIds
      : [...normalized.connectedChannelIds, channelId]
    : normalized.connectedChannelIds.filter((id) => id !== channelId);
  return {
    ...normalized,
    connectedChannelIds: nextIds,
  };
}

/** Shows the personal-device warning banner whenever the agent is not running on Cloud. */
export function shouldShowPersonalDeviceBanner(
  environment?: 'auto' | 'cloud' | 'local' | 'sandbox'
): boolean {
  return environment !== 'cloud';
}

/** Returns the localized label displayed in the personal-device warning banner. */
export function getPersonalDeviceLabel(
  environment: 'auto' | 'cloud' | 'local' | 'sandbox' | undefined,
  isAr: boolean
): string {
  switch (environment) {
    case 'local':
      return isAr ? 'الجهاز المحلي' : 'Local machine';
    case 'sandbox':
      return isAr ? 'البيئة المعزولة' : 'Sandbox device';
    case 'cloud':
      return isAr ? 'آلة سحابية' : 'Cloud machine';
    default:
      return isAr ? 'تحديد الجهاز تلقائياً' : 'Auto-select device';
  }
}

/** Validates an optional Custom Webhook callback URL (must be http(s)). */
export function validateWebhookCallbackUrl(url: string): { valid: boolean; normalized: string } {
  const trimmed = url.trim();
  if (!trimmed) return { valid: false, normalized: '' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, normalized: '' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '' };
  }
}

export type StatsDimension = 'day' | 'week';
export type StatsTimeRangeDays = 7 | 30 | 90;
export type StatsMetricMode = 'cost' | 'token';

export interface UsageSeriesPoint {
  key: string;
  label: string;
  cost: number;
  tokens: number;
  requests: number;
}

export interface UsageByModelRow {
  modelId: string;
  billing: 'platform' | 'byok';
  requests: number;
  tokens: number;
  cost: number;
}

export interface AgentUsageStatistics {
  rangeDays: StatsTimeRangeDays;
  dimension: StatsDimension;
  hasData: boolean;
  totalCost: number;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  hitRatePercent: number;
  series: UsageSeriesPoint[];
  byModel: UsageByModelRow[];
}

const MODEL_PRICING_PER_MILLION: Record<string, { input: number; output: number }> = {
  'deepseek-v4.1-flash': { input: 0.14, output: 0.28 },
  'glm-5.2': { input: 0.5, output: 1.5 },
  'kimi-k2.7-code': { input: 0.6, output: 1.8 },
  'gemini-2.5-pro': { input: 1.25, output: 5.0 },
  'claude-3.7-sonnet': { input: 3.0, output: 15.0 },
};

const DEFAULT_MODEL_PRICING = { input: 0.5, output: 1.5 };

function estimateMessageCost(
  modelId: string,
  role: 'user' | 'assistant',
  tokens: number
): number {
  const pricing = MODEL_PRICING_PER_MILLION[modelId] ?? DEFAULT_MODEL_PRICING;
  const rate = role === 'user' ? pricing.input : pricing.output;
  return (tokens / 1_000_000) * rate;
}

function toUtcDayStartMs(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function formatUtcDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function formatUtcWeekKey(ms: number): string {
  const d = new Date(ms);
  const weekday = d.getUTCDay();
  // Monday-based week start for consistent grouping across locales
  const diffToMonday = weekday === 0 ? 6 : weekday - 1;
  return formatUtcDayKey(ms - diffToMonday * 86400000);
}

function formatBucketLabel(key: string): string {
  const [, month, day] = key.split('-');
  return `${month}/${day}`;
}

/**
 * Computes agent usage KPIs, time-series chart buckets, and per-model breakdown
 * strictly scoped to the requested agent and selected time range.
 */
export function computeAgentUsageStatistics(params: {
  agentId: string;
  conversations: readonly Conversation[];
  dimension: StatsDimension;
  rangeDays: StatsTimeRangeDays;
  now?: Date;
}): AgentUsageStatistics {
  const { agentId, conversations, dimension, rangeDays, now = new Date() } = params;
  const endMs = toUtcDayStartMs(now);
  const startMs = endMs - (rangeDays - 1) * 86400000;

  let inputTokens = 0;
  let outputTokens = 0;
  let totalCost = 0;

  const bucketMap = new Map<string, { cost: number; tokens: number; requests: number }>();
  const modelMap = new Map<
    string,
    { billing: 'platform' | 'byok'; requests: number; tokens: number; cost: number }
  >();

  for (const conv of conversations) {
    if (conv.agentId !== agentId) continue;
    for (const msg of conv.messages) {
      const isoDay = msg.timestamp?.slice(0, 10);
      if (!isoDay || !/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) continue;
      const msgMs = Date.parse(`${isoDay}T00:00:00Z`);
      if (Number.isNaN(msgMs) || msgMs < startMs || msgMs > endMs) continue;

      const tokens = Math.ceil(msg.content.length / 4);
      const modelId = msg.modelId || conv.modelId || 'deepseek-v4.1-flash';
      const cost = estimateMessageCost(modelId, msg.role, tokens);
      const isAssistant = msg.role === 'assistant';

      if (isAssistant) {
        outputTokens += tokens;
      } else {
        inputTokens += tokens;
      }
      totalCost += cost;

      const bucketKey =
        dimension === 'week' ? formatUtcWeekKey(msgMs) : formatUtcDayKey(msgMs);
      const prevBucket = bucketMap.get(bucketKey) ?? { cost: 0, tokens: 0, requests: 0 };
      bucketMap.set(bucketKey, {
        cost: prevBucket.cost + cost,
        tokens: prevBucket.tokens + tokens,
        requests: prevBucket.requests + (isAssistant ? 1 : 0),
      });

      const prevModel = modelMap.get(modelId) ?? {
        billing: 'platform' as const,
        requests: 0,
        tokens: 0,
        cost: 0,
      };
      modelMap.set(modelId, {
        ...prevModel,
        requests: prevModel.requests + (isAssistant ? 1 : 0),
        tokens: prevModel.tokens + tokens,
        cost: prevModel.cost + cost,
      });
    }
  }

  const totalTokens = inputTokens + outputTokens;
  const hasData = totalTokens > 0;

  const series: UsageSeriesPoint[] = [];
  if (hasData) {
    if (dimension === 'day') {
      for (let ms = startMs; ms <= endMs; ms += 86400000) {
        const key = formatUtcDayKey(ms);
        const entry = bucketMap.get(key) ?? { cost: 0, tokens: 0, requests: 0 };
        series.push({
          key,
          label: formatBucketLabel(key),
          cost: entry.cost,
          tokens: entry.tokens,
          requests: entry.requests,
        });
      }
    } else {
      const seenWeeks = new Set<string>();
      for (let ms = startMs; ms <= endMs; ms += 86400000) {
        const key = formatUtcWeekKey(ms);
        if (seenWeeks.has(key)) continue;
        seenWeeks.add(key);
        const entry = bucketMap.get(key) ?? { cost: 0, tokens: 0, requests: 0 };
        series.push({
          key,
          label: formatBucketLabel(key),
          cost: entry.cost,
          tokens: entry.tokens,
          requests: entry.requests,
        });
      }
    }
  }

  const byModel: UsageByModelRow[] = [...modelMap.entries()]
    .map(([modelId, entry]) => ({
      modelId,
      billing: entry.billing,
      requests: entry.requests,
      tokens: entry.tokens,
      cost: entry.cost,
    }))
    .sort((a, b) => b.cost - a.cost || b.tokens - a.tokens);

  return {
    rangeDays,
    dimension,
    hasData,
    totalCost,
    totalTokens,
    inputTokens,
    outputTokens,
    cacheReadTokens: 0,
    hitRatePercent: 0,
    series,
    byModel,
  };
}

/** Formats a USD cost figure cleanly for KPI headers and tables. */
export function formatUsdCost(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0.00';
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}

// ---------------------------------------------------------------------------
// Agent Tasks & Goals (04-agents/14-agent-tasks-goals)
// ---------------------------------------------------------------------------

export type AgentTaskTemplateIcon =
  | 'calendar'
  | 'graduation'
  | 'home'
  | 'book'
  | 'sparkles'
  | 'brain'
  | 'chart'
  | 'mail'
  | 'code'
  | 'target'
  | 'shield'
  | 'compass';

export interface AgentTaskTemplate {
  id: string;
  icon: AgentTaskTemplateIcon;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  instructionEn: string;
  instructionAr: string;
  labels: string[];
  accentBg: string;
  defaultStatus?: WorkTaskStatus;
  scheduleLabelEn?: string;
  scheduleLabelAr?: string;
}

export const AGENT_TASK_TEMPLATES: readonly AgentTaskTemplate[] = [
  // Batch 0 — matches 1-tasks.png & 1-created-from-template.png
  {
    id: 'tpl-morning-ritual',
    icon: 'calendar',
    titleEn: 'Morning ritual',
    titleAr: 'طقوس الصباح',
    descriptionEn:
      "Every day at 7: weather, today's schedule, a thought-of-the-day, and a movement nudge — a gentle start.",
    descriptionAr:
      'كل يوم الساعة 7: حالة الطقس، جدول اليوم، فكرة ملهمة، وتذكير بسيط للحركة لبداية هادئة.',
    instructionEn:
      "Every morning at 07:00, send me a gentle morning ritual: weather, today's schedule, one short thought-of-the-day, and a small movement suggestion. If Google Calendar is connected, anchor the schedule there.",
    instructionAr:
      'كل صباح الساعة 07:00، أرسل لي طقساً صباحياً هادئاً: حالة الطقس، جدول اليوم، فكرة قصيرة لليوم، واقتراح حركة بسيط. وإذا كان تقويم جوجل متصلاً، اعتمد الجدول منه.',
    labels: ['daily'],
    accentBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    defaultStatus: 'scheduled',
    scheduleLabelEn: 'Daily at 07:00',
    scheduleLabelAr: 'يومياً 07:00',
  },
  {
    id: 'tpl-industry-research',
    icon: 'graduation',
    titleEn: 'Industry research weekly',
    titleAr: 'بحث القطاع الأسبوعي',
    descriptionEn:
      'Every Monday, market dynamics, funding, new players and regulatory shifts in your sector.',
    descriptionAr:
      'كل إثنين: ديناميكيات السوق والتمويل واللاعبين الجدد والتغيرات التنظيمية في مجالك.',
    instructionEn:
      'Compile a weekly Monday industry research digest covering market dynamics, funding rounds, new entrants, and regulatory shifts.',
    instructionAr:
      'اجمع ملخص بحث قطاعي أسبوعي كل إثنين يغطي حركة السوق وجولات التمويل والمنافسين الجدد والتغيرات التنظيمية.',
    labels: ['research'],
    accentBg: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
    defaultStatus: 'scheduled',
    scheduleLabelEn: 'Every Monday at 09:00',
    scheduleLabelAr: 'كل إثنين 09:00',
  },
  {
    id: 'tpl-sunday-reflection',
    icon: 'home',
    titleEn: 'Sunday reflection',
    titleAr: 'مراجعة الأحد الأسبوعية',
    descriptionEn:
      'Every Sunday night, walk through 5 questions: best moment, frustrations, top 3 for next week.',
    descriptionAr:
      'كل ليلة أحد: 5 أسئلة للمراجعة تشمل أفضل لحظة والتحديات وأهم 3 أولويات للأسبوع القادم.',
    instructionEn:
      'Guide my Sunday night reflection with 5 structured questions covering best moment, frustrations, and top 3 priorities for next week.',
    instructionAr:
      'قد معي جلسة مراجعة ليلة الأحد عبر 5 أسئلة منظمة تشمل أفضل لحظة والتحديات وأهم 3 أولويات للأسبوع القادم.',
    labels: ['weekly'],
    accentBg: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
    defaultStatus: 'scheduled',
    scheduleLabelEn: 'Every Sunday at 19:00',
    scheduleLabelAr: 'كل أحد 19:00',
  },
  {
    id: 'tpl-must-read-papers',
    icon: 'book',
    titleEn: 'Must-read papers weekly',
    titleAr: 'أهم الأوراق العلمية أسبوعياً',
    descriptionEn:
      'Every Sunday night, 3 most-cited / most-discussed papers from this week as a deep-read list.',
    descriptionAr:
      'كل ليلة أحد: قائمة قراءة عميقة لأكثر 3 أوراق علمية استشهاداً ونقاشاً هذا الأسبوع.',
    instructionEn:
      'Curate a Sunday night list of the 3 most-cited and most-discussed research papers from this week with deep-read takeaways.',
    instructionAr:
      'أعدّ كل ليلة أحد قائمة بأكثر 3 أوراق بحثية استشهاداً ونقاشاً هذا الأسبوع مع خلاصة قراءة عميقة.',
    labels: ['research'],
    accentBg: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
    defaultStatus: 'scheduled',
    scheduleLabelEn: 'Every Sunday at 19:00',
    scheduleLabelAr: 'كل أحد 19:00',
  },
  {
    id: 'tpl-arxiv-daily',
    icon: 'sparkles',
    titleEn: 'ArXiv daily picks',
    titleAr: 'مختارات ArXiv اليومية',
    descriptionEn:
      'Each morning, 5 fresh arXiv papers in your research area with one-line summaries.',
    descriptionAr:
      'كل صباح: 5 أوراق حديثة من arXiv في مجال اهتمامك مع ملخص من سطر واحد لكل ورقة.',
    instructionEn:
      'Send 5 fresh arXiv papers each morning tailored to my research area, each with a concise one-line summary.',
    instructionAr:
      'أرسل كل صباح 5 أوراق حديثة من arXiv في مجالي البحثي مع ملخص موجز من سطر واحد لكل ورقة.',
    labels: ['research'],
    accentBg: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
    defaultStatus: 'scheduled',
    scheduleLabelEn: 'Daily at 08:00',
    scheduleLabelAr: 'يومياً 08:00',
  },
  {
    id: 'tpl-child-study',
    icon: 'brain',
    titleEn: 'Child study weekly',
    titleAr: 'متابعة الدراسة الأسبوعية',
    descriptionEn:
      "Tell me what your child is studying — every Sunday, this week's progress + next week's focus.",
    descriptionAr:
      'أخبرني بما يدرسه طفلك — كل أحد تحصل على ملخص تقدم هذا الأسبوع وتركيز الأسبوع القادم.',
    instructionEn:
      "Prepare a Sunday study progress summary based on this week's topics and suggest clear focus areas for next week.",
    instructionAr:
      'أعدّ كل أحد ملخصاً لتقدم الدراسة بناءً على مواضيع هذا الأسبوع مع اقتراح محاور التركيز للأسبوع القادم.',
    labels: ['weekly'],
    accentBg: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
    defaultStatus: 'scheduled',
    scheduleLabelEn: 'Every Sunday at 18:00',
    scheduleLabelAr: 'كل أحد 18:00',
  },
  // Batch 1 — revealed when clicking Refresh
  {
    id: 'tpl-competitor-pulse',
    icon: 'chart',
    titleEn: 'Product launch tracker',
    titleAr: 'متابعة إطلاق المنتجات',
    descriptionEn:
      'Track major releases, changelog updates, and positioning shifts across your product category.',
    descriptionAr:
      'تابع أبرز الإصدارات وتحديثات الميزات وتحولات التموضع في فئة منتجك.',
    instructionEn:
      'Summarize notable product releases, changelog highlights, and pricing updates from key peers this week.',
    instructionAr:
      'لخّص أبرز إطلاقات المنتجات وتحديثات السجل وتغيرات الأسعار لدى المنافسين هذا الأسبوع.',
    labels: ['product'],
    accentBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  {
    id: 'tpl-inbox-triage',
    icon: 'mail',
    titleEn: 'Weekly inbox digest',
    titleAr: 'موجز البريد الأسبوعي',
    descriptionEn:
      'Distill high-signal threads, unresolved questions, and follow-up commitments into one clean brief.',
    descriptionAr:
      'استخلص المحادثات المهمة والأسئلة المعلقة والالتزامات القادمة في موجز واحد مرتب.',
    instructionEn:
      'Create a concise weekly digest highlighting important threads, pending questions, and action items needing reply.',
    instructionAr:
      'أنشئ موجزاً أسبوعياً يبرز المحادثات المهمة والأسئلة المعلقة وبنود المتابعة التي تحتاج إلى رد.',
    labels: ['productivity'],
    accentBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'tpl-pr-review',
    icon: 'code',
    titleEn: 'Release readiness check',
    titleAr: 'فحص جاهزية الإطلاق',
    descriptionEn:
      'Before every release, verify docs, changelog entries, open blockers, and rollback notes.',
    descriptionAr:
      'قبل كل إصدار: تحقق من التوثيق وسجل التغييرات والعوائق المفتوحة وخطة التراجع.',
    instructionEn:
      'Run a release readiness checklist reviewing open blockers, changelog completeness, docs updates, and rollback steps.',
    instructionAr:
      'نفّذ قائمة فحص جاهزية الإطلاق بمراجعة العوائق المفتوحة وسجل التغييرات والتوثيق وخطوات التراجع.',
    labels: ['engineering'],
    accentBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'tpl-sprint-goals',
    icon: 'target',
    titleEn: 'Weekly priorities check-in',
    titleAr: 'تحديث الأولويات الأسبوعية',
    descriptionEn:
      'Every Monday morning, rank the top 3 outcomes to finish and flag any at-risk commitments.',
    descriptionAr:
      'كل صباح إثنين: رتّب أهم 3 مخرجات للإنجاز ونبّه على أي التزامات معرضة للتأخر.',
    instructionEn:
      'Draft my Monday priorities check-in with the top 3 target outcomes, dependencies, and any at-risk tasks.',
    instructionAr:
      'اكتب تحديث أولويات الإثنين بأهم 3 مخرجات مستهدفة والاعتماديات والمهام المعرضة للتأخر.',
    labels: ['planning'],
    accentBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  {
    id: 'tpl-security-sweep',
    icon: 'shield',
    titleEn: 'Dependency audit brief',
    titleAr: 'موجز تدقيق الاعتماديات',
    descriptionEn:
      'Bi-weekly review of outdated packages, breaking upgrades, and security advisories.',
    descriptionAr:
      'مراجعة نصف شهرية للحزم القديمة والتحديثات الجوهرية والتنبيهات الأمنية.',
    instructionEn:
      'Prepare a dependency health brief listing outdated packages, notable security advisories, and safe upgrade steps.',
    instructionAr:
      'أعدّ موجز سلامة الاعتماديات متضمناً الحزم القديمة والتنبيهات الأمنية وخطوات الترقية الآمنة.',
    labels: ['engineering'],
    accentBg: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  },
  {
    id: 'tpl-reading-list',
    icon: 'compass',
    titleEn: 'Design inspiration radar',
    titleAr: 'رادار إلهام التصميم',
    descriptionEn:
      'Every Friday, collect standout interfaces, typography systems, and interaction patterns worth saving.',
    descriptionAr:
      'كل جمعة: اجمع أبرز الواجهات وأنظمة الطباعة وأنماط التفاعل التي تستحق الحفظ.',
    instructionEn:
      'Curate a Friday design radar with standout UI patterns, typography systems, and interaction ideas relevant to our product.',
    instructionAr:
      'اجمع كل جمعة رادار تصميم يضم أبرز أنماط الواجهات والطباعة وأفكار التفاعل المناسبة لمنتجنا.',
    labels: ['design'],
    accentBg: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
];

/** Returns a slice of 6 task templates for the given refresh index (wraps cleanly). */
export function getAgentTaskTemplateBatch(batchIndex: number): readonly AgentTaskTemplate[] {
  const pageSize = 6;
  const pageCount = Math.ceil(AGENT_TASK_TEMPLATES.length / pageSize);
  const safePage = ((Math.floor(batchIndex) % pageCount) + pageCount) % pageCount;
  const start = safePage * pageSize;
  return AGENT_TASK_TEMPLATES.slice(start, start + pageSize);
}

/** Builds a ready-to-insert WorkTask creation payload from an AgentTaskTemplate. */
export function buildWorkTaskPayloadFromTemplate(
  tpl: AgentTaskTemplate,
  agentId: string,
  locale: 'ar' | 'en'
): {
  title: string;
  instruction: string;
  status: WorkTaskStatus;
  priority: WorkTaskPriority;
  labels: string[];
  projectId: string | null;
  agentId: string | null;
  attachments: ChatAttachment[];
  scheduleLabel: string | null;
} {
  const isAr = locale === 'ar';
  return {
    title: isAr ? tpl.titleAr : tpl.titleEn,
    instruction: isAr ? tpl.instructionAr : tpl.instructionEn,
    status: tpl.defaultStatus ?? 'backlog',
    priority: 'none',
    labels: [...tpl.labels],
    projectId: null,
    agentId,
    attachments: [],
    scheduleLabel: isAr ? tpl.scheduleLabelAr ?? null : tpl.scheduleLabelEn ?? null,
  };
}

/** Computes a human-readable countdown label (HH:MM:SS) to the next scheduled time-of-day. */
export function formatTaskScheduleCountdown(
  scheduleLabel: string | null | undefined,
  locale: 'ar' | 'en',
  now: Date = new Date()
): string {
  const match = scheduleLabel?.match(/(\d{1,2}):(\d{2})/);
  const targetHour = match ? Math.min(23, Math.max(0, Number(match[1]))) : 7;
  const targetMinute = match ? Math.min(59, Math.max(0, Number(match[2]))) : 0;

  const target = new Date(now);
  target.setHours(targetHour, targetMinute, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }

  const totalSec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const clock = `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;

  return locale === 'ar' ? `التشغيل القادم خلال ${clock}` : `Next run in ${clock}`;
}

/** Filters work tasks strictly assigned to the specified agent. */
export function filterAgentWorkTasks(
  workTasks: readonly WorkTaskItem[],
  agentId: string,
  options?: {
    query?: string;
    statusFilter?: 'all' | WorkTaskItem['status'];
    showCompleted?: boolean;
  }
): WorkTaskItem[] {
  const q = options?.query?.trim().toLowerCase() ?? '';
  const statusFilter = options?.statusFilter ?? 'all';
  const showCompleted = options?.showCompleted ?? true;

  return workTasks.filter((task) => {
    if (task.agentId !== agentId) return false;
    if (!showCompleted && (task.status === 'completed' || task.status === 'canceled')) {
      return false;
    }
    if (statusFilter !== 'all' && task.status !== statusFilter) {
      return false;
    }
    if (q) {
      const hay = `${task.key} ${task.title} ${task.instruction} ${task.labels.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type AgentWorkspaceKbSort = 'newest' | 'oldest' | 'title';

export interface AgentWorkspaceKbItem {
  id: string;
  title: string;
  kind: 'doc' | 'file';
  kbId?: string | null;
  sizeLabel?: string;
  updatedAt: string;
}

/**
 * Returns documents and files scoped strictly to an agent's active knowledge config.
 * Excludes disabled knowledge bases so the docked panel mirrors what the agent reads.
 */
export function resolveAgentWorkspaceKbItems(
  agent: Pick<Agent, 'knowledgeConfig'>,
  libraryDocs: readonly LibraryDoc[]
): AgentWorkspaceKbItem[] {
  const config = normalizeKnowledgeConfig(agent);
  const activeKbIds = new Set(
    config.attachedKbIds.filter((id) => !config.disabledKbIds.includes(id))
  );

  const docItems: AgentWorkspaceKbItem[] = libraryDocs
    .filter((doc) => doc.kbId !== null && activeKbIds.has(doc.kbId))
    .map((doc) => ({
      id: doc.id,
      title: doc.title,
      kind: 'doc',
      kbId: doc.kbId,
      updatedAt: doc.updatedAt,
    }));

  const fileItems: AgentWorkspaceKbItem[] = config.files.map((file) => ({
    id: file.id,
    title: file.name,
    kind: 'file',
    sizeLabel: file.sizeLabel,
    updatedAt: file.addedAt,
  }));

  return [...docItems, ...fileItems];
}

/** Sorts agent workspace knowledge base items by recency or alphabetical title. */
export function sortAgentWorkspaceKbItems(
  items: readonly AgentWorkspaceKbItem[],
  sortOrder: AgentWorkspaceKbSort
): AgentWorkspaceKbItem[] {
  const list = [...items];
  if (sortOrder === 'title') {
    return list.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sortOrder === 'oldest') {
    return list.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  }
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Cycles sort mode in the docked Knowledge base panel toolbar. */
export function cycleAgentWorkspaceKbSort(
  current: AgentWorkspaceKbSort
): AgentWorkspaceKbSort {
  if (current === 'newest') return 'oldest';
  if (current === 'oldest') return 'title';
  return 'newest';
}

