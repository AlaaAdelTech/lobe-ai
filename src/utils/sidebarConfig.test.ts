import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cloneDefaultSidebarLayout,
  getHiddenNavItems,
  getSectionLimit,
  getVisibleNavItems,
  hideSection,
  moveVisibleSection,
  normalizeSidebarLayout,
  reorderByIndex,
  setSectionLimit,
  toggleNavItemVisibility,
  toggleSectionVisibility,
} from './sidebarConfig';

test('default layout surfaces core nav and keeps generation, memory, and inbox inside More menu', () => {
  const layout = cloneDefaultSidebarLayout();
  const visibleIds = getVisibleNavItems(layout).map((i) => i.id);
  const hiddenIds = getHiddenNavItems(layout).map((i) => i.id);

  assert.deepEqual(visibleIds, ['tasks', 'library', 'skills', 'market']);
  assert.deepEqual(hiddenIds, ['generation', 'memory', 'inbox']);
});

test('reorderByIndex moves items accurately without mutating source array', () => {
  const source = ['a', 'b', 'c', 'd'];
  const moved = reorderByIndex(source, 0, 2);

  assert.deepEqual(moved, ['b', 'c', 'a', 'd']);
  assert.deepEqual(source, ['a', 'b', 'c', 'd']);
  assert.deepEqual(reorderByIndex(source, -1, 2), source);
  assert.deepEqual(reorderByIndex(source, 1, 1), source);
});

test('toggleNavItemVisibility moves memory between More and main sidebar', () => {
  const layout = cloneDefaultSidebarLayout();
  const updated = {
    ...layout,
    navItems: toggleNavItemVisibility(layout.navItems, 'memory'),
  };

  assert.ok(getVisibleNavItems(updated).some((i) => i.id === 'memory'));
  assert.ok(!getHiddenNavItems(updated).some((i) => i.id === 'memory'));
});

test('toggleSectionVisibility never hides pinned agents section', () => {
  const layout = cloneDefaultSidebarLayout();
  const afterAttempt = toggleSectionVisibility(layout.sections, 'agents');
  const agents = afterAttempt.find((s) => s.id === 'agents');
  assert.equal(agents?.visible, true);

  const afterChannels = toggleSectionVisibility(afterAttempt, 'channels');
  assert.equal(afterChannels.find((s) => s.id === 'channels')?.visible, true);
});

test('moveVisibleSection swaps sections with adjacent visible section', () => {
  const layout = cloneDefaultSidebarLayout();
  const movedDown = moveVisibleSection(layout.sections, 'projects', 1);
  const visibleOrder = movedDown.filter((s) => s.visible).map((s) => s.id);
  assert.deepEqual(visibleOrder, ['agents', 'projects', 'recents']);

  const movedUp = moveVisibleSection(movedDown, 'projects', -1);
  assert.deepEqual(
    movedUp.filter((s) => s.visible).map((s) => s.id),
    ['projects', 'agents', 'recents']
  );
});

test('setSectionLimit, getSectionLimit, and hideSection respect invariants', () => {
  const layout = cloneDefaultSidebarLayout();
  assert.equal(getSectionLimit(layout.sections[0]), 5);

  const updated = setSectionLimit(layout.sections, 'projects', 10);
  assert.equal(getSectionLimit(updated.find((s) => s.id === 'projects')), 10);

  const unlimited = setSectionLimit(updated, 'projects', 0);
  assert.equal(getSectionLimit(unlimited.find((s) => s.id === 'projects')), 0);

  const hiddenProjects = hideSection(unlimited, 'projects');
  assert.equal(hiddenProjects.find((s) => s.id === 'projects')?.visible, false);

  const hiddenAgents = hideSection(hiddenProjects, 'agents');
  assert.equal(hiddenAgents.find((s) => s.id === 'agents')?.visible, true);
});

test('normalizeSidebarLayout preserves pinned invariants, limits, and appends missing defaults', () => {
  const normalized = normalizeSidebarLayout({
    navItems: [{ id: 'skills', visible: false }],
    sections: [{ id: 'agents', visible: false, limit: 10 }],
  });

  assert.equal(normalized.navItems.length, 7);
  assert.equal(normalized.navItems[0].id, 'skills');
  assert.equal(normalized.navItems[0].visible, false);
  assert.equal(normalized.sections.find((s) => s.id === 'agents')?.visible, true);
  assert.equal(normalized.sections.find((s) => s.id === 'agents')?.limit, 10);
  assert.equal(normalized.sections.length, 5);
});
