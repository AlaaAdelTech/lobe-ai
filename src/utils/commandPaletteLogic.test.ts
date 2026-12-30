import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaletteItems,
  cyclePrimaryFilterTab,
  isWithinTimeRange,
  type PaletteDataSource,
} from './commandPaletteLogic';

const EMPTY_DATA: PaletteDataSource = {
  agents: [
    {
      id: 'ag-1',
      name: 'Zinok',
      role: 'General assistant',
      instructions: '',
      color: '#FF6700',
      defaultModelId: 'deepseek',
      greetingHint: 'Hi',
      isDefault: true,
    },
  ],
  conversations: [
    {
      id: 'c-1',
      title: 'Launch checklist',
      agentId: 'ag-1',
      modelId: 'deepseek',
      folderId: null,
      targetId: 'local',
      updatedAt: '2026-12-28T10:00:00.000Z',
      messages: [
        {
          id: 'm-1',
          role: 'user',
          content: 'Check dark theme contrast tokens',
          timestamp: '2026-12-28T10:00:00.000Z',
          modelId: 'deepseek',
          agentId: 'ag-1',
        },
      ],
    },
  ],
  tasks: [],
  workTasks: [],
  library: [],
  libraryDocs: [],
  driveFiles: [],
  skills: [],
  folders: [{ id: 'f-1', name: 'Product Q1', path: '~/workspaces/product-q1' }],
  memories: [],
};

test('empty query on All tab returns actions and Navigate commands', () => {
  const items = buildPaletteItems({
    query: '',
    filter: 'all',
    timeRange: 'all',
    sortOrder: 'newest',
    locale: 'en',
    data: EMPTY_DATA,
  });

  const labels = items.map((i) => i.label);
  assert.ok(labels.includes('Create new agent'));
  assert.ok(labels.includes('Settings'));
  assert.ok(labels.includes('Theme'));
  assert.ok(labels.includes('Marketplace'));
  assert.ok(!labels.includes('Generation'));
  assert.ok(labels.includes('Memory'));
});

test('typing "theme" returns quick searches, Appearance setting, Theme action, and matching messages', () => {
  const items = buildPaletteItems({
    query: 'theme',
    filter: 'all',
    timeRange: 'all',
    sortOrder: 'newest',
    locale: 'en',
    data: EMPTY_DATA,
  });

  assert.ok(items.some((i) => i.label.includes('Search more MCP server with "theme"')));
  assert.ok(items.some((i) => i.label.includes('Search more Connector with "theme"')));
  assert.ok(items.some((i) => i.label.includes('Search more Agent with "theme"')));
  assert.ok(items.some((i) => i.kind === 'setting' && i.label === 'Appearance'));
  assert.ok(items.some((i) => i.kind === 'action' && i.label === 'Theme'));
  assert.ok(items.some((i) => i.kind === 'message' && i.label.includes('theme contrast')));
});

test('cyclePrimaryFilterTab loops cleanly through primary tabs', () => {
  assert.equal(cyclePrimaryFilterTab('all'), 'message');
  assert.equal(cyclePrimaryFilterTab('task'), 'all');
  assert.equal(cyclePrimaryFilterTab('memory'), 'all');
});

test('isWithinTimeRange filters records correctly against nowMs', () => {
  const now = Date.parse('2026-12-29T12:00:00.000Z');
  const today = Date.parse('2026-12-29T06:00:00.000Z');
  const tenDaysAgo = Date.parse('2026-12-19T12:00:00.000Z');

  assert.equal(isWithinTimeRange(today, 'today', now), true);
  assert.equal(isWithinTimeRange(tenDaysAgo, 'today', now), false);
  assert.equal(isWithinTimeRange(tenDaysAgo, '7d', now), false);
  assert.equal(isWithinTimeRange(tenDaysAgo, '30d', now), true);
  assert.equal(isWithinTimeRange(tenDaysAgo, 'all', now), true);
});
