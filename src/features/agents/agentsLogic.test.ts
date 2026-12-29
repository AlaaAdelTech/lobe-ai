import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInstructionSlashCommand,
  buildAgentGreeting,
  buildTokenActivityGrid,
  computeAgentProfileMetrics,
  deriveAgentHandle,
  detectMentionTrigger,
  detectSlashCommandTrigger,
  ENGINE_CATALOG,
  filterAgentsForSwitcher,
  filterAgentTopics,
  formatAttachmentBytes,
  generateCharacterCardDraft,
  getEngineMeta,
  getExecutionEnvLabel,
  getExecutionModeLabel,
  insertAgentMention,
  INSTRUCTION_SLASH_COMMANDS,
  normalizeCharacterCard,
  normalizeKnowledgeConfig,
  parseReplyingTexts,
  pickNextSuggestedAgentName,
  BUILTIN_AGENT_TOOLS,
  countEnabledAgentTools,
  isAgentToolEnabled,
  normalizeToolsConfig,
  resolveAgentEngineId,
  searchAgentRecords,
  setAllAgentToolsEnabled,
  SUGGESTED_AGENT_NAMES,
  suggestSpeakingLine,
  toggleAgentTool,
  toggleKnowledgeBaseEnabled,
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
