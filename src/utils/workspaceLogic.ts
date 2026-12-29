import type {
  Agent,
  Conversation,
  LibraryCategory,
  LibraryItem,
  ModelOption,
  SkillItem,
  TaskItem,
  TaskStatus,
} from '../types/workspace';

export function getArabicGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) {
    return 'صباح الخير';
  }
  return 'مساء الخير';
}

export function buildConversationTitle(prompt: string): string {
  const cleaned = prompt.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'محادثة جديدة';
  return cleaned.length > 42 ? `${cleaned.slice(0, 42).trim()}…` : cleaned;
}

export function computeTaskStats(tasks: TaskItem[]) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
  const pending = tasks.filter((t) => t.status === 'pending').length;
  const goals = tasks.filter((t) => t.kind === 'goal').length;
  const completionRate = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, inProgress, pending, goals, completionRate };
}

export function filterTasks(
  tasks: TaskItem[],
  filter: 'all' | 'active' | 'done' | 'goals',
  query: string
): TaskItem[] {
  const q = query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (filter === 'active' && task.status === 'done') return false;
    if (filter === 'done' && task.status !== 'done') return false;
    if (filter === 'goals' && task.kind !== 'goal') return false;
    if (!q) return true;
    return (
      task.title.toLowerCase().includes(q) ||
      task.description.toLowerCase().includes(q) ||
      task.folderName.toLowerCase().includes(q)
    );
  });
}

export function nextTaskStatus(status: TaskStatus): TaskStatus {
  if (status === 'done') return 'pending';
  return 'done';
}

export function filterLibraryItems(
  items: LibraryItem[],
  category: LibraryCategory,
  query: string
): LibraryItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'الكل' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.excerpt.toLowerCase().includes(q) ||
      item.folderName.toLowerCase().includes(q)
    );
  });
}

export function filterSkills(skills: SkillItem[], query: string, onlyEnabled: boolean): SkillItem[] {
  const q = query.trim().toLowerCase();
  return skills.filter((skill) => {
    if (onlyEnabled && !skill.enabled) return false;
    if (!q) return true;
    return (
      skill.name.toLowerCase().includes(q) ||
      skill.description.toLowerCase().includes(q) ||
      skill.category.toLowerCase().includes(q)
    );
  });
}

export interface SearchResults {
  conversations: Conversation[];
  tasks: TaskItem[];
  library: LibraryItem[];
  agents: Agent[];
}

export function searchWorkspace(
  query: string,
  data: {
    conversations: Conversation[];
    tasks: TaskItem[];
    library: LibraryItem[];
    agents: Agent[];
  }
): SearchResults {
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      conversations: data.conversations.slice(0, 4),
      tasks: data.tasks.slice(0, 3),
      library: data.library.slice(0, 3),
      agents: data.agents,
    };
  }

  return {
    conversations: data.conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    ),
    tasks: data.tasks.filter(
      (t) => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
    ),
    library: data.library.filter(
      (l) => l.title.toLowerCase().includes(q) || l.excerpt.toLowerCase().includes(q)
    ),
    agents: data.agents.filter(
      (a) => a.name.toLowerCase().includes(q) || a.role.toLowerCase().includes(q)
    ),
  };
}

export function generateContextualReply(params: {
  prompt: string;
  agent: Agent;
  model: ModelOption;
  folderName: string | null;
  targetLabel: string;
  activeSkills: string[];
}): string {
  const { prompt, agent, model, folderName, targetLabel, activeSkills } = params;
  const trimmed = prompt.trim();
  const scopeNote = folderName ? `ضمن مجلد «${folderName}»` : 'في مساحة العمل الحالية';
  const skillNote =
    activeSkills.length > 0 ? `\n- المهارات المفعّلة: ${activeSkills.join('، ')}` : '';

  if (/كود|برمجة|react|typescript|مكوّن|دالة|واجهة/i.test(trimmed)) {
    return [
      `تم استلام طلبك عبر **${agent.name}** باستخدام **${model.label}** ${scopeNote}.`,
      '',
      'إليك خطة تنفيذ مباشرة ومرتّبة:',
      '1. فصل المنطق الحسابي وإدارة الحالة في وحدة مستقلة قابلة للاختبار.',
      '2. بناء مكوّن واجهة متجاوب يدعم اتجاه `RTL` وإمكانية الوصول بلوحة المفاتيح.',
      '3. اعتماد انتقالات خفيفة لا تؤثر على سلاسة التفاعل.',
      '',
      '```tsx',
      'export function ActionButton({ label, onClick }: { label: string; onClick: () => void }) {',
      '  return (',
      '    <button',
      '      type="button"',
      '      onClick={onClick}',
      '      className="rounded-xl bg-[#FF6700] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#e85d00]"',
      '    >',
      '      {label}',
      '    </button>',
      '  );',
      '}',
      '```',
      '',
      `البيئة المحددة: **${targetLabel}**${skillNote}`,
    ].join('\n');
  }

  if (/خطة|مهمة|هدف|مشروع|جدول|إطلاق/i.test(trimmed)) {
    return [
      `بالتأكيد! إليك تصوراً عملياً من **${agent.name}** (${model.label}) ${scopeNote}:`,
      '',
      '1. **تحديد النطاق**: تثبيت المخرج الرئيسي المطلوب إنجازه اليوم وتقليص التفاصيل الثانوية.',
      '2. **التنفيذ المرحلي**: تقسيم العمل إلى ثلاث دفعات قصيرة مع نقطة مراجعة بعد كل دفعة.',
      '3. **التحقق والاعتماد**: اختبار النتيجة مع الحالة الفارغة، الشاشة الصغيرة، وسهولة القراءة.',
      '',
      `يمكنك أيضاً نقل هذه النقاط مباشرة إلى قسم **المهام والأهداف** لمتابعة نسبة الإنجاز.`,
      `البيئة المحددة: **${targetLabel}**${skillNote}`,
    ].join('\n');
  }

  return [
    `شكراً لمشاركتك! قرأت طلبك بعناية عبر **${agent.name}** مستخدماً نموذج **${model.label}** ${scopeNote}:`,
    '',
    `> ${trimmed}`,
    '',
    'الخطوات المقترحة للبدء فوراً:',
    '- توضيح الهدف النهائي والمخرجات المتوقعة بصيغة محددة.',
    '- استخدام أحد القوالب الجاهزة من **المكتبة** أو تفعيل مهارة متخصصة من **Skills**.',
    '- تحديد مجلد عمل من الشريط السفلي إن كنت تريد تنظيم النتائج ضمن مشروع معين.',
    '',
    `بيئة التشغيل الحالية: **${targetLabel}**${skillNote}`,
  ].join('\n');
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
