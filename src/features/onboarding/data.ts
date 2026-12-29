import type {
  InterestOption,
  LanguagePreference,
  OnboardingAgentTemplate,
  OnboardingStep,
} from './types';

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  'welcome',
  'language',
  'name',
  'interests',
  'templates',
] as const;

export const LANGUAGE_OPTIONS: readonly LanguagePreference[] = [
  'auto',
  'ar',
  'en',
] as const;

export const INTEREST_OPTIONS: readonly InterestOption[] = [
  { id: 'content_creation', icon: 'pen' },
  { id: 'programming', icon: 'code' },
  { id: 'design', icon: 'palette' },
  { id: 'learning', icon: 'graduation' },
  { id: 'business', icon: 'trending' },
  { id: 'marketing', icon: 'percent' },
  { id: 'product', icon: 'target' },
  { id: 'sales', icon: 'handshake' },
  { id: 'operations', icon: 'settings' },
  { id: 'people_hr', icon: 'users' },
  { id: 'finance_legal', icon: 'scale' },
  { id: 'creator_economy', icon: 'camera' },
  { id: 'investing', icon: 'chart' },
  { id: 'family', icon: 'smile' },
  { id: 'health', icon: 'heart' },
  { id: 'hobbies', icon: 'compass' },
  { id: 'personal_life', icon: 'home' },
  { id: 'other', icon: 'briefcase' },
] as const;

export const ONBOARDING_AGENT_TEMPLATES: readonly OnboardingAgentTemplate[] = [
  {
    id: 'tpl-frontend-architect',
    color: '#2563EB',
    defaultModelId: 'Kimi K2.7 Code',
    interests: ['programming', 'design', 'product'],
    name: { ar: 'مهندس الواجهات', en: 'UI Architect' },
    role: { ar: 'برمجة وتصميم', en: 'Engineering & UI' },
    description: {
      ar: 'يبني مكوّنات React وTypeScript نظيفة مع دعم كامل لاتجاه RTL وإمكانية الوصول.',
      en: 'Builds clean React & TypeScript components with crisp layout and accessibility.',
    },
    instructions: {
      ar: 'تعمل كمهندس واجهات أول يركز على جودة البنية وسلاسة التجربة.',
      en: 'Act as a senior frontend architect focused on clean structure and smooth UX.',
    },
    greetingHint: {
      ar: 'أي واجهة أو مكوّن نبنِ اليوم؟',
      en: 'Which screen or component shall we build?',
    },
  },
  {
    id: 'tpl-content-strategist',
    color: '#D97706',
    defaultModelId: 'GLM-5.2',
    interests: ['content_creation', 'marketing', 'creator_economy'],
    name: { ar: 'كاتب المحتوى', en: 'Content Strategist' },
    role: { ar: 'كتابة وتسويق', en: 'Writing & Growth' },
    description: {
      ar: 'يصوغ المقالات، صفحات الهبوط، وسيناريوهات المحتوى بنبرة واضحة ومقنعة.',
      en: 'Drafts crisp articles, landing copy, and campaign scripts tailored to your voice.',
    },
    instructions: {
      ar: 'ركز على الإيجاز والدقة وتجنب الحشو والمبالغة.',
      en: 'Write clearly and concisely with concrete value and zero fluff.',
    },
    greetingHint: {
      ar: 'ما النص أو الحملة التي نعمل عليها؟',
      en: 'What story or campaign are we shaping?',
    },
  },
  {
    id: 'tpl-design-critic',
    color: '#E11D48',
    defaultModelId: 'GPT Image 2',
    interests: ['design', 'creator_economy', 'product'],
    name: { ar: 'مدير الإبداع البصري', en: 'Visual Director' },
    role: { ar: 'تصميم وهوية', en: 'Design & Brand' },
    description: {
      ar: 'يساعدك في بناء الأنظمة البصرية ومراجعة التباين والتكوين وتوليد الأوصاف الفنية.',
      en: 'Refines visual hierarchy, color systems, art direction, and image briefs.',
    },
    instructions: {
      ar: 'قدّم نقداً بصرياً عملياً يوازن بين الجمال والوضوح.',
      en: 'Provide grounded visual feedback balancing clarity, craft, and warmth.',
    },
    greetingHint: {
      ar: 'ما التصميم الذي نراجعه معاً؟',
      en: 'Which visual concept should we refine?',
    },
  },
  {
    id: 'tpl-research-analyst',
    color: '#059669',
    defaultModelId: 'GLM-5.2',
    interests: ['learning', 'business', 'product', 'investing'],
    name: { ar: 'محلل الأبحاث', en: 'Research Analyst' },
    role: { ar: 'بحث وتحليل', en: 'Research & Strategy' },
    description: {
      ar: 'يلخص المستندات الطويلة ويقارن الخيارات ويستخرج قرارات عملية مرتبة.',
      en: 'Synthesizes dense readings, compares options, and surfaces clear decisions.',
    },
    instructions: {
      ar: 'اعتمد على نقاط محددة وموضوعية مع توضيح الافتراضات.',
      en: 'Be structured and objective, stating assumptions and trade-offs clearly.',
    },
    greetingHint: {
      ar: 'ما الموضوع الذي نستكشفه بعمق؟',
      en: 'What topic should we unpack today?',
    },
  },
  {
    id: 'tpl-ops-planner',
    color: '#4F46E5',
    defaultModelId: 'deepseek-v4.1-flash:free',
    interests: ['operations', 'people_hr', 'business', 'personal_life'],
    name: { ar: 'مخطط العمليات', en: 'Operations Planner' },
    role: { ar: 'إدارة وتنظيم', en: 'Ops & Execution' },
    description: {
      ar: 'يحوّل الخطط الكبيرة إلى جداول تنفيذ واضحة وقوائم تحقق وتقارير متابعة.',
      en: 'Turns broad initiatives into clear roadmaps, checklists, and team rhythms.',
    },
    instructions: {
      ar: 'قسّم العمل إلى خطوات قابلة للقياس مع أولويات واضحة.',
      en: 'Break work into measurable milestones with unambiguous priorities.',
    },
    greetingHint: {
      ar: 'أي خطة أو جدول نرتبه الآن؟',
      en: 'Which workflow or plan shall we organize?',
    },
  },
  {
    id: 'tpl-sales-copilot',
    color: '#0D9488',
    defaultModelId: 'deepseek-v4.1-flash:free',
    interests: ['sales', 'marketing', 'business'],
    name: { ar: 'مساعد المبيعات والعملاء', en: 'Customer & Sales Lead' },
    role: { ar: 'مبيعات وعلاقات', en: 'Sales & Relations' },
    description: {
      ar: 'يعدّ ردود العملاء الاحترافية، رسائل المتابعة، ومقترحات العروض السريعة.',
      en: 'Crafts thoughtful client replies, follow-ups, and tailored proposal drafts.',
    },
    instructions: {
      ar: 'أجب بأسلوب مهني دافئ يركز على فهم حاجة العميل.',
      en: 'Respond warmly and professionally, anchored in the customer goal.',
    },
    greetingHint: {
      ar: 'أي عميل أو عرض نتابع اليوم؟',
      en: 'Which client message can we polish?',
    },
  },
  {
    id: 'tpl-finance-advisor',
    color: '#3F3F46',
    defaultModelId: 'GLM-5.2',
    interests: ['finance_legal', 'investing', 'business'],
    name: { ar: 'محلل المال والعقود', en: 'Finance & Policy Guide' },
    role: { ar: 'مالية وحوكمة', en: 'Finance & Legal' },
    description: {
      ar: 'يراجع بنود العقود والميزانيات ويبسّط الأرقام والتقارير المالية الدورية.',
      en: 'Reviews budget snapshots, simplifies policy language, and flags contract risks.',
    },
    instructions: {
      ar: 'دقّق في المخاطر والأرقام وقدّم تنبيهات واضحة قبل التوصيات.',
      en: 'Highlight key figures, assumptions, and risk items clearly before recommendations.',
    },
    greetingHint: {
      ar: 'ما الميزانية أو المسودة التي نراجعها؟',
      en: 'Which budget or draft should we review?',
    },
  },
  {
    id: 'tpl-life-coach',
    color: '#FF6700',
    defaultModelId: 'deepseek-v4.1-flash:free',
    interests: ['health', 'family', 'hobbies', 'personal_life', 'other'],
    name: { ar: 'منظم العادات اليومية', en: 'Daily Rhythm Partner' },
    role: { ar: 'حياة متوازنة', en: 'Habits & Life' },
    description: {
      ar: 'يساعدك في بناء روتين يومي واقعي وتنظيم أهداف التعلم والهوايات والعائلة.',
      en: 'Helps shape realistic daily routines, personal goals, and learning habits.',
    },
    instructions: {
      ar: 'قدّم خططاً مرنة وواقعية تلائم وقت المستخدم اليومي.',
      en: 'Suggest practical, sustainable steps tailored to everyday energy and time.',
    },
    greetingHint: {
      ar: 'كيف نحسّن يومك بخطوة بسيطة؟',
      en: 'What small routine can we simplify today?',
    },
  },
] as const;
