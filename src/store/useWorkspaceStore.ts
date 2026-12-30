import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DEFAULT_AGENTS,
  DEFAULT_FOLDERS,
  DEFAULT_LIBRARY,
  DEFAULT_SKILLS,
  DEFAULT_TASKS,
  DEFAULT_MODELS,
  EXECUTION_TARGETS,
  MARKETPLACE_AGENTS,
} from '../data/seedData';
import type {
  Agent,
  AppSettings,
  ChatAttachment,
  Conversation,
  ExecutionTarget,
  HelpCenterTab,
  LibraryItem,
  MemoryItem,
  NavView,
  ReasoningEffort,
  SidebarLayoutConfig,
  SidebarSectionConfig,
  SkillItem,
  TaskItem,
  WorkspaceFolder,
} from '../types/workspace';
import {
  buildConversationTitle,
  createId,
  generateContextualReply,
  nextTaskStatus,
} from '../utils/workspaceLogic';
import {
  cloneDefaultSidebarLayout,
  normalizeSidebarLayout,
} from '../utils/sidebarConfig';
import {
  applyHomePreset as resolveHomePreset,
  cloneDefaultHomeLayout,
  normalizeHomeLayout,
  type HomeLayoutConfig,
  type HomePreset,
} from '../utils/homeLayout';
import type {
  CustomMcpDraft,
  InstalledMcpServer,
  MarketSidebarTab,
} from '../features/marketplace/types';
import {
  analyzeConversationsForMemories,
  resolveMemoryLayer,
  type MemoryAnalysisResult,
} from '../features/memory/memoryLogic';
import type { MemoryAnalysisRange, MemoryLayer } from '../features/memory/types';
import { createInitialTasksModuleState } from '../features/tasks/seed';
import {
  formatTaskKey,
  generateTaskAgentReply,
  normalizeTasksModuleState,
} from '../features/tasks/tasksLogic';
import type {
  GoalActivityItem,
  GoalFindingItem,
  GoalItem,
  ScheduledTaskItem,
  TaskAgentTopic,
  TaskDisplayOptions,
  WebSearchMode,
  WorkTaskItem,
  WorkTaskPriority,
  WorkTaskStatus,
} from '../features/tasks/types';
import { createInitialLibraryModuleState } from '../features/library/seed';
import { generatePageAgentDraft, inferDriveCategoryFromFile } from '../features/library/libraryLogic';
import {
  buildSampleFilesForProvider,
  createInitialStorageChannels,
  getProviderMeta,
  transferDriveFile,
} from '../features/library/storageLogic';
import type {
  DriveFileItem,
  ExternalStorageProviderId,
  KnowledgeBaseFolder,
  KnowledgeBaseItem,
  LibraryAttachmentItem,
  LibraryDoc,
  LibraryModuleState,
  PageAgentTopic,
  StorageChannelState,
  StorageProviderId,
} from '../features/library/types';
import { ONBOARDING_AGENT_TEMPLATES } from '../features/onboarding/data';
import {
  buildAgentsFromTemplates,
  normalizeDisplayName,
  resolveEffectiveLocale,
  resolveEffectiveTheme,
} from '../features/onboarding/onboardingLogic';
import type {
  InterestId,
  LanguagePreference,
  OnboardingCompletionPayload,
  ThemeMode,
} from '../features/onboarding/types';
import {
  deriveDisplayNameFromIdentifier,
  findAccountByIdentifier,
  generateSaltHex,
  hashPassword,
  normalizeIdentifier,
  verifyPasswordHash,
} from '../features/auth/authLogic';
import type {
  AuthAccount,
  AuthErrorCode,
  AuthSessionUser,
} from '../features/auth/types';
import { signOutFromFirebase, type GoogleUserProfile } from '../lib/firebase';
import { createInitialSettingsExtendedState } from '../features/settings/catalogData';
import { normalizeSettingsExtended } from '../features/settings/settingsLogic';
import type { SettingsExtendedState, SettingsTab } from '../features/settings/types';
import i18n from '../i18n';

interface WorkspaceState {
  activeView: NavView;
  activeAgentId: string;
  activeConversationId: string | null;
  selectedModelId: string;
  reasoningEffort: ReasoningEffort;
  selectedTargetId: ExecutionTarget['id'];
  selectedFolderId: string | null;
  composerDraft: string;
  composerAttachments: ChatAttachment[];
  agentsCollapsed: boolean;
  isGenerating: boolean;

  agents: Agent[];
  conversations: Conversation[];
  folders: WorkspaceFolder[];
  tasks: TaskItem[];
  library: LibraryItem[];
  skills: SkillItem[];
  memories: MemoryItem[];
  processedMemoryConversationIds: string[];
  sidebarLayout: SidebarLayoutConfig;
  homeLayout: HomeLayoutConfig;
  installedMarketIds: string[];
  settings: AppSettings;

  // Extended Tasks, Goals & Scheduled feature state
  workTasks: WorkTaskItem[];
  taskLabels: string[];
  goals: GoalItem[];
  scheduledTasks: ScheduledTaskItem[];
  nextTaskNumber: number;
  taskAgentTopics: TaskAgentTopic[];
  activeTaskAgentTopicId: string | null;
  taskDisplayOptions: TaskDisplayOptions;

  // Library module state
  libraryDocs: LibraryDoc[];
  knowledgeBases: KnowledgeBaseItem[];
  kbFolders: KnowledgeBaseFolder[];
  driveFiles: DriveFileItem[];
  libraryAttachments: LibraryAttachmentItem[];
  pageAgentTopics: PageAgentTopic[];
  librarySidebarWidth: number;
  librarySidebarCollapsed: boolean;
  pageAgentDrawerWidth: number;
  pageAgentDrawerOpen: boolean;
  myDocsPanelWidth: number;
  mainSidebarWidth: number;
  mainSidebarCollapsed: boolean;
  installedStorageIds: ExternalStorageProviderId[];
  storageChannels: Record<ExternalStorageProviderId, StorageChannelState>;
  installedAppIds: string[];
  installedMcpServers: InstalledMcpServer[];
  marketTab: MarketSidebarTab;
  highlightedIntegrationId: ExternalStorageProviderId | null;
  libraryLaunchTarget: 'drive-channels' | 'drive-all' | null;

  // Onboarding state (persisted)
  onboardingCompleted: boolean;
  preferredLanguage: LanguagePreference;
  themeMode: ThemeMode;
  telemetryOptIn: boolean;
  userInterests: InterestId[];
  activeSettingsTab: SettingsTab;
  settingsExtended: SettingsExtendedState;

  // Local authentication state (salted password hashes only; never plaintext)
  authUser: AuthSessionUser | null;
  authAccounts: AuthAccount[];
  isAuthOpen: boolean;

  // UI modal state (ephemeral, excluded from persist via partialize)
  isAddAgentOpen: boolean;
  isSearchOpen: boolean;
  isSettingsOpen: boolean;
  isHelpOpen: boolean;
  helpCenterTab: HelpCenterTab;
  isCustomizeSidebarOpen: boolean;
  isCustomizeHomeOpen: boolean;
  isMobileSidebarOpen: boolean;
  isTaskAgentDrawerOpen: boolean;
  toastMessage: string | null;

  setActiveView: (view: NavView) => void;
  selectAgent: (agentId: string) => void;
  openAgentPage: (agentId: string) => void;
  startAgentNewTopic: () => void;
  openAgentTopic: (conversationId: string) => void;
  renameConversation: (conversationId: string, title: string) => void;
  startNewChat: () => void;
  openConversation: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  setSelectedModelId: (modelId: string) => void;
  setReasoningEffort: (effort: ReasoningEffort) => void;
  setSelectedTargetId: (targetId: ExecutionTarget['id']) => void;
  setSelectedFolderId: (folderId: string | null) => void;
  addFolder: (name: string) => void;
  setComposerDraft: (draft: string) => void;
  addAttachment: (attachment: ChatAttachment) => void;
  removeAttachment: (id: string) => void;
  toggleAgentsCollapsed: () => void;
  sendMessage: (customPrompt?: string) => void;
  regenerateLastReply: () => void;

  createAgent: (agent: Omit<Agent, 'id'>) => void;
  updateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  deleteAgent: (agentId: string) => void;
  toggleInstallMarketAgent: (marketId: string) => void;

  addTask: (task: Omit<TaskItem, 'id'>) => void;
  toggleTaskStatus: (taskId: string) => void;
  deleteTask: (taskId: string) => void;

  addLibraryItem: (item: Omit<LibraryItem, 'id' | 'updatedAt'>) => void;
  deleteLibraryItem: (id: string) => void;
  useLibraryPrompt: (content: string) => void;

  toggleSkill: (id: string) => void;
  toggleSkillAgent: (skillId: string, agentId: string) => void;
  addSkill: (skill: Omit<SkillItem, 'id' | 'usageCount'>) => void;
  deleteSkill: (id: string) => void;
  useSkillInComposer: (skill: SkillItem) => void;

  addMemory: (item: Omit<MemoryItem, 'id' | 'updatedAt'>) => void;
  deleteMemory: (id: string) => void;
  clearMemoriesByLayer: (layer: MemoryLayer) => void;
  requestMemoryAnalysis: (range: MemoryAnalysisRange) => MemoryAnalysisResult;

  setSidebarLayout: (layout: SidebarLayoutConfig) => void;
  updateSidebarSections: (sections: SidebarSectionConfig[]) => void;
  updateHomeLayout: (partial: Partial<HomeLayoutConfig>) => void;
  applyHomePreset: (preset: HomePreset) => void;
  resetHomeLayout: () => void;
  openHelpCenter: (tab?: HelpCenterTab) => void;

  // Extended Tasks, Goals & Scheduled feature actions
  addWorkTask: (payload: {
    title: string;
    instruction: string;
    status: WorkTaskStatus;
    priority: WorkTaskPriority;
    labels: string[];
    projectId: string | null;
    agentId: string | null;
    attachments: ChatAttachment[];
    goalId?: string | null;
    modelId?: string | null;
    scheduleLabel?: string | null;
    acceptanceSummary?: string | null;
  }) => void;
  updateWorkTaskStatus: (id: string, status: WorkTaskStatus) => void;
  updateWorkTask: (id: string, partial: Partial<WorkTaskItem>) => void;
  addTaskSubtask: (taskId: string, title: string) => void;
  toggleTaskSubtask: (taskId: string, subtaskId: string) => void;
  deleteTaskSubtask: (taskId: string, subtaskId: string) => void;
  addTaskComment: (taskId: string, content: string, authorName: string) => void;
  runWorkTask: (taskId: string, authorName: string) => void;
  deleteWorkTask: (id: string) => void;
  addTaskLabel: (label: string) => void;
  addGoal: (
    payload: Omit<GoalItem, 'id' | 'key' | 'createdAt' | 'status' | 'completedRounds'>
  ) => void;
  updateGoal: (id: string, partial: Partial<GoalItem>) => void;
  updateGoalStatus: (id: string, status: GoalItem['status']) => void;
  addGoalActivity: (goalId: string, activity: Omit<GoalActivityItem, 'id' | 'createdAt'>) => void;
  addGoalFinding: (goalId: string, finding: Omit<GoalFindingItem, 'id' | 'createdAt'>) => void;
  deleteGoal: (id: string) => void;
  addScheduledTask: (
    payload: Omit<ScheduledTaskItem, 'id' | 'key' | 'createdAt' | 'enabled'>
  ) => void;
  toggleScheduledTask: (id: string) => void;
  deleteScheduledTask: (id: string) => void;
  setTaskDisplayOptions: (options: TaskDisplayOptions) => void;
  createTaskAgentTopic: () => void;
  selectTaskAgentTopic: (topicId: string) => void;
  sendTaskAgentMessage: (params: {
    content: string;
    agentId: string;
    modelId: string;
    webSearchMode: WebSearchMode;
    locale: 'ar' | 'en';
  }) => void;

  // Library module actions
  createLibraryDoc: (params?: { kbId?: string | null; title?: string; locale?: 'ar' | 'en' }) => string;
  updateLibraryDoc: (docId: string, partial: Partial<LibraryDoc>) => void;
  renameLibraryDoc: (docId: string, title: string) => void;
  duplicateLibraryDoc: (docId: string) => string | null;
  toggleFavoriteLibraryDoc: (docId: string) => void;
  deleteLibraryDoc: (docId: string) => void;
  restoreDocVersion: (docId: string, versionId: string) => void;
  createKnowledgeBase: (payload: {
    name: string;
    description: string;
    coverPresetId: string;
    customCoverUrl: string | null;
  }) => string;
  updateKnowledgeBase: (kbId: string, partial: Partial<KnowledgeBaseItem>) => void;
  toggleFavoriteKnowledgeBase: (kbId: string) => void;
  deleteKnowledgeBase: (kbId: string) => void;
  connectKbNotion: (kbId: string) => void;
  createKbFolder: (kbId: string, name: string) => void;
  addDriveFiles: (
    files: Array<{ name: string; size: number; type: string; previewUrl?: string }>,
    kbId: string | null,
    storageProvider?: StorageProviderId
  ) => void;
  deleteDriveFiles: (ids: string[]) => void;
  deleteLibraryAttachment: (id: string) => void;
  toggleInstallStorageIntegration: (providerId: ExternalStorageProviderId) => void;
  approveStorageChannelConsent: (providerId: ExternalStorageProviderId) => void;
  revokeStorageChannelConsent: (providerId: ExternalStorageProviderId) => void;
  syncStorageChannel: (providerId: ExternalStorageProviderId) => void;
  transferDriveFileAction: (payload: {
    fileId: string;
    targetProvider: StorageProviderId;
    mode: 'move' | 'copy';
  }) => void;
  setMarketTab: (tab: MarketSidebarTab) => void;
  toggleInstallMarketApp: (appId: string) => void;
  addCustomMcpServer: (draft: CustomMcpDraft) => { added: boolean; duplicate?: boolean };
  toggleMcpServer: (id: string) => void;
  deleteMcpServer: (id: string) => void;
  openMarketForStorageIntegration: (providerId?: ExternalStorageProviderId) => void;
  openLibraryDrive: (target?: 'drive-channels' | 'drive-all') => void;
  clearLibraryLaunchTarget: () => void;
  createPageAgentTopic: (docId: string) => string;
  sendPageAgentMessage: (payload: { docId: string; topicId: string | null; prompt: string; locale: 'ar' | 'en' }) => void;
  setLibrarySidebarWidth: (width: number) => void;
  setLibrarySidebarCollapsed: (collapsed: boolean) => void;
  setPageAgentDrawerWidth: (width: number) => void;
  setPageAgentDrawerOpen: (open: boolean) => void;
  setMyDocsPanelWidth: (width: number) => void;
  setMainSidebarWidth: (width: number) => void;
  setMainSidebarCollapsed: (collapsed: boolean) => void;

  updateSettings: (partial: Partial<AppSettings>) => void;
  setActiveSettingsTab: (tab: SettingsTab) => void;
  updateSettingsExtended: (partial: Partial<SettingsExtendedState>) => void;
  resetSettingsOnly: () => void;
  toggleUserInterest: (id: InterestId) => void;
  setTelemetryOptIn: (value: boolean) => void;
  setPreferredLanguage: (lang: LanguagePreference) => void;
  setThemeMode: (mode: ThemeMode) => void;
  completeOnboarding: (payload: OnboardingCompletionPayload) => void;
  reopenOnboarding: () => void;
  openAuth: () => void;
  closeAuth: () => void;
  registerAccount: (
    email: string,
    password: string,
    locale: 'ar' | 'en'
  ) => Promise<AuthErrorCode | null>;
  signInWithAccount: (
    identifier: string,
    password: string,
    locale: 'ar' | 'en'
  ) => Promise<AuthErrorCode | null>;
  resetAccountPassword: (payload: {
    email: string;
    newPassword: string;
  }) => Promise<AuthErrorCode | null>;
  signInWithGoogle: (
    user: GoogleUserProfile,
    locale: 'ar' | 'en',
    options?: { silent?: boolean }
  ) => void;
  signOut: (locale?: 'ar' | 'en') => void;

  setModal: (
    modal:
      | 'addAgent'
      | 'search'
      | 'settings'
      | 'help'
      | 'customizeSidebar'
      | 'customizeHome'
      | 'mobileSidebar'
      | 'taskAgentDrawer',
    open: boolean
  ) => void;
  showToast: (message: string) => void;
  clearToast: () => void;
  resetAllData: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  showNewStrip: true,
  showMascotBubble: true,
  fontSize: 'normal',
  enterToSend: true,
  displayName: 'مستخدم مساحة العمل',
};

let replyTimer: ReturnType<typeof setTimeout> | null = null;

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      activeView: 'home',
      activeAgentId: DEFAULT_AGENTS[0].id,
      activeConversationId: null,
      selectedModelId: DEFAULT_MODELS[0].id,
      reasoningEffort: 'high',
      selectedTargetId: 'local',
      selectedFolderId: null,
      composerDraft: '',
      composerAttachments: [],
      agentsCollapsed: false,
      isGenerating: false,

      agents: DEFAULT_AGENTS,
      conversations: [],
      folders: DEFAULT_FOLDERS,
      tasks: DEFAULT_TASKS,
      library: DEFAULT_LIBRARY,
      skills: DEFAULT_SKILLS,
      memories: [],
      processedMemoryConversationIds: [],
      sidebarLayout: cloneDefaultSidebarLayout(),
      homeLayout: cloneDefaultHomeLayout(),
      installedMarketIds: [],
      settings: DEFAULT_SETTINGS,
      ...createInitialTasksModuleState(),
      ...createInitialLibraryModuleState(),
      installedAppIds: [],
      installedMcpServers: [],
      marketTab: 'apps',
      highlightedIntegrationId: null,
      libraryLaunchTarget: null,

      onboardingCompleted: false,
      preferredLanguage: 'auto',
      themeMode: 'light',
      telemetryOptIn: false,
      userInterests: [],
      activeSettingsTab: 'profile',
      settingsExtended: createInitialSettingsExtendedState(),

      authUser: null,
      authAccounts: [],
      isAuthOpen: false,

      isAddAgentOpen: false,
      isSearchOpen: false,
      isSettingsOpen: false,
      isHelpOpen: false,
      helpCenterTab: 'docs',
      isCustomizeSidebarOpen: false,
      isCustomizeHomeOpen: false,
      isMobileSidebarOpen: false,
      isTaskAgentDrawerOpen: false,
      toastMessage: null,

      setActiveView: (view) =>
        set({
          activeView: view,
          isMobileSidebarOpen: false,
          ...(view === 'home' ? {} : {}),
        }),

      selectAgent: (agentId) => {
        const agent = get().agents.find((a) => a.id === agentId);
        if (!agent) return;
        set({
          activeAgentId: agent.id,
          selectedModelId: agent.defaultModelId,
          activeView: 'home',
          activeConversationId: null,
          isMobileSidebarOpen: false,
        });
      },

      openAgentPage: (agentId) => {
        const agent = get().agents.find((a) => a.id === agentId);
        if (!agent) return;
        set({
          activeAgentId: agent.id,
          selectedModelId: agent.defaultModelId,
          activeView: 'agent',
          activeConversationId: null,
          composerDraft: '',
          composerAttachments: [],
          isMobileSidebarOpen: false,
        });
      },

      startAgentNewTopic: () =>
        set({
          activeView: 'agent',
          activeConversationId: null,
          composerDraft: '',
          composerAttachments: [],
          isMobileSidebarOpen: false,
        }),

      openAgentTopic: (conversationId) => {
        const conv = get().conversations.find((c) => c.id === conversationId);
        if (!conv) return;
        set({
          activeView: 'agent',
          activeAgentId: conv.agentId,
          activeConversationId: conv.id,
          selectedModelId: conv.modelId,
          selectedFolderId: conv.folderId,
          selectedTargetId: conv.targetId,
          isSearchOpen: false,
          isMobileSidebarOpen: false,
        });
      },

      renameConversation: (conversationId, title) => {
        const clean = title.trim();
        if (!clean) return;
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === conversationId ? { ...c, title: clean } : c
          ),
        }));
      },

      startNewChat: () =>
        set({
          activeView: 'home',
          activeConversationId: null,
          composerDraft: '',
          composerAttachments: [],
          isMobileSidebarOpen: false,
        }),

      openConversation: (conversationId) => {
        const conv = get().conversations.find((c) => c.id === conversationId);
        if (!conv) return;
        set({
          activeView: 'home',
          activeConversationId: conv.id,
          activeAgentId: conv.agentId,
          selectedModelId: conv.modelId,
          selectedFolderId: conv.folderId,
          selectedTargetId: conv.targetId,
          isSearchOpen: false,
          isMobileSidebarOpen: false,
        });
      },

      deleteConversation: (conversationId) =>
        set((state) => ({
          conversations: state.conversations.filter((c) => c.id !== conversationId),
          activeConversationId:
            state.activeConversationId === conversationId ? null : state.activeConversationId,
        })),

      setSelectedModelId: (modelId) => set({ selectedModelId: modelId }),
      setReasoningEffort: (effort) => set({ reasoningEffort: effort }),
      setSelectedTargetId: (targetId) => set({ selectedTargetId: targetId }),
      setSelectedFolderId: (folderId) => set({ selectedFolderId: folderId }),

      addFolder: (name) => {
        const clean = name.trim();
        if (!clean) return;
        const folder: WorkspaceFolder = {
          id: createId('folder'),
          name: clean,
          path: `~/workspaces/${clean.replace(/\s+/g, '-').toLowerCase()}`,
        };
        set((state) => ({
          folders: [folder, ...state.folders],
          selectedFolderId: folder.id,
        }));
      },

      setComposerDraft: (draft) => set({ composerDraft: draft }),

      addAttachment: (attachment) =>
        set((state) => ({
          composerAttachments: [...state.composerAttachments, attachment],
        })),

      removeAttachment: (id) =>
        set((state) => ({
          composerAttachments: state.composerAttachments.filter((a) => a.id !== id),
        })),

      toggleAgentsCollapsed: () => set((state) => ({ agentsCollapsed: !state.agentsCollapsed })),

      sendMessage: (customPrompt) => {
        const state = get();
        const prompt = (customPrompt ?? state.composerDraft).trim();
        if (!prompt || state.isGenerating) return;

        const now = new Date().toISOString();
        const agent = state.agents.find((a) => a.id === state.activeAgentId) ?? state.agents[0];
        const model =
          DEFAULT_MODELS.find((m) => m.id === state.selectedModelId) ?? DEFAULT_MODELS[0];
        const folder = state.folders.find((f) => f.id === state.selectedFolderId) ?? null;
        const target =
          EXECUTION_TARGETS.find((t) => t.id === state.selectedTargetId) ?? EXECUTION_TARGETS[0];
        const activeSkills = state.skills.filter((s) => s.enabled).map((s) => s.name);

        const userMessage = {
          id: createId('msg'),
          role: 'user' as const,
          content: prompt,
          timestamp: now,
          modelId: model.id,
          agentId: agent.id,
          attachments:
            state.composerAttachments.length > 0 ? [...state.composerAttachments] : undefined,
        };

        let convId = state.activeConversationId;
        let nextConversations = [...state.conversations];

        if (!convId || !nextConversations.some((c) => c.id === convId)) {
          convId = createId('conv');
          const newConv: Conversation = {
            id: convId,
            title: buildConversationTitle(prompt),
            agentId: agent.id,
            modelId: model.id,
            folderId: folder?.id ?? null,
            targetId: target.id,
            messages: [userMessage],
            updatedAt: now,
          };
          nextConversations = [newConv, ...nextConversations];
        } else {
          nextConversations = nextConversations.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  modelId: model.id,
                  folderId: folder?.id ?? null,
                  targetId: target.id,
                  messages: [...c.messages, userMessage],
                  updatedAt: now,
                }
              : c
          );
        }

        set({
          activeView: state.activeView === 'agent' ? 'agent' : 'home',
          activeConversationId: convId,
          conversations: nextConversations,
          composerDraft: '',
          composerAttachments: [],
          isGenerating: true,
        });

        if (replyTimer) clearTimeout(replyTimer);
        const targetConvId = convId;
        replyTimer = setTimeout(() => {
          const replyContent = generateContextualReply({
            prompt,
            agent,
            model,
            folderName: folder?.name ?? null,
            targetLabel: target.label,
            activeSkills,
          });
          set((curr) => ({
            isGenerating: false,
            conversations: curr.conversations.map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    messages: [
                      ...c.messages,
                      {
                        id: createId('msg'),
                        role: 'assistant',
                        content: replyContent,
                        timestamp: new Date().toISOString(),
                        modelId: model.id,
                        agentId: agent.id,
                      },
                    ],
                    updatedAt: new Date().toISOString(),
                  }
                : c
            ),
          }));
        }, 550);
      },

      regenerateLastReply: () => {
        const state = get();
        const conv = state.conversations.find((c) => c.id === state.activeConversationId);
        if (!conv || state.isGenerating) return;
        const lastUser = [...conv.messages].reverse().find((m) => m.role === 'user');
        if (!lastUser) return;

        const agent = state.agents.find((a) => a.id === conv.agentId) ?? state.agents[0];
        const model = DEFAULT_MODELS.find((m) => m.id === conv.modelId) ?? DEFAULT_MODELS[0];
        const folder = state.folders.find((f) => f.id === conv.folderId) ?? null;
        const target =
          EXECUTION_TARGETS.find((t) => t.id === conv.targetId) ?? EXECUTION_TARGETS[0];
        const activeSkills = state.skills.filter((s) => s.enabled).map((s) => s.name);

        const trimmedMessages =
          conv.messages[conv.messages.length - 1]?.role === 'assistant'
            ? conv.messages.slice(0, -1)
            : conv.messages;

        set({
          isGenerating: true,
          conversations: state.conversations.map((c) =>
            c.id === conv.id ? { ...c, messages: trimmedMessages } : c
          ),
        });

        if (replyTimer) clearTimeout(replyTimer);
        replyTimer = setTimeout(() => {
          const replyContent = generateContextualReply({
            prompt: lastUser.content,
            agent,
            model,
            folderName: folder?.name ?? null,
            targetLabel: target.label,
            activeSkills,
          });
          set((curr) => ({
            isGenerating: false,
            conversations: curr.conversations.map((c) =>
              c.id === conv.id
                ? {
                    ...c,
                    messages: [
                      ...c.messages,
                      {
                        id: createId('msg'),
                        role: 'assistant',
                        content: replyContent,
                        timestamp: new Date().toISOString(),
                        modelId: model.id,
                        agentId: agent.id,
                      },
                    ],
                  }
                : c
            ),
          }));
        }, 450);
      },

      createAgent: (agentInput) => {
        const newAgent: Agent = {
          ...agentInput,
          id: createId('agent'),
        };
        set((state) => ({
          agents: [...state.agents, newAgent],
          activeAgentId: newAgent.id,
          selectedModelId: newAgent.defaultModelId,
          activeView: 'agent',
          activeConversationId: null,
          isAddAgentOpen: false,
          toastMessage: `تمت إضافة الوكيل «${newAgent.name}» بنجاح`,
        }));
      },

      updateAgent: (agentId, partial) =>
        set((state) => ({
          agents: state.agents.map((agent) =>
            agent.id === agentId ? { ...agent, ...partial } : agent
          ),
        })),

      deleteAgent: (agentId) =>
        set((state) => {
          const target = state.agents.find((a) => a.id === agentId);
          if (!target || target.isDefault) return state;
          const remaining = state.agents.filter((a) => a.id !== agentId);
          return {
            agents: remaining,
            activeAgentId:
              state.activeAgentId === agentId ? remaining[0].id : state.activeAgentId,
            installedMarketIds: target.fromMarketId
              ? state.installedMarketIds.filter((id) => id !== target.fromMarketId)
              : state.installedMarketIds,
            toastMessage: `تمت إزالة الوكيل «${target.name}»`,
          };
        }),

      toggleInstallMarketAgent: (marketId) => {
        const state = get();
        const item = MARKETPLACE_AGENTS.find((m) => m.id === marketId);
        if (!item) return;

        const isInstalled = state.installedMarketIds.includes(marketId);
        if (isInstalled) {
          const remainingAgents = state.agents.filter((a) => a.fromMarketId !== marketId);
          set({
            installedMarketIds: state.installedMarketIds.filter((id) => id !== marketId),
            agents: remainingAgents,
            activeAgentId: remainingAgents.some((a) => a.id === state.activeAgentId)
              ? state.activeAgentId
              : remainingAgents[0].id,
            toastMessage: `تم إلغاء تثبيت «${item.name}»`,
          });
        } else {
          const newAgent: Agent = {
            id: createId('agent'),
            name: item.name,
            role: item.category,
            instructions: item.instructions,
            color: item.color,
            defaultModelId: item.defaultModelId,
            greetingHint: item.greetingHint,
            fromMarketId: item.id,
          };
          set({
            installedMarketIds: [...state.installedMarketIds, marketId],
            agents: [...state.agents, newAgent],
            toastMessage: `تم تثبيت «${item.name}» وإضافته إلى قائمة الوكيل`,
          });
        }
      },

      addTask: (taskInput) =>
        set((state) => ({
          tasks: [{ ...taskInput, id: createId('task') }, ...state.tasks],
          toastMessage: 'تمت إضافة العنصر إلى المهام والأهداف',
        })),

      toggleTaskStatus: (taskId) =>
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id !== taskId) return t;
            const next = nextTaskStatus(t.status);
            return { ...t, status: next, progress: next === 'done' ? 100 : Math.min(t.progress, 50) };
          }),
        })),

      deleteTask: (taskId) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== taskId),
        })),

      addLibraryItem: (item) =>
        set((state) => ({
          library: [
            {
              ...item,
              id: createId('lib'),
              updatedAt: new Date().toISOString().slice(0, 10),
            },
            ...state.library,
          ],
          toastMessage: 'تم حفظ العنصر في المكتبة',
        })),

      deleteLibraryItem: (id) =>
        set((state) => ({
          library: state.library.filter((l) => l.id !== id),
        })),

      useLibraryPrompt: (content) =>
        set({
          activeView: 'home',
          activeConversationId: null,
          composerDraft: content,
          toastMessage: 'تم نسخ القالب إلى مربع المحادثة',
        }),

      toggleSkill: (id) =>
        set((state) => ({
          skills: state.skills.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
        })),

      toggleSkillAgent: (skillId, agentId) =>
        set((state) => ({
          skills: state.skills.map((s) => {
            if (s.id !== skillId) return s;
            const current = Array.isArray(s.agentIds) ? s.agentIds : [];
            const exists = current.includes(agentId);
            return {
              ...s,
              agentIds: exists ? current.filter((id) => id !== agentId) : [...current, agentId],
            };
          }),
        })),

      addSkill: (skill) =>
        set((state) => ({
          skills: [{ ...skill, id: createId('skill'), usageCount: 0 }, ...state.skills],
          toastMessage: 'تمت إضافة المهارة الجديدة',
        })),

      deleteSkill: (id) =>
        set((state) => ({
          skills: state.skills.filter((s) => s.id !== id),
        })),

      useSkillInComposer: (skill) =>
        set((state) => ({
          activeView: 'home',
          activeConversationId: null,
          composerDraft: skill.promptTemplate + ' ',
          skills: state.skills.map((s) =>
            s.id === skill.id ? { ...s, enabled: true, usageCount: s.usageCount + 1 } : s
          ),
        })),

      addMemory: (item) =>
        set((state) => ({
          memories: [
            {
              ...item,
              id: createId('mem'),
              updatedAt: new Date().toISOString().slice(0, 10),
            },
            ...state.memories,
          ],
          toastMessage: 'تم حفظ العنصر في الذاكرة',
        })),

      deleteMemory: (id) =>
        set((state) => ({
          memories: state.memories.filter((m) => m.id !== id),
        })),

      clearMemoriesByLayer: (layer) =>
        set((state) => ({
          memories: state.memories.filter((m) => resolveMemoryLayer(m) !== layer),
        })),

      requestMemoryAnalysis: (range) => {
        const state = useWorkspaceStore.getState();
        const result = analyzeConversationsForMemories(
          state.conversations,
          state.memories,
          range,
          state.processedMemoryConversationIds
        );
        if (result.newMemories.length > 0 || result.analyzedConversationIds.length > 0) {
          const today = new Date().toISOString().slice(0, 10);
          const created: MemoryItem[] = result.newMemories.map((draft) => ({
            ...draft,
            id: createId('mem'),
            updatedAt: today,
          }));
          set((prev) => ({
            memories: [...created, ...prev.memories],
            processedMemoryConversationIds: Array.from(
              new Set([
                ...prev.processedMemoryConversationIds,
                ...result.analyzedConversationIds,
              ])
            ),
          }));
        }
        return result;
      },

      setSidebarLayout: (layout) =>
        set({
          sidebarLayout: normalizeSidebarLayout(layout),
          isCustomizeSidebarOpen: false,
          toastMessage: 'تم تحديث تنظيم الشريط الجانبي',
        }),

      updateSidebarSections: (sections) =>
        set((state) => ({
          sidebarLayout: normalizeSidebarLayout({
            navItems: state.sidebarLayout.navItems,
            sections,
          }),
        })),

      updateHomeLayout: (partial) =>
        set((state) => ({
          homeLayout: normalizeHomeLayout({
            ...state.homeLayout,
            ...partial,
          }),
        })),

      applyHomePreset: (preset) =>
        set({
          homeLayout: resolveHomePreset(preset),
        }),

      resetHomeLayout: () =>
        set({
          homeLayout: cloneDefaultHomeLayout(),
        }),

      openHelpCenter: (tab = 'docs') =>
        set({
          helpCenterTab: tab,
          isHelpOpen: true,
        }),

      addWorkTask: (payload) =>
        set((state) => {
          const seq = state.nextTaskNumber;
          const now = new Date().toISOString();
          const newTask: WorkTaskItem = {
            id: createId('wtask'),
            key: formatTaskKey(seq, 'T'),
            title: payload.title,
            instruction: payload.instruction,
            status: payload.status,
            priority: payload.priority,
            labels: payload.labels,
            projectId: payload.projectId,
            agentId: payload.agentId,
            assigneeId: state.settings.displayName || 'user-local',
            creatorId: state.settings.displayName || 'user-local',
            attachments: payload.attachments,
            createdAt: now,
            dueDate: null,
            goalId: payload.goalId ?? null,
            modelId: payload.modelId ?? state.selectedModelId,
            scheduleLabel: payload.scheduleLabel ?? null,
            acceptanceSummary: payload.acceptanceSummary ?? null,
            verificationStatus: 'awaiting',
            starred: false,
            archived: false,
            subtasks: [],
            activities: [
              {
                id: createId('act'),
                kind: 'created',
                authorName: state.settings.displayName || 'You',
                createdAt: now,
              },
            ],
          };
          return {
            workTasks: [newTask, ...state.workTasks],
            nextTaskNumber: seq + 1,
          };
        }),

      updateWorkTaskStatus: (id, status) =>
        set((state) => ({
          workTasks: state.workTasks.map((task) =>
            task.id === id ? { ...task, status } : task
          ),
        })),

      updateWorkTask: (id, partial) =>
        set((state) => ({
          workTasks: state.workTasks.map((task) =>
            task.id === id ? { ...task, ...partial } : task
          ),
        })),

      addTaskSubtask: (taskId, title) =>
        set((state) => {
          const clean = title.trim();
          if (!clean) return state;
          return {
            workTasks: state.workTasks.map((task) =>
              task.id === taskId
                ? {
                    ...task,
                    subtasks: [
                      ...(task.subtasks ?? []),
                      { id: createId('sub'), title: clean, completed: false },
                    ],
                  }
                : task
            ),
          };
        }),

      toggleTaskSubtask: (taskId, subtaskId) =>
        set((state) => ({
          workTasks: state.workTasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: (task.subtasks ?? []).map((sub) =>
                    sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
                  ),
                }
              : task
          ),
        })),

      deleteTaskSubtask: (taskId, subtaskId) =>
        set((state) => ({
          workTasks: state.workTasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: (task.subtasks ?? []).filter((sub) => sub.id !== subtaskId),
                }
              : task
          ),
        })),

      addTaskComment: (taskId, content, authorName) =>
        set((state) => {
          const clean = content.trim();
          if (!clean) return state;
          const now = new Date().toISOString();
          return {
            workTasks: state.workTasks.map((task) =>
              task.id === taskId
                ? {
                    ...task,
                    activities: [
                      {
                        id: createId('act'),
                        kind: 'comment',
                        authorName,
                        summary: clean,
                        createdAt: now,
                      },
                      ...(task.activities ?? []),
                    ],
                  }
                : task
            ),
          };
        }),

      runWorkTask: (taskId, authorName) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            workTasks: state.workTasks.map((task) => {
              if (task.id !== taskId) return task;
              const existingRuns = (task.activities ?? []).filter((a) => a.kind === 'run').length;
              const runNumber = existingRuns + 1;
              const nextActivity = {
                id: createId('act'),
                kind: 'run' as const,
                authorName,
                agentId: task.agentId ?? state.activeAgentId,
                runNumber,
                status: 'pending_review' as const,
                summary: task.title,
                loopLabel: task.goalId ? 'Goal loop' : 'Manual run',
                durationLabel: '2s',
                verificationLabel: 'Awaiting verification',
                createdAt: now,
              };
              return {
                ...task,
                status: 'pending_review',
                verificationStatus: 'awaiting',
                activities: [nextActivity, ...(task.activities ?? [])],
              };
            }),
          };
        }),

      deleteWorkTask: (id) =>
        set((state) => ({
          workTasks: state.workTasks.filter((task) => task.id !== id),
        })),

      addTaskLabel: (label) =>
        set((state) => {
          const clean = label.trim();
          if (!clean) return state;
          if (state.taskLabels.some((item) => item.toLowerCase() === clean.toLowerCase())) {
            return state;
          }
          return {
            taskLabels: [...state.taskLabels, clean],
          };
        }),

      addGoal: (payload) =>
        set((state) => {
          const seq = state.goals.length + 1;
          const now = new Date().toISOString();
          const goal: GoalItem = {
            ...payload,
            id: createId('goal'),
            key: formatTaskKey(seq, 'G'),
            status: 'active',
            createdAt: now,
            updatedAt: now,
            completedRounds: 0,
            starred: false,
            targetMetric: null,
            findings: [],
            activities: [
              {
                id: createId('gact'),
                kind: 'question',
                authorName: state.settings.displayName || 'Workspace User',
                message: payload.title,
                createdAt: now,
              },
              {
                id: createId('gact'),
                kind: 'created',
                authorName: state.settings.displayName || 'Workspace User',
                message: payload.title,
                createdAt: now,
              },
            ],
          };
          return {
            goals: [goal, ...state.goals],
          };
        }),

      updateGoal: (id, partial) =>
        set((state) => ({
          goals: state.goals.map((g) =>
            g.id === id ? { ...g, ...partial, updatedAt: new Date().toISOString() } : g
          ),
        })),

      updateGoalStatus: (id, status) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            goals: state.goals.map((g) =>
              g.id === id
                ? {
                    ...g,
                    status,
                    updatedAt: now,
                    activities: [
                      {
                        id: createId('gact'),
                        kind: 'status',
                        authorName: state.settings.displayName || 'Workspace User',
                        message: status,
                        createdAt: now,
                      },
                      ...(g.activities ?? []),
                    ],
                  }
                : g
            ),
          };
        }),

      addGoalActivity: (goalId, activity) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            goals: state.goals.map((g) =>
              g.id === goalId
                ? {
                    ...g,
                    updatedAt: now,
                    activities: [
                      {
                        ...activity,
                        id: createId('gact'),
                        createdAt: now,
                      },
                      ...(g.activities ?? []),
                    ],
                  }
                : g
            ),
          };
        }),

      addGoalFinding: (goalId, finding) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            goals: state.goals.map((g) =>
              g.id === goalId
                ? {
                    ...g,
                    updatedAt: now,
                    findings: [
                      ...(g.findings ?? []),
                      {
                        ...finding,
                        id: createId('find'),
                        createdAt: now,
                      },
                    ],
                  }
                : g
            ),
          };
        }),

      deleteGoal: (id) =>
        set((state) => ({
          goals: state.goals.filter((g) => g.id !== id),
        })),

      addScheduledTask: (payload) =>
        set((state) => {
          const seq = state.scheduledTasks.length + 1;
          const item: ScheduledTaskItem = {
            ...payload,
            id: createId('sched'),
            key: formatTaskKey(seq, 'S'),
            enabled: true,
            createdAt: new Date().toISOString(),
          };
          return {
            scheduledTasks: [item, ...state.scheduledTasks],
          };
        }),

      toggleScheduledTask: (id) =>
        set((state) => ({
          scheduledTasks: state.scheduledTasks.map((item) =>
            item.id === id ? { ...item, enabled: !item.enabled } : item
          ),
        })),

      deleteScheduledTask: (id) =>
        set((state) => ({
          scheduledTasks: state.scheduledTasks.filter((item) => item.id !== id),
        })),

      setTaskDisplayOptions: (options) => set({ taskDisplayOptions: options }),

      createTaskAgentTopic: () =>
        set({
          activeTaskAgentTopicId: null,
        }),

      selectTaskAgentTopic: (topicId) =>
        set({
          activeTaskAgentTopicId: topicId,
        }),

      sendTaskAgentMessage: ({ content, agentId, modelId, webSearchMode, locale }) =>
        set((state) => {
          const clean = content.trim();
          if (!clean) return state;

          const now = new Date().toISOString();
          const agent = state.agents.find((a) => a.id === agentId) ?? state.agents[0];
          const model = DEFAULT_MODELS.find((m) => m.id === modelId) ?? DEFAULT_MODELS[0];

          const userMessage = {
            id: createId('tmsg'),
            role: 'user' as const,
            content: clean,
            agentId: agent.id,
            modelId: model.id,
            webSearchMode,
            timestamp: now,
          };

          const assistantMessage = {
            id: createId('tmsg'),
            role: 'assistant' as const,
            content: generateTaskAgentReply({
              prompt: clean,
              agentName: agent.name,
              modelLabel: model.label,
              webSearchMode,
              locale,
              taskCount: state.workTasks.length,
              goalCount: state.goals.length,
              scheduledCount: state.scheduledTasks.length,
            }),
            agentId: agent.id,
            modelId: model.id,
            webSearchMode,
            timestamp: now,
          };

          const existingId = state.activeTaskAgentTopicId;
          if (existingId && state.taskAgentTopics.some((t) => t.id === existingId)) {
            return {
              taskAgentTopics: state.taskAgentTopics.map((topic) =>
                topic.id === existingId
                  ? {
                      ...topic,
                      messages: [...topic.messages, userMessage, assistantMessage],
                      updatedAt: now,
                    }
                  : topic
              ),
            };
          }

          const newTopic: TaskAgentTopic = {
            id: createId('topic'),
            title: buildConversationTitle(clean),
            messages: [userMessage, assistantMessage],
            updatedAt: now,
          };

          return {
            activeTaskAgentTopicId: newTopic.id,
            taskAgentTopics: [newTopic, ...state.taskAgentTopics],
          };
        }),

      createLibraryDoc: (params) => {
        const kbId = params?.kbId ?? null;
        const locale = params?.locale ?? 'ar';
        const kb = kbId ? get().knowledgeBases.find((item) => item.id === kbId) : null;
        const now = new Date().toISOString();
        const title = params?.title ?? (locale === 'ar' ? 'بدون عنوان' : 'Untitled');
        const newDoc: LibraryDoc = {
          id: createId('ldoc'),
          title,
          content: '',
          locationLabel: kb ? kb.name : 'My docs',
          kbId,
          folderId: null,
          creator: 'Alaa',
          createdByMe: true,
          createdAt: now,
          updatedAt: now,
          favorite: false,
          fullWidth: false,
          visibility: 'private',
          views: 0,
          sizeBytes: 64,
          orderIndex: get().libraryDocs.length,
          versions: [
            {
              id: createId('ver'),
              savedAt: now,
              title,
              content: '',
              author: 'Alaa',
            },
          ],
        };
        set((state) => ({
          libraryDocs: [newDoc, ...state.libraryDocs],
        }));
        return newDoc.id;
      },

      updateLibraryDoc: (docId, partial) =>
        set((state) => ({
          libraryDocs: state.libraryDocs.map((doc) => {
            if (doc.id !== docId) return doc;
            const now = new Date().toISOString();
            const nextTitle = partial.title ?? doc.title;
            const nextContent = partial.content ?? doc.content;
            const contentChanged =
              partial.content !== undefined && partial.content !== doc.content;
            const nextSize = Math.max(64, new Blob([`${nextTitle}\n${nextContent}`]).size);
            const nextVersions = contentChanged && Math.abs(nextContent.length - doc.content.length) >= 24
              ? [
                  {
                    id: createId('ver'),
                    savedAt: now,
                    title: nextTitle,
                    content: nextContent,
                    author: doc.creator,
                  },
                  ...doc.versions.slice(0, 14),
                ]
              : doc.versions;
            return {
              ...doc,
              ...partial,
              updatedAt: now,
              sizeBytes: nextSize,
              versions: nextVersions,
            };
          }),
        })),

      renameLibraryDoc: (docId, title) => {
        const clean = title.trim();
        if (!clean) return;
        set((state) => ({
          libraryDocs: state.libraryDocs.map((doc) =>
            doc.id === docId ? { ...doc, title: clean, updatedAt: new Date().toISOString() } : doc
          ),
        }));
      },

      duplicateLibraryDoc: (docId) => {
        const orig = get().libraryDocs.find((d) => d.id === docId);
        if (!orig) return null;
        const now = new Date().toISOString();
        const copy: LibraryDoc = {
          ...orig,
          id: createId('ldoc'),
          title: `${orig.title} (Copy)`,
          createdAt: now,
          updatedAt: now,
          favorite: false,
          views: 0,
          orderIndex: get().libraryDocs.length,
          versions: [
            {
              id: createId('ver'),
              savedAt: now,
              title: `${orig.title} (Copy)`,
              content: orig.content,
              author: orig.creator,
            },
          ],
        };
        set((state) => ({
          libraryDocs: [copy, ...state.libraryDocs],
        }));
        return copy.id;
      },

      toggleFavoriteLibraryDoc: (docId) =>
        set((state) => ({
          libraryDocs: state.libraryDocs.map((doc) =>
            doc.id === docId ? { ...doc, favorite: !doc.favorite } : doc
          ),
        })),

      deleteLibraryDoc: (docId) =>
        set((state) => ({
          libraryDocs: state.libraryDocs.filter((doc) => doc.id !== docId),
          pageAgentTopics: state.pageAgentTopics.filter((topic) => topic.docId !== docId),
        })),

      restoreDocVersion: (docId, versionId) =>
        set((state) => ({
          libraryDocs: state.libraryDocs.map((doc) => {
            if (doc.id !== docId) return doc;
            const version = doc.versions.find((v) => v.id === versionId);
            if (!version) return doc;
            return {
              ...doc,
              title: version.title,
              content: version.content,
              updatedAt: new Date().toISOString(),
            };
          }),
        })),

      createKnowledgeBase: (payload) => {
        const now = new Date().toISOString();
        const kb: KnowledgeBaseItem = {
          id: createId('kb'),
          name: payload.name,
          description: payload.description,
          coverPresetId: payload.coverPresetId,
          customCoverUrl: payload.customCoverUrl,
          favorite: false,
          isAgentKb: false,
          createdAt: now,
          updatedAt: now,
          connectedSources: [],
        };
        set((state) => ({
          knowledgeBases: [kb, ...state.knowledgeBases],
        }));
        return kb.id;
      },

      updateKnowledgeBase: (kbId, partial) =>
        set((state) => ({
          knowledgeBases: state.knowledgeBases.map((kb) =>
            kb.id === kbId ? { ...kb, ...partial, updatedAt: new Date().toISOString() } : kb
          ),
        })),

      toggleFavoriteKnowledgeBase: (kbId) =>
        set((state) => ({
          knowledgeBases: state.knowledgeBases.map((kb) =>
            kb.id === kbId ? { ...kb, favorite: !kb.favorite } : kb
          ),
        })),

      deleteKnowledgeBase: (kbId) =>
        set((state) => ({
          knowledgeBases: state.knowledgeBases.filter((kb) => kb.id !== kbId),
          kbFolders: state.kbFolders.filter((f) => f.kbId !== kbId),
          libraryDocs: state.libraryDocs.filter((d) => d.kbId !== kbId),
          driveFiles: state.driveFiles.filter((f) => f.kbId !== kbId),
        })),

      connectKbNotion: (kbId) =>
        set((state) => ({
          knowledgeBases: state.knowledgeBases.map((kb) =>
            kb.id === kbId && !kb.connectedSources.includes('notion')
              ? { ...kb, connectedSources: [...kb.connectedSources, 'notion'], updatedAt: new Date().toISOString() }
              : kb
          ),
        })),

      createKbFolder: (kbId, name) => {
        const clean = name.trim();
        if (!clean) return;
        const folder: KnowledgeBaseFolder = {
          id: createId('kbf'),
          kbId,
          parentId: null,
          name: clean,
          createdAt: new Date().toISOString(),
          orderIndex: get().kbFolders.length,
        };
        set((state) => ({
          kbFolders: [...state.kbFolders, folder],
        }));
      },

      addDriveFiles: (files, kbId, storageProvider = 'axoz') => {
        const now = new Date().toISOString();
        const existingLen = get().driveFiles.length;
        const activeCreator = get().authUser?.displayName || get().settings.displayName || 'Alaa';
        const newItems: DriveFileItem[] = files.map((file, index) => {
          const category = inferDriveCategoryFromFile(file.name, file.type);
          const processingStatus =
            category === 'documents' || category === 'files' ? 'chunking' : 'ready';
          return {
            id: createId('dfile'),
            name: file.name,
            category,
            mimeType: file.type || 'application/octet-stream',
            sizeBytes: file.size || 0,
            createdAt: now,
            updatedAt: now,
            kbId,
            folderId: null,
            source: 'uploaded',
            storageProvider,
            creator: activeCreator,
            processingStatus,
            previewUrl: file.previewUrl,
            orderIndex: existingLen + index,
          };
        });
        set((state) => ({
          driveFiles: [...newItems, ...state.driveFiles],
        }));
      },

      deleteDriveFiles: (ids) =>
        set((state) => ({
          driveFiles: state.driveFiles.filter((f) => !ids.includes(f.id)),
        })),

      deleteLibraryAttachment: (id) =>
        set((state) => ({
          libraryAttachments: state.libraryAttachments.filter((a) => a.id !== id),
        })),

      toggleInstallStorageIntegration: (providerId) =>
        set((state) => {
          const isInstalled = state.installedStorageIds.includes(providerId);
          const meta = getProviderMeta(providerId);
          if (isInstalled) {
            return {
              installedStorageIds: state.installedStorageIds.filter((id) => id !== providerId),
              storageChannels: {
                ...state.storageChannels,
                [providerId]: {
                  ...state.storageChannels[providerId],
                  consentGranted: false,
                  connectedAt: null,
                  lastSyncedAt: null,
                },
              },
              toastMessage: `تم إلغاء تثبيت تكامل ${meta.nameAr}`,
            };
          }
          return {
            installedStorageIds: [...state.installedStorageIds, providerId],
            highlightedIntegrationId: providerId,
            toastMessage: `تم تثبيت ${meta.nameAr} — ارجع إلى درايف للموافقة على إظهار ملفاتك`,
          };
        }),

      approveStorageChannelConsent: (providerId) =>
        set((state) => {
          if (!state.installedStorageIds.includes(providerId)) return state;
          const now = new Date().toISOString();
          const hasSeeded = state.driveFiles.some((f) => f.storageProvider === providerId);
          const addedFiles = hasSeeded
            ? []
            : buildSampleFilesForProvider(providerId, state.driveFiles.length);
          const meta = getProviderMeta(providerId);
          return {
            storageChannels: {
              ...state.storageChannels,
              [providerId]: {
                ...state.storageChannels[providerId],
                consentGranted: true,
                connectedAt: now,
                lastSyncedAt: now,
              },
            },
            driveFiles: addedFiles.length > 0 ? [...addedFiles, ...state.driveFiles] : state.driveFiles,
            toastMessage: `تم تفعيل ${meta.nameAr} وإظهار ملفاتك في درايف`,
          };
        }),

      revokeStorageChannelConsent: (providerId) =>
        set((state) => {
          const meta = getProviderMeta(providerId);
          return {
            storageChannels: {
              ...state.storageChannels,
              [providerId]: {
                ...state.storageChannels[providerId],
                consentGranted: false,
                lastSyncedAt: null,
              },
            },
            toastMessage: `تم إيقاف صلاحية مزامنة ${meta.nameAr}`,
          };
        }),

      syncStorageChannel: (providerId) =>
        set((state) => ({
          storageChannels: {
            ...state.storageChannels,
            [providerId]: {
              ...state.storageChannels[providerId],
              lastSyncedAt: new Date().toISOString(),
            },
          },
          toastMessage: `تمت مزامنة ${getProviderMeta(providerId).nameAr}`,
        })),

      transferDriveFileAction: ({ fileId, targetProvider, mode }) =>
        set((state) => {
          const nextFiles = transferDriveFile({
            files: state.driveFiles,
            fileId,
            targetProvider,
            mode,
            newId: createId('dfile'),
          });
          const meta = getProviderMeta(targetProvider);
          return {
            driveFiles: nextFiles,
            toastMessage:
              mode === 'move'
                ? `تم نقل الملف إلى ${meta.nameAr}`
                : `تم نسخ الملف إلى ${meta.nameAr}`,
          };
        }),

      setMarketTab: (tab) => set({ marketTab: tab }),

      toggleInstallMarketApp: (appId) =>
        set((state) => {
          const exists = state.installedAppIds.includes(appId);
          return {
            installedAppIds: exists
              ? state.installedAppIds.filter((id) => id !== appId)
              : [...state.installedAppIds, appId],
          };
        }),

      addCustomMcpServer: (draft) => {
        const cleanId = draft.identifier.trim().toLowerCase();
        const existing = get().installedMcpServers.some(
          (srv) => srv.identifier.toLowerCase() === cleanId
        );
        if (existing) {
          return { added: false, duplicate: true };
        }
        const entry: InstalledMcpServer = {
          id: createId('mcp'),
          identifier: draft.identifier.trim(),
          name: draft.name.trim() || draft.identifier.trim(),
          url: draft.url.trim(),
          transport: draft.transport,
          authType: draft.authType,
          apiKeyHeader: draft.apiKeyHeader?.trim() || undefined,
          description: draft.description?.trim() || '',
          headers: draft.headers,
          timeoutMs: draft.timeoutMs,
          iconGlyph: draft.iconGlyph,
          iconBg: draft.iconBg,
          enabled: true,
          source: draft.source ?? 'custom',
          addedAt: new Date().toISOString().slice(0, 10),
        };
        set((state) => ({
          installedMcpServers: [entry, ...state.installedMcpServers],
        }));
        return { added: true };
      },

      toggleMcpServer: (id) =>
        set((state) => ({
          installedMcpServers: state.installedMcpServers.map((srv) =>
            srv.id === id ? { ...srv, enabled: !srv.enabled } : srv
          ),
        })),

      deleteMcpServer: (id) =>
        set((state) => ({
          installedMcpServers: state.installedMcpServers.filter((srv) => srv.id !== id),
        })),

      openMarketForStorageIntegration: (providerId) =>
        set({
          activeView: 'market',
          marketTab: 'integrations',
          highlightedIntegrationId: providerId ?? null,
        }),

      openLibraryDrive: (target = 'drive-channels') =>
        set({
          activeView: 'library',
          libraryLaunchTarget: target,
        }),

      clearLibraryLaunchTarget: () => set({ libraryLaunchTarget: null }),

      createPageAgentTopic: (docId) => {
        const topic: PageAgentTopic = {
          id: createId('ptopic'),
          docId,
          title: 'Topic',
          messages: [],
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          pageAgentTopics: [topic, ...state.pageAgentTopics],
        }));
        return topic.id;
      },

      sendPageAgentMessage: ({ docId, topicId, prompt, locale }) => {
        const clean = prompt.trim();
        if (!clean) return;
        const state = get();
        const doc = state.libraryDocs.find((d) => d.id === docId);
        const now = new Date().toISOString();
        const draft = generatePageAgentDraft({
          prompt: clean,
          docTitle: doc?.title ?? '',
          docContent: doc?.content ?? '',
          locale,
        });

        const userMsg = {
          id: createId('pmsg'),
          role: 'user' as const,
          content: clean,
          timestamp: now,
        };
        const assistantMsg = {
          id: createId('pmsg'),
          role: 'assistant' as const,
          content: draft.reply,
          timestamp: now,
          suggestedContent: draft.suggestedContent,
        };

        if (topicId && state.pageAgentTopics.some((t) => t.id === topicId)) {
          set({
            pageAgentTopics: state.pageAgentTopics.map((topic) =>
              topic.id === topicId
                ? {
                    ...topic,
                    title: topic.messages.length === 0 ? buildConversationTitle(clean) : topic.title,
                    messages: [...topic.messages, userMsg, assistantMsg],
                    updatedAt: now,
                  }
                : topic
            ),
          });
          return;
        }

        const newTopic: PageAgentTopic = {
          id: createId('ptopic'),
          docId,
          title: buildConversationTitle(clean),
          messages: [userMsg, assistantMsg],
          updatedAt: now,
        };
        set({
          pageAgentTopics: [newTopic, ...state.pageAgentTopics],
        });
      },

      setLibrarySidebarWidth: (width) => set({ librarySidebarWidth: width }),
      setLibrarySidebarCollapsed: (collapsed) => set({ librarySidebarCollapsed: collapsed }),
      setPageAgentDrawerWidth: (width) => set({ pageAgentDrawerWidth: width }),
      setPageAgentDrawerOpen: (open) => set({ pageAgentDrawerOpen: open }),
      setMyDocsPanelWidth: (width) => set({ myDocsPanelWidth: width }),
      setMainSidebarWidth: (width) => set({ mainSidebarWidth: width }),
      setMainSidebarCollapsed: (collapsed) => set({ mainSidebarCollapsed: collapsed }),

      updateSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial },
          ...(partial.theme ? { themeMode: partial.theme } : {}),
        })),

      setActiveSettingsTab: (tab) => set({ activeSettingsTab: tab }),

      updateSettingsExtended: (partial) =>
        set((state) => ({
          settingsExtended: {
            ...state.settingsExtended,
            ...partial,
          },
        })),

      resetSettingsOnly: () =>
        set((state) => ({
          settings: {
            ...DEFAULT_SETTINGS,
            displayName: state.settings.displayName,
          },
          themeMode: 'light',
          preferredLanguage: 'auto',
          telemetryOptIn: false,
          settingsExtended: {
            ...createInitialSettingsExtendedState(),
            profile: state.settingsExtended.profile,
            trashItems: state.settingsExtended.trashItems,
          },
        })),

      toggleUserInterest: (id) =>
        set((state) => ({
          userInterests: state.userInterests.includes(id)
            ? state.userInterests.filter((item) => item !== id)
            : [...state.userInterests, id],
        })),

      setTelemetryOptIn: (value) => set({ telemetryOptIn: value }),

      setPreferredLanguage: (lang) => {
        const browserLang =
          typeof navigator !== 'undefined' ? navigator.language : 'ar';
        const effective = resolveEffectiveLocale(lang, browserLang);
        i18n.changeLanguage(effective).catch(() => {});
        set({ preferredLanguage: lang });
      },

      setThemeMode: (mode) => {
        const prefersDark =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        const resolved = resolveEffectiveTheme(mode, Boolean(prefersDark));
        set((state) => ({
          themeMode: mode,
          settings: { ...state.settings, theme: resolved },
        }));
      },

      completeOnboarding: (payload) => {
        const browserLang =
          typeof navigator !== 'undefined' ? navigator.language : 'ar';
        const effectiveLocale = resolveEffectiveLocale(
          payload.preferredLanguage,
          browserLang
        );
        const prefersDark =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        const resolvedTheme = resolveEffectiveTheme(
          payload.themeMode,
          Boolean(prefersDark)
        );
        i18n.changeLanguage(effectiveLocale).catch(() => {});

        set((state) => {
          const addedAgents = buildAgentsFromTemplates(
            ONBOARDING_AGENT_TEMPLATES,
            payload.selectedTemplateIds,
            state.agents,
            effectiveLocale
          );
          const cleanName = normalizeDisplayName(payload.displayName);
          const nextName = cleanName || state.settings.displayName;
          const toastMessage =
            addedAgents.length > 0
              ? effectiveLocale === 'ar'
                ? `مرحباً بك في Zinok! تمت إضافة ${addedAgents.length} وكيل إلى قائمتك.`
                : `Welcome to Zinok! Added ${addedAgents.length} agent${addedAgents.length > 1 ? 's' : ''} to your list.`
              : effectiveLocale === 'ar'
                ? 'مرحباً بك في مساحة عمل Zinok!'
                : 'Welcome to your Zinok workspace!';

          return {
            onboardingCompleted: true,
            preferredLanguage: payload.preferredLanguage,
            themeMode: payload.themeMode,
            telemetryOptIn: payload.telemetryOptIn,
            userInterests: payload.interests,
            activeView: 'home',
            activeConversationId: null,
            agents: addedAgents.length > 0 ? [...state.agents, ...addedAgents] : state.agents,
            installedMarketIds: [
              ...new Set([
                ...state.installedMarketIds,
                ...addedAgents
                  .map((a) => a.fromMarketId)
                  .filter((id): id is string => Boolean(id)),
              ]),
            ],
            settings: {
              ...state.settings,
              displayName: nextName,
              theme: resolvedTheme,
            },
            toastMessage,
          };
        });
      },

      reopenOnboarding: () =>
        set({
          onboardingCompleted: false,
          isSettingsOpen: false,
          isMobileSidebarOpen: false,
        }),

      openAuth: () =>
        set({
          isAuthOpen: true,
          isSettingsOpen: false,
          isMobileSidebarOpen: false,
        }),

      closeAuth: () => set({ isAuthOpen: false }),

      registerAccount: async (email, password, locale) => {
        const normalizedEmail = normalizeIdentifier(email);
        const existing = findAccountByIdentifier(get().authAccounts, normalizedEmail);
        if (existing) return 'account_exists';

        const salt = generateSaltHex(16);
        const passwordHash = await hashPassword(password, salt);
        const now = new Date().toISOString();
        const derivedName = deriveDisplayNameFromIdentifier(normalizedEmail);
        const currentName = get().settings.displayName;
        const resolvedDisplayName =
          currentName && currentName !== 'مستخدم مساحة العمل'
            ? currentName
            : derivedName || normalizedEmail;

        const account: AuthAccount = {
          id: createId('acct'),
          email: normalizedEmail,
          displayName: resolvedDisplayName,
          passwordSalt: salt,
          passwordHash,
          createdAt: now,
        };
        const sessionUser: AuthSessionUser = {
          id: account.id,
          email: account.email,
          displayName: account.displayName,
          signedInAt: now,
          provider: 'local',
        };

        set((state) => ({
          authAccounts: [...state.authAccounts, account],
          authUser: sessionUser,
          isAuthOpen: false,
          onboardingCompleted: true,
          activeView: 'home',
          settings: {
            ...state.settings,
            displayName: account.displayName,
          },
          toastMessage:
            locale === 'ar'
              ? `تم إنشاء الحساب وتسجيل الدخول باسم ${account.displayName}`
              : `Account created. Welcome, ${account.displayName}!`,
        }));
        return null;
      },

      signInWithAccount: async (identifier, password, locale) => {
        const account = findAccountByIdentifier(get().authAccounts, identifier);
        if (!account) return 'account_not_found';

        const valid = await verifyPasswordHash(
          password,
          account.passwordSalt,
          account.passwordHash
        );
        if (!valid) return 'wrong_credentials';

        const sessionUser: AuthSessionUser = {
          id: account.id,
          email: account.email,
          displayName: account.displayName,
          signedInAt: new Date().toISOString(),
          provider: 'local',
        };

        set((state) => ({
          authUser: sessionUser,
          isAuthOpen: false,
          onboardingCompleted: true,
          activeView: 'home',
          settings: {
            ...state.settings,
            displayName: account.displayName,
          },
          toastMessage:
            locale === 'ar'
              ? `أهلاً بعودتك، ${account.displayName}!`
              : `Welcome back, ${account.displayName}!`,
        }));
        return null;
      },

      resetAccountPassword: async ({ email, newPassword }) => {
        const normalizedEmail = normalizeIdentifier(email);
        const account = findAccountByIdentifier(get().authAccounts, normalizedEmail);
        if (!account) return 'account_not_found';

        const salt = generateSaltHex(16);
        const passwordHash = await hashPassword(newPassword, salt);
        set((state) => ({
          authAccounts: state.authAccounts.map((entry) =>
            entry.id === account.id
              ? { ...entry, passwordSalt: salt, passwordHash }
              : entry
          ),
        }));
        return null;
      },

      signInWithGoogle: (user, locale, options) => {
        const displayName = user.displayName.trim() || user.email.split('@')[0] || user.email;
        const sessionUser: AuthSessionUser = {
          id: user.uid,
          email: user.email,
          displayName,
          signedInAt: new Date().toISOString(),
          provider: 'google',
          photoURL: user.photoURL,
        };

        set((state) => ({
          authUser: sessionUser,
          ...(options?.silent
            ? {}
            : {
                isAuthOpen: false,
                onboardingCompleted: true,
                activeView: 'home' as const,
                toastMessage:
                  locale === 'ar'
                    ? `أهلاً بك، ${displayName}! تم تسجيل الدخول بحساب Google.`
                    : `Welcome, ${displayName}! Signed in with Google.`,
              }),
          settings: {
            ...state.settings,
            displayName,
          },
        }));
      },

      signOut: (locale = 'ar') => {
        void signOutFromFirebase().catch(() => {});
        set({
          authUser: null,
          isSettingsOpen: false,
          isMobileSidebarOpen: false,
          isAuthOpen: true,
          toastMessage:
            locale === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Signed out successfully',
        });
      },

      setModal: (modal, open) => {
        if (modal === 'addAgent') set({ isAddAgentOpen: open });
        if (modal === 'search') set({ isSearchOpen: open });
        if (modal === 'settings') {
          if (open) {
            set({
              activeView: 'settings',
              activeSettingsTab: 'profile',
              isSettingsOpen: false,
              isMobileSidebarOpen: false,
              isSearchOpen: false,
            });
          } else {
            set({ isSettingsOpen: false });
          }
          return;
        }
        if (modal === 'help') set({ isHelpOpen: open });
        if (modal === 'customizeSidebar') set({ isCustomizeSidebarOpen: open });
        if (modal === 'customizeHome') set({ isCustomizeHomeOpen: open });
        if (modal === 'mobileSidebar') set({ isMobileSidebarOpen: open });
        if (modal === 'taskAgentDrawer') set({ isTaskAgentDrawerOpen: open });
      },

      showToast: (message) => set({ toastMessage: message }),
      clearToast: () => set({ toastMessage: null }),

      resetAllData: () => {
        void signOutFromFirebase().catch(() => {});
        return set({
          activeView: 'home',
          activeAgentId: DEFAULT_AGENTS[0].id,
          activeConversationId: null,
          selectedModelId: DEFAULT_MODELS[0].id,
          selectedTargetId: 'local',
          selectedFolderId: null,
          composerDraft: '',
          composerAttachments: [],
          agents: DEFAULT_AGENTS,
          conversations: [],
          folders: DEFAULT_FOLDERS,
          tasks: DEFAULT_TASKS,
          library: DEFAULT_LIBRARY,
          skills: DEFAULT_SKILLS,
          sidebarLayout: cloneDefaultSidebarLayout(),
          homeLayout: cloneDefaultHomeLayout(),
          installedMarketIds: [],
          settings: DEFAULT_SETTINGS,
          onboardingCompleted: false,
          preferredLanguage: 'auto',
          themeMode: 'light',
          telemetryOptIn: false,
          userInterests: [],
          authUser: null,
          authAccounts: [],
          isAuthOpen: false,
          ...createInitialTasksModuleState(),
          ...createInitialLibraryModuleState(),
          toastMessage: 'تمت استعادة البيانات الافتراضية',
        });
      },
    }),
    {
      name: 'axoz-workspace-v1',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<WorkspaceState>) ?? {};
        const tasksModule = normalizeTasksModuleState(
          persisted,
          createInitialTasksModuleState()
        );
        const libDefaults: LibraryModuleState = createInitialLibraryModuleState();
        const migratedAgents = Array.isArray(persisted.agents)
          ? persisted.agents.map((agent) =>
              agent.id === 'axoz' && (agent.name === 'Axoz' || agent.name === 'axoz')
                ? { ...agent, name: 'Zinok' }
                : agent
            )
          : currentState.agents;
        const migratedDriveFiles = Array.isArray(persisted.driveFiles)
          ? persisted.driveFiles.map((file) =>
              file.id === 'drive-notes-png' && file.name === 'axoz-notes.png'
                ? { ...file, name: 'zinok-notes.png' }
                : file
            )
          : libDefaults.driveFiles;
        const rawChannels = persisted.storageChannels
          ? { ...createInitialStorageChannels(), ...persisted.storageChannels }
          : libDefaults.storageChannels;
        const migratedChannels = {
          ...rawChannels,
          r2:
            rawChannels.r2?.accountLabel === 'axoz-media-bucket'
              ? { ...rawChannels.r2, accountLabel: 'zinok-media-bucket' }
              : rawChannels.r2,
          s3:
            rawChannels.s3?.accountLabel === 'eu-west-2 / axoz-archive'
              ? { ...rawChannels.s3, accountLabel: 'eu-west-2 / zinok-archive' }
              : rawChannels.s3,
        };
        return {
          ...currentState,
          ...persisted,
          ...tasksModule,
          agents: migratedAgents,
          libraryDocs: Array.isArray(persisted.libraryDocs) ? persisted.libraryDocs : libDefaults.libraryDocs,
          knowledgeBases: Array.isArray(persisted.knowledgeBases) ? persisted.knowledgeBases : libDefaults.knowledgeBases,
          kbFolders: Array.isArray(persisted.kbFolders) ? persisted.kbFolders : libDefaults.kbFolders,
          driveFiles: migratedDriveFiles,
          libraryAttachments: Array.isArray(persisted.libraryAttachments)
            ? persisted.libraryAttachments
            : libDefaults.libraryAttachments,
          pageAgentTopics: Array.isArray(persisted.pageAgentTopics)
            ? persisted.pageAgentTopics
            : libDefaults.pageAgentTopics,
          librarySidebarWidth:
            typeof persisted.librarySidebarWidth === 'number'
              ? persisted.librarySidebarWidth
              : libDefaults.librarySidebarWidth,
          librarySidebarCollapsed:
            typeof persisted.librarySidebarCollapsed === 'boolean'
              ? persisted.librarySidebarCollapsed
              : libDefaults.librarySidebarCollapsed,
          pageAgentDrawerWidth:
            typeof persisted.pageAgentDrawerWidth === 'number'
              ? persisted.pageAgentDrawerWidth
              : libDefaults.pageAgentDrawerWidth,
          pageAgentDrawerOpen:
            typeof persisted.pageAgentDrawerOpen === 'boolean'
              ? persisted.pageAgentDrawerOpen
              : libDefaults.pageAgentDrawerOpen,
          myDocsPanelWidth:
            typeof persisted.myDocsPanelWidth === 'number'
              ? persisted.myDocsPanelWidth
              : libDefaults.myDocsPanelWidth,
          mainSidebarWidth:
            typeof persisted.mainSidebarWidth === 'number'
              ? persisted.mainSidebarWidth
              : libDefaults.mainSidebarWidth,
          mainSidebarCollapsed:
            typeof persisted.mainSidebarCollapsed === 'boolean'
              ? persisted.mainSidebarCollapsed
              : libDefaults.mainSidebarCollapsed,
          installedStorageIds: Array.isArray(persisted.installedStorageIds)
            ? persisted.installedStorageIds
            : libDefaults.installedStorageIds,
          storageChannels: migratedChannels,
          installedAppIds: Array.isArray(persisted.installedAppIds)
            ? persisted.installedAppIds
            : [],
          installedMcpServers: Array.isArray(persisted.installedMcpServers)
            ? persisted.installedMcpServers
            : [],
          sidebarLayout: normalizeSidebarLayout(persisted.sidebarLayout),
          homeLayout: normalizeHomeLayout(persisted.homeLayout),
          onboardingCompleted:
            typeof persisted.onboardingCompleted === 'boolean'
              ? persisted.onboardingCompleted
              : false,
          preferredLanguage:
            persisted.preferredLanguage === 'ar' ||
            persisted.preferredLanguage === 'en' ||
            persisted.preferredLanguage === 'auto'
              ? persisted.preferredLanguage
              : 'auto',
          themeMode:
            persisted.themeMode === 'system' ||
            persisted.themeMode === 'light' ||
            persisted.themeMode === 'dark'
              ? persisted.themeMode
              : 'light',
          telemetryOptIn:
            typeof persisted.telemetryOptIn === 'boolean'
              ? persisted.telemetryOptIn
              : false,
          userInterests: Array.isArray(persisted.userInterests)
            ? persisted.userInterests
            : [],
          settingsExtended: normalizeSettingsExtended(persisted.settingsExtended),
          authUser: persisted.authUser ?? null,
          authAccounts: Array.isArray(persisted.authAccounts)
            ? persisted.authAccounts
            : [],
        };
      },
      partialize: (state) => ({
        activeAgentId: state.activeAgentId,
        selectedModelId: state.selectedModelId,
        reasoningEffort: state.reasoningEffort,
        selectedTargetId: state.selectedTargetId,
        selectedFolderId: state.selectedFolderId,
        agentsCollapsed: state.agentsCollapsed,
        agents: state.agents,
        conversations: state.conversations,
        folders: state.folders,
        tasks: state.tasks,
        library: state.library,
        skills: state.skills,
        memories: state.memories,
        processedMemoryConversationIds: state.processedMemoryConversationIds,
        sidebarLayout: state.sidebarLayout,
        homeLayout: state.homeLayout,
        installedMarketIds: state.installedMarketIds,
        settings: state.settings,
        workTasks: state.workTasks,
        taskLabels: state.taskLabels,
        goals: state.goals,
        scheduledTasks: state.scheduledTasks,
        nextTaskNumber: state.nextTaskNumber,
        taskAgentTopics: state.taskAgentTopics,
        activeTaskAgentTopicId: state.activeTaskAgentTopicId,
        taskDisplayOptions: state.taskDisplayOptions,
        libraryDocs: state.libraryDocs,
        knowledgeBases: state.knowledgeBases,
        kbFolders: state.kbFolders,
        driveFiles: state.driveFiles,
        libraryAttachments: state.libraryAttachments,
        pageAgentTopics: state.pageAgentTopics,
        librarySidebarWidth: state.librarySidebarWidth,
        librarySidebarCollapsed: state.librarySidebarCollapsed,
        pageAgentDrawerWidth: state.pageAgentDrawerWidth,
        pageAgentDrawerOpen: state.pageAgentDrawerOpen,
        myDocsPanelWidth: state.myDocsPanelWidth,
        mainSidebarWidth: state.mainSidebarWidth,
        mainSidebarCollapsed: state.mainSidebarCollapsed,
        installedStorageIds: state.installedStorageIds,
        storageChannels: state.storageChannels,
        installedAppIds: state.installedAppIds,
        installedMcpServers: state.installedMcpServers,
        onboardingCompleted: state.onboardingCompleted,
        preferredLanguage: state.preferredLanguage,
        themeMode: state.themeMode,
        telemetryOptIn: state.telemetryOptIn,
        userInterests: state.userInterests,
        settingsExtended: state.settingsExtended,
        authUser: state.authUser,
        authAccounts: state.authAccounts,
      }),
    }
  )
);
