import test from 'node:test';
import assert from 'node:assert/strict';
import type { Conversation, MemoryItem } from '../../types/workspace';
import {
  analyzeConversationsForMemories,
  CONTEXT_CATEGORIES,
  filterMemoriesForTab,
  groupMemoriesByDate,
  isConversationInRange,
  resolveMemoryContextType,
  resolveMemoryLayer,
  validateAnalysisRange,
} from './memoryLogic';

const SAMPLE_MEMORIES: MemoryItem[] = [
  {
    id: 'm-id',
    title: 'Product engineer',
    content: 'I work as a frontend engineer',
    category: 'سياق',
    layer: 'identities',
    updatedAt: '2026-12-29',
  },
  {
    id: 'm-pref',
    title: 'Arabic preference',
    content: 'أفضل الواجهة العربية مع دعم الإنجليزية',
    category: 'تفضيل',
    updatedAt: '2026-12-28',
  },
  {
    id: 'm-ctx',
    title: 'Zinok Launch',
    content: 'Ship the Memory module cleanly',
    category: 'مشروع',
    updatedAt: '2026-12-29',
  },
  {
    id: 'm-act',
    title: 'Reviewed docs',
    content: 'Checked API endpoints notes',
    category: 'ملاحظة',
    updatedAt: '2026-12-27',
  },
];

test('CONTEXT_CATEGORIES defines all 5 reference context types', () => {
  assert.deepEqual(
    CONTEXT_CATEGORIES.map((c) => c.id),
    ['projects', 'goals', 'relationships', 'events', 'other']
  );
});

test('resolveMemoryLayer maps explicit layer and legacy Arabic categories', () => {
  assert.equal(resolveMemoryLayer(SAMPLE_MEMORIES[0]), 'identities');
  assert.equal(resolveMemoryLayer(SAMPLE_MEMORIES[1]), 'preferences');
  assert.equal(resolveMemoryLayer(SAMPLE_MEMORIES[2]), 'contexts');
  assert.equal(resolveMemoryLayer(SAMPLE_MEMORIES[3]), 'activities');
  assert.equal(resolveMemoryContextType(SAMPLE_MEMORIES[2]), 'projects');
});

test('filterMemoriesForTab filters by active tab and multilingual query', () => {
  assert.equal(filterMemoriesForTab(SAMPLE_MEMORIES, 'home', '').length, 4);
  assert.deepEqual(
    filterMemoriesForTab(SAMPLE_MEMORIES, 'identities', '').map((m) => m.id),
    ['m-id']
  );
  assert.deepEqual(
    filterMemoriesForTab(SAMPLE_MEMORIES, 'preferences', 'العربية').map((m) => m.id),
    ['m-pref']
  );
  assert.deepEqual(
    filterMemoriesForTab(SAMPLE_MEMORIES, 'activities', 'frontend'),
    []
  );
});

test('groupMemoriesByDate sorts newest dates first and groups items cleanly', () => {
  const groups = groupMemoriesByDate(SAMPLE_MEMORIES);
  assert.deepEqual(
    groups.map((g) => g.date),
    ['2026-12-29', '2026-12-28', '2026-12-27']
  );
  assert.equal(groups[0].items.length, 2);
});

test('validateAnalysisRange and isConversationInRange handle optional inclusive bounds', () => {
  assert.deepEqual(validateAnalysisRange({ startDate: '', endDate: '' }), {
    valid: true,
    errorKey: null,
    hasRange: false,
  });
  assert.equal(
    validateAnalysisRange({ startDate: '2026-12-30', endDate: '2026-12-10' }).valid,
    false
  );
  assert.equal(
    validateAnalysisRange({ startDate: '2026-12-10', endDate: '2026-12-30' }).valid,
    true
  );

  assert.equal(
    isConversationInRange('2026-12-15T10:00:00.000Z', {
      startDate: '2026-12-10',
      endDate: '2026-12-20',
    }),
    true
  );
  assert.equal(
    isConversationInRange('2026-12-25T10:00:00.000Z', {
      startDate: '2026-12-10',
      endDate: '2026-12-20',
    }),
    false
  );
});

test('analyzeConversationsForMemories extracts structured layers, respects processed IDs, and deduplicates', () => {
  const conversations: Conversation[] = [
    {
      id: 'c-1',
      title: 'Intro chat',
      agentId: 'ag-1',
      modelId: 'deepseek',
      folderId: null,
      targetId: 'local',
      updatedAt: '2026-12-28T09:00:00.000Z',
      messages: [
        {
          id: 'u-1',
          role: 'user',
          content: 'I am Sara and I work as a designer.',
          timestamp: '2026-12-28T09:00:00.000Z',
          modelId: 'deepseek',
          agentId: 'ag-1',
        },
        {
          id: 'u-2',
          role: 'user',
          content: 'I prefer concise bullet points.',
          timestamp: '2026-12-28T09:01:00.000Z',
          modelId: 'deepseek',
          agentId: 'ag-1',
        },
        {
          id: 'u-3',
          role: 'user',
          content: 'My goal is to learn Arabic this year.',
          timestamp: '2026-12-28T09:02:00.000Z',
          modelId: 'deepseek',
          agentId: 'ag-1',
        },
      ],
    },
    {
      id: 'c-2',
      title: 'Processed chat',
      agentId: 'ag-1',
      modelId: 'deepseek',
      folderId: null,
      targetId: 'local',
      updatedAt: '2026-12-28T12:00:00.000Z',
      messages: [
        {
          id: 'u-4',
          role: 'user',
          content: 'I prefer light mode.',
          timestamp: '2026-12-28T12:00:00.000Z',
          modelId: 'deepseek',
          agentId: 'ag-1',
        },
      ],
    },
    {
      id: 'c-3',
      title: 'Quick lookup',
      agentId: 'ag-1',
      modelId: 'deepseek',
      folderId: null,
      targetId: 'local',
      updatedAt: '2026-12-29T10:00:00.000Z',
      messages: [
        {
          id: 'u-5',
          role: 'user',
          content: 'Check server port configuration steps',
          timestamp: '2026-12-29T10:00:00.000Z',
          modelId: 'deepseek',
          agentId: 'ag-1',
        },
      ],
    },
  ];

  const firstRun = analyzeConversationsForMemories(
    conversations,
    [],
    { startDate: '', endDate: '' },
    ['c-2']
  );

  assert.equal(firstRun.matchedConversationsCount, 2);
  assert.deepEqual(firstRun.analyzedConversationIds, ['c-1', 'c-3']);
  assert.equal(firstRun.newMemories.length, 4);
  assert.deepEqual(
    firstRun.newMemories.map((m) => m.layer),
    ['identities', 'preferences', 'contexts', 'activities']
  );
  assert.equal(firstRun.newMemories[2].contextType, 'goals');

  // Re-running without marking processed still deduplicates identically
  const secondRun = analyzeConversationsForMemories(
    conversations,
    firstRun.newMemories.map((m, idx) => ({
      ...m,
      id: `gen-${idx}`,
      updatedAt: '2026-12-29',
    })),
    { startDate: '', endDate: '' },
    ['c-2']
  );
  assert.equal(secondRun.newMemories.length, 0);
});
