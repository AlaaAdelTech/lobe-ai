import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInstructionSlashCommand,
  buildAgentGreeting,
  buildTokenActivityGrid,
  buildWorkTaskPayloadFromTemplate,
  computeAgentProfileMetrics,
  computeAgentUsageStatistics,
  cycleAgentSearchScope,
  cycleAgentWorkspaceKbSort,
  deriveAgentHandle,
  detectMentionTrigger,
  detectSlashCommandTrigger,
  ENGINE_CATALOG,
  filterAgentsForSwitcher,
  AGENT_TASK_TEMPLATES,
  filterAgentTopics,
  filterAgentWorkTasks,
  formatAttachmentBytes,
  formatTaskScheduleCountdown,
  formatUsdCost,
  generateCharacterCardDraft,
  getAgentTaskTemplateBatch,
  getEngineMeta,
  getExecutionEnvLabel,
  getExecutionModeLabel,
  getPersonalDeviceLabel,
  IM_BOT_CHANNELS,
  insertAgentMention,
  INSTRUCTION_SLASH_COMMANDS,
  isImBotConnected,
  normalizeCharacterCard,
  normalizeImBotsConfig,
  normalizeKnowledgeConfig,
  parseReplyingTexts,
  pickNextSuggestedAgentName,
  BUILTIN_AGENT_TOOLS,
  countEnabledAgentCredentials,
  countEnabledAgentTools,
  filterAgentCredentials,
  isAgentCredentialEnabled,
  isAgentToolEnabled,
  normalizeCredentialsConfig,
  normalizeToolsConfig,
  parseCredentialsErrorFlag,
  resolveAgentEngineId,
  resolveAgentWorkspaceKbItems,
  searchAgentRecords,
  setAllAgentCredentialsEnabled,
  setAllAgentToolsEnabled,
  shouldShowPersonalDeviceBanner,
  sortAgentWorkspaceKbItems,
  SUGGESTED_AGENT_NAMES,
  suggestSpeakingLine,
  toggleAgentCredential,
  toggleAgentTool,
  toggleImBotConnection,
  toggleKnowledgeBaseEnabled,
  validateWebhookCallbackUrl,
  WORKSPACE_AGENT_CREDENTIALS,
} from './agentsLogic';
import type { Agent, Conversation } from '../../types/workspace';

const sampleAgents: Agent[] = [
  {
    id: 'axoz',
    name: 'Zinok',
    role: 'المساعد العام',
    instructions: 'Be helpful',
    color: '#FF6700',
    defaultModelId: 'deepseek-v4.1-flash:free',
    greetingHint: 'What next?',
    isDefault: true,
  },
  {
    id: 'atlas',
    name: 'Atlas Helper',
    role: 'Research assistant',
    instructions: 'Analyze sources',
    color: '#E11D48',
    defaultModelId: 'claude-sonnet-4',
    greetingHint: 'Ready to research',
  },
];

const sampleConversations: Conversation[] = [
  {
    id: 'c1',
    title: 'Zinok launch plan',
    agentId: 'axoz',
    modelId: 'deepseek-v4.1-flash:free',
    folderId: null,
    targetId: 'cloud',
    updatedAt: '2026-12-28T10:00:00.000Z',
    messages: [
      {
        id: 'm1',
        role: 'user',
        content: 'Draft launch checklist',
        timestamp: '2026-12-28T10:00:00.000Z',
        modelId: 'deepseek-v4.1-flash:free',
        agentId: 'axoz',
      },
    ],
  },
  {
    id: 'c2',
    title: 'Atlas competitor notes',
    agentId: 'atlas',
    modelId: 'claude-sonnet-4',
    folderId: null,
    targetId: 'local',
    updatedAt: '2026-12-29T12:00:00.000Z',
    messages: [
      {
        id: 'm2',
        role: 'user',
        content: 'Compare pricing tiers carefully',
        timestamp: '2026-12-29T12:00:00.000Z',
        modelId: 'claude-sonnet-4',
        agentId: 'atlas',
      },
    ],
  },
];

test('filterAgentTopics scopes topics strictly to the requested agent', () => {
  const atlasTopics = filterAgentTopics(sampleConversations, 'atlas');
  assert.equal(atlasTopics.length, 1);
  assert.equal(atlasTopics[0].id, 'c2');
});

test('filterAgentsForSwitcher matches name and role case-insensitively', () => {
  assert.equal(filterAgentsForSwitcher(sampleAgents, '').length, 2);
  assert.equal(filterAgentsForSwitcher(sampleAgents, 'atlas')[0].id, 'atlas');
  assert.equal(filterAgentsForSwitcher(sampleAgents, 'research')[0].id, 'atlas');
  assert.equal(filterAgentsForSwitcher(sampleAgents, 'nonexistent').length, 0);
});

test('detectMentionTrigger triggers only at start or after whitespace', () => {
  const startMatch = detectMentionTrigger('@atl', 4);
  assert.deepEqual(startMatch, { startIndex: 0, endIndex: 4, query: 'atl' });

  const midMatch = detectMentionTrigger('Ask @Ax', 7);
  assert.deepEqual(midMatch, { startIndex: 4, endIndex: 7, query: 'Ax' });

  assert.equal(detectMentionTrigger('user@example.com', 16), null);
  assert.equal(detectMentionTrigger('Hello world', 11), null);
});

test('insertAgentMention replaces trigger cleanly and advances cursor', () => {
  const match = detectMentionTrigger('Assign @at now', 10);
  assert.ok(match);
  const result = insertAgentMention('Assign @at now', match, 'Atlas Helper');
  assert.equal(result.value, 'Assign @Atlas Helper  now');
  assert.equal(result.cursorPosition, 'Assign @Atlas Helper '.length);
});

test('buildAgentGreeting and execution labels localize for Arabic and English', () => {
  assert.equal(buildAgentGreeting(sampleAgents[1], 'en').name, 'Atlas Helper');
  assert.match(buildAgentGreeting(sampleAgents[1], 'ar').prefix, /مرحباً/);
  assert.equal(getExecutionEnvLabel('auto', 'en'), 'Auto · No device online');
  assert.equal(getExecutionModeLabel('manual', 'en'), 'Manual');
  assert.equal(getExecutionModeLabel('manual', 'ar'), 'يدوي');
});

test('searchAgentRecords enforces agent isolation across topics and messages', () => {
  const results = searchAgentRecords({
    agentId: 'atlas',
    conversations: sampleConversations,
    tasks: [],
    workTasks: [],
    goals: [],
    query: 'pricing',
    scope: 'all',
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].kind, 'message');
  assert.equal(results[0].targetId, 'c2');

  const crossAgent = searchAgentRecords({
    agentId: 'atlas',
    conversations: sampleConversations,
    tasks: [],
    workTasks: [],
    goals: [],
    query: 'launch',
    scope: 'all',
  });
  assert.equal(crossAgent.length, 0);
});

test('pickNextSuggestedAgentName cycles deterministically without repeating current name', () => {
  const first = pickNextSuggestedAgentName('');
  assert.equal(first, SUGGESTED_AGENT_NAMES[0]);
  const second = pickNextSuggestedAgentName(first);
  assert.notEqual(second, first);
  assert.equal(second, SUGGESTED_AGENT_NAMES[1]);
  const wrapped = pickNextSuggestedAgentName(
    SUGGESTED_AGENT_NAMES[SUGGESTED_AGENT_NAMES.length - 1]
  );
  assert.equal(wrapped, SUGGESTED_AGENT_NAMES[0]);
});

test('deriveAgentHandle prefers explicit handle and slugs names cleanly', () => {
  assert.equal(deriveAgentHandle({ id: 'atlas', name: 'Atlas Helper' }), '@atlas-helper');
  assert.equal(
    deriveAgentHandle({ id: 'atlas', name: 'Atlas', handle: 'nobody-quick-seen' }),
    '@nobody-quick-seen'
  );
  assert.equal(
    deriveAgentHandle({ id: 'atlas', name: 'Atlas', handle: '@custom-handle' }),
    '@custom-handle'
  );
});

test('computeAgentProfileMetrics and buildTokenActivityGrid reflect real activity', () => {
  const metrics = computeAgentProfileMetrics({
    agentId: 'atlas',
    conversations: sampleConversations,
    tasks: [],
    workTasks: [],
  });
  assert.ok(metrics.totalTokens > 0);
  assert.equal(metrics.tasksDelivered, 0);
  assert.equal(metrics.medianTaskTime, '--');

  const grid = buildTokenActivityGrid({
    agentId: 'atlas',
    conversations: sampleConversations,
    now: new Date('2026-12-29T12:00:00.000Z'),
  });
  assert.equal(grid.length, 52);
  assert.equal(grid[0].length, 7);
  const flatMax = Math.max(...grid.flat());
  assert.ok(flatMax >= 1);
});

test('generateCharacterCardDraft fills only empty fields unless overwrite is enabled', () => {
  const empty = normalizeCharacterCard({});
  const filled = generateCharacterCardDraft(
    { id: 'atlas', name: 'Atlas Helper' },
    { ...empty, mbti: 'ENTP' },
    'en',
    0
  );
  assert.equal(filled.mbti, 'ENTP');
  assert.ok(filled.zodiac.length > 0);
  assert.ok(filled.habits[0].title.length > 0);
  assert.ok(filled.objects[0].title.length > 0);
  assert.ok(filled.speakingStyle.length > 0);
  assert.ok(filled.replyingText.includes('|'));
});

test('suggestSpeakingLine and parseReplyingTexts behave cleanly in ar and en', () => {
  const line = suggestSpeakingLine('', 'en', 0);
  assert.ok(line.length > 0);
  const appended = suggestSpeakingLine(line, 'en', 0);
  assert.ok(appended.includes('\n'));

  assert.deepEqual(parseReplyingTexts('', 'en'), ['Working']);
  assert.deepEqual(parseReplyingTexts('', 'ar'), ['يعمل الآن']);
  assert.deepEqual(parseReplyingTexts(' Thinking | Checking | ', 'en'), [
    'Thinking',
    'Checking',
  ]);
});

test('detectSlashCommandTrigger and applyInstructionSlashCommand handle inline templates cleanly', () => {
  assert.deepEqual(detectSlashCommandTrigger('/', 1), {
    startIndex: 0,
    endIndex: 1,
    query: '',
  });
  assert.deepEqual(detectSlashCommandTrigger('Hello\n/bou', 10), {
    startIndex: 6,
    endIndex: 10,
    query: 'bou',
  });
  assert.equal(detectSlashCommandTrigger('https://example.com/path', 24), null);
  assert.equal(detectSlashCommandTrigger('/cmd with space', 15), null);

  const match = detectSlashCommandTrigger('Intro\n/role', 11);
  assert.ok(match);
  const template = INSTRUCTION_SLASH_COMMANDS[0].templateEn;
  const applied = applyInstructionSlashCommand('Intro\n/role', match, template);
  assert.ok(applied.value.startsWith('Intro\n## Role & identity'));
  assert.equal(applied.cursorPosition, applied.value.length);
});

test('knowledge base config normalization, toggling, and file size formatting work cleanly', () => {
  const empty = normalizeKnowledgeConfig({});
  assert.deepEqual(empty.attachedKbIds, []);
  assert.deepEqual(empty.disabledKbIds, []);
  assert.deepEqual(empty.files, []);

  const withKb = { ...empty, attachedKbIds: ['kb-1'] };
  const toggledOff = toggleKnowledgeBaseEnabled(withKb, 'kb-1');
  assert.deepEqual(toggledOff.disabledKbIds, ['kb-1']);
  const toggledOn = toggleKnowledgeBaseEnabled(toggledOff, 'kb-1');
  assert.deepEqual(toggledOn.disabledKbIds, []);

  assert.equal(formatAttachmentBytes(0), '0 B');
  assert.equal(formatAttachmentBytes(512), '512 B');
  assert.equal(formatAttachmentBytes(2048), '2 KB');
  assert.equal(formatAttachmentBytes(1572864), '1.5 MB');
});

test('engine catalog and resolution respect default, legacy cliEngine, and explicit config', () => {
  assert.equal(resolveAgentEngineId({}), 'axoz');
  assert.equal(resolveAgentEngineId({ cliEngine: 'codex' }), 'codex');
  assert.equal(
    resolveAgentEngineId({
      cliEngine: 'codex',
      engineConfig: { engineId: 'hermes', endpointUrl: 'https://example.com' },
    }),
    'hermes'
  );
  assert.equal(getEngineMeta('unknown-id').id, 'axoz');
  assert.ok(ENGINE_CATALOG.some((item) => item.category === 'cli'));
  assert.ok(ENGINE_CATALOG.some((item) => item.category === 'external'));
});

test('built-in agent tools catalog and toggling helpers behave deterministically', () => {
  assert.equal(BUILTIN_AGENT_TOOLS.length, 16);
  const uniqueIds = new Set(BUILTIN_AGENT_TOOLS.map((tool) => tool.id));
  assert.equal(uniqueIds.size, 16);

  assert.equal(countEnabledAgentTools(undefined), 16);
  assert.equal(isAgentToolEnabled(undefined, 'memory'), true);
  assert.equal(isAgentToolEnabled(undefined, 'nonexistent'), false);

  const disabledWeb = toggleAgentTool(undefined, 'web-browsing');
  assert.equal(countEnabledAgentTools(disabledWeb), 15);
  assert.equal(isAgentToolEnabled(disabledWeb, 'web-browsing'), false);

  const reEnabledWeb = toggleAgentTool(disabledWeb, 'web-browsing');
  assert.equal(countEnabledAgentTools(reEnabledWeb), 16);

  const allOff = setAllAgentToolsEnabled(reEnabledWeb, false);
  assert.equal(countEnabledAgentTools(allOff), 0);
  const allOn = setAllAgentToolsEnabled(allOff, true);
  assert.equal(countEnabledAgentTools(allOn), 16);

  const normalized = normalizeToolsConfig({
    disabledToolIds: ['memory', 'memory', 'stale-id'],
    memoryConfig: { maxItems: 999, autoSave: false },
  });
  assert.deepEqual(normalized.disabledToolIds, ['memory']);
  assert.deepEqual(normalized.memoryConfig, { maxItems: 100, autoSave: false });
});

test('workspace credentials catalog and opt-out toggling helpers behave deterministically', () => {
  const total = WORKSPACE_AGENT_CREDENTIALS.length;
  assert.ok(total >= 4);
  const uniqueIds = new Set(WORKSPACE_AGENT_CREDENTIALS.map((cred) => cred.id));
  assert.equal(uniqueIds.size, total);

  // All credentials default to ON
  assert.equal(countEnabledAgentCredentials(undefined), total);
  assert.equal(isAgentCredentialEnabled(undefined, 'google-workspace'), true);
  assert.equal(isAgentCredentialEnabled(undefined, 'unknown-cred'), false);

  // Toggle single credential OFF and back ON
  const disabledOne = toggleAgentCredential(undefined, 'github-app');
  assert.equal(countEnabledAgentCredentials(disabledOne), total - 1);
  assert.equal(isAgentCredentialEnabled(disabledOne, 'github-app'), false);
  assert.equal(isAgentCredentialEnabled(disabledOne, 'google-workspace'), true);

  const filteredOff = filterAgentCredentials(WORKSPACE_AGENT_CREDENTIALS, disabledOne, '', 'off');
  assert.deepEqual(
    filteredOff.map((c) => c.id),
    ['github-app']
  );

  const filteredQuery = filterAgentCredentials(WORKSPACE_AGENT_CREDENTIALS, disabledOne, 'slack', 'all');
  assert.deepEqual(
    filteredQuery.map((c) => c.id),
    ['slack-workspace']
  );

  const reEnabled = toggleAgentCredential(disabledOne, 'github-app');
  assert.equal(countEnabledAgentCredentials(reEnabled), total);

  // Bulk disable / enable
  const allOff = setAllAgentCredentialsEnabled(reEnabled, false);
  assert.equal(countEnabledAgentCredentials(allOff), 0);
  const allOn = setAllAgentCredentialsEnabled(allOff, true);
  assert.equal(countEnabledAgentCredentials(allOn), total);

  // Normalization deduplicates and drops stale IDs
  const normalized = normalizeCredentialsConfig({
    disabledCredentialIds: ['github-app', 'github-app', 'stale-cred'],
  });
  assert.deepEqual(normalized.disabledCredentialIds, ['github-app']);

  // Query flag helper
  assert.equal(parseCredentialsErrorFlag('?credentialsError=1'), true);
  assert.equal(parseCredentialsErrorFlag('?credentialsError=0'), false);
  assert.equal(parseCredentialsErrorFlag(''), false);
});

test('IM bots catalog, connection toggling, banner visibility, and webhook validation work cleanly', () => {
  assert.equal(IM_BOT_CHANNELS.length, 13);
  const comingSoonIds = IM_BOT_CHANNELS.filter((c) => c.comingSoon).map((c) => c.id);
  assert.deepEqual(comingSoonIds, ['whatsapp', 'imessage']);

  // Normalization drops comingSoon and unknown IDs and deduplicates
  const normalized = normalizeImBotsConfig({
    connectedChannelIds: ['discord', 'discord', 'whatsapp', 'unknown'],
    webhookUrl: '  https://example.com/hook  ',
  });
  assert.deepEqual(normalized.connectedChannelIds, ['discord']);
  assert.equal(normalized.webhookUrl, 'https://example.com/hook');

  // Toggle connect / disconnect
  const connected = toggleImBotConnection(undefined, 'telegram', true);
  assert.equal(isImBotConnected(connected, 'telegram'), true);
  assert.equal(isImBotConnected(connected, 'whatsapp'), false);
  const ignoredComingSoon = toggleImBotConnection(connected, 'imessage', true);
  assert.deepEqual(ignoredComingSoon.connectedChannelIds, ['telegram']);
  const disconnected = toggleImBotConnection(connected, 'telegram', false);
  assert.equal(isImBotConnected(disconnected, 'telegram'), false);

  // Personal device warning banner
  assert.equal(shouldShowPersonalDeviceBanner(undefined), true);
  assert.equal(shouldShowPersonalDeviceBanner('auto'), true);
  assert.equal(shouldShowPersonalDeviceBanner('local'), true);
  assert.equal(shouldShowPersonalDeviceBanner('cloud'), false);
  assert.equal(getPersonalDeviceLabel('auto', false), 'Auto-select device');

  // Webhook URL validation
  assert.equal(validateWebhookCallbackUrl('https://bot.zinok.app/hook').valid, true);
  assert.equal(validateWebhookCallbackUrl('javascript:alert(1)').valid, false);
  assert.equal(validateWebhookCallbackUrl('').valid, false);
});

test('computeAgentUsageStatistics scopes by agent, range, dimension, and model cleanly', () => {
  const now = new Date('2026-12-29T12:00:00Z');
  const convs: Conversation[] = [
    {
      id: 'c-in-range',
      title: 'Stats test',
      agentId: 'axoz',
      modelId: 'deepseek-v4.1-flash',
      folderId: null,
      targetId: 'cloud',
      updatedAt: '2026-12-28T10:00:00Z',
      messages: [
        {
          id: 'm1',
          role: 'user',
          content: 'a'.repeat(400),
          timestamp: '2026-12-28T10:00:00Z',
          modelId: 'deepseek-v4.1-flash',
          agentId: 'axoz',
        },
        {
          id: 'm2',
          role: 'assistant',
          content: 'b'.repeat(800),
          timestamp: '2026-12-28T10:01:00Z',
          modelId: 'deepseek-v4.1-flash',
          agentId: 'axoz',
        },
        {
          id: 'm3',
          role: 'assistant',
          content: 'c'.repeat(400),
          timestamp: '2026-12-10T10:00:00Z',
          modelId: 'claude-3.7-sonnet',
          agentId: 'axoz',
        },
      ],
    },
    {
      id: 'c-other-agent',
      title: 'Other',
      agentId: 'writer',
      modelId: 'glm-5.2',
      folderId: null,
      targetId: 'cloud',
      updatedAt: '2026-12-28T10:00:00Z',
      messages: [
        {
          id: 'm4',
          role: 'assistant',
          content: 'x'.repeat(2000),
          timestamp: '2026-12-28T10:00:00Z',
          modelId: 'glm-5.2',
          agentId: 'writer',
        },
      ],
    },
  ];

  // Empty agent returns zeroed KPIs and empty arrays
  const emptyStats = computeAgentUsageStatistics({
    agentId: 'missing',
    conversations: convs,
    dimension: 'day',
    rangeDays: 30,
    now,
  });
  assert.equal(emptyStats.hasData, false);
  assert.equal(emptyStats.totalTokens, 0);
  assert.equal(emptyStats.series.length, 0);
  assert.equal(emptyStats.byModel.length, 0);

  // 7d excludes Dec 10 message and ignores writer agent
  const weekStats = computeAgentUsageStatistics({
    agentId: 'axoz',
    conversations: convs,
    dimension: 'day',
    rangeDays: 7,
    now,
  });
  assert.equal(weekStats.hasData, true);
  assert.equal(weekStats.inputTokens, 100);
  assert.equal(weekStats.outputTokens, 200);
  assert.equal(weekStats.totalTokens, 300);
  assert.equal(weekStats.series.length, 7);
  assert.equal(weekStats.byModel.length, 1);
  assert.equal(weekStats.byModel[0].modelId, 'deepseek-v4.1-flash');

  // 30d includes both models and week dimension buckets cleanly
  const monthWeekly = computeAgentUsageStatistics({
    agentId: 'axoz',
    conversations: convs,
    dimension: 'week',
    rangeDays: 30,
    now,
  });
  assert.equal(monthWeekly.totalTokens, 400);
  assert.equal(monthWeekly.byModel.length, 2);
  assert.equal(monthWeekly.byModel[0].modelId, 'claude-3.7-sonnet');
  assert.ok(monthWeekly.series.length >= 4 && monthWeekly.series.length <= 6);

  // Cost formatting
  assert.equal(formatUsdCost(0), '$0.00');
  assert.equal(formatUsdCost(0.0015), '$0.0015');
  assert.equal(formatUsdCost(2.5), '$2.50');
});

test('searchAgentRecords supports time range, sort order, workspace scope toggle, and Tab cycling', () => {
  assert.equal(cycleAgentSearchScope('all'), 'topic');
  assert.equal(cycleAgentSearchScope('topic'), 'message');
  assert.equal(cycleAgentSearchScope('goal'), 'all');

  const nowMs = Date.parse('2026-12-29T12:00:00Z');
  const convs: Conversation[] = [
    {
      id: 't-old',
      title: 'Old Alpha Topic',
      agentId: 'atlas',
      modelId: 'deepseek-v4.1-flash',
      folderId: null,
      targetId: 'cloud',
      updatedAt: '2026-11-01T10:00:00Z',
      messages: [],
    },
    {
      id: 't-new',
      title: 'Recent Alpha Topic',
      agentId: 'atlas',
      modelId: 'deepseek-v4.1-flash',
      folderId: null,
      targetId: 'cloud',
      updatedAt: '2026-12-28T10:00:00Z',
      messages: [],
    },
    {
      id: 't-other',
      title: 'Other Agent Alpha Topic',
      agentId: 'writer',
      modelId: 'deepseek-v4.1-flash',
      folderId: null,
      targetId: 'cloud',
      updatedAt: '2026-12-29T09:00:00Z',
      messages: [],
    },
  ];

  // Scoped newest first
  const scopedNewest = searchAgentRecords({
    agentId: 'atlas',
    conversations: convs,
    tasks: [],
    workTasks: [],
    goals: [],
    query: 'alpha',
    scope: 'topic',
    scopedToAgent: true,
    timeRange: 'all',
    sortOrder: 'newest',
    nowMs,
  });
  assert.deepEqual(
    scopedNewest.map((r) => r.targetId),
    ['t-new', 't-old']
  );

  // Scoped oldest first
  const scopedOldest = searchAgentRecords({
    agentId: 'atlas',
    conversations: convs,
    tasks: [],
    workTasks: [],
    goals: [],
    query: 'alpha',
    scope: 'topic',
    scopedToAgent: true,
    timeRange: 'all',
    sortOrder: 'oldest',
    nowMs,
  });
  assert.deepEqual(
    scopedOldest.map((r) => r.targetId),
    ['t-old', 't-new']
  );

  // Time range filter excludes old topic
  const recentOnly = searchAgentRecords({
    agentId: 'atlas',
    conversations: convs,
    tasks: [],
    workTasks: [],
    goals: [],
    query: 'alpha',
    scope: 'topic',
    scopedToAgent: true,
    timeRange: '7d',
    sortOrder: 'newest',
    nowMs,
  });
  assert.deepEqual(
    recentOnly.map((r) => r.targetId),
    ['t-new']
  );

  // Unscoped includes other agent topics too
  const unscoped = searchAgentRecords({
    agentId: 'atlas',
    conversations: convs,
    tasks: [],
    workTasks: [],
    goals: [],
    query: 'alpha',
    scope: 'topic',
    scopedToAgent: false,
    timeRange: 'all',
    sortOrder: 'newest',
    nowMs,
  });
  assert.deepEqual(
    unscoped.map((r) => r.targetId),
    ['t-other', 't-new', 't-old']
  );
});

test('getAgentTaskTemplateBatch cycles 6-card batches and filterAgentWorkTasks scopes strictly by agent', () => {
  assert.equal(AGENT_TASK_TEMPLATES.length, 12);
  const firstBatch = getAgentTaskTemplateBatch(0);
  const secondBatch = getAgentTaskTemplateBatch(1);
  const wrappedBatch = getAgentTaskTemplateBatch(2);
  assert.equal(firstBatch.length, 6);
  assert.equal(secondBatch.length, 6);
  assert.equal(firstBatch[0].id, 'tpl-morning-ritual');
  assert.notEqual(firstBatch[0].id, secondBatch[0].id);
  assert.equal(wrappedBatch[0].id, firstBatch[0].id);

  const sampleTasks = [
    {
      id: 'w1',
      key: 'TSK-1',
      title: 'Draft launch brief',
      instruction: 'Prepare Q1 launch brief',
      status: 'backlog' as const,
      priority: 'high' as const,
      labels: ['launch'],
      projectId: null,
      agentId: 'atlas',
      assigneeId: null,
      creatorId: 'user',
      dueDate: null,
      attachments: [],
      createdAt: '2026-12-28T10:00:00Z',
    },
    {
      id: 'w2',
      key: 'TSK-2',
      title: 'Done report',
      instruction: 'Archive weekly report',
      status: 'completed' as const,
      priority: 'none' as const,
      labels: [],
      projectId: null,
      agentId: 'atlas',
      assigneeId: null,
      creatorId: 'user',
      dueDate: null,
      attachments: [],
      createdAt: '2026-12-27T10:00:00Z',
    },
    {
      id: 'w3',
      key: 'TSK-3',
      title: 'Other agent task',
      instruction: 'Ignore me',
      status: 'backlog' as const,
      priority: 'none' as const,
      labels: [],
      projectId: null,
      agentId: 'writer',
      assigneeId: null,
      creatorId: 'user',
      dueDate: null,
      attachments: [],
      createdAt: '2026-12-28T10:00:00Z',
    },
  ];

  assert.deepEqual(
    filterAgentWorkTasks(sampleTasks, 'atlas').map((t) => t.id),
    ['w1', 'w2']
  );
  assert.deepEqual(
    filterAgentWorkTasks(sampleTasks, 'atlas', { showCompleted: false }).map((t) => t.id),
    ['w1']
  );
  assert.deepEqual(
    filterAgentWorkTasks(sampleTasks, 'atlas', { query: 'launch' }).map((t) => t.id),
    ['w1']
  );
});

test('workspace knowledge base helpers filter active agent KBs and sort cleanly', () => {
  const agent = {
    knowledgeConfig: {
      documentRules: '',
      attachedKbIds: ['kb-1', 'kb-disabled'],
      disabledKbIds: ['kb-disabled'],
      files: [
        {
          id: 'file-1',
          name: 'Architecture.pdf',
          sizeLabel: '1.2 MB',
          addedAt: '2026-12-26T10:00:00Z',
        },
      ],
    },
  };

  const docs = [
    {
      id: 'd1',
      title: 'Beta Guide',
      content: '',
      locationLabel: 'KB 1',
      kbId: 'kb-1',
      folderId: null,
      creator: 'Alaa',
      createdByMe: true,
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-28T10:00:00Z',
      favorite: false,
      fullWidth: false,
      visibility: 'private' as const,
      views: 0,
      sizeBytes: 120,
      orderIndex: 0,
      versions: [],
    },
    {
      id: 'd2',
      title: 'Disabled Doc',
      content: '',
      locationLabel: 'KB 2',
      kbId: 'kb-disabled',
      folderId: null,
      creator: 'Alaa',
      createdByMe: true,
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-29T10:00:00Z',
      favorite: false,
      fullWidth: false,
      visibility: 'private' as const,
      views: 0,
      sizeBytes: 120,
      orderIndex: 1,
      versions: [],
    },
    {
      id: 'd3',
      title: 'Unattached Doc',
      content: '',
      locationLabel: 'My docs',
      kbId: null,
      folderId: null,
      creator: 'Alaa',
      createdByMe: true,
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-29T12:00:00Z',
      favorite: false,
      fullWidth: false,
      visibility: 'private' as const,
      views: 0,
      sizeBytes: 120,
      orderIndex: 2,
      versions: [],
    },
  ];

  const items = resolveAgentWorkspaceKbItems(agent, docs);
  assert.deepEqual(
    items.map((item) => item.id),
    ['d1', 'file-1']
  );

  assert.deepEqual(
    sortAgentWorkspaceKbItems(items, 'newest').map((item) => item.id),
    ['d1', 'file-1']
  );
  assert.deepEqual(
    sortAgentWorkspaceKbItems(items, 'oldest').map((item) => item.id),
    ['file-1', 'd1']
  );
  assert.deepEqual(
    sortAgentWorkspaceKbItems(items, 'title').map((item) => item.id),
    ['file-1', 'd1']
  );

  assert.equal(cycleAgentWorkspaceKbSort('newest'), 'oldest');
  assert.equal(cycleAgentWorkspaceKbSort('oldest'), 'title');
  assert.equal(cycleAgentWorkspaceKbSort('title'), 'newest');

  assert.deepEqual(resolveAgentWorkspaceKbItems({}, docs), []);
});

test('buildWorkTaskPayloadFromTemplate populates schedule, full instruction, and countdown', () => {
  const morningTpl = AGENT_TASK_TEMPLATES[0];
  const enPayload = buildWorkTaskPayloadFromTemplate(morningTpl, 'axoz', 'en');
  assert.equal(enPayload.title, 'Morning ritual');
  assert.equal(enPayload.status, 'scheduled');
  assert.equal(enPayload.scheduleLabel, 'Daily at 07:00');
  assert.match(enPayload.instruction, /Google Calendar/);

  const arPayload = buildWorkTaskPayloadFromTemplate(morningTpl, 'axoz', 'ar');
  assert.equal(arPayload.title, 'طقوس الصباح');
  assert.equal(arPayload.status, 'scheduled');
  assert.equal(arPayload.scheduleLabel, 'يومياً 07:00');

  const unscheduledTpl = AGENT_TASK_TEMPLATES[6];
  const backlogPayload = buildWorkTaskPayloadFromTemplate(unscheduledTpl, 'axoz', 'en');
  assert.equal(backlogPayload.status, 'backlog');
  assert.equal(backlogPayload.scheduleLabel, null);

  const now = new Date(2026, 11, 29, 6, 30, 0);
  assert.equal(formatTaskScheduleCountdown('Daily at 07:00', 'en', now), 'Next run in 00:30:00');
  assert.equal(formatTaskScheduleCountdown('يومياً 07:00', 'ar', now), 'التشغيل القادم خلال 00:30:00');
});


