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
  GenerationJobItem,
  LibraryItem,
  MemoryItem,
  NavView,
  SidebarLayoutConfig,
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
import { createInitialTasksModuleState } from '../features/tasks/seed';
import {
  formatTaskKey,
  generateTaskAgentReply,
  normalizeTasksModuleState,
} from '../features/tasks/tasksLogic';
import type {
  GoalItem,
  ScheduledTaskItem,
  TaskAgentTopic,
  TaskDisplayOptions,
  WebSearchMode,
  WorkTaskItem,
  WorkTaskPriority,
  WorkTaskStatus,
} from '../features/tasks/types';

interface WorkspaceState {
  activeView: NavView;
  activeAgentId: string;
  activeConversationId: string | null;
  selectedModelId: string;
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
  generationJobs: GenerationJobItem[];
  sidebarLayout: SidebarLayoutConfig;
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

  // UI modal state (ephemeral, excluded from persist via partialize)
  isAddAgentOpen: boolean;
  isSearchOpen: boolean;
  isSettingsOpen: boolean;
  isHelpOpen: boolean;
  isCustomizeSidebarOpen: boolean;
  isMobileSidebarOpen: boolean;
  isTaskAgentDrawerOpen: boolean;
  toastMessage: string | null;

  setActiveView: (view: NavView) => void;
  selectAgent: (agentId: string) => void;
  startNewChat: () => void;
  openConversation: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  setSelectedModelId: (modelId: string) => void;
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
  deleteAgent: (agentId: string) => void;
  toggleInstallMarketAgent: (marketId: string) => void;

  addTask: (task: Omit<TaskItem, 'id'>) => void;
  toggleTaskStatus: (taskId: string) => void;
  deleteTask: (taskId: string) => void;

  addLibraryItem: (item: Omit<LibraryItem, 'id' | 'updatedAt'>) => void;
  deleteLibraryItem: (id: string) => void;
  useLibraryPrompt: (content: string) => void;

  toggleSkill: (id: string) => void;
  addSkill: (skill: Omit<SkillItem, 'id' | 'usageCount'>) => void;
  deleteSkill: (id: string) => void;
  useSkillInComposer: (skill: SkillItem) => void;

  addMemory: (item: Omit<MemoryItem, 'id' | 'updatedAt'>) => void;
  deleteMemory: (id: string) => void;

  addGenerationJob: (item: Omit<GenerationJobItem, 'id' | 'createdAt' | 'status'>) => void;
  deleteGenerationJob: (id: string) => void;

  setSidebarLayout: (layout: SidebarLayoutConfig) => void;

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
  }) => void;
  updateWorkTaskStatus: (id: string, status: WorkTaskStatus) => void;
  deleteWorkTask: (id: string) => void;
  addTaskLabel: (label: string) => void;
  addGoal: (
    payload: Omit<GoalItem, 'id' | 'key' | 'createdAt' | 'status' | 'completedRounds'>
  ) => void;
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

  updateSettings: (partial: Partial<AppSettings>) => void;

  setModal: (
    modal:
      | 'addAgent'
      | 'search'
      | 'settings'
      | 'help'
      | 'customizeSidebar'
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
      memories: [
        {
          id: 'mem-1',
          title: 'تفضيل لغة الواجهة والتعليقات',
          content: 'الواجهة باللغتين العربية (RTL) والإنجليزية (LTR)، مع تعليقات كود قياسية بالإنجليزية.',
          category: 'تفضيل',
          updatedAt: '2026-12-29',
        },
        {
          id: 'mem-2',
          title: 'معمارية تعدد المستأجرين',
          content: 'يجب عزل كل مستأجر ومستخدم بالكامل في مفاتيح SWR وتخزين Zustand واستعلامات الخادم.',
          category: 'مشروع',
          updatedAt: '2026-12-29',
        },
      ],
      generationJobs: [
        {
          id: 'gen-1',
          prompt: 'وصف هيكل نظام تصميم نظيف بمساحات بيضاء واسعة ولمسة برتقالية هادئة',
          modelId: 'GPT Image 2',
          format: 'تصميم',
          aspectRatio: '16:9',
          status: 'مكتمل',
          createdAt: '2026-12-29',
        },
      ],
      sidebarLayout: cloneDefaultSidebarLayout(),
      installedMarketIds: [],
      settings: DEFAULT_SETTINGS,
      ...createInitialTasksModuleState(),

      isAddAgentOpen: false,
      isSearchOpen: false,
      isSettingsOpen: false,
      isHelpOpen: false,
      isCustomizeSidebarOpen: false,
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
          activeView: 'home',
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
          activeView: 'home',
          activeConversationId: null,
          isAddAgentOpen: false,
          toastMessage: `تمت إضافة الوكيل «${newAgent.name}» بنجاح`,
        }));
      },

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

      addGenerationJob: (item) =>
        set((state) => ({
          generationJobs: [
            {
              ...item,
              id: createId('gen'),
              status: 'مكتمل',
              createdAt: new Date().toISOString().slice(0, 10),
            },
            ...state.generationJobs,
          ],
          toastMessage: 'تم تسجيل طلب التوليد بنجاح',
        })),

      deleteGenerationJob: (id) =>
        set((state) => ({
          generationJobs: state.generationJobs.filter((g) => g.id !== id),
        })),

      setSidebarLayout: (layout) =>
        set({
          sidebarLayout: normalizeSidebarLayout(layout),
          isCustomizeSidebarOpen: false,
          toastMessage: 'تم تحديث تنظيم الشريط الجانبي',
        }),

      addWorkTask: (payload) =>
        set((state) => {
          const seq = state.nextTaskNumber;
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
            assigneeId: null,
            creatorId: 'user-local',
            attachments: payload.attachments,
            createdAt: new Date().toISOString(),
            dueDate: null,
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
          const goal: GoalItem = {
            ...payload,
            id: createId('goal'),
            key: formatTaskKey(seq, 'G'),
            status: 'active',
            createdAt: new Date().toISOString(),
            completedRounds: 0,
          };
          return {
            goals: [goal, ...state.goals],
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

      updateSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial },
        })),

      setModal: (modal, open) => {
        if (modal === 'addAgent') set({ isAddAgentOpen: open });
        if (modal === 'search') set({ isSearchOpen: open });
        if (modal === 'settings') set({ isSettingsOpen: open });
        if (modal === 'help') set({ isHelpOpen: open });
        if (modal === 'customizeSidebar') set({ isCustomizeSidebarOpen: open });
        if (modal === 'mobileSidebar') set({ isMobileSidebarOpen: open });
        if (modal === 'taskAgentDrawer') set({ isTaskAgentDrawerOpen: open });
      },

      showToast: (message) => set({ toastMessage: message }),
      clearToast: () => set({ toastMessage: null }),

      resetAllData: () =>
        set({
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
          installedMarketIds: [],
          settings: DEFAULT_SETTINGS,
          ...createInitialTasksModuleState(),
          toastMessage: 'تمت استعادة البيانات الافتراضية',
        }),
    }),
    {
      name: 'axoz-workspace-v1',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<WorkspaceState>) ?? {};
        const tasksModule = normalizeTasksModuleState(
          persisted,
          createInitialTasksModuleState()
        );
        return {
          ...currentState,
          ...persisted,
          ...tasksModule,
          sidebarLayout: normalizeSidebarLayout(persisted.sidebarLayout),
        };
      },
      partialize: (state) => ({
        activeAgentId: state.activeAgentId,
        selectedModelId: state.selectedModelId,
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
        generationJobs: state.generationJobs,
        sidebarLayout: state.sidebarLayout,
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
      }),
    }
  )
);
