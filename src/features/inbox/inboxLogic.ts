/**
 * @file src/features/inbox/inboxLogic.ts
 * @description Pure domain helpers for the Omnichannel Inbox module:
 * filtering, customer profile completion percentage, order autofill from customer profiles,
 * AI agent reply attribution & contextual drafting, and bilingual channel/status metadata.
 */

import type {
  AgentActivityItem,
  AgentMission,
  ConversationPriority,
  ConversationStatus,
  CopilotThread,
  CopilotThreadCategory,
  CopilotThreadScope,
  InboxAgentConfig,
  InboxChannelId,
  InboxConversation,
  InboxCustomer,
  InboxOrder,
  InboxTeamMember,
  OrderStatus,
} from './types';

export interface ChannelMeta {
  id: InboxChannelId;
  labelAr: string;
  labelEn: string;
  color: string;
  bgClass: string;
  textClass: string;
}

export const INBOX_CHANNELS: ChannelMeta[] = [
  {
    id: 'whatsapp',
    labelAr: 'واتساب',
    labelEn: 'WhatsApp',
    color: '#16a34a',
    bgClass: 'bg-emerald-500/10',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'instagram',
    labelAr: 'إنستغرام',
    labelEn: 'Instagram',
    color: '#e1306c',
    bgClass: 'bg-pink-500/10',
    textClass: 'text-pink-700 dark:text-pink-400',
  },
  {
    id: 'telegram',
    labelAr: 'تيليجرام',
    labelEn: 'Telegram',
    color: '#0088cc',
    bgClass: 'bg-sky-500/10',
    textClass: 'text-sky-700 dark:text-sky-400',
  },
  {
    id: 'email',
    labelAr: 'البريد الإلكتروني',
    labelEn: 'Email',
    color: '#6366f1',
    bgClass: 'bg-indigo-500/10',
    textClass: 'text-indigo-700 dark:text-indigo-400',
  },
  {
    id: 'webchat',
    labelAr: 'دردشة الويب',
    labelEn: 'Web Chat',
    color: '#FF6700',
    bgClass: 'bg-[#FF6700]/10',
    textClass: 'text-[#FF6700]',
  },
];

export function getChannelMeta(id: InboxChannelId): ChannelMeta {
  return INBOX_CHANNELS.find((c) => c.id === id) ?? INBOX_CHANNELS[0];
}

export const CONVERSATION_STATUS_META: Record<
  ConversationStatus,
  { labelAr: string; labelEn: string; dotColor: string; textClass: string }
> = {
  open: {
    labelAr: 'مفتوحة',
    labelEn: 'Open',
    dotColor: '#16a34a',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  pending: {
    labelAr: 'معلّقة',
    labelEn: 'Pending',
    dotColor: '#f59e0b',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  closed: {
    labelAr: 'مغلقة',
    labelEn: 'Closed',
    dotColor: '#737373',
    textClass: 'text-[var(--ink-muted)]',
  },
};

export const CONVERSATION_PRIORITY_META: Record<
  ConversationPriority,
  { labelAr: string; labelEn: string; badgeClass: string }
> = {
  normal: {
    labelAr: 'عادية',
    labelEn: 'Normal',
    badgeClass: 'bg-[var(--surface-active)] text-[var(--ink-secondary)]',
  },
  high: {
    labelAr: 'مهمة',
    labelEn: 'High',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
  },
  urgent: {
    labelAr: 'عاجلة',
    labelEn: 'Urgent',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-400',
  },
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { labelAr: string; labelEn: string; badgeClass: string }
> = {
  pending: {
    labelAr: 'قيد الانتظار',
    labelEn: 'Pending',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
  },
  processing: {
    labelAr: 'قيد التنفيذ',
    labelEn: 'Processing',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-400',
  },
  shipped: {
    labelAr: 'تم الشحن',
    labelEn: 'Shipped',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-400',
  },
  completed: {
    labelAr: 'مكتمل',
    labelEn: 'Completed',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
  },
  cancelled: {
    labelAr: 'ملغي',
    labelEn: 'Cancelled',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-400',
  },
};

/**
 * Calculates profile completion score (0–100) across key identity, address, and channel fields.
 */
export function computeCustomerCompletionPercent(customer: InboxCustomer): number {
  const checks = [
    Boolean(customer.name.trim()),
    Boolean(customer.phone.trim()),
    Boolean(customer.email.trim()),
    Boolean(customer.city.trim()),
    Boolean(customer.country.trim()),
    customer.linkedChannels.length > 0,
    customer.addresses.length > 0,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

/**
 * Filters inbox conversations by search query, channel, status, and folder.
 */
export function filterInboxConversations(
  conversations: readonly InboxConversation[],
  customers: readonly InboxCustomer[],
  options: {
    query: string;
    channel: 'all' | InboxChannelId;
    status: 'all' | ConversationStatus;
    folderId: 'all' | string;
  }
): InboxConversation[] {
  const needle = options.query.trim().toLowerCase();
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  return [...conversations]
    .filter((conv) => {
      if (options.channel !== 'all' && conv.channel !== options.channel) return false;
      if (options.status !== 'all' && conv.status !== options.status) return false;
      if (options.folderId !== 'all' && conv.folderId !== options.folderId) return false;
      if (!needle) return true;
      const customer = customerMap.get(conv.customerId);
      const inCustomer =
        customer?.name.toLowerCase().includes(needle) ||
        customer?.phone.toLowerCase().includes(needle) ||
        customer?.email.toLowerCase().includes(needle) ||
        customer?.tags.some((t) => t.toLowerCase().includes(needle));
      const inMessages = conv.messages.some((m) => m.content.toLowerCase().includes(needle));
      return Boolean(inCustomer || inMessages);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

/**
 * Filters customers directory by name, phone, email, city, or tags.
 */
export function filterInboxCustomers(
  customers: readonly InboxCustomer[],
  query: string
): InboxCustomer[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...customers];
  return customers.filter(
    (c) =>
      c.name.toLowerCase().includes(needle) ||
      c.phone.toLowerCase().includes(needle) ||
      c.email.toLowerCase().includes(needle) ||
      c.city.toLowerCase().includes(needle) ||
      c.tags.some((t) => t.toLowerCase().includes(needle))
  );
}

/**
 * Filters orders by status, optional customer scope, optional store scope, and text query.
 */
export function filterInboxOrders(
  orders: readonly InboxOrder[],
  customers: readonly InboxCustomer[],
  options: {
    status: 'all' | OrderStatus;
    customerId?: string | null;
    storeId?: 'all' | 'direct' | string;
    query?: string;
  }
): InboxOrder[] {
  const needle = (options.query ?? '').trim().toLowerCase();
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  return [...orders]
    .filter((order) => {
      if (options.status !== 'all' && order.status !== options.status) return false;
      if (options.customerId && order.customerId !== options.customerId) return false;
      if (options.storeId && options.storeId !== 'all') {
        if (options.storeId === 'direct' && order.storeId !== null) return false;
        if (options.storeId !== 'direct' && order.storeId !== options.storeId) return false;
      }
      if (!needle) return true;
      const customer = customerMap.get(order.customerId);
      return (
        order.orderNumber.toLowerCase().includes(needle) ||
        order.productName.toLowerCase().includes(needle) ||
        order.storeName.toLowerCase().includes(needle) ||
        (order.trackingNumber ?? '').toLowerCase().includes(needle) ||
        (customer?.name.toLowerCase().includes(needle) ?? false)
      );
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Extracts autofill fields from a saved customer profile for rapid order entry.
 */
export function autofillOrderFromCustomer(customer: InboxCustomer): {
  customerName: string;
  phone: string;
  email: string;
  shippingAddress: string;
  shippingCity: string;
  country: string;
} {
  const preferredAddress =
    customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0] ?? null;

  return {
    customerName: customer.name,
    phone: customer.phone,
    email: customer.email,
    shippingAddress: preferredAddress?.street ?? '',
    shippingCity: preferredAddress?.city || customer.city,
    country: preferredAddress?.country || customer.country,
  };
}

/**
 * Priority order used to automatically pull a customer's avatar from their linked channels.
 * WhatsApp takes precedence over Instagram, Telegram, Email, and Web Chat.
 */
export const AVATAR_CHANNEL_PRIORITY: InboxChannelId[] = [
  'whatsapp',
  'instagram',
  'telegram',
  'email',
  'webchat',
];

/**
 * Resolves the customer's displayed avatar automatically from connected channels
 * (WhatsApp first, then Instagram, Telegram, Email, Web Chat), falling back to explicit avatarUrl.
 */
export function resolveCustomerAvatar(customer: Pick<InboxCustomer, 'linkedChannels' | 'avatarUrl' | 'avatarSourceChannel'>): {
  avatarUrl: string | null;
  sourceChannel: InboxChannelId | null;
} {
  for (const ch of AVATAR_CHANNEL_PRIORITY) {
    const match = customer.linkedChannels.find(
      (lc) => lc.channel === ch && Boolean(lc.avatarUrl?.trim())
    );
    if (match?.avatarUrl) {
      return { avatarUrl: match.avatarUrl, sourceChannel: match.channel };
    }
  }
  if (customer.avatarUrl?.trim()) {
    return {
      avatarUrl: customer.avatarUrl,
      sourceChannel: customer.avatarSourceChannel ?? null,
    };
  }
  return { avatarUrl: null, sourceChannel: null };
}

/**
 * Formats the chat-facing attribution label strictly as "Agent - <EmployeeName>"
 * without exposing the internal agent name to customers or teammates inside chat.
 */
export function formatAgentChatLabel(responsibleMemberName: string): string {
  const clean = responsibleMemberName.trim() || 'Team';
  return `Agent - ${clean}`;
}

export const COPILOT_CATEGORIES: Array<{
  id: CopilotThreadCategory;
  labelAr: string;
  badgeClass: string;
}> = [
  {
    id: 'support',
    labelAr: 'دعم فني',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  },
  {
    id: 'sales',
    labelAr: 'مبيعات',
    badgeClass: 'bg-[#FF6700]/12 text-[#FF6700]',
  },
  {
    id: 'orders',
    labelAr: 'طلبات',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'follow_up',
    labelAr: 'متابعة',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
  {
    id: 'general',
    labelAr: 'عام',
    badgeClass: 'bg-[var(--surface-active)] text-[var(--ink-secondary)]',
  },
];

export function getCopilotCategoryMeta(category: CopilotThreadCategory) {
  return COPILOT_CATEGORIES.find((c) => c.id === category) ?? COPILOT_CATEGORIES[4];
}

/**
 * Infers whether a copilot thread is a private general session or tied to a customer conversation.
 */
export function getCopilotThreadScope(
  thread: Pick<CopilotThread, 'scope' | 'conversationId'>
): CopilotThreadScope {
  if (thread.scope === 'general' || thread.scope === 'customer') return thread.scope;
  return thread.conversationId ? 'customer' : 'general';
}

/**
 * Filters copilot history threads by search query, category, archived state, scope, and optional conversation scope.
 */
export function filterCopilotThreads(
  threads: readonly CopilotThread[],
  options: {
    query: string;
    category: 'all' | CopilotThreadCategory;
    archived: boolean;
    scope?: 'all' | CopilotThreadScope;
    conversationId?: string | null;
  }
): CopilotThread[] {
  const needle = options.query.trim().toLowerCase();
  return [...threads]
    .filter((t) => {
      if (t.archived !== options.archived) return false;
      if (options.category !== 'all' && t.category !== options.category) return false;
      if (options.scope && options.scope !== 'all' && getCopilotThreadScope(t) !== options.scope) {
        return false;
      }
      if (options.conversationId && t.conversationId !== options.conversationId) return false;
      if (!needle) return true;
      return (
        t.title.toLowerCase().includes(needle) ||
        t.messages.some((m) => m.content.toLowerCase().includes(needle))
      );
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

/**
 * Resolves the responsible employee name for an AI agent reply badge.
 */
export function resolveAgentAttribution(
  agent: InboxAgentConfig | undefined,
  members: readonly InboxTeamMember[]
): { agentName: string; responsibleMemberName: string; responsibleMemberId: string } {
  const fallbackMember = members[0];
  const member =
    members.find((m) => m.id === agent?.responsibleMemberId) ?? fallbackMember;

  return {
    agentName: agent?.name ?? 'Zinok Customer',
    responsibleMemberId: member?.id ?? 'unassigned',
    responsibleMemberName: member?.name ?? 'Team',
  };
}

/**
 * Filters agents strictly to those owned by the current workspace user (or default/unassigned agents).
 * Ensures teammates cannot delegate or send messages using another person's private agent.
 */
export function filterAgentsForMember(
  agents: readonly InboxAgentConfig[],
  currentMemberId: string | null | undefined
): InboxAgentConfig[] {
  if (!currentMemberId) return [...agents];
  return agents.filter(
    (ag) =>
      ag.isDefault ||
      !ag.responsibleMemberId ||
      ag.responsibleMemberId === currentMemberId
  );
}

/**
 * Resolves the active copilot thread safely:
 * - If the user selected a private general session (conversationId === null), allow it anywhere.
 * - If viewing a customer conversation, never leak another customer's thread into it.
 */
export function resolveActiveCopilotThreadForConversation(
  threads: readonly CopilotThread[],
  activeThreadId: string | null,
  conversationId: string | null
): CopilotThread | null {
  if (activeThreadId) {
    const exact = threads.find((t) => t.id === activeThreadId && !t.archived);
    if (exact) {
      if (getCopilotThreadScope(exact) === 'general') {
        return exact;
      }
      if (conversationId && exact.conversationId === conversationId) {
        return exact;
      }
    }
  }
  if (conversationId) {
    const matchingCustomer = threads
      .filter(
        (t) =>
          !t.archived &&
          getCopilotThreadScope(t) === 'customer' &&
          t.conversationId === conversationId
      )
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    if (matchingCustomer[0]) return matchingCustomer[0];
    return null;
  }
  const matchingGeneral = threads
    .filter((t) => !t.archived && getCopilotThreadScope(t) === 'general')
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return matchingGeneral[0] ?? null;
}

/**
 * Builds a unified chronological feed of tracked agent replies and delegated missions
 * attributed strictly as English "Agent - <EmployeeName>".
 */
export function buildAgentActivityFeed(
  conversations: readonly InboxConversation[],
  customers: readonly InboxCustomer[],
  missions: readonly AgentMission[],
  teamMembers: readonly InboxTeamMember[],
  options?: { conversationId?: string | null }
): AgentActivityItem[] {
  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const convMap = new Map(conversations.map((c) => [c.id, c]));
  const memberMap = new Map(teamMembers.map((m) => [m.id, m]));
  const scopedConvId = options?.conversationId ?? null;

  const items: AgentActivityItem[] = [];

  for (const conv of conversations) {
    if (scopedConvId && conv.id !== scopedConvId) continue;
    const customer = customerMap.get(conv.customerId);
    for (const msg of conv.messages) {
      if (msg.role !== 'agent') continue;
      const memberName =
        msg.responsibleMemberName ??
        (msg.responsibleMemberId ? memberMap.get(msg.responsibleMemberId)?.name : undefined) ??
        teamMembers[0]?.name ??
        'Team';
      items.push({
        id: `act-msg-${msg.id}`,
        kind: 'reply',
        conversationId: conv.id,
        customerId: conv.customerId,
        customerName: customer?.name ?? 'عميل',
        channel: conv.channel,
        content: msg.content,
        responsibleMemberName: memberName,
        agentChatLabel: formatAgentChatLabel(memberName),
        statusLabel: 'رد مُرسل',
        createdAt: msg.createdAt,
      });
    }
  }

  for (const mission of missions) {
    if (
      scopedConvId &&
      mission.targetType === 'conversation' &&
      mission.targetId !== scopedConvId
    ) {
      continue;
    }
    const conv = mission.targetType === 'conversation' ? convMap.get(mission.targetId) : undefined;
    const customer = conv ? customerMap.get(conv.customerId) : undefined;
    const memberName =
      memberMap.get(mission.responsibleMemberId)?.name ?? teamMembers[0]?.name ?? 'Team';
    items.push({
      id: `act-mission-${mission.id}`,
      kind: 'mission',
      conversationId: conv?.id ?? null,
      customerId: conv?.customerId ?? null,
      customerName: customer?.name ?? mission.targetLabel,
      channel: conv?.channel ?? null,
      content: mission.goal,
      responsibleMemberName: memberName,
      agentChatLabel: formatAgentChatLabel(memberName),
      statusLabel: mission.status === 'completed' ? 'مهمة مكتملة' : 'توكيل نشط',
      missionId: mission.id,
      missionCompleted: mission.status === 'completed',
      createdAt: mission.createdAt,
    });
  }

  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Formats order currency cleanly for RTL/LTR isolation.
 */
export function formatCurrency(amount: number, currency = 'ج.م'): string {
  const formatted = Number.isFinite(amount)
    ? amount.toLocaleString('en-US', { maximumFractionDigits: 2 })
    : '0';
  const cleanCurrency = currency.replace(/\.$/, '').trim();
  return `${formatted} ${cleanCurrency}`;
}

/**
 * Builds a concise time label (e.g. 09:56 م) using western digits for clean alignment.
 */
export function formatInboxTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ar-EG-u-nu-latn', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Generates contextual copilot responses for both customer-scoped threads and private general sessions.
 */
export function buildInboxCopilotReply(
  prompt: string,
  customer: InboxCustomer | undefined,
  conversation: InboxConversation | undefined,
  orders: readonly InboxOrder[],
  agentName: string
): string {
  const q = prompt.trim().toLowerCase();

  // Private general session mode (not tied to a single customer)
  if (!conversation || !customer) {
    const openOrders = orders.filter(
      (o) => o.status === 'pending' || o.status === 'processing' || o.status === 'shipped'
    );
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

    if (q.includes('طلب') || q.includes('مبيع') || q.includes('تقرير') || q.includes('ملخص') || q.includes('لخص')) {
      return `ملخص مساحة خدمة العملاء (**${agentName}**):\n- إجمالي الطلبات المسجلة: ${orders.length} (${openOrders.length} نشطة قيد المتابعة)\n- إجمالي قيمة الطلبات: ${formatCurrency(totalRevenue)}\n- يمكنك سؤالي عن صياغة ردود احترافية، أو تحليل أداء الفريق، أو تنظيم خطة متابعة العملاء اليوم.`;
    }
    if (q.includes('قالب') || q.includes('رد') || q.includes('ترحيب') || q.includes('اعتذار')) {
      return `إليك قالب رد احترافي جاهز للتخصيص:\n«أهلاً بك، يسعدنا تواصلك معنا! تمت مراجعة طلبك بعناية وجاري التنفيذ بأسرع وقت ممكن. هل هناك أي تفاصيل إضافية تود مشاركتها لنخدمك بشكل أفضل؟»`;
    }
    if (q.includes('صفقة') || q.includes('خصم') || q.includes('اقناع') || q.includes('مبيعات')) {
      return `أفضل أسلوب لإغلاق الصفقة بسرعة عبر الرسائل:\n1. أكد فهمك لاحتياج العميل في سطر واحد.\n2. قدّم عرضاً محدود الوقت أو ميزة شحن واضحة.\n3. اختم بسؤال مباشر سهل الإجابة مثل: «هل نعتمد الطلب على عنوانك المسجل؟»`;
    }
    return `أنا **${agentName}** في **جلسة استشارة عامة خاصة بك**. يمكنك استخدام هذه المساحة للعصف الذهني، كتابة قوالب الردود، متابعة أداء الوكيل في المحادثات، أو طرح أي استفسار تشغيلي دون الارتباط بعميل محدد.`;
  }

  const cName = customer.name;
  const msgCount = conversation.messages.length;
  const custOrders = orders.filter((o) => o.customerId === customer.id);
  const totalSpent = custOrders.reduce((s, o) => s + o.totalAmount, 0);

  if (q.includes('لخص') || q.includes('summary') || q.includes('summarize')) {
    const lastCustomerMsg = [...conversation.messages]
      .reverse()
      .find((m) => m.role === 'customer')?.content;
    return `ملخص محادثة **${cName}** (${msgCount} رسائل):\n- القناة: ${getChannelMeta(conversation.channel).labelAr}\n- عدد الطلبات السابقة: ${custOrders.length} (${formatCurrency(totalSpent)})\n- آخر استفسار من العميل: ${lastCustomerMsg ? `«${lastCustomerMsg}»` : 'لا توجد رسائل واردة بعد.'}`;
  }

  if (q.includes('بيانات') || q.includes('الحقول') || q.includes('profile')) {
    const completion = computeCustomerCompletionPercent(customer);
    return `بيانات **${customer.name}** (اكتمال ${completion}%):\n- الهاتف: ${customer.phone || '—'}\n- البريد: ${customer.email || '—'}\n- المدينة: ${customer.city || '—'}\n- العناوين المحفوظة: ${customer.addresses.length}\n- الطلبات المسجلة: ${custOrders.length}`;
  }

  if (q.includes('اقترح') || q.includes('رد') || q.includes('صفقة') || q.includes('close')) {
    return `أهلاً ${cName}، يسعدنا مساعدتك في إتمام طلبك اليوم! بناءً على طلبك السابق، يمكننا تجهيز الطلب فوراً وتأكيد الشحن إلى عنوانك المحفوظ في ${customer.city || 'مدينتك'}. هل تود تأكيد الحجز الآن؟`;
  }

  return `بصفتي **${agentName}**، راجعت سياق محادثة **${cName}** (${msgCount} رسائل و${custOrders.length} طلبات). يمكنك استخدامي لصياغة رد احترافي يظهر بشارة «Agent - اسم الموظف»، أو تفويضي بمهمة محددة مثل إغلاق صفقة أو متابعة شحنة.`;
}
