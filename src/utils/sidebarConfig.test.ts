import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cloneDefaultSidebarLayout,
  getHiddenNavItems,
  getVisibleNavItems,
  normalizeSidebarLayout,
  reorderByIndex,
  toggleNavItemVisibility,
  toggleSectionVisibility,
} from './sidebarConfig';

test('default layout hides generation and memory inside More menu', () => {
  const layout = cloneDefaultSidebarLayout();
  const visibleIds = getVisibleNavItems(layout).map((i) => i.id);
  const hiddenIds = getHiddenNavItems(layout).map((i) => i.id);

  assert.deepEqual(visibleIds, ['tasks', 'library', 'skills', 'market']);
  assert.deepEqual(hiddenIds, ['generation', 'memory']);
});

test('reorderByIndex moves items accurately without mutating source array', () => {
  const source = ['a', 'b', 'c', 'd'];
  const moved = reorderByIndex(source, 0, 2);

  assert.deepEqual(moved, ['b', 'c', 'a', 'd']);
  assert.deepEqual(source, ['a', 'b', 'c', 'd']);
  assert.deepEqual(reorderByIndex(source, -1, 2), source);
  assert.deepEqual(reorderByIndex(source, 1, 1), source);
});

test('toggleNavItemVisibility moves generation between More and main sidebar', () => {
  const layout = cloneDefaultSidebarLayout();
  const updated = {
    ...layout,
    navItems: toggleNavItemVisibility(layout.navItems, 'generation'),
  };

  assert.ok(getVisibleNavItems(updated).some((i) => i.id === 'generation'));
  assert.ok(!getHiddenNavItems(updated).some((i) => i.id === 'generation'));
});

test('toggleSectionVisibility never hides pinned agents section', () => {
  const layout = cloneDefaultSidebarLayout();
  const afterAttempt = toggleSectionVisibility(layout.sections, 'agents');
  const agents = afterAttempt.find((s) => s.id === 'agents');
  assert.equal(agents?.visible, true);

  const afterChannels = toggleSectionVisibility(afterAttempt, 'channels');
  assert.equal(afterChannels.find((s) => s.id === 'channels')?.visible, true);
});

test('normalizeSidebarLayout preserves pinned invariants and appends missing defaults', () => {
  const normalized = normalizeSidebarLayout({
    navItems: [{ id: 'skills', visible: false }],
    sections: [{ id: 'agents', visible: false }],
  });

  assert.equal(normalized.navItems.length, 6);
  assert.equal(normalized.navItems[0].id, 'skills');
  assert.equal(normalized.navItems[0].visible, false);
  assert.equal(normalized.sections.find((s) => s.id === 'agents')?.visible, true);
  assert.equal(normalized.sections.length, 5);
});
