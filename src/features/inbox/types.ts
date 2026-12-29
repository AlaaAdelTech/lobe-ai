/**
 * @file src/features/inbox/types.ts
 * @description Types for the Unified Customer Service & Omnichannel Inbox workspace:
 * conversations, multi-channel routing, team handoffs, AI agent collaboration & missions,
 * CRM customer profiles, saved addresses, custom fields, connected e-commerce stores, and orders.
 */

export type InboxChannelId = 'whatsapp' | 'instagram' | 'telegram' | 'email' | 'webchat';

export type ConversationStatus = 'open' | 'pending' | 'closed';

export type ConversationPriority = 'normal' | 'high' | 'urgent';

export type MessageAuthorRole = 'customer' | 'agent' | 'human' | 'note';

export type InboxViewSection = 'conversations' | 'customers' | 'orders';

export type ConversationContextTab = 'chat' | 'profile' | 'orders';

export type InboxSideDrawerTab = 'agent' | 'profile';

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'completed' | 'cancelled';

export type StorePlatformId = 'salla' | 'shopify' | 'zid' | 'woocommerce';

export interface InboxFolder {
  id: string;
  name: string;
  color: string;
}

export interface InboxTeamMember {
  id: string;
  name: string;
  role: string;
  handle: string;
  assignedAgentId?: string | null;
  color: string;
}

export interface InboxAgentConfig {
  id: string;
  name: string;
  color: string;
  responsibleMemberId: string | null;
  autoReplyEnabled: boolean;
  apiKeyLabel: string;
  systemGoal?: string;
  isDefault?: boolean;
  source?: 'default' | 'workspace' | 'custom';
  workspaceAgentId?: string;
}

export interface AgentMission {
  id: string;
  agentId: string;
  responsibleMemberId: string;
  targetType: 'conversation' | 'segment';
  targetId: string;
  targetLabel: string;
  goal: string;
  status: 'active' | 'completed';
  autoReply: boolean;
  createdAt: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  street: string;
  city: string;
  country?: string;
  isDefault?: boolean;
}

export interface CustomerCustomField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date';
  value: string;
}

export interface CustomerLinkedChannel {
  id: string;
  channel: InboxChannelId;
  handle: string;
  avatarUrl?: string;
}

export interface CustomerPreferences {
  marketing: boolean;
  whatsappNotifications: boolean;
  emailUpdates: boolean;
}

export interface CustomerNote {
  id: string;
  content: string;
  authorName: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerActivity {
  id: string;
  text: string;
  createdAt: string;
}

export interface InboxCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  country: string;
  language: string;
  timezone: string;
  tier: 'standard' | 'vip' | 'enterprise';
  tags: string[];
  joinedAt: string;
  avatarColor: string;
  avatarUrl?: string;
  avatarSourceChannel?: InboxChannelId | null;
  customFields: CustomerCustomField[];
  linkedChannels: CustomerLinkedChannel[];
  preferences: CustomerPreferences;
  addresses: CustomerAddress[];
  notes: CustomerNote[];
  activities: CustomerActivity[];
}

export interface ConnectedStore {
  id: string;
  platform: StorePlatformId;
  name: string;
  domain: string;
  connected: boolean;
  currency: string;
  accentColor: string;
}

export interface InboxOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  storeId: string | null; // null = direct/manual order
  storeName: string;
  productName: string;
  variant: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  trackingNumber?: string;
  shippingAddress: string;
  shippingCity: string;
  status: OrderStatus;
  notes?: string;
  createdAt: string;
}

export interface InboxMessage {
  id: string;
  conversationId: string;
  role: MessageAuthorRole;
  content: string;
  createdAt: string;
  senderName: string;
  /** Required attribution when role === 'agent': shows "إجنت" + agentName + responsibleMemberName */
  agentId?: string;
  agentName?: string;
  responsibleMemberId?: string;
  responsibleMemberName?: string;
  /** Optional teammate mention on handoff internal notes */
  mentionHandle?: string;
}

export interface InboxCopilotMessage {
  id: string;
  conversationId: string | null;
  role: 'user' | 'assistant';
  content: string;
  agentName?: string;
  createdAt: string;
}

export interface InboxConversation {
  id: string;
  customerId: string;
  channel: InboxChannelId;
  status: ConversationStatus;
  priority: ConversationPriority;
  folderId: string | null;
  assignedMemberId: string | null;
  assignedAgentId: string | null;
  unreadCount: number;
  messages: InboxMessage[];
  copilotMessages: InboxCopilotMessage[];
  updatedAt: string;
}

export interface InboxQuickReply {
  id: string;
  title: string;
  body: string;
}

export type CopilotThreadCategory = 'support' | 'sales' | 'orders' | 'follow_up' | 'general';

export type CopilotThreadScope = 'general' | 'customer';

export interface CopilotThread {
  id: string;
  title: string;
  conversationId: string | null;
  scope?: CopilotThreadScope;
  agentId: string;
  category: CopilotThreadCategory;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  messages: InboxCopilotMessage[];
}

export interface AgentActivityItem {
  id: string;
  kind: 'reply' | 'mission';
  conversationId: string | null;
  customerId: string | null;
  customerName: string;
  channel: InboxChannelId | null;
  content: string;
  responsibleMemberName: string;
  agentChatLabel: string;
  statusLabel: string;
  missionId?: string;
  missionCompleted?: boolean;
  createdAt: string;
}

export interface InboxModuleState {
  inboxFolders: InboxFolder[];
  inboxTeamMembers: InboxTeamMember[];
  inboxAgents: InboxAgentConfig[];
  inboxMissions: AgentMission[];
  inboxCustomers: InboxCustomer[];
  inboxStores: ConnectedStore[];
  inboxOrders: InboxOrder[];
  inboxConversations: InboxConversation[];
  inboxQuickReplies: InboxQuickReply[];
  inboxCopilotThreads: CopilotThread[];
  inboxActiveCopilotThreadId: string | null;
  inboxNavWidth: number;
  inboxNavCollapsed: boolean;
  inboxListWidth: number;
  inboxAgentDrawerWidth: number;
  inboxAgentDrawerOpen: boolean;
  inboxSideDrawerTab: InboxSideDrawerTab;
  inboxChatSideSwapped: boolean;
}
