/**
 * @file src/features/inbox/inboxLogic.test.ts
 * @description Unit tests verifying pure logic helpers for the Omnichannel Inbox module.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autofillOrderFromCustomer,
  buildAgentActivityFeed,
  buildInboxCopilotReply,
  computeCustomerCompletionPercent,
  filterInboxConversations,
  filterInboxCustomers,
  filterInboxOrders,
  filterAgentsForMember,
  filterCopilotThreads,
  formatAgentChatLabel,
  resolveActiveCopilotThreadForConversation,
  resolveAgentAttribution,
  resolveCustomerAvatar,
} from './inboxLogic';
import type {
  AgentMission,
  CopilotThread,
  InboxAgentConfig,
  InboxConversation,
  InboxCustomer,
  InboxOrder,
  InboxTeamMember,
} from './types';

const sampleCustomer: InboxCustomer = {
  id: 'cust-1',
  name: 'أحمد سالم',
  phone: '+201001234567',
  email: 'ahmed@example.com',
  city: 'القاهرة',
  country: 'مصر',
  language: 'ar',
  timezone: 'Africa/Cairo',
  tier: 'vip',
  tags: ['VIP', 'جملة'],
  joinedAt: '2026-12-01',
  avatarColor: '#FF6700',
  customFields: [],
  linkedChannels: [{ id: 'ch-1', channel: 'whatsapp', handle: '+201001234567' }],
  preferences: { marketing: true, whatsappNotifications: true, emailUpdates: false },
  addresses: [
    {
      id: 'addr-1',
      label: 'المنزل',
      street: '14 شارع التحرير، الدقي',
      city: 'الجيزة',
      country: 'مصر',
      isDefault: true,
    },
  ],
  notes: [],
  activities: [],
};

test('computeCustomerCompletionPercent calculates exact field ratio', () => {
  assert.equal(computeCustomerCompletionPercent(sampleCustomer), 100);

  const partial: InboxCustomer = {
    ...sampleCustomer,
    city: '',
    country: '',
    addresses: [],
  };
  assert.equal(computeCustomerCompletionPercent(partial), 57); // 4 / 7 = 57%
});

test('autofillOrderFromCustomer prefers default saved address over base city', () => {
  const fill = autofillOrderFromCustomer(sampleCustomer);
  assert.equal(fill.customerName, 'أحمد سالم');
  assert.equal(fill.phone, '+201001234567');
  assert.equal(fill.shippingAddress, '14 شارع التحرير، الدقي');
  assert.equal(fill.shippingCity, 'الجيزة');
  assert.equal(fill.country, 'مصر');
});

test('resolveAgentAttribution pairs AI agent name with responsible human employee', () => {
  const members: InboxTeamMember[] = [
    { id: 'tm-1', name: 'علاء عادل', role: 'مدير المبيعات', handle: '@alaa', color: '#FF6700' },
    { id: 'tm-2', name: 'سارة علي', role: 'دعم العملاء', handle: '@sara', color: '#1d78f2' },
  ];
  const agent: InboxAgentConfig = {
    id: 'ag-sales',
    name: 'وكيل المبيعات',
    color: '#FF6700',
    responsibleMemberId: 'tm-2',
    autoReplyEnabled: true,
    apiKeyLabel: 'key-sales',
  };

  const attr = resolveAgentAttribution(agent, members);
  assert.equal(attr.agentName, 'وكيل المبيعات');
  assert.equal(attr.responsibleMemberId, 'tm-2');
  assert.equal(attr.responsibleMemberName, 'سارة علي');
});

test('filterInboxConversations, filterInboxCustomers, and filterInboxOrders filter accurately', () => {
  const conversations: InboxConversation[] = [
    {
      id: 'c1',
      customerId: 'cust-1',
      channel: 'whatsapp',
      status: 'open',
      priority: 'high',
      folderId: 'f-vip',
      assignedMemberId: 'tm-1',
      assignedAgentId: 'ag-sales',
      unreadCount: 2,
      messages: [
        {
          id: 'm1',
          conversationId: 'c1',
          role: 'customer',
          content: 'أريد تأكيد طلب الهودي الأسود',
          senderName: 'أحمد سالم',
          createdAt: '2026-12-29T10:00:00Z',
        },
      ],
      copilotMessages: [],
      updatedAt: '2026-12-29T10:00:00Z',
    },
    {
      id: 'c2',
      customerId: 'cust-2',
      channel: 'instagram',
      status: 'closed',
      priority: 'normal',
      folderId: null,
      assignedMemberId: null,
      assignedAgentId: null,
      unreadCount: 0,
      messages: [],
      copilotMessages: [],
      updatedAt: '2026-12-28T10:00:00Z',
    },
  ];

  const byChannel = filterInboxConversations(conversations, [sampleCustomer], {
    query: '',
    channel: 'whatsapp',
    status: 'all',
    folderId: 'all',
  });
  assert.equal(byChannel.length, 1);
  assert.equal(byChannel[0].id, 'c1');

  const byQuery = filterInboxConversations(conversations, [sampleCustomer], {
    query: 'الهودي',
    channel: 'all',
    status: 'all',
    folderId: 'all',
  });
  assert.equal(byQuery.length, 1);

  assert.equal(filterInboxCustomers([sampleCustomer], 'جملة').length, 1);
  assert.equal(filterInboxCustomers([sampleCustomer], 'غير موجود').length, 0);

  const orders: InboxOrder[] = [
    {
      id: 'o1',
      orderNumber: 'ORD-1041',
      customerId: 'cust-1',
      storeId: 'store-salla',
      storeName: 'متجر Zinok — Salla',
      productName: 'هودي قطن ثقيل',
      variant: 'L / أسود',
      quantity: 2,
      totalAmount: 1450,
      currency: 'ج.م.',
      shippingAddress: '14 شارع التحرير',
      shippingCity: 'الجيزة',
      status: 'processing',
      createdAt: '2026-12-29T09:00:00Z',
    },
  ];
  assert.equal(
    filterInboxOrders(orders, [sampleCustomer], { status: 'processing', storeId: 'store-salla' })
      .length,
    1
  );
  assert.equal(
    filterInboxOrders(orders, [sampleCustomer], { status: 'all', storeId: 'direct' }).length,
    0
  );
});

test('resolveCustomerAvatar prioritizes WhatsApp over Instagram and Email with clean fallbacks', () => {
  const customerWithMultiple: InboxCustomer = {
    ...sampleCustomer,
    avatarUrl: undefined,
    linkedChannels: [
      { id: 'ch-em', channel: 'email', handle: 'a@example.com', avatarUrl: '/email.jpg' },
      { id: 'ch-ig', channel: 'instagram', handle: '@ahmed', avatarUrl: '/ig.jpg' },
      { id: 'ch-wa', channel: 'whatsapp', handle: '+201001234567', avatarUrl: '/wa.jpg' },
    ],
  };
  assert.deepEqual(resolveCustomerAvatar(customerWithMultiple), {
    avatarUrl: '/wa.jpg',
    sourceChannel: 'whatsapp',
  });

  const withoutWa: InboxCustomer = {
    ...customerWithMultiple,
    linkedChannels: [
      { id: 'ch-em', channel: 'email', handle: 'a@example.com', avatarUrl: '/email.jpg' },
      { id: 'ch-ig', channel: 'instagram', handle: '@ahmed', avatarUrl: '/ig.jpg' },
    ],
  };
  assert.deepEqual(resolveCustomerAvatar(withoutWa), {
    avatarUrl: '/ig.jpg',
    sourceChannel: 'instagram',
  });

  const directFallback: InboxCustomer = {
    ...sampleCustomer,
    avatarUrl: '/direct.jpg',
    avatarSourceChannel: 'telegram',
    linkedChannels: [{ id: 'ch-wa', channel: 'whatsapp', handle: '+201001234567' }],
  };
  assert.deepEqual(resolveCustomerAvatar(directFallback), {
    avatarUrl: '/direct.jpg',
    sourceChannel: 'telegram',
  });

  const noAvatar: InboxCustomer = {
    ...sampleCustomer,
    avatarUrl: undefined,
    linkedChannels: [{ id: 'ch-wa', channel: 'whatsapp', handle: '+201001234567' }],
  };
  assert.deepEqual(resolveCustomerAvatar(noAvatar), { avatarUrl: null, sourceChannel: null });
});

test('formatAgentChatLabel formats strict English attribution without internal agent name', () => {
  assert.equal(formatAgentChatLabel('علاء عادل'), 'Agent - علاء عادل');
  assert.equal(formatAgentChatLabel('  Sara Ali  '), 'Agent - Sara Ali');
  assert.equal(formatAgentChatLabel(''), 'Agent - Team');
});

test('filterCopilotThreads filters by archive state, category, search query, and conversation', () => {
  const threads: CopilotThread[] = [
    {
      id: 't1',
      title: 'متابعة طلب مريم',
      category: 'sales',
      conversationId: 'c1',
      agentId: 'inbox-ag-customer',
      archived: false,
      createdAt: '2026-12-29T09:00:00Z',
      updatedAt: '2026-12-29T10:00:00Z',
      messages: [
        {
          id: 'cm1',
          conversationId: 'c1',
          role: 'assistant',
          content: 'تم تجهيز عرض الشحن المجاني',
          createdAt: '2026-12-29T10:00:00Z',
        },
      ],
    },
    {
      id: 't2',
      title: 'مراجعة استبدال خالد',
      category: 'orders',
      conversationId: 'c2',
      agentId: 'inbox-ag-customer',
      archived: true,
      createdAt: '2026-12-28T09:00:00Z',
      updatedAt: '2026-12-28T10:00:00Z',
      messages: [
        {
          id: 'cm2',
          conversationId: 'c2',
          role: 'user',
          content: 'حالة الشحنة رقم 44',
          createdAt: '2026-12-28T10:00:00Z',
        },
      ],
    },
    {
      id: 't3',
      title: 'مشكلة تسجيل الدخول',
      category: 'support',
      conversationId: 'c1',
      agentId: 'inbox-ag-customer',
      archived: false,
      createdAt: '2026-12-29T08:00:00Z',
      updatedAt: '2026-12-29T11:00:00Z',
      messages: [],
    },
  ];

  const activeAll = filterCopilotThreads(threads, { query: '', category: 'all', archived: false });
  assert.deepEqual(
    activeAll.map((t) => t.id),
    ['t3', 't1']
  );

  const archivedOnly = filterCopilotThreads(threads, { query: '', category: 'all', archived: true });
  assert.deepEqual(
    archivedOnly.map((t) => t.id),
    ['t2']
  );

  const salesOnly = filterCopilotThreads(threads, {
    query: '',
    archived: false,
    category: 'sales',
  });
  assert.deepEqual(
    salesOnly.map((t) => t.id),
    ['t1']
  );

  const queryHit = filterCopilotThreads(threads, {
    archived: false,
    category: 'all',
    query: 'الشحن المجاني',
  });
  assert.deepEqual(
    queryHit.map((t) => t.id),
    ['t1']
  );

  const scopedConv = filterCopilotThreads(threads, {
    query: '',
    category: 'all',
    archived: false,
    conversationId: 'c1',
  });
  assert.equal(scopedConv.length, 2);
});

test('filterAgentsForMember scopes delegation agents strictly to current user and defaults', () => {
  const agents: InboxAgentConfig[] = [
    {
      id: 'inbox-ag-customer',
      name: 'Zinok Customer',
      color: '#FF6700',
      responsibleMemberId: 'tm-1',
      autoReplyEnabled: true,
      apiKeyLabel: 'default',
      isDefault: true,
    },
    {
      id: 'ag-tm1',
      name: 'My Private Agent',
      color: '#1d78f2',
      responsibleMemberId: 'tm-1',
      autoReplyEnabled: true,
      apiKeyLabel: 'tm1',
    },
    {
      id: 'ag-tm2',
      name: 'Teammate Private Agent',
      color: '#10b981',
      responsibleMemberId: 'tm-2',
      autoReplyEnabled: true,
      apiKeyLabel: 'tm2',
    },
  ];
  const visibleForTm1 = filterAgentsForMember(agents, 'tm-1');
  assert.deepEqual(
    visibleForTm1.map((a) => a.id),
    ['inbox-ag-customer', 'ag-tm1']
  );

  const visibleForTm2 = filterAgentsForMember(agents, 'tm-2');
  assert.deepEqual(
    visibleForTm2.map((a) => a.id),
    ['inbox-ag-customer', 'ag-tm2']
  );
});

test('resolveActiveCopilotThreadForConversation never leaks another customer thread', () => {
  const threads: CopilotThread[] = [
    {
      id: 't-mariam',
      title: 'ملخص عرض باقة مريم',
      conversationId: 'conv-mariam',
      agentId: 'inbox-ag-customer',
      category: 'sales',
      archived: false,
      createdAt: '2026-12-29T09:00:00Z',
      updatedAt: '2026-12-29T10:00:00Z',
      messages: [],
    },
  ];

  // When viewing Khalid with Mariam's thread previously active, it MUST return null
  assert.equal(
    resolveActiveCopilotThreadForConversation(threads, 't-mariam', 'conv-khalid'),
    null
  );
  // When viewing Mariam, it returns her thread cleanly
  assert.equal(
    resolveActiveCopilotThreadForConversation(threads, 't-mariam', 'conv-mariam')?.id,
    't-mariam'
  );
  // When no conversation is selected, returns null if only customer threads exist
  assert.equal(
    resolveActiveCopilotThreadForConversation(threads, 't-mariam', null),
    null
  );

  // When a general private session is selected, it remains available anywhere without leaking customer threads
  const withGeneral: CopilotThread[] = [
    ...threads,
    {
      id: 't-general',
      title: 'استشارة عامة',
      conversationId: null,
      scope: 'general',
      agentId: 'inbox-ag-customer',
      category: 'general',
      archived: false,
      createdAt: '2026-12-29T08:00:00Z',
      updatedAt: '2026-12-29T11:00:00Z',
      messages: [],
    },
  ];
  assert.equal(
    resolveActiveCopilotThreadForConversation(withGeneral, 't-general', 'conv-khalid')?.id,
    't-general'
  );
  assert.equal(
    resolveActiveCopilotThreadForConversation(withGeneral, 't-mariam', null)?.id,
    't-general'
  );
  assert.deepEqual(
    filterCopilotThreads(withGeneral, {
      query: '',
      category: 'all',
      archived: false,
      scope: 'general',
    }).map((t) => t.id),
    ['t-general']
  );
});

test('buildAgentActivityFeed aggregates agent replies and missions chronologically with English labels', () => {
  const members: InboxTeamMember[] = [
    { id: 'tm-1', name: 'علاء عادل', role: 'مدير', handle: '@alaa', color: '#FF6700' },
  ];
  const conversations: InboxConversation[] = [
    {
      id: 'conv-1',
      customerId: 'cust-1',
      channel: 'whatsapp',
      status: 'open',
      priority: 'normal',
      folderId: null,
      assignedMemberId: 'tm-1',
      assignedAgentId: 'inbox-ag-customer',
      unreadCount: 0,
      copilotMessages: [],
      updatedAt: '2026-12-29T10:00:00Z',
      messages: [
        {
          id: 'm-cust',
          conversationId: 'conv-1',
          role: 'customer',
          content: 'مرحباً',
          senderName: 'أحمد سالم',
          createdAt: '2026-12-29T09:00:00Z',
        },
        {
          id: 'm-agent',
          conversationId: 'conv-1',
          role: 'agent',
          content: 'أهلاً بك، جاري مراجعة طلبك',
          senderName: 'Zinok Customer',
          responsibleMemberId: 'tm-1',
          responsibleMemberName: 'علاء عادل',
          createdAt: '2026-12-29T09:30:00Z',
        },
      ],
    },
  ];
  const missions: AgentMission[] = [
    {
      id: 'ms-1',
      agentId: 'inbox-ag-customer',
      responsibleMemberId: 'tm-1',
      targetType: 'conversation',
      targetId: 'conv-1',
      targetLabel: 'أحمد سالم',
      goal: 'إغلاق صفقة الهودي',
      status: 'active',
      autoReply: false,
      createdAt: '2026-12-29T10:15:00Z',
    },
  ];

  const feed = buildAgentActivityFeed(conversations, [sampleCustomer], missions, members);
  assert.equal(feed.length, 2);
  assert.equal(feed[0].kind, 'mission');
  assert.equal(feed[0].agentChatLabel, 'Agent - علاء عادل');
  assert.equal(feed[0].statusLabel, 'توكيل نشط');
  assert.equal(feed[1].kind, 'reply');
  assert.equal(feed[1].agentChatLabel, 'Agent - علاء عادل');
  assert.equal(feed[1].statusLabel, 'رد مُرسل');
});

test('buildInboxCopilotReply provides grounded summary in private general session mode', () => {
  const orders: InboxOrder[] = [
    {
      id: 'o1',
      orderNumber: 'ORD-1',
      customerId: 'cust-1',
      storeId: null,
      storeName: 'مباشر',
      productName: 'هودي',
      variant: 'M',
      quantity: 1,
      totalAmount: 500,
      currency: 'ج.م',
      shippingAddress: 'شارع 1',
      shippingCity: 'القاهرة',
      status: 'pending',
      createdAt: '2026-12-29T10:00:00Z',
    },
  ];
  const reply = buildInboxCopilotReply('ملخص الطلبات', undefined, undefined, orders, 'Zinok Customer');
  assert.ok(reply.includes('500'));
  assert.ok(reply.includes('1'));
});
