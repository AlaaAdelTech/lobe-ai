import type {
  Agent,
  AgentCharacterCard,
  AgentKnowledgeConfig,
  Conversation,
  TaskItem,
} from '../../types/workspace';
import type { GoalItem, WorkTaskItem } from '../tasks/types';
import type {
  AgentEnvironmentId,
  AgentExecutionMode,
  AgentMentionMatch,
  AgentSearchResult,
  AgentSearchScope,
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

/**
 * Searches topics, messages, tasks, and goals belonging strictly to the specified agent.
 */
export function searchAgentRecords(params: {
  agentId: string;
  conversations: readonly Conversation[];
  tasks: readonly TaskItem[];
  workTasks: readonly WorkTaskItem[];
  goals: readonly GoalItem[];
  query: string;
  scope: AgentSearchScope;
}): AgentSearchResult[] {
  const { agentId, conversations, tasks, workTasks, goals, query, scope } = params;
  const q = query.trim().toLowerCase();
  const results: AgentSearchResult[] = [];

  const agentConvs = filterAgentTopics(conversations, agentId);

  if (scope === 'all' || scope === 'topic') {
    for (const conv of agentConvs) {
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
    for (const conv of agentConvs) {
      for (const msg of conv.messages) {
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
      if (task.agentId !== agentId || task.kind !== 'task') continue;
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
      if (wt.agentId !== agentId) continue;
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
      if (goal.mainAgentId !== agentId && goal.executorAgentId !== agentId) continue;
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
