/**
 * @file src/features/inbox/useInboxStore.ts
 * @description Persisted Zustand store slice for the Unified Customer Service & Omnichannel Inbox.
 * Keeps inbox CRM, orders, stores, team members, and AI agent delegation isolated and cleanly persisted.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '../../utils/workspaceLogic';
import {
  buildInboxCopilotReply,
  formatAgentChatLabel,
  resolveAgentAttribution,
} from './inboxLogic';
import { createInitialInboxModuleState, DEFAULT_INBOX_AGENT_ID } from './seed';
import type {
  AgentMission,
  ConversationPriority,
  ConversationStatus,
  CopilotThread,
  CopilotThreadCategory,
  CustomerAddress,
  CustomerCustomField,
  InboxAgentConfig,
  InboxChannelId,
  InboxConversation,
  InboxCustomer,
  InboxFolder,
  InboxMessage,
  InboxModuleState,
  InboxOrder,
  InboxSideDrawerTab,
  InboxTeamMember,
  MessageAuthorRole,
  OrderStatus,
} from './types';

interface InboxStoreState extends InboxModuleState {
  toast: string | null;
  clearToast: () => void;

  // Conversations
  createConversation: (payload: {
    customerId: string;
    channel: InboxChannelId;
    folderId?: string | null;
    initialMessage?: string;
  }) => string;
  deleteConversation: (conversationId: string) => void;
  markConversationRead: (conversationId: string) => void;
  updateConversationStatus: (conversationId: string, status: ConversationStatus) => void;
  updateConversationPriority: (conversationId: string, priority: ConversationPriority) => void;
  updateConversationFolder: (conversationId: string, folderId: string | null) => void;
  sendConversationMessage: (payload: {
    conversationId: string;
    role: MessageAuthorRole;
    content: string;
    agentId?: string;
    senderName?: string;
    mentionHandle?: string;
  }) => void;
  transferConversation: (payload: {
    conversationId: string;
    memberId: string;
    comment: string;
  }) => void;
  delegateAgentMission: (payload: {
    agentId: string;
    responsibleMemberId: string;
    targetType: 'conversation' | 'segment';
    targetId: string;
    targetLabel: string;
    goal: string;
    autoReply: boolean;
    sendOpeningMessage?: boolean;
  }) => AgentMission;
  completeMission: (missionId: string) => void;
  sendCopilotPrompt: (payload: {
    conversationId: string | null;
    prompt: string;
    agentId?: string;
    threadId?: string | null;
    scope?: 'general' | 'customer';
  }) => void;
  createCopilotThread: (payload: {
    conversationId: string | null;
    agentId: string;
    category?: CopilotThreadCategory;
    title?: string;
    scope?: 'general' | 'customer';
  }) => string;
  selectCopilotThread: (threadId: string | null) => void;
  updateCopilotThreadCategory: (threadId: string, category: CopilotThreadCategory) => void;
  toggleArchiveCopilotThread: (threadId: string) => void;
  deleteCopilotThread: (threadId: string) => void;

  // Customers
  addCustomer: (payload: {
    name: string;
    phone?: string;
    email?: string;
    city?: string;
    country?: string;
    tags?: string[];
  }) => string;
  updateCustomer: (customerId: string, partial: Partial<InboxCustomer>) => void;
  deleteCustomer: (customerId: string) => void;
  addCustomerNote: (customerId: string, content: string, authorName?: string) => void;
  updateCustomerNote: (customerId: string, noteId: string, content: string) => void;
  deleteCustomerNote: (customerId: string, noteId: string) => void;
  addCustomerCustomField: (
    customerId: string,
    field: Omit<CustomerCustomField, 'id'>
  ) => void;
  deleteCustomerCustomField: (customerId: string, fieldId: string) => void;
  linkCustomerChannel: (
    customerId: string,
    channel: InboxChannelId,
    handle: string
  ) => void;
  addCustomerAddress: (
    customerId: string,
    address: Omit<CustomerAddress, 'id'>
  ) => void;
  deleteCustomerAddress: (customerId: string, addressId: string) => void;
  toggleCustomerPreference: (
    customerId: string,
    key: keyof InboxCustomer['preferences']
  ) => void;

  // Orders & Connected Stores
  createOrder: (payload: {
    customerId: string;
    storeId: string | null;
    productName: string;
    variant: string;
    quantity: number;
    totalAmount: number;
    trackingNumber?: string;
    shippingAddress: string;
    shippingCity: string;
    phone?: string;
    email?: string;
    country?: string;
    notes?: string;
    saveCustomerForAutofill?: boolean;
  }) => InboxOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  deleteOrder: (orderId: string) => void;
  toggleStoreConnection: (storeId: string) => void;

  // Settings (Team, Agents, Folders, Quick Replies)
  addTeamMember: (payload: {
    name: string;
    role: string;
    handle: string;
    assignedAgentId?: string | null;
  }) => InboxTeamMember;
  deleteTeamMember: (memberId: string) => void;
  addInboxAgent: (payload: {
    name: string;
    responsibleMemberId: string | null;
    autoReplyEnabled?: boolean;
    systemGoal?: string;
    source?: 'default' | 'workspace' | 'custom';
    workspaceAgentId?: string;
    color?: string;
  }) => InboxAgentConfig;
  hostWorkspaceAgent: (payload: {
    workspaceAgentId: string;
    name: string;
    color: string;
    systemGoal: string;
    responsibleMemberId: string | null;
  }) => InboxAgentConfig;
  updateInboxAgent: (agentId: string, partial: Partial<InboxAgentConfig>) => void;
  deleteInboxAgent: (agentId: string) => void;
  addInboxFolder: (name: string, color?: string) => InboxFolder;
  deleteInboxFolder: (folderId: string) => void;
  addQuickReply: (title: string, body: string) => void;

  // Layout
  setInboxNavWidth: (width: number) => void;
  setInboxNavCollapsed: (collapsed: boolean) => void;
  setInboxListWidth: (width: number) => void;
  setInboxAgentDrawerWidth: (width: number) => void;
  setInboxAgentDrawerOpen: (open: boolean) => void;
  setInboxSideDrawerTab: (tab: InboxSideDrawerTab) => void;
  setInboxChatSideSwapped: (swapped: boolean) => void;
}

const AVATAR_PALETTE = ['#FF6700', '#1d78f2', '#10b981', '#8b5cf6', '#e1306c', '#0891b2'];

export const useInboxStore = create<InboxStoreState>()(
  persist(
    (set, get) => ({
      ...createInitialInboxModuleState(),
      toast: null,
      clearToast: () => set({ toast: null }),

      createConversation: ({ customerId, channel, folderId = null, initialMessage }) => {
        const id = createId('conv');
        const now = new Date().toISOString();
        const customer = get().inboxCustomers.find((c) => c.id === customerId);
        const messages: InboxMessage[] = initialMessage?.trim()
          ? [
              {
                id: createId('msg'),
                conversationId: id,
                role: 'customer',
                senderName: customer?.name ?? 'عميل',
                content: initialMessage.trim(),
                createdAt: now,
              },
            ]
          : [];

        const newConv: InboxConversation = {
          id,
          customerId,
          channel,
          status: 'open',
          priority: 'normal',
          folderId,
          assignedMemberId: get().inboxTeamMembers[0]?.id ?? null,
          assignedAgentId: get().inboxAgents[0]?.id ?? null,
          unreadCount: messages.length,
          messages,
          copilotMessages: [],
          updatedAt: now,
        };

        set((state) => ({
          inboxConversations: [newConv, ...state.inboxConversations],
          toast: 'تم إنشاء المحادثة بنجاح',
        }));
        return id;
      },

      deleteConversation: (conversationId) =>
        set((state) => ({
          inboxConversations: state.inboxConversations.filter((c) => c.id !== conversationId),
          toast: 'تم حذف المحادثة',
        })),

      markConversationRead: (conversationId) =>
        set((state) => ({
          inboxConversations: state.inboxConversations.map((c) =>
            c.id === conversationId && c.unreadCount > 0 ? { ...c, unreadCount: 0 } : c
          ),
        })),

      updateConversationStatus: (conversationId, status) =>
        set((state) => ({
          inboxConversations: state.inboxConversations.map((c) =>
            c.id === conversationId ? { ...c, status } : c
          ),
        })),

      updateConversationPriority: (conversationId, priority) =>
        set((state) => ({
          inboxConversations: state.inboxConversations.map((c) =>
            c.id === conversationId ? { ...c, priority } : c
          ),
        })),

      updateConversationFolder: (conversationId, folderId) =>
        set((state) => ({
          inboxConversations: state.inboxConversations.map((c) =>
            c.id === conversationId ? { ...c, folderId } : c
          ),
        })),

      sendConversationMessage: ({
        conversationId,
        role,
        content,
        agentId,
        senderName,
        mentionHandle,
      }) => {
        const clean = content.trim();
        if (!clean) return;
        const now = new Date().toISOString();
        const state = get();
        const conv = state.inboxConversations.find((c) => c.id === conversationId);
        if (!conv) return;

        const customer = state.inboxCustomers.find((c) => c.id === conv.customerId);
        const activeAgent =
          state.inboxAgents.find((a) => a.id === (agentId ?? conv.assignedAgentId)) ??
          state.inboxAgents[0];
        const attribution = resolveAgentAttribution(activeAgent, state.inboxTeamMembers);

        const agentChatLabel = formatAgentChatLabel(attribution.responsibleMemberName);
        const msg: InboxMessage = {
          id: createId('msg'),
          conversationId,
          role,
          content: clean,
          createdAt: now,
          senderName:
            role === 'customer'
              ? customer?.name ?? 'عميل'
              : role === 'agent'
                ? agentChatLabel
                : senderName ?? state.inboxTeamMembers[0]?.name ?? 'علاء عادل',
          ...(role === 'agent'
            ? {
                agentId: activeAgent?.id,
                agentName: attribution.agentName,
                responsibleMemberId: attribution.responsibleMemberId,
                responsibleMemberName: attribution.responsibleMemberName,
              }
            : {}),
          ...(mentionHandle ? { mentionHandle } : {}),
        };

        set((prev) => ({
          inboxConversations: prev.inboxConversations.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: [...c.messages, msg],
                  updatedAt: now,
                  unreadCount: 0,
                }
              : c
          ),
          inboxCustomers:
            role === 'customer' && customer
              ? prev.inboxCustomers.map((cu) =>
                  cu.id === customer.id
                    ? {
                        ...cu,
                        activities: [
                          { id: createId('act'), text: clean.slice(0, 60), createdAt: now },
                          ...cu.activities,
                        ].slice(0, 20),
                      }
                    : cu
                )
              : prev.inboxCustomers,
        }));
      },

      transferConversation: ({ conversationId, memberId, comment }) => {
        const state = get();
        const member = state.inboxTeamMembers.find((m) => m.id === memberId);
        if (!member) return;
        const now = new Date().toISOString();
        const handleDisplay = `\u202A${member.handle}\u202C`;
        const noteText = comment.trim()
          ? `تم تحويل المحادثة إلى ${member.name} (${handleDisplay}): ${comment.trim()}`
          : `تم تحويل المحادثة إلى ${member.name} (${handleDisplay}).`;

        const noteMsg: InboxMessage = {
          id: createId('msg'),
          conversationId,
          role: 'note',
          senderName: state.inboxTeamMembers[0]?.name ?? 'علاء عادل',
          content: noteText,
          mentionHandle: member.handle,
          createdAt: now,
        };

        set((prev) => ({
          inboxConversations: prev.inboxConversations.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  assignedMemberId: member.id,
                  assignedAgentId: member.assignedAgentId ?? c.assignedAgentId,
                  messages: [...c.messages, noteMsg],
                  updatedAt: now,
                }
              : c
          ),
          toast: `تم تحويل المحادثة إلى ${member.name}`,
        }));
      },

      delegateAgentMission: ({
        agentId,
        responsibleMemberId,
        targetType,
        targetId,
        targetLabel,
        goal,
        autoReply,
        sendOpeningMessage,
      }) => {
        const state = get();
        const agent = state.inboxAgents.find((a) => a.id === agentId);
        const member = state.inboxTeamMembers.find((m) => m.id === responsibleMemberId);
        const now = new Date().toISOString();

        const mission: AgentMission = {
          id: createId('mission'),
          agentId,
          responsibleMemberId,
          targetType,
          targetId,
          targetLabel,
          goal: goal.trim(),
          status: 'active',
          autoReply,
          createdAt: now,
        };

        set((prev) => ({
          inboxMissions: [mission, ...prev.inboxMissions],
          inboxConversations:
            targetType === 'conversation'
              ? prev.inboxConversations.map((c) => {
                  if (c.id !== targetId) return c;
                  const label = formatAgentChatLabel(member?.name ?? 'Team');
                  const noteMsg: InboxMessage = {
                    id: createId('msg'),
                    conversationId: c.id,
                    role: 'note',
                    senderName: member?.name ?? 'علاء عادل',
                    mentionHandle: member?.handle,
                    content: `تم توكيل \u2066${label}\u2069 بمهمة: ${goal.trim()}`,
                    createdAt: now,
                  };
                  // Never auto-send AI messages to customers — drafts are inserted into the composer for human review.
                  void sendOpeningMessage;
                  return {
                    ...c,
                    assignedAgentId: agentId,
                    assignedMemberId: responsibleMemberId,
                    messages: [...c.messages, noteMsg],
                    updatedAt: now,
                  };
                })
              : prev.inboxConversations,
          toast: `تم توكيل ${agent?.name ?? 'الوكيل'} بنجاح`,
        }));

        return mission;
      },

      completeMission: (missionId) =>
        set((state) => ({
          inboxMissions: state.inboxMissions.map((m) =>
            m.id === missionId ? { ...m, status: 'completed' } : m
          ),
          toast: 'تم إكمال مهمة الوكيل',
        })),

      sendCopilotPrompt: ({ conversationId, prompt, agentId, threadId, scope }) => {
        const clean = prompt.trim();
        if (!clean) return;
        const state = get();
        const resolvedScope = scope ?? (conversationId ? 'customer' : 'general');
        const effectiveConvId = resolvedScope === 'general' ? null : conversationId;
        const conv = effectiveConvId
          ? state.inboxConversations.find((c) => c.id === effectiveConvId)
          : undefined;
        const customer = conv
          ? state.inboxCustomers.find((c) => c.id === conv.customerId)
          : undefined;
        const agent =
          state.inboxAgents.find((a) => a.id === (agentId ?? conv?.assignedAgentId)) ??
          state.inboxAgents[0];
        const replyText = buildInboxCopilotReply(
          clean,
          customer,
          conv,
          state.inboxOrders,
          agent?.name ?? 'Zinok Customer'
        );
        const now = new Date().toISOString();
        const userMsg = {
          id: createId('cp-u'),
          conversationId: effectiveConvId,
          role: 'user' as const,
          content: clean,
          createdAt: now,
        };
        const assistantMsg = {
          id: createId('cp-a'),
          conversationId: effectiveConvId,
          role: 'assistant' as const,
          agentName: agent?.name ?? 'Zinok Customer',
          content: replyText,
          createdAt: new Date(Date.now() + 200).toISOString(),
        };

        const targetThreadId =
          threadId ??
          state.inboxCopilotThreads.find(
            (t) =>
              !t.archived &&
              t.id === state.inboxActiveCopilotThreadId &&
              (resolvedScope === 'general'
                ? t.scope === 'general' || t.conversationId === null
                : t.conversationId === effectiveConvId)
          )?.id ??
          null;

        set((prev) => {
          const existing = targetThreadId
            ? prev.inboxCopilotThreads.find((t) => t.id === targetThreadId)
            : undefined;

          if (existing) {
            return {
              inboxActiveCopilotThreadId: existing.id,
              inboxCopilotThreads: prev.inboxCopilotThreads.map((t) =>
                t.id === existing.id
                  ? {
                      ...t,
                      title:
                        t.messages.length === 0
                          ? clean.slice(0, 38) + (clean.length > 38 ? '...' : '')
                          : t.title,
                      updatedAt: now,
                      messages: [...t.messages, userMsg, assistantMsg],
                    }
                  : t
              ),
              inboxConversations: effectiveConvId
                ? prev.inboxConversations.map((c) =>
                    c.id === effectiveConvId
                      ? { ...c, copilotMessages: [...c.copilotMessages, userMsg, assistantMsg] }
                      : c
                  )
                : prev.inboxConversations,
            };
          }

          const newThread: CopilotThread = {
            id: createId('cp-th'),
            title: clean.slice(0, 38) + (clean.length > 38 ? '...' : ''),
            conversationId: effectiveConvId,
            scope: resolvedScope,
            agentId: agent?.id ?? DEFAULT_INBOX_AGENT_ID,
            category:
              resolvedScope === 'general'
                ? 'general'
                : clean.includes('طلب') || clean.includes('شحن')
                  ? 'orders'
                  : clean.includes('صفقة') || clean.includes('خصم') || clean.includes('سعر')
                    ? 'sales'
                    : 'support',
            archived: false,
            createdAt: now,
            updatedAt: now,
            messages: [userMsg, assistantMsg],
          };

          return {
            inboxActiveCopilotThreadId: newThread.id,
            inboxCopilotThreads: [newThread, ...prev.inboxCopilotThreads],
            inboxConversations: effectiveConvId
              ? prev.inboxConversations.map((c) =>
                  c.id === effectiveConvId
                    ? { ...c, copilotMessages: [...c.copilotMessages, userMsg, assistantMsg] }
                    : c
                )
              : prev.inboxConversations,
          };
        });
      },

      createCopilotThread: ({ conversationId, agentId, category, title, scope }) => {
        const id = createId('cp-th');
        const now = new Date().toISOString();
        const resolvedScope = scope ?? (conversationId ? 'customer' : 'general');
        const effectiveConvId = resolvedScope === 'general' ? null : conversationId;
        const conv = effectiveConvId
          ? get().inboxConversations.find((c) => c.id === effectiveConvId)
          : null;
        const cust = conv
          ? get().inboxCustomers.find((c) => c.id === conv.customerId)
          : null;

        const thread: CopilotThread = {
          id,
          title:
            title?.trim() ||
            (resolvedScope === 'general'
              ? 'جلسة استشارة عامة جديدة'
              : cust
                ? `متابعة عميل — ${cust.name}`
                : 'محادثة وكيل جديدة'),
          conversationId: effectiveConvId,
          scope: resolvedScope,
          agentId,
          category: category ?? (resolvedScope === 'general' ? 'general' : 'support'),
          archived: false,
          createdAt: now,
          updatedAt: now,
          messages: [],
        };

        set((state) => ({
          inboxCopilotThreads: [thread, ...state.inboxCopilotThreads],
          inboxActiveCopilotThreadId: id,
        }));
        return id;
      },

      selectCopilotThread: (threadId) => set({ inboxActiveCopilotThreadId: threadId }),

      updateCopilotThreadCategory: (threadId, category) =>
        set((state) => ({
          inboxCopilotThreads: state.inboxCopilotThreads.map((t) =>
            t.id === threadId ? { ...t, category } : t
          ),
          toast: 'تم تحديث تصنيف المحادثة',
        })),

      toggleArchiveCopilotThread: (threadId) =>
        set((state) => {
          const target = state.inboxCopilotThreads.find((t) => t.id === threadId);
          const nextArchived = !target?.archived;
          return {
            inboxCopilotThreads: state.inboxCopilotThreads.map((t) =>
              t.id === threadId ? { ...t, archived: nextArchived } : t
            ),
            inboxActiveCopilotThreadId:
              nextArchived && state.inboxActiveCopilotThreadId === threadId
                ? null
                : state.inboxActiveCopilotThreadId,
            toast: nextArchived ? 'تم نقل المحادثة إلى الأرشيف' : 'تمت استعادة المحادثة',
          };
        }),

      deleteCopilotThread: (threadId) =>
        set((state) => ({
          inboxCopilotThreads: state.inboxCopilotThreads.filter((t) => t.id !== threadId),
          inboxActiveCopilotThreadId:
            state.inboxActiveCopilotThreadId === threadId
              ? null
              : state.inboxActiveCopilotThreadId,
          toast: 'تم حذف محادثة الوكيل',
        })),

      addCustomer: ({ name, phone = '', email = '', city = '', country = '', tags = [] }) => {
        const id = createId('cust');
        const cleanName = name.trim();
        const color = AVATAR_PALETTE[get().inboxCustomers.length % AVATAR_PALETTE.length];
        const customer: InboxCustomer = {
          id,
          name: cleanName,
          phone: phone.trim(),
          email: email.trim(),
          city: city.trim(),
          country: country.trim(),
          language: 'ar',
          timezone: 'Africa/Cairo',
          tier: 'standard',
          tags: tags.filter(Boolean),
          joinedAt: new Date().toISOString().slice(0, 10),
          avatarColor: color,
          customFields: [],
          linkedChannels: phone.trim()
            ? [{ id: createId('lc'), channel: 'whatsapp', handle: phone.trim() }]
            : [],
          preferences: {
            marketing: false,
            whatsappNotifications: true,
            emailUpdates: false,
          },
          addresses: [],
          notes: [],
          activities: [
            {
              id: createId('act'),
              text: 'تم إنشاء ملف العميل',
              createdAt: new Date().toISOString(),
            },
          ],
        };

        set((state) => ({
          inboxCustomers: [customer, ...state.inboxCustomers],
          toast: `تمت إضافة العميل ${cleanName}`,
        }));
        return id;
      },

      updateCustomer: (customerId, partial) =>
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId ? { ...c, ...partial } : c
          ),
          toast: 'تم تحديث بيانات العميل',
        })),

      deleteCustomer: (customerId) =>
        set((state) => ({
          inboxCustomers: state.inboxCustomers.filter((c) => c.id !== customerId),
          inboxConversations: state.inboxConversations.filter(
            (conv) => conv.customerId !== customerId
          ),
          inboxOrders: state.inboxOrders.filter((ord) => ord.customerId !== customerId),
          toast: 'تم حذف ملف العميل',
        })),

      addCustomerNote: (customerId, content, authorName) => {
        const clean = content.trim();
        if (!clean) return;
        const now = new Date().toISOString();
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  notes: [
                    {
                      id: createId('note'),
                      content: clean,
                      authorName: authorName ?? state.inboxTeamMembers[0]?.name ?? 'علاء عادل',
                      createdAt: now,
                    },
                    ...c.notes,
                  ],
                }
              : c
          ),
        }));
      },

      updateCustomerNote: (customerId, noteId, content) => {
        const clean = content.trim();
        if (!clean) return;
        const now = new Date().toISOString();
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  notes: c.notes.map((n) =>
                    n.id === noteId ? { ...n, content: clean, updatedAt: now } : n
                  ),
                }
              : c
          ),
          toast: 'تم تحديث الملاحظة',
        }));
      },

      deleteCustomerNote: (customerId, noteId) => {
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  notes: c.notes.filter((n) => n.id !== noteId),
                }
              : c
          ),
          toast: 'تم حذف الملاحظة',
        }));
      },

      addCustomerCustomField: (customerId, field) =>
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  customFields: [...c.customFields, { ...field, id: createId('cf') }],
                }
              : c
          ),
        })),

      deleteCustomerCustomField: (customerId, fieldId) =>
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  customFields: c.customFields.filter((f) => f.id !== fieldId),
                }
              : c
          ),
        })),

      linkCustomerChannel: (customerId, channel, handle) => {
        const clean = handle.trim();
        if (!clean) return;
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  linkedChannels: [
                    ...c.linkedChannels,
                    { id: createId('lc'), channel, handle: clean },
                  ],
                }
              : c
          ),
          toast: 'تم ربط القناة بملف العميل',
        }));
      },

      addCustomerAddress: (customerId, address) =>
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) => {
            if (c.id !== customerId) return c;
            const nextList = address.isDefault
              ? c.addresses.map((a) => ({ ...a, isDefault: false }))
              : c.addresses;
            return {
              ...c,
              addresses: [
                ...nextList,
                {
                  ...address,
                  id: createId('addr'),
                  isDefault: address.isDefault || c.addresses.length === 0,
                },
              ],
            };
          }),
          toast: 'تم حفظ العنوان بنجاح',
        })),

      deleteCustomerAddress: (customerId, addressId) =>
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? { ...c, addresses: c.addresses.filter((a) => a.id !== addressId) }
              : c
          ),
        })),

      toggleCustomerPreference: (customerId, key) =>
        set((state) => ({
          inboxCustomers: state.inboxCustomers.map((c) =>
            c.id === customerId
              ? { ...c, preferences: { ...c.preferences, [key]: !c.preferences[key] } }
              : c
          ),
        })),

      createOrder: (payload) => {
        const state = get();
        const store = payload.storeId
          ? state.inboxStores.find((s) => s.id === payload.storeId) ?? null
          : null;
        const nextNum = 1043 + state.inboxOrders.length;
        const now = new Date().toISOString();

        const order: InboxOrder = {
          id: createId('ord'),
          orderNumber: `ORD-${nextNum}`,
          customerId: payload.customerId,
          storeId: store?.id ?? null,
          storeName: store ? store.name : 'طلب مباشر',
          productName: payload.productName.trim(),
          variant: payload.variant.trim(),
          quantity: Math.max(1, payload.quantity || 1),
          totalAmount: Math.max(0, payload.totalAmount || 0),
          currency: (store?.currency ?? 'ج.م').replace(/\.$/, ''),
          trackingNumber: payload.trackingNumber?.trim() || undefined,
          shippingAddress: payload.shippingAddress.trim(),
          shippingCity: payload.shippingCity.trim(),
          status: 'pending',
          notes: payload.notes?.trim() || undefined,
          createdAt: now,
        };

        set((prev) => ({
          inboxOrders: [order, ...prev.inboxOrders],
          inboxCustomers: prev.inboxCustomers.map((c) => {
            if (c.id !== payload.customerId) return c;
            const shouldSave = Boolean(payload.saveCustomerForAutofill);
            const hasAddress =
              payload.shippingAddress.trim().length > 0 &&
              c.addresses.some(
                (a) =>
                  a.street.trim().toLowerCase() ===
                  payload.shippingAddress.trim().toLowerCase()
              );

            return {
              ...c,
              phone: shouldSave && payload.phone?.trim() ? payload.phone.trim() : c.phone,
              email: shouldSave && payload.email?.trim() ? payload.email.trim() : c.email,
              city: shouldSave && payload.shippingCity.trim() ? payload.shippingCity.trim() : c.city,
              country: shouldSave && payload.country?.trim() ? payload.country.trim() : c.country,
              addresses:
                shouldSave && payload.shippingAddress.trim() && !hasAddress
                  ? [
                      ...c.addresses.map((a) => ({ ...a, isDefault: false })),
                      {
                        id: createId('addr'),
                        label: 'عنوان محفوظ',
                        street: payload.shippingAddress.trim(),
                        city: payload.shippingCity.trim() || c.city,
                        country: payload.country?.trim() || c.country,
                        isDefault: true,
                      },
                    ]
                  : c.addresses,
              activities: [
                {
                  id: createId('act'),
                  text: `تم إنشاء الطلب ${order.orderNumber} (${order.storeName})`,
                  createdAt: now,
                },
                ...c.activities,
              ].slice(0, 20),
            };
          }),
          toast: payload.saveCustomerForAutofill
            ? `تم تسجيل الطلب ${order.orderNumber} وحفظ بيانات العميل للملء التلقائي`
            : `تم تسجيل الطلب ${order.orderNumber}`,
        }));

        return order;
      },

      updateOrderStatus: (orderId, status) =>
        set((state) => ({
          inboxOrders: state.inboxOrders.map((o) =>
            o.id === orderId ? { ...o, status } : o
          ),
          toast: 'تم تحديث حالة الطلب',
        })),

      deleteOrder: (orderId) =>
        set((state) => ({
          inboxOrders: state.inboxOrders.filter((o) => o.id !== orderId),
          toast: 'تم حذف الطلب',
        })),

      toggleStoreConnection: (storeId) =>
        set((state) => ({
          inboxStores: state.inboxStores.map((s) =>
            s.id === storeId ? { ...s, connected: !s.connected } : s
          ),
          toast: 'تم تحديث حالة ربط المتجر',
        })),

      addTeamMember: ({ name, role, handle, assignedAgentId = null }) => {
        const cleanHandle = handle.trim().startsWith('@')
          ? handle.trim()
          : `@${handle.trim().replace(/\s+/g, '_')}`;
        const member: InboxTeamMember = {
          id: createId('tm'),
          name: name.trim(),
          role: role.trim() || 'عضو فريق',
          handle: cleanHandle,
          assignedAgentId,
          color: AVATAR_PALETTE[get().inboxTeamMembers.length % AVATAR_PALETTE.length],
        };
        set((state) => ({
          inboxTeamMembers: [...state.inboxTeamMembers, member],
          toast: `تمت إضافة ${member.name} للفريق`,
        }));
        return member;
      },

      deleteTeamMember: (memberId) =>
        set((state) => ({
          inboxTeamMembers: state.inboxTeamMembers.filter((m) => m.id !== memberId),
        })),

      addInboxAgent: ({
        name,
        responsibleMemberId,
        autoReplyEnabled = false,
        systemGoal,
        source = 'custom',
        workspaceAgentId,
        color,
      }) => {
        const agent: InboxAgentConfig = {
          id: createId('inbox-ag'),
          name: name.trim(),
          color: color ?? AVATAR_PALETTE[get().inboxAgents.length % AVATAR_PALETTE.length],
          responsibleMemberId,
          autoReplyEnabled,
          apiKeyLabel: `axz-${Math.random().toString(36).slice(2, 6)}-••••`,
          systemGoal: systemGoal?.trim(),
          source,
          workspaceAgentId,
        };
        set((state) => ({
          inboxAgents: [...state.inboxAgents, agent],
          toast:
            source === 'workspace'
              ? `تمت استضافة الوكيل «${agent.name}» من مساحتك`
              : `تم تسجيل الوكيل ${agent.name}`,
        }));
        return agent;
      },

      hostWorkspaceAgent: ({
        workspaceAgentId,
        name,
        color,
        systemGoal,
        responsibleMemberId,
      }) => {
        const existing = get().inboxAgents.find(
          (a) => a.workspaceAgentId === workspaceAgentId
        );
        if (existing) {
          set({ toast: `الوكيل «${name}» مستضاف بالفعل` });
          return existing;
        }
        return get().addInboxAgent({
          name,
          color,
          systemGoal,
          responsibleMemberId,
          source: 'workspace',
          workspaceAgentId,
          autoReplyEnabled: false,
        });
      },

      updateInboxAgent: (agentId, partial) =>
        set((state) => ({
          inboxAgents: state.inboxAgents.map((a) =>
            a.id === agentId ? { ...a, ...partial } : a
          ),
        })),

      deleteInboxAgent: (agentId) =>
        set((state) => {
          const target = state.inboxAgents.find((a) => a.id === agentId);
          if (!target || target.isDefault) return state;
          return {
            inboxAgents: state.inboxAgents.filter((a) => a.id !== agentId),
            toast: `تم إزالة الوكيل «${target.name}» من خدمة العملاء`,
          };
        }),

      addInboxFolder: (name, color = '#FF6700') => {
        const folder: InboxFolder = { id: createId('fld'), name: name.trim(), color };
        set((state) => ({
          inboxFolders: [...state.inboxFolders, folder],
          toast: `تمت إضافة المجلد ${folder.name}`,
        }));
        return folder;
      },

      deleteInboxFolder: (folderId) =>
        set((state) => ({
          inboxFolders: state.inboxFolders.filter((f) => f.id !== folderId),
          inboxConversations: state.inboxConversations.map((c) =>
            c.folderId === folderId ? { ...c, folderId: null } : c
          ),
        })),

      addQuickReply: (title, body) =>
        set((state) => ({
          inboxQuickReplies: [
            ...state.inboxQuickReplies,
            { id: createId('qr'), title: title.trim(), body: body.trim() },
          ],
          toast: 'تمت إضافة الرد السريع',
        })),

      setInboxNavWidth: (width) => set({ inboxNavWidth: width }),
      setInboxNavCollapsed: (collapsed) => set({ inboxNavCollapsed: collapsed }),
      setInboxListWidth: (width) => set({ inboxListWidth: width }),
      setInboxAgentDrawerWidth: (width) => set({ inboxAgentDrawerWidth: width }),
      setInboxAgentDrawerOpen: (open) => set({ inboxAgentDrawerOpen: open }),
      setInboxSideDrawerTab: (tab) => set({ inboxSideDrawerTab: tab }),
      setInboxChatSideSwapped: (swapped) => set({ inboxChatSideSwapped: swapped }),
    }),
    {
      name: 'axoz-inbox-v1',
      version: 3,
      migrate: (persisted: unknown) => {
        const fresh = createInitialInboxModuleState();
        if (!persisted || typeof persisted !== 'object') return fresh;
        const p = persisted as Partial<InboxModuleState>;
        const legacyIds = new Set(['inbox-ag-sales', 'inbox-ag-support']);
        const renameBrandText = (value?: string) =>
          value ? value.replace(/\bAxoz\b/g, 'Zinok') : value;
        const renameBrandDomain = (value: string) =>
          value
            .replace(/^axoz\.salla\.sa$/i, 'zinok.salla.sa')
            .replace(/^axoz-store\.myshopify\.com$/i, 'zinok-store.myshopify.com')
            .replace(/^axoz\.zid\.store$/i, 'zinok.zid.store')
            .replace(/^shop\.axoz\.co$/i, 'shop.zinok.co');
        const customAgents = (p.inboxAgents ?? []).filter(
          (a) => !legacyIds.has(a.id) && a.id !== DEFAULT_INBOX_AGENT_ID
        );
        const seedCustomersMap = new Map(fresh.inboxCustomers.map((c) => [c.id, c]));

        return {
          ...fresh,
          ...p,
          inboxAgents: [fresh.inboxAgents[0], ...customAgents],
          inboxStores: (p.inboxStores ?? fresh.inboxStores).map((store) => ({
            ...store,
            name: renameBrandText(store.name) ?? store.name,
            domain: renameBrandDomain(store.domain),
          })),
          inboxOrders: (p.inboxOrders ?? fresh.inboxOrders).map((order) => ({
            ...order,
            storeName: renameBrandText(order.storeName) ?? order.storeName,
          })),
          inboxCustomers: (p.inboxCustomers ?? fresh.inboxCustomers).map((c) => {
            const seedMatch = seedCustomersMap.get(c.id);
            if (!seedMatch) return c;
            return {
              ...c,
              avatarUrl: c.avatarUrl ?? seedMatch.avatarUrl,
              avatarSourceChannel: c.avatarSourceChannel ?? seedMatch.avatarSourceChannel,
              linkedChannels: c.linkedChannels.map((lc) => {
                const seedLc = seedMatch.linkedChannels.find((sl) => sl.channel === lc.channel);
                return lc.avatarUrl || !seedLc?.avatarUrl ? lc : { ...lc, avatarUrl: seedLc.avatarUrl };
              }),
            };
          }),
          inboxConversations: (p.inboxConversations ?? fresh.inboxConversations).map((conv) => ({
            ...conv,
            assignedAgentId:
              conv.assignedAgentId && legacyIds.has(conv.assignedAgentId)
                ? DEFAULT_INBOX_AGENT_ID
                : conv.assignedAgentId ?? DEFAULT_INBOX_AGENT_ID,
            messages: conv.messages.map((m) =>
              m.role === 'agent'
                ? {
                    ...m,
                    agentName: renameBrandText(m.agentName),
                    senderName: formatAgentChatLabel(m.responsibleMemberName ?? 'Team'),
                  }
                : m
            ),
          })),
          inboxMissions: (p.inboxMissions ?? fresh.inboxMissions).map((mi) =>
            legacyIds.has(mi.agentId) ? { ...mi, agentId: DEFAULT_INBOX_AGENT_ID } : mi
          ),
          inboxCopilotThreads:
            Array.isArray(p.inboxCopilotThreads) && p.inboxCopilotThreads.length > 0
              ? p.inboxCopilotThreads.map((thread) => ({
                  ...thread,
                  messages: thread.messages.map((m) => ({
                    ...m,
                    agentName: renameBrandText(m.agentName),
                  })),
                }))
              : fresh.inboxCopilotThreads,
          inboxActiveCopilotThreadId:
            p.inboxActiveCopilotThreadId ?? fresh.inboxActiveCopilotThreadId,
          inboxNavWidth: typeof p.inboxNavWidth === 'number' ? p.inboxNavWidth : fresh.inboxNavWidth,
          inboxNavCollapsed:
            typeof p.inboxNavCollapsed === 'boolean' ? p.inboxNavCollapsed : fresh.inboxNavCollapsed,
          inboxSideDrawerTab:
            p.inboxSideDrawerTab === 'profile' || p.inboxSideDrawerTab === 'agent'
              ? p.inboxSideDrawerTab
              : fresh.inboxSideDrawerTab,
          inboxChatSideSwapped:
            typeof p.inboxChatSideSwapped === 'boolean'
              ? p.inboxChatSideSwapped
              : fresh.inboxChatSideSwapped,
        };
      },
    }
  )
);
