export type NavView =
  | 'home'
  | 'agent'
  | 'tasks'
  | 'library'
  | 'skills'
  | 'inbox'
  | 'memory'
  | 'market'
  | 'settings';

export type SidebarNavId = Exclude<NavView, 'home' | 'agent' | 'settings'>;

export type SidebarSectionId =
  | 'favorites'
  | 'projects'
  | 'agents'
  | 'channels'
  | 'recents';

export interface SidebarNavItemConfig {
  id: SidebarNavId;
  visible: boolean;
}

export interface SidebarSectionConfig {
  id: SidebarSectionId;
  visible: boolean;
  pinned?: boolean;
  limit?: number;
}

export interface SidebarLayoutConfig {
  navItems: SidebarNavItemConfig[];
  sections: SidebarSectionConfig[];
}

export type HelpCenterTab = 'docs' | 'contact' | 'changelog' | 'download' | 'community';

export interface MemoryItem {
  id: string;
  title: string;
  content: string;
  category: 'تفضيل' | 'مشروع' | 'سياق' | 'ملاحظة';
  updatedAt: string;
  layer?: 'identities' | 'preferences' | 'contexts' | 'activities';
  contextType?: 'projects' | 'goals' | 'relationships' | 'events' | 'other';
  sourceConversationId?: string;
}

export type ModelCategory = 'عام' | 'برمجة' | 'صور' | 'فيديو' | 'تحليل';

export interface ModelOption {
  id: string;
  label: string;
  provider: string;
  description: string;
  category: ModelCategory;
  contextWindow: string;
  featuredInNewStrip?: boolean;
  effortTag?: string;
  isNew?: boolean;
  glyph:
    | 'deepseek'
    | 'glm'
    | 'kimi'
    | 'gpt-image'
    | 'seedance'
    | 'gemini'
    | 'claude'
    | 'grok'
    | 'qwen'
    | 'mimo'
    | 'banana';
  suggestedPrompt?: string;
}

export interface AgentCharacterCardTrait {
  title: string;
  detail: string;
}

export interface AgentCharacterCard {
  mbti: string;
  zodiac: string;
  gender: string;
  personalityTags: string;
  catchphrase: string;
  sheetImage?: string;
  habits: [AgentCharacterCardTrait, AgentCharacterCardTrait];
  objects: [AgentCharacterCardTrait, AgentCharacterCardTrait];
  speakingStyle: string;
  replyingText: string;
  openingLine: string;
}

export interface AgentAttachedFile {
  id: string;
  name: string;
  sizeLabel: string;
  addedAt: string;
}

export interface AgentKnowledgeConfig {
  documentRules: string;
  attachedKbIds: string[];
  disabledKbIds: string[];
  files: AgentAttachedFile[];
}

export interface AgentEngineConfig {
  engineId: string;
  cliCommand?: string;
  workingDir?: string;
  endpointUrl?: string;
}

export interface AgentMemoryToolConfig {
  maxItems: number;
  autoSave: boolean;
}

export interface AgentToolsConfig {
  disabledToolIds: string[];
  memoryConfig?: AgentMemoryToolConfig;
}

export interface AgentCredentialsConfig {
  disabledCredentialIds: string[];
}

export interface AgentImBotsConfig {
  connectedChannelIds: string[];
  webhookUrl?: string;
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  instructions: string;
  color: string;
  defaultModelId: string;
  greetingHint: string;
  isDefault?: boolean;
  fromMarketId?: string;
  environment?: 'auto' | 'cloud' | 'local' | 'sandbox';
  cliEngine?: 'claude-code' | 'codex' | 'gemini-cli' | 'opencode';
  handle?: string;
  description?: string;
  coverImage?: string;
  characterCard?: AgentCharacterCard;
  knowledgeConfig?: AgentKnowledgeConfig;
  reasoningEffort?: ReasoningEffort;
  engineConfig?: AgentEngineConfig;
  toolsConfig?: AgentToolsConfig;
  credentialsConfig?: AgentCredentialsConfig;
  imBotsConfig?: AgentImBotsConfig;
}

export interface ExecutionTarget {
  id: 'local' | 'cloud' | 'sandbox';
  label: string;
  description: string;
}

export type ReasoningEffort = 'off' | 'low' | 'medium' | 'high';

export interface WorkspaceFolder {
  id: string;
  name: string;
  path: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  kind: 'file' | 'image' | 'code' | 'skill';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelId: string;
  agentId: string;
  attachments?: ChatAttachment[];
}

export interface Conversation {
  id: string;
  title: string;
  agentId: string;
  modelId: string;
  folderId: string | null;
  targetId: ExecutionTarget['id'];
  messages: ChatMessage[];
  updatedAt: string;
}

export type TaskStatus = 'pending' | 'in_progress' | 'done';
export type TaskPriority = 'عالية' | 'متوسطة' | 'منخفضة';
export type TaskKind = 'task' | 'goal';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  kind: TaskKind;
  dueDate: string;
  folderName: string;
  agentId: string;
  progress: number;
}

export type LibraryCategory = 'الكل' | 'المستندات' | 'القوالب' | 'الأكواد' | 'الأفكار';

export interface LibraryItem {
  id: string;
  title: string;
  category: Exclude<LibraryCategory, 'الكل'>;
  excerpt: string;
  content: string;
  updatedAt: string;
  folderName: string;
}

export interface SkillItem {
  id: string;
  name: string;
  description: string;
  category: string;
  enabled: boolean;
  usageCount: number;
  promptTemplate: string;
  agentIds?: string[];
  source?: 'builtin' | 'custom' | 'github' | 'link' | 'file' | 'marketplace';
  sourceUrl?: string;
}

export interface MarketplaceAgent {
  id: string;
  name: string;
  author: string;
  category: string;
  description: string;
  color: string;
  defaultModelId: string;
  instructions: string;
  greetingHint: string;
  installs: string;
  featured?: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  showNewStrip: boolean;
  showMascotBubble: boolean;
  fontSize: 'normal' | 'comfortable';
  enterToSend: boolean;
  displayName: string;
}
