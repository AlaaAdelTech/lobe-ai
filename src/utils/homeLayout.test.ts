import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHomePreset,
  clampRecentThreadsLimit,
  cloneDefaultHomeLayout,
  hasAnyHomeWidgetEnabled,
  normalizeHomeLayout,
} from './homeLayout';

test('default Home layout uses minimal preset with portrait enabled and widgets off', () => {
  const layout = cloneDefaultHomeLayout();
  assert.equal(layout.preset, 'minimal');
  assert.equal(layout.portraitDecoration, true);
  assert.equal(layout.recentThreadsLimit, 5);
  assert.equal(hasAnyHomeWidgetEnabled(layout), false);
});

test('applyHomePreset toggles balanced and full widget groups properly', () => {
  const balanced = applyHomePreset('balanced');
  assert.equal(balanced.preset, 'balanced');
  assert.equal(balanced.showNeedsYou, true);
  assert.equal(balanced.showRecentThreads, true);
  assert.equal(balanced.showGoals, true);
  assert.equal(balanced.showUnread, false);
  assert.equal(hasAnyHomeWidgetEnabled(balanced), true);

  const full = applyHomePreset('full');
  assert.equal(full.preset, 'full');
  assert.equal(full.showUnread, true);
  assert.equal(full.showRunning, true);
  assert.equal(full.showNews, true);
  assert.equal(full.recentThreadsLimit, 8);
});

test('clampRecentThreadsLimit clamps within 1..12 safely', () => {
  assert.equal(clampRecentThreadsLimit(0), 1);
  assert.equal(clampRecentThreadsLimit(-5), 1);
  assert.equal(clampRecentThreadsLimit(5.6), 6);
  assert.equal(clampRecentThreadsLimit(99), 12);
  assert.equal(clampRecentThreadsLimit(Number.NaN), 5);
});

test('normalizeHomeLayout recovers cleanly from malformed persisted data', () => {
  const normalized = normalizeHomeLayout({
    preset: 'invalid',
    portraitDecoration: false,
    showGoals: true,
    recentThreadsLimit: 50,
  });
  assert.equal(normalized.preset, 'minimal');
  assert.equal(normalized.portraitDecoration, false);
  assert.equal(normalized.showGoals, true);
  assert.equal(normalized.showUnread, false);
  assert.equal(normalized.recentThreadsLimit, 12);
});
