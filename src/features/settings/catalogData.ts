/**
 * @file src/features/settings/catalogData.ts
 * @description Default catalogs, presets, providers, hotkeys, tools, and search index for Settings.
 */

import type {
  AccentColorId,
  CodeHighlightThemeId,
  HotkeyBindingItem,
  MermaidThemeId,
  NeutralColorId,
  ProviderEntry,
  SettingsExtendedState,
  SettingsSearchEntry,
  ToolServiceItem,
} from './types';

export const APP_VERSION = 'v2.3.12';

export const ACCENT_COLOR_PRESETS: Array<{ id: AccentColorId; hex: string; labelEn: string; labelAr: string }> = [
  { id: 'default', hex: '#1a1917', labelEn: 'Default', labelAr: 'الافتراضي' },
  { id: 'rose', hex: '#e11d48', labelEn: 'Rose', labelAr: 'وردي داكن' },
  { id: 'orange', hex: '#ff6700', labelEn: 'Zinok Orange', labelAr: 'برتقالي Zinok' },
  { id: 'amber', hex: '#f59e0b', labelEn: 'Amber', labelAr: 'كهرماني' },
  { id: 'yellow', hex: '#eab308', labelEn: 'Yellow', labelAr: 'أصفر' },
  { id: 'lime', hex: '#84cc16', labelEn: 'Lime', labelAr: 'ليموني' },
  { id: 'green', hex: '#22c55e', labelEn: 'Green', labelAr: 'أخضر' },
  { id: 'mint', hex: '#34d399', labelEn: 'Mint', labelAr: 'نعناعي' },
  { id: 'sky', hex: '#38bdf8', labelEn: 'Sky', labelAr: 'سماوي' },
  { id: 'blue', hex: '#2563eb', labelEn: 'Blue', labelAr: 'أزرق' },
  { id: 'purple', hex: '#9333ea', labelEn: 'Purple', labelAr: 'بنفسجي' },
  { id: 'pink', hex: '#ec4899', labelEn: 'Pink', labelAr: 'وردي' },
  { id: 'coral', hex: '#f05252', labelEn: 'Coral', labelAr: 'مرجاني' },
];

export const NEUTRAL_COLOR_PRESETS: Array<{ id: NeutralColorId; hex: string; labelEn: string; labelAr: string }> = [
  { id: 'default', hex: '#ffffff', labelEn: 'Default', labelAr: 'الافتراضي' },
  { id: 'slate', hex: '#64748b', labelEn: 'Slate', labelAr: 'أردوازي' },
  { id: 'zinc', hex: '#71717a', labelEn: 'Zinc', labelAr: 'رمادي نقي' },
  { id: 'stone', hex: '#78716c', labelEn: 'Stone', labelAr: 'حجري' },
  { id: 'sand', hex: '#7f786d', labelEn: 'Warm Sand', labelAr: 'رملي دافئ' },
  { id: 'mauve', hex: '#6b6875', labelEn: 'Mauve', labelAr: 'موف هادئ' },
];

export const CODE_THEME_OPTIONS: Array<{
  id: CodeHighlightThemeId;
  label: string;
  bg: string;
  keyword: string;
  string: string;
  type: string;
  comment: string;
  text: string;
  number: string;
}> = [
  {
    id: 'zinok',
    label: 'Zinok Theme',
    bg: 'var(--surface-subtle)',
    keyword: '#7c3aed',
    string: '#0d9488',
    type: '#d97706',
    comment: '#8c8880',
    text: 'var(--ink-primary)',
    number: '#dc2626',
  },
  {
    id: 'github',
    label: 'GitHub Light',
    bg: '#f6f8fa',
    keyword: '#cf222e',
    string: '#0a3069',
    type: '#953800',
    comment: '#6e7781',
    text: '#24292f',
    number: '#0550ae',
  },
  {
    id: 'nord',
    label: 'Nord',
    bg: '#2e3440',
    keyword: '#81a1c1',
    string: '#a3be8c',
    type: '#ebcb8b',
    comment: '#616e88',
    text: '#eceff4',
    number: '#b48ead',
  },
  {
    id: 'dracula',
    label: 'Dracula',
    bg: '#282a36',
    keyword: '#ff79c6',
    string: '#f1fa8c',
    type: '#8be9fd',
    comment: '#6272a4',
    text: '#f8f8f2',
    number: '#bd93f9',
  },
  {
    id: 'solarized',
    label: 'Solarized',
    bg: '#fdf6e3',
    keyword: '#859900',
    string: '#2aa198',
    type: '#b58900',
    comment: '#93a1a1',
    text: '#586e75',
    number: '#d33682',
  },
];

export const MERMAID_THEME_OPTIONS: Array<{
  id: MermaidThemeId;
  label: string;
  bg: string;
  nodeBg: string;
  nodeBorder: string;
  nodeText: string;
  lineColor: string;
}> = [
  {
    id: 'zinok',
    label: 'Zinok Theme',
    bg: 'var(--surface-subtle)',
    nodeBg: '#e0f2fe',
    nodeBorder: '#bae6fd',
    nodeText: '#0c4a6e',
    lineColor: '#38bdf8',
  },
  {
    id: 'default',
    label: 'Classic',
    bg: '#f8fafc',
    nodeBg: '#ede9fe',
    nodeBorder: '#c4b5fd',
    nodeText: '#3b0764',
    lineColor: '#7c3aed',
  },
  {
    id: 'forest',
    label: 'Forest',
    bg: '#f0fdf4',
    nodeBg: '#dcfce7',
    nodeBorder: '#86efac',
    nodeText: '#14532d',
    lineColor: '#16a34a',
  },
  {
    id: 'dark',
    label: 'Dark',
    bg: '#18181b',
    nodeBg: '#27272a',
    nodeBorder: '#3f3f46',
    nodeText: '#f4f4f5',
    lineColor: '#a1a1aa',
  },
  {
    id: 'neutral',
    label: 'Neutral',
    bg: '#f5f5f4',
    nodeBg: '#e7e5e4',
    nodeBorder: '#d6d3d1',
    nodeText: '#292524',
    lineColor: '#78716c',
  },
];

export const HOTKEY_DEFINITIONS: HotkeyBindingItem[] = [
  { id: 'commandPalette', section: 'essential', labelKey: 'settingsModule.hotkeys.items.commandPalette', keys: ['Ctrl', 'K'], clearable: true },
  { id: 'search', section: 'essential', labelKey: 'settingsModule.hotkeys.items.search', keys: ['Ctrl', 'J'], clearable: true },
  { id: 'quickSwitchAgent', section: 'essential', labelKey: 'settingsModule.hotkeys.items.quickSwitchAgent', keys: ['Ctrl', '1-9'], clearable: false },
  { id: 'switchTabNumber', section: 'essential', labelKey: 'settingsModule.hotkeys.items.switchTabNumber', keys: ['Ctrl', '1-9'], clearable: false },
  { id: 'nextTab', section: 'essential', labelKey: 'settingsModule.hotkeys.items.nextTab', keys: ['Ctrl', 'Tab'], clearable: false },
  { id: 'prevTab', section: 'essential', labelKey: 'settingsModule.hotkeys.items.prevTab', keys: ['Ctrl', 'Shift', 'Tab'], clearable: false },
  { id: 'switchDefaultChat', section: 'essential', labelKey: 'settingsModule.hotkeys.items.switchDefaultChat', keys: ['Ctrl', 'Shift', '`'], clearable: true },
  { id: 'toggleLeftPanel', section: 'essential', labelKey: 'settingsModule.hotkeys.items.toggleLeftPanel', keys: ['Ctrl', '['], clearable: true },
  { id: 'toggleRightPanel', section: 'essential', labelKey: 'settingsModule.hotkeys.items.toggleRightPanel', keys: ['Ctrl', ']'], clearable: true },
  { id: 'openHotkeyHelp', section: 'essential', labelKey: 'settingsModule.hotkeys.items.openHotkeyHelp', keys: ['Ctrl', 'Shift', '?'], clearable: true },
  { id: 'toggleFavorite', section: 'essential', labelKey: 'settingsModule.hotkeys.items.toggleFavorite', keys: ['Alt', 'F'], clearable: true },
  { id: 'filterTasks', section: 'essential', labelKey: 'settingsModule.hotkeys.items.filterTasks', keys: ['F'], clearable: true },
  { id: 'savePage', section: 'essential', labelKey: 'settingsModule.hotkeys.items.savePage', keys: ['Ctrl', 'S'], clearable: true },

  { id: 'findInTopic', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.findInTopic', keys: ['Ctrl', 'F'], clearable: true },
  { id: 'toggleTerminal', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.toggleTerminal', keys: ['Ctrl', '`'], clearable: true },
  { id: 'openChatSettings', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.openChatSettings', keys: ['Alt', ','], clearable: true },
  { id: 'regenerateMessage', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.regenerateMessage', keys: ['Alt', 'R'], clearable: true },
  { id: 'deleteLastMessage', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.deleteLastMessage', keys: ['Alt', 'D'], clearable: true },
  { id: 'deleteAndRegenerate', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.deleteAndRegenerate', keys: ['Alt', 'Shift', 'R'], clearable: true },
  { id: 'startNewTopic', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.startNewTopic', keys: ['Alt', 'N'], clearable: true },
  { id: 'editMessage', section: 'conversation', labelKey: 'settingsModule.hotkeys.items.editMessage', keys: ['Alt', 'Enter'], clearable: true },
];

export const DEFAULT_HOTKEY_MAP: Record<string, string[]> = Object.fromEntries(
  HOTKEY_DEFINITIONS.map((h) => [h.id, [...h.keys]])
);

export const DEFAULT_PROVIDERS: ProviderEntry[] = [
  // Enabled (8)
  {
    id: 'zinok-cloud',
    name: 'Zinok Cloud',
    description: {
      ar: 'بوابة نماذج موحّدة من Zinok: مفتاح API واحد للوصول إلى أحدث النماذج.',
      en: 'Zinok Cloud is a unified LLM API gateway: one API key for leading models.',
    },
    enabled: true,
    badge: 'Gateway',
    markBg: '#7c3aed',
    markText: '#ffffff',
    markLabel: 'Z',
    baseUrl: 'https://api.zinok.app/v1',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    description: {
      ar: 'نماذج Claude المتقدمة للبرمجة، التحليل، والكتابة الدقيقة.',
      en: 'Anthropic builds advanced language models like Claude for reasoning and code.',
    },
    enabled: true,
    markBg: '#1a1917',
    markText: '#ffffff',
    markLabel: 'A',
    baseUrl: 'https://api.anthropic.com/v1',
  },
  {
    id: 'google',
    name: 'Google',
    description: {
      ar: 'عائلة Gemini متعددة الوسائط للاستيعاب، البحث، وتوليد المحتوى.',
      en: "Google's Gemini family is its most advanced general-purpose multimodal AI.",
    },
    enabled: true,
    markBg: '#2563eb',
    markText: '#ffffff',
    markLabel: 'G',
    baseUrl: 'https://generativelanguage.googleapis.com',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: {
      ar: 'نماذج GPT وo-series الرائدة للمحادثة، الأكواد، والبحث.',
      en: 'OpenAI is a leading AI research lab whose GPT models power general tasks.',
    },
    enabled: true,
    markBg: '#111827',
    markText: '#ffffff',
    markLabel: 'O',
    baseUrl: 'https://api.openai.com/v1',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    description: {
      ar: 'نماذج سريعة وموفرة عالية الكفاءة في الاستدلال والبرمجة.',
      en: 'DeepSeek focuses on efficient reasoning and coding models with fast latency.',
    },
    enabled: true,
    markBg: '#2563eb',
    markText: '#ffffff',
    markLabel: 'D',
    baseUrl: 'https://api.deepseek.com/v1',
  },
  {
    id: 'fal',
    name: 'Fal',
    description: {
      ar: 'منصة وسائط توليدية مصممة للمطورين وتدفقات الإبداع السريعة.',
      en: 'A generative media platform built for developers.',
    },
    enabled: true,
    markBg: '#e11d48',
    markText: '#ffffff',
    markLabel: 'F',
    baseUrl: 'https://fal.run',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    description: {
      ar: 'تشغيل النماذج محلياً على جهازك لخصوصية كاملة وتوليد بدون إنترنت.',
      en: 'Ollama offers local open models across code, math, and multilingual tasks.',
    },
    enabled: true,
    badge: 'Local',
    markBg: '#f4f3ef',
    markText: '#1a1917',
    markLabel: 'OL',
    baseUrl: 'http://localhost:11434',
  },
  {
    id: 'comfyui',
    name: 'ComfyUI',
    description: {
      ar: 'محرك سير عمل مفتوح المصدر لتوليد الصور والفيديو والصوت محلياً.',
      en: 'A powerful open-source workflow engine for image, video, and audio.',
    },
    enabled: true,
    badge: 'Local',
    markBg: '#1d4ed8',
    markText: '#facc15',
    markLabel: 'C',
    baseUrl: 'http://127.0.0.1:8188',
  },
  // Disabled catalog
  {
    id: 'glm-coding',
    name: 'GLM Coding Plan',
    description: {
      ar: 'وصول مخصص لنماذج GLM للبرمجة وإعادة الهيكلة من Zhipu AI.',
      en: 'GLM Coding Plan provides access to Zhipu AI models including GLM series.',
    },
    enabled: false,
    badge: 'Coding Plan',
    markBg: '#2563eb',
    markText: '#ffffff',
    markLabel: 'Z',
  },
  {
    id: 'kimi-code',
    name: 'Kimi Code',
    description: {
      ar: 'خطة Kimi للبرمجة من Moonshot AI بسياق طويل وسرعة عالية.',
      en: 'Kimi Code from Moonshot AI provides access to long-context Kimi models.',
    },
    enabled: false,
    badge: 'Coding Plan',
    markBg: '#111827',
    markText: '#ffffff',
    markLabel: 'K',
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    description: {
      ar: 'استخدم النماذج المتاحة ضمن اشتراك ChatGPT الخاص بك.',
      en: 'Use models included with your ChatGPT subscription.',
    },
    enabled: false,
    markBg: '#0f172a',
    markText: '#ffffff',
    markLabel: 'CG',
  },
  {
    id: 'xinference',
    name: 'Xinference',
    description: {
      ar: 'منصة استضافة نماذج مفتوحة المصدر مرنة للنشر المحلي والسحابي.',
      en: 'Flexible open-source model serving platform for local and cloud deployment.',
    },
    enabled: false,
    markBg: '#6d28d9',
    markText: '#ffffff',
    markLabel: 'X',
  },
  {
    id: 'moonshot',
    name: 'Moonshot',
    description: {
      ar: 'واجهات Moonshot AI لنماذج القراءة والتحليل ذات النوافذ الطويلة.',
      en: 'Moonshot AI APIs for long-context analysis and conversation.',
    },
    enabled: false,
    markBg: '#1f2937',
    markText: '#ffffff',
    markLabel: 'M',
  },
  {
    id: 'bedrock',
    name: 'Bedrock',
    description: {
      ar: 'خدمة AWS Bedrock لتشغيل نماذج المؤسسات بدرجة أمان عالية.',
      en: 'Amazon Bedrock provides managed access to leading foundation models.',
    },
    enabled: false,
    markBg: '#3b82f6',
    markText: '#ffffff',
    markLabel: 'B',
  },
  {
    id: 'bailian-coding',
    name: 'Aliyun Bailian Coding Plan',
    description: {
      ar: 'باقة برمجة مخصصة عبر منصة Aliyun Bailian السحابية.',
      en: 'Dedicated coding plan powered by Aliyun Bailian models.',
    },
    enabled: false,
    badge: 'Coding Plan',
    markBg: '#6366f1',
    markText: '#ffffff',
    markLabel: 'AB',
  },
  {
    id: 'vertex',
    name: 'Vertex AI',
    description: {
      ar: 'منصة Google Cloud المؤسسية لإدارة واستدعاء النماذج.',
      en: 'Google Cloud Vertex AI platform for enterprise model hosting.',
    },
    enabled: false,
    markBg: '#3b82f6',
    markText: '#ffffff',
    markLabel: 'V',
  },
  {
    id: 'azure-openai',
    name: 'Azure OpenAI',
    description: {
      ar: 'استدعاء نماذج OpenAI عبر بنية Microsoft Azure السحابية.',
      en: 'Enterprise OpenAI endpoints hosted on Microsoft Azure.',
    },
    enabled: false,
    markBg: '#0284c7',
    markText: '#ffffff',
    markLabel: 'AO',
  },
  {
    id: 'azure-ai',
    name: 'Azure AI',
    description: {
      ar: 'بوابة Azure AI Foundry لمجموعة واسعة من النماذج المفتوحة والتجارية.',
      en: 'Azure AI Foundry gateway for open and commercial models.',
    },
    enabled: false,
    markBg: '#0369a1',
    markText: '#ffffff',
    markLabel: 'AA',
  },
  {
    id: 'meta',
    name: 'Meta',
    description: {
      ar: 'عائلة Llama المفتوحة للأبحاث والتطبيقات الذكية.',
      en: 'Meta Llama model family for research and production apps.',
    },
    enabled: false,
    markBg: '#1d4ed8',
    markText: '#ffffff',
    markLabel: 'M',
  },
  {
    id: 'xai',
    name: 'xAI',
    description: {
      ar: 'نماذج Grok من xAI للبحث الفوري والاستدلال السريع.',
      en: 'xAI Grok models for real-time reasoning and synthesis.',
    },
    enabled: false,
    markBg: '#18181b',
    markText: '#ffffff',
    markLabel: 'xA',
  },
  {
    id: 'qwen',
    name: 'Qwen',
    description: {
      ar: 'نماذج Qwen متعددة اللغات والبرمجة من Alibaba Cloud.',
      en: 'Multilingual and coding Qwen models by Alibaba Cloud.',
    },
    enabled: false,
    markBg: '#4f46e5',
    markText: '#ffffff',
    markLabel: 'Q',
  },
  {
    id: 'zhipu',
    name: 'ZhiPu',
    description: {
      ar: 'نماذج GLM العامة والممتازة للمحادثة والبرمجة.',
      en: 'ZhiPu GLM general-purpose and coding models.',
    },
    enabled: false,
    markBg: '#2563eb',
    markText: '#ffffff',
    markLabel: 'ZP',
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    description: {
      ar: 'نماذج MiniMax للمحادثة، الصوت، والتوليد متعدد الوسائط.',
      en: 'MiniMax multimodal conversation and speech models.',
    },
    enabled: false,
    markBg: '#f97316',
    markText: '#ffffff',
    markLabel: 'MM',
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    description: {
      ar: 'نماذج Mistral الأوروبية السريعة للأكواد والمؤسسات.',
      en: 'Fast European open-weight and API models by Mistral AI.',
    },
    enabled: false,
    markBg: '#ea580c',
    markText: '#ffffff',
    markLabel: 'MS',
  },
  {
    id: 'xiaomi-mimo',
    name: 'Xiaomi MiMo',
    description: {
      ar: 'نماذج استدلال خفيفة وسريعة من فريق Xiaomi MiMo.',
      en: 'Compact high-speed reasoning models from Xiaomi MiMo.',
    },
    enabled: false,
    markBg: '#ff6900',
    markText: '#ffffff',
    markLabel: 'Mi',
  },
  {
    id: 'aihubmix',
    name: 'AiHubMix',
    description: {
      ar: 'موزع API موحد يجمع عدة مزودين عبر واجهة OpenAI قياسية.',
      en: 'Unified API router aggregating multiple providers via one endpoint.',
    },
    enabled: false,
    markBg: '#0ea5e9',
    markText: '#ffffff',
    markLabel: 'AH',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    description: {
      ar: 'منصة توجيه موحدة تتيح تجربة عشرات النماذج بمفتاح واحد.',
      en: 'Unified routing layer providing access to dozens of models.',
    },
    enabled: false,
    markBg: '#334155',
    markText: '#ffffff',
    markLabel: 'OR',
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    description: {
      ar: 'توليد صوت طبيعي واقعي ونطق متعدد اللغات للوكلاء.',
      en: 'Lifelike speech synthesis and multilingual voices.',
    },
    enabled: false,
    markBg: '#18181b',
    markText: '#ffffff',
    markLabel: '11',
  },
  {
    id: 'fish-audio',
    name: 'Fish Audio',
    description: {
      ar: 'أدوات تحويل النص إلى صوت واستنساخ النبرة بسرعة عالية.',
      en: 'Fast text-to-speech and voice cloning APIs.',
    },
    enabled: false,
    markBg: '#0891b2',
    markText: '#ffffff',
    markLabel: 'FA',
  },
  {
    id: 'cometapi',
    name: 'CometAPI',
    description: {
      ar: 'واجهة موحدة لربط نماذج المحادثة والوسائط عبر مفتاح واحد.',
      en: 'Single API key gateway for chat and media generation models.',
    },
    enabled: false,
    markBg: '#6366f1',
    markText: '#ffffff',
    markLabel: 'CA',
  },
  {
    id: 'vercel',
    name: 'Vercel',
    description: {
      ar: 'بوابة Vercel AI Gateway لتوزيع الطلبات ومراقبة الأداء.',
      en: 'Vercel AI Gateway for routing and model observability.',
    },
    enabled: false,
    markBg: '#000000',
    markText: '#ffffff',
    markLabel: 'V',
  },
  {
    id: 'cerebras',
    name: 'Cerebras',
    description: {
      ar: 'استدلال فائق السرعة على معالجات Wafer-Scale المخصصة.',
      en: 'Ultra-low-latency inference powered by Cerebras hardware.',
    },
    enabled: false,
    markBg: '#ea580c',
    markText: '#ffffff',
    markLabel: 'CB',
  },
  {
    id: 'zenmux',
    name: 'ZenMux',
    description: {
      ar: 'طبقة توجيه نماذج مرنة مع دعم التحويل التلقائي بين المزودين.',
      en: 'Flexible model routing layer with automatic provider failover.',
    },
    enabled: false,
    markBg: '#14b8a6',
    markText: '#ffffff',
    markLabel: 'ZM',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    description: {
      ar: 'بوابة نماذج مصممة لوكلاء البرمجة والطرفية.',
      en: 'Model gateway tailored for terminal and coding agents.',
    },
    enabled: false,
    markBg: '#3f3f46',
    markText: '#ffffff',
    markLabel: 'OC',
  },
  {
    id: 'opencode-go',
    name: 'OpenCode Go',
    description: {
      ar: 'نسخة سريعة مخصصة لجلسات التحرير المتواصلة.',
      en: 'High-speed coding gateway for iterative editing sessions.',
    },
    enabled: false,
    badge: 'Coding Plan',
    markBg: '#52525b',
    markText: '#ffffff',
    markLabel: 'OG',
  },
  {
    id: 'straico',
    name: 'Straico',
    description: {
      ar: 'مساحة نماذج متعددة بنظام رصيد واحد.',
      en: 'Multi-model platform with unified usage credits.',
    },
    enabled: false,
    markBg: '#7c3aed',
    markText: '#ffffff',
    markLabel: 'ST',
  },
  {
    id: 'longcat',
    name: 'LongCat',
    description: {
      ar: 'نماذج طويلة السياق لمراجعة الشيفرات والمستندات الكبيرة.',
      en: 'Long-context models suited for large codebases and docs.',
    },
    enabled: false,
    markBg: '#059669',
    markText: '#ffffff',
    markLabel: 'LC',
  },
  {
    id: 'magpie',
    name: 'magpie',
    description: {
      ar: 'مزود خفيف للمهام اليومية السريعة.',
      en: 'Lightweight provider optimized for quick everyday tasks.',
    },
    enabled: false,
    markBg: '#0ea5e9',
    markText: '#ffffff',
    markLabel: 'mp',
  },
  {
    id: 'streamlake',
    name: 'StreamLake',
    description: {
      ar: 'منصة بث واستدلال للوسائط والنماذج التفاعلية.',
      en: 'Streaming inference endpoints for interactive media and chat.',
    },
    enabled: false,
    markBg: '#2563eb',
    markText: '#ffffff',
    markLabel: 'SL',
  },
  {
    id: 'ant-group',
    name: 'ANT GROUP',
    description: {
      ar: 'نماذج مالية ولغوية متخصصة من Ant Group.',
      en: 'Specialized enterprise and language models from Ant Group.',
    },
    enabled: false,
    markBg: '#0284c7',
    markText: '#ffffff',
    markLabel: 'AG',
  },
];

export const DEFAULT_TOOLS: ToolServiceItem[] = [
  {
    id: 'searxng',
    name: 'SearXNG',
    description: {
      ar: 'محرك بحث وصفي مفتوح المصدر يحافظ على الخصوصية عند البحث في الويب.',
      en: 'Privacy-respecting open-source metasearch engine for web lookup.',
    },
    enabled: false,
    category: 'search',
    requiresKey: true,
  },
  {
    id: 'jina',
    name: 'Jina',
    description: {
      ar: 'يستخرج النص النظيف والمنسق بصيغة Markdown من صفحات الويب.',
      en: 'Extracts clean, LLM-ready Markdown content from web pages.',
    },
    enabled: true,
    category: 'reader',
  },
  {
    id: 'naive',
    name: 'Naive',
    description: {
      ar: 'قارئ HTTP أساسي لجلب محتوى الروابط العامة مباشرة.',
      en: 'Basic HTTP fetcher for extracting direct text from public URLs.',
    },
    enabled: true,
    category: 'reader',
  },
  {
    id: 'search1api',
    name: 'Search1API',
    description: {
      ar: 'قارئ ومستخرج ويب سريع وموثوق للمقالات والصفحات الديناميكية.',
      en: 'Fast web reader for articles and structured page snapshots.',
    },
    enabled: true,
    category: 'reader',
  },
  {
    id: 'browserless',
    name: 'Browserless',
    description: {
      ar: 'متصفح غير مرئي لقراءة تطبيقات الويب التفاعلية والصفحات المعتمدة على JavaScript.',
      en: 'Headless browser reader for JavaScript-rendered web apps.',
    },
    enabled: true,
    category: 'reader',
  },
];

export const SERVICE_MODEL_OPTIONS = {
  main: ['DeepSeek V4.1 Flash', 'Claude Sonnet 4.6', 'GPT-5.6', 'Gemini 3.1 Pro'],
  flash: ['GPT-5.6 Luna', 'DeepSeek V4.1 Flash', 'Gemini 3 Flash', 'Claude Haiku 4.5'],
  acceptance: ['GLM-5.3-Flash', 'Gemini 3 Flash Vision', 'GPT-5.6 Vision'],
  embedding: ['Text Embedding 3 Small', 'Text Embedding 3 Large', 'Gemini Embedding 001'],
  voice: ['Voice message transcription', 'Whisper Large v3', 'Gemini Audio'],
};

export const MAIN_MODEL_TASKS = [
  { id: 'writing', labelKey: 'settingsModule.serviceModel.tasks.writing' },
  { id: 'reasoning', labelKey: 'settingsModule.serviceModel.tasks.reasoning' },
  { id: 'coding', labelKey: 'settingsModule.serviceModel.tasks.coding' },
  { id: 'planning', labelKey: 'settingsModule.serviceModel.tasks.planning' },
];

export const FLASH_MODEL_TASKS = [
  { id: 'naming', labelKey: 'settingsModule.serviceModel.tasks.naming' },
  { id: 'translation', labelKey: 'settingsModule.serviceModel.tasks.translation' },
  { id: 'compression', labelKey: 'settingsModule.serviceModel.tasks.compression' },
  { id: 'memory', labelKey: 'settingsModule.serviceModel.tasks.memory' },
  { id: 'followups', labelKey: 'settingsModule.serviceModel.tasks.followups' },
  { id: 'tags', labelKey: 'settingsModule.serviceModel.tasks.tags' },
  { id: 'searchQuery', labelKey: 'settingsModule.serviceModel.tasks.searchQuery' },
  { id: 'summary', labelKey: 'settingsModule.serviceModel.tasks.summary' },
  { id: 'triage', labelKey: 'settingsModule.serviceModel.tasks.triage' },
];

export const SETTINGS_SEARCH_INDEX: SettingsSearchEntry[] = [
  // Account
  { id: 'profile', tab: 'profile', group: 'account', titleKey: 'settingsModule.nav.profile', pathKey: 'settingsModule.groups.account', keywords: ['profile', 'account', 'avatar', 'name', 'fullname', 'username', 'bio', 'interests', 'password', 'passkey', 'email', 'devices', 'الملف', 'حساب', 'اسم', 'كلمة المرور', 'بريد', 'اهتمامات'] },
  { id: 'appearance', tab: 'appearance', group: 'account', titleKey: 'settingsModule.nav.appearance', pathKey: 'settingsModule.groups.account', keywords: ['appearance', 'theme', 'language', 'density', 'animation', 'color', 'font', 'مظهر', 'ثيم', 'لغة', 'لون', 'خط'] },
  { id: 'appearance-theme', tab: 'appearance', group: 'account', titleKey: 'settingsModule.appearance.theme', pathKey: 'settingsModule.searchPaths.accountAppearance', keywords: ['theme', 'dark', 'light', 'automatic', 'mode', 'مظهر', 'داكن', 'فاتح', 'ثيم'] },
  { id: 'appearance-color', tab: 'appearance', group: 'account', titleKey: 'settingsModule.appearance.themeColor', pathKey: 'settingsModule.searchPaths.accountAppearance', keywords: ['theme color', 'accent', 'palette', 'neutral', 'لون', 'سمة', 'ثيم'] },
  { id: 'conversation', tab: 'conversation', group: 'account', titleKey: 'settingsModule.nav.conversation', pathKey: 'settingsModule.groups.account', keywords: ['conversation', 'chat', 'replies', 'theme', 'markdown', 'voice', 'enter', 'send', 'محادثة', 'ردود', 'ارسال', 'ثيم'] },
  { id: 'conversation-code', tab: 'conversation', group: 'account', titleKey: 'settingsModule.conversation.codeHighlightTheme', pathKey: 'settingsModule.searchPaths.accountConversation', keywords: ['code', 'highlight', 'theme', 'syntax', 'كود', 'تلوين', 'ثيم'] },
  { id: 'conversation-mermaid', tab: 'conversation', group: 'account', titleKey: 'settingsModule.conversation.mermaidTheme', pathKey: 'settingsModule.searchPaths.accountConversation', keywords: ['mermaid', 'diagram', 'theme', 'مخطط', 'ثيم'] },
  { id: 'hotkeys', tab: 'hotkeys', group: 'account', titleKey: 'settingsModule.nav.hotkeys', pathKey: 'settingsModule.groups.account', keywords: ['hotkeys', 'shortcuts', 'keyboard', 'ctrl', 'alt', 'command', 'اختصارات', 'لوحة المفاتيح'] },
  // Agent
  { id: 'provider', tab: 'provider', group: 'agent', titleKey: 'settingsModule.nav.provider', pathKey: 'settingsModule.groups.agent', keywords: ['provider', 'api key', 'openai', 'anthropic', 'google', 'deepseek', 'ollama', 'zinok cloud', 'مزود', 'مفتاح', 'نماذج'] },
  { id: 'service-model', tab: 'service-model', group: 'agent', titleKey: 'settingsModule.nav.serviceModel', pathKey: 'settingsModule.groups.agent', keywords: ['service model', 'main model', 'flash', 'acceptance', 'embedding', 'voice', 'image count', 'نموذج الخدمة', 'تضمين', 'صوت'] },
  { id: 'tools', tab: 'tools', group: 'agent', titleKey: 'settingsModule.nav.tools', pathKey: 'settingsModule.groups.agent', keywords: ['tools', 'search', 'searxng', 'jina', 'naive', 'browserless', 'reader', 'أدوات', 'بحث', 'قارئ ويب'] },
  { id: 'labels', tab: 'labels', group: 'agent', titleKey: 'settingsModule.nav.labels', pathKey: 'settingsModule.groups.agent', keywords: ['labels', 'tags', 'organize', 'agent labels', 'task labels', 'وسوم', 'تصنيفات'] },
  { id: 'memory', tab: 'memory', group: 'agent', titleKey: 'settingsModule.nav.memory', pathKey: 'settingsModule.groups.agent', keywords: ['memory', 'aggressiveness', 'recall', 'extract', 'ذاكرة', 'تذكر'] },
  // Runtime
  { id: 'devices', tab: 'devices', group: 'runtime', titleKey: 'settingsModule.nav.devices', pathKey: 'settingsModule.groups.runtime', keywords: ['devices', 'desktop', 'cli', 'connect', 'machine', 'أجهزة', 'كمبيوتر', 'سطح المكتب'] },
  { id: 'subscription-accounts', tab: 'subscription-accounts', group: 'runtime', titleKey: 'settingsModule.nav.subscriptionAccounts', pathKey: 'settingsModule.groups.runtime', keywords: ['subscription', 'quota', 'claude code', 'codex', 'kimi', 'اشتراكات', 'حصة'] },
  { id: 'environments-vault', tab: 'environments-vault', group: 'runtime', titleKey: 'settingsModule.nav.environmentsVault', pathKey: 'settingsModule.groups.runtime', keywords: ['environments', 'vault', 'secrets', 'env', 'repo', 'بيئات', 'خزنة', 'أسرار'] },
  // Data & developer
  { id: 'statistics', tab: 'statistics', group: 'data', titleKey: 'settingsModule.nav.statistics', pathKey: 'settingsModule.groups.data', keywords: ['statistics', 'usage', 'tokens', 'spend', 'heatmap', 'analytics', 'إحصائيات', 'استخدام', 'إنفاق'] },
  { id: 'storage', tab: 'storage', group: 'data', titleKey: 'settingsModule.nav.storage', pathKey: 'settingsModule.groups.data', keywords: ['storage', 'import', 'export', 'reset', 'backup', 'تخزين', 'استيراد', 'إعادة ضبط'] },
  { id: 'trash', tab: 'trash', group: 'data', titleKey: 'settingsModule.nav.trash', pathKey: 'settingsModule.groups.data', keywords: ['trash', 'deleted', 'restore', 'empty', '30 days', 'سلة المهملات', 'محذوف', 'استعادة'] },
  // System & developer
  { id: 'oauth-apps', tab: 'oauth-apps', group: 'system', titleKey: 'settingsModule.nav.oauthApps', pathKey: 'settingsModule.groups.system', keywords: ['oauth', 'apps', 'cli', 'client id', 'تطبيقات oauth', 'ربط'] },
  { id: 'labs', tab: 'labs', group: 'system', titleKey: 'settingsModule.nav.labs', pathKey: 'settingsModule.groups.system', keywords: ['labs', 'experimental', 'alpha', 'graph', 'self-evolving', 'مختبر', 'تجريبي'] },
  { id: 'about', tab: 'about', group: 'system', titleKey: 'settingsModule.nav.about', pathKey: 'settingsModule.groups.system', keywords: ['about', 'version', 'changelog', 'privacy', 'terms', 'analytics', 'telemetry', 'حول', 'إصدار', 'خصوصية'] },
];

export function createInitialSettingsExtendedState(): SettingsExtendedState {
  return {
    profile: {
      username: '',
      bio: '',
      passkeysCount: 0,
    },
    appearance: {
      responseAnimation: 'agile',
      interfaceDensity: 'compact',
      accentColor: 'default',
      neutralColor: 'default',
      fontAntialiasing: true,
    },
    conversation: {
      responseLanguage: 'auto',
      autoScroll: true,
      expandToolSteps: false,
      showImageReadsSeparately: true,
      followUpSuggestions: false,
      inputSuggestions: false,
      formatMarkdownOnPaste: true,
      voiceMessage: false,
      followUpBehavior: 'steer',
      restartAgentsCantSteer: false,
      messageFontSize: 14,
      showLinkIcons: true,
      showModelAndTokens: false,
      transitionAnimation: 'fade',
      keyHighlights: true,
      codeHighlightTheme: 'zinok',
      mermaidTheme: 'zinok',
    },
    hotkeys: { ...DEFAULT_HOTKEY_MAP },
    providers: DEFAULT_PROVIDERS.map((p) => ({ ...p })),
    serviceModels: {
      mainModel: 'DeepSeek V4.1 Flash',
      flashModel: 'GPT-5.6 Luna',
      acceptanceModel: 'GLM-5.3-Flash',
      memoryEmbeddingModel: 'Text Embedding 3 Small',
      fileEmbeddingModel: 'Text Embedding 3 Small',
      voiceModel: 'Voice message transcription',
      defaultImageCount: 2,
      mainOverrides: {},
      flashOverrides: {},
    },
    tools: DEFAULT_TOOLS.map((t) => ({ ...t })),
    labels: [],
    memoryPrefs: {
      enabled: true,
      aggressiveness: 'medium',
    },
    environments: [],
    vaultSecrets: [],
    oauthApps: [],
    labs: {
      agentGraphRuntime: false,
      selfEvolving: false,
      codexAppServer: false,
    },
    trashItems: [],
  };
}
