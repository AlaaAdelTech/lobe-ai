import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeUsageStatistics,
  filterSettingsSearchEntries,
  filterTrashItems,
  filterWorkspaceLabels,
  moveToolWithinCategory,
  normalizeSettingsExtended,
  parseSettingsBackupJson,
  partitionProviders,
} from './settingsLogic';
import { DEFAULT_PROVIDERS, DEFAULT_TOOLS } from './catalogData';
import type { Agent, Conversation } from '../../types/workspace';

test('filterSettingsSearchEntries matches "theme" across Appearance and Conversation', () => {
  const results = filterSettingsSearchEntries('theme', (k) => k);
  const ids = results.map((r) => r.id);
  assert.ok(ids.includes('appearance-theme'));
  assert.ok(ids.includes('conversation-code'));
  assert.ok(ids.includes('conversation-mermaid'));
  assert.ok(ids.includes('appearance-color'));
  assert.deepEqual(filterSettingsSearchEntries('   ', (k) => k), []);
});

test('partitionProviders splits enabled and disabled counts and filters by query', () => {
  const all = partitionProviders(DEFAULT_PROVIDERS, '');
  assert.equal(all.enabled.length, 8);
  assert.ok(all.disabled.length > 20);
  assert.ok(all.enabled.some((p) => p.id === 'zinok-cloud'));

  const filtered = partitionProviders(DEFAULT_PROVIDERS, 'deepseek');
  assert.equal(filtered.enabled.length, 1);
  assert.equal(filtered.enabled[0].id, 'deepseek');
  assert.equal(filtered.disabled.length, 0);
});

test('moveToolWithinCategory reorders reader tools without affecting search engines', () => {
  const moved = moveToolWithinCategory(DEFAULT_TOOLS, 'naive', -1);
  const searchEngines = moved.filter((t) => t.category === 'search');
  const readers = moved.filter((t) => t.category === 'reader');
  assert.equal(searchEngines.length, 1);
  assert.equal(searchEngines[0].id, 'searxng');
  assert.equal(readers[0].id, 'naive');
  assert.equal(readers[1].id, 'jina');
});

test('filterWorkspaceLabels and filterTrashItems scope accurately', () => {
  const labels = [
    { id: '1', name: 'Backend', color: '#2563eb', scope: 'agent' as const },
    { id: '2', name: 'Urgent', color: '#e11d48', scope: 'task' as const },
  ];
  assert.equal(filterWorkspaceLabels(labels, 'agent', '').length, 1);
  assert.equal(filterWorkspaceLabels(labels, 'task', 'urg')[0].id, '2');

  const trash = [
    { id: 't1', kind: 'topic' as const, title: 'Old chat', projectName: 'Alpha', deletedAt: '2026-12-29' },
    { id: 't2', kind: 'agent' as const, title: 'Draft bot', projectName: 'Beta', deletedAt: '2026-12-29' },
  ];
  assert.equal(filterTrashItems(trash, 'topic', 'all').length, 1);
  assert.equal(filterTrashItems(trash, 'all', 'Beta')[0].id, 't2');
});

test('parseSettingsBackupJson validates shape and ignores non-array corrupt collections', () => {
  assert.equal(parseSettingsBackupJson('{bad json').ok, false);
  assert.equal(parseSettingsBackupJson('{"unrelated": true}').ok, false);

  const valid = parseSettingsBackupJson(
    JSON.stringify({
      appearance: { interfaceDensity: 'loose' },
      labs: { agentGraphRuntime: true },
      providers: 'not-an-array',
    })
  );
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.appearance?.interfaceDensity, 'loose');
  assert.equal(valid.data?.providers, undefined);
});

test('normalizeSettingsExtended preserves defaults for missing or corrupt fields', () => {
  const merged = normalizeSettingsExtended({ providers: [] });
  assert.equal(merged.providers.length, DEFAULT_PROVIDERS.length);
  assert.equal(merged.memoryPrefs.aggressiveness, 'medium');
  assert.equal(merged.labs.agentGraphRuntime, false);
});

test('computeUsageStatistics computes honest real metrics from store conversations', () => {
  const agents: Agent[] = [
    {
      id: 'zinok',
      name: 'Zinok',
      role: 'General',
      instructions: '',
      color: '#FF6700',
      defaultModelId: 'deepseek-v4.1-flash:free',
      greetingHint: '',
      isDefault: true,
    },
  ];
  const conversations: Conversation[] = [
    {
      id: 'c1',
      title: 'Competitor research',
      agentId: 'zinok',
      modelId: 'deepseek-v4.1-flash:free',
      folderId: null,
      targetId: 'cloud',
      updatedAt: '2026-12-29T10:00:00.000Z',
      messages: [
        {
          id: 'm1',
          role: 'user',
          content: 'Hi',
          timestamp: '2026-12-29T10:00:00.000Z',
          modelId: 'deepseek-v4.1-flash:free',
          agentId: 'zinok',
        },
        {
          id: 'm2',
          role: 'assistant',
          content: 'Hello',
          timestamp: '2026-12-29T10:01:00.000Z',
          modelId: 'deepseek-v4.1-flash:free',
          agentId: 'zinok',
        },
      ],
    },
  ];

  const stats = computeUsageStatistics({
    agents,
    conversations,
    selectedMonth: '2026-12',
    now: new Date('2026-12-29T12:00:00.000Z'),
  });

  assert.equal(stats.agentsCount, 1);
  assert.equal(stats.topicsCount, 1);
  assert.equal(stats.messagesCount, 2);
  assert.equal(stats.activeModelsCount, 1);
  assert.equal(stats.callLogs.length, 1);
  assert.equal(stats.heatmap.length, 364);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.modelRanks[0].id, 'deepseek-v4.1-flash:free');
});
