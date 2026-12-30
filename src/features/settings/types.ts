/**
 * @file src/features/settings/types.ts
 * @description Types for the full-bleed Zinok Settings workspace.
 */

export type SettingsTab =
  | 'profile'
  | 'appearance'
  | 'conversation'
  | 'hotkeys'
  | 'provider'
  | 'service-model'
  | 'tools'
  | 'labels'
  | 'memory'
  | 'devices'
  | 'subscription-accounts'
  | 'environments-vault'
  | 'statistics'
  | 'storage'
  | 'trash'
  | 'oauth-apps'
  | 'labs'
  | 'about';

export type SettingsGroupId =
  | 'account'
  | 'agent'
  | 'runtime'
  | 'connections'
  | 'data'
  | 'system';

export type ResponseAnimationMode = 'off' | 'agile' | 'elegant';
export type InterfaceDensityMode = 'compact' | 'loose';
export type FollowUpBehaviorMode = 'steer' | 'queue';
export type TransitionAnimationMode = 'none' | 'fade' | 'smooth';
export type MemoryAggressiveness = 'low' | 'medium' | 'high';

export type NeutralColorId = 'default' | 'slate' | 'zinc' | 'stone' | 'sand' | 'mauve';
export type AccentColorId =
  | 'default'
  | 'rose'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'mint'
  | 'sky'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'coral';

export type CodeHighlightThemeId = 'zinok' | 'github' | 'nord' | 'dracula' | 'solarized';
export type MermaidThemeId = 'zinok' | 'default' | 'forest' | 'dark' | 'neutral';

export interface AppearancePreferences {
  responseAnimation: ResponseAnimationMode;
  interfaceDensity: InterfaceDensityMode;
  accentColor: AccentColorId;
  neutralColor: NeutralColorId;
  customAccentHex?: string;
  fontAntialiasing: boolean;
}

export interface ConversationPreferences {
  responseLanguage: 'auto' | 'ar' | 'en';
  autoScroll: boolean;
  expandToolSteps: boolean;
  showImageReadsSeparately: boolean;
  followUpSuggestions: boolean;
  inputSuggestions: boolean;
  formatMarkdownOnPaste: boolean;
  voiceMessage: boolean;
  followUpBehavior: FollowUpBehaviorMode;
  restartAgentsCantSteer: boolean;
  messageFontSize: number; // 12 to 18, default 14
  showLinkIcons: boolean;
  showModelAndTokens: boolean;
  transitionAnimation: TransitionAnimationMode;
  keyHighlights: boolean;
  codeHighlightTheme: CodeHighlightThemeId;
  mermaidTheme: MermaidThemeId;
}

export type HotkeySection = 'essential' | 'conversation';

export interface HotkeyBindingItem {
  id: string;
  section: HotkeySection;
  labelKey: string;
  keys: string[];
  clearable: boolean;
}

export interface ProviderEntry {
  id: string;
  name: string;
  description: { ar: string; en: string };
  enabled: boolean;
  badge?: 'Coding Plan' | 'Local' | 'Gateway';
  markBg: string;
  markText: string;
  markLabel: string;
  apiKey?: string;
  baseUrl?: string;
  isCustom?: boolean;
}

export interface ServiceModelTaskOverride {
  id: string;
  labelKey: string;
  model: string | null;
}

export interface ServiceModelPreferences {
  mainModel: string;
  flashModel: string;
  acceptanceModel: string;
  memoryEmbeddingModel: string;
  fileEmbeddingModel: string;
  voiceModel: string;
  defaultImageCount: number;
  mainOverrides: Record<string, string>;
  flashOverrides: Record<string, string>;
}

export interface ToolServiceItem {
  id: string;
  name: string;
  description: { ar: string; en: string };
  enabled: boolean;
  category: 'search' | 'reader';
  requiresKey?: boolean;
}

export type WorkspaceLabelScope = 'agent' | 'task';

export interface WorkspaceLabelItem {
  id: string;
  name: string;
  color: string;
  scope: WorkspaceLabelScope;
}

export interface MemoryPreferences {
  enabled: boolean;
  aggressiveness: MemoryAggressiveness;
}

export interface RuntimeEnvironmentItem {
  id: string;
  name: string;
  repoUrl: string;
  setupCommand: string;
  createdAt: string;
}

export interface VaultSecretItem {
  id: string;
  key: string;
  value: string;
  description: string;
  updatedAt: string;
}

export interface OAuthAppItem {
  id: string;
  name: string;
  clientId: string;
  redirectUri: string;
  description: string;
  createdAt: string;
}

export interface LabFeatureFlags {
  agentGraphRuntime: boolean;
  selfEvolving: boolean;
  codexAppServer: boolean;
}

export interface TrashRecordItem {
  id: string;
  kind: 'topic' | 'agent' | 'message';
  title: string;
  projectName?: string;
  deletedAt: string;
  payload?: unknown;
}

export interface ExtendedProfileFields {
  username: string;
  bio: string;
  avatarPreset?: string;
  passkeysCount: number;
}

export interface SettingsExtendedState {
  profile: ExtendedProfileFields;
  appearance: AppearancePreferences;
  conversation: ConversationPreferences;
  hotkeys: Record<string, string[]>;
  providers: ProviderEntry[];
  serviceModels: ServiceModelPreferences;
  tools: ToolServiceItem[];
  labels: WorkspaceLabelItem[];
  memoryPrefs: MemoryPreferences;
  environments: RuntimeEnvironmentItem[];
  vaultSecrets: VaultSecretItem[];
  oauthApps: OAuthAppItem[];
  labs: LabFeatureFlags;
  trashItems: TrashRecordItem[];
}

export interface SettingsSearchEntry {
  id: string;
  tab: SettingsTab;
  group: SettingsGroupId;
  titleKey: string;
  pathKey: string;
  keywords: string[];
  sectionAnchor?: string;
}

export interface UsageStatisticsSnapshot {
  agentsCount: number;
  topicsCount: number;
  messagesCount: number;
  lastMonthTopics: number;
  lastMonthMessages: number;
  activeDaysCount: number;
  currentStreak: number;
  longestStreak: number;
  peakDailyMessages: number;
  heatmap: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }>;
  modelRanks: Array<{ id: string; label: string; count: number }>;
  agentRanks: Array<{ id: string; name: string; color: string; topics: number }>;
  topicRanks: Array<{ id: string; title: string; messages: number }>;
  callLogs: Array<{
    id: string;
    timestamp: string;
    modelId: string;
    provider: string;
    topicTitle: string;
    type: 'chat';
  }>;
  activeModelsCount: number;
}
