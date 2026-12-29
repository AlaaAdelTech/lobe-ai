/**
 * @file src/features/library/libraryLogic.test.ts
 * @description Unit tests verifying pure Library logic (panel resizing/collapse, sorting, filtering, export).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeResizablePaneState,
  exportDocAsFormat,
  filterDriveFiles,
  filterWorks,
  formatBytes,
  groupAttachments,
  inferDriveCategoryFromFile,
  sortLibraryDocs,
} from './libraryLogic';
import type { DriveFileItem, LibraryAttachmentItem, LibraryDoc, WorkArtifactItem } from './types';

test('computeResizablePaneState respects LTR/RTL drag direction and snap-collapse', () => {
  // LTR inline-start (left sidebar): dragging right (+60) widens the sidebar
  assert.deepEqual(
    computeResizablePaneState({
      startWidth: 248,
      deltaX: 60,
      side: 'inline-start',
      isRtl: false,
      minWidth: 196,
      maxWidth: 420,
      collapseThreshold: 120,
    }),
    { width: 308, shouldCollapse: false }
  );

  // RTL inline-start (right sidebar): dragging left (-50) widens the sidebar
  assert.deepEqual(
    computeResizablePaneState({
      startWidth: 248,
      deltaX: -50,
      side: 'inline-start',
      isRtl: true,
      minWidth: 196,
      maxWidth: 420,
      collapseThreshold: 120,
    }),
    { width: 298, shouldCollapse: false }
  );

  // Dragging below collapse threshold signals snap-collapse
  assert.deepEqual(
    computeResizablePaneState({
      startWidth: 220,
      deltaX: -140,
      side: 'inline-start',
      isRtl: false,
      minWidth: 196,
      maxWidth: 420,
      collapseThreshold: 120,
    }),
    { width: 196, shouldCollapse: true }
  );
});

test('formatBytes formats zero, KB, and MB cleanly', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(28876), '28.2 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');
});

test('sortLibraryDocs sorts by name, size, and date accurately', () => {
  const base: LibraryDoc = {
    id: '1',
    title: 'Beta',
    content: '',
    locationLabel: 'My docs',
    kbId: null,
    folderId: null,
    creator: 'Alaa',
    createdByMe: true,
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T01:00:00.000Z',
    favorite: false,
    fullWidth: false,
    visibility: 'private',
    views: 0,
    sizeBytes: 200,
    orderIndex: 1,
    versions: [],
  };
  const docs: LibraryDoc[] = [
    base,
    { ...base, id: '2', title: 'Alpha', sizeBytes: 500, updatedAt: '2026-12-29T05:00:00.000Z', orderIndex: 0 },
  ];

  assert.equal(sortLibraryDocs(docs, { field: 'name', direction: 'asc' })[0].title, 'Alpha');
  assert.equal(sortLibraryDocs(docs, { field: 'size', direction: 'desc' })[0].title, 'Alpha');
  assert.equal(sortLibraryDocs(docs, { field: 'date', direction: 'asc' })[0].title, 'Beta');
});

test('filterDriveFiles filters by category, image source, and query', () => {
  const files: DriveFileItem[] = [
    {
      id: 'f1',
      name: 'axoz-notes.png',
      category: 'images',
      mimeType: 'image/png',
      sizeBytes: 1024,
      createdAt: '2026-12-29T00:00:00.000Z',
      updatedAt: '2026-12-29T00:00:00.000Z',
      kbId: null,
      folderId: null,
      source: 'uploaded',
      orderIndex: 0,
    },
    {
      id: 'f2',
      name: 'brief.md',
      category: 'documents',
      mimeType: 'text/markdown',
      sizeBytes: 512,
      createdAt: '2026-12-29T00:00:00.000Z',
      updatedAt: '2026-12-29T00:00:00.000Z',
      kbId: null,
      folderId: null,
      source: 'ai',
      orderIndex: 1,
    },
  ];

  assert.equal(filterDriveFiles(files, 'all', 'all', '').length, 2);
  assert.equal(filterDriveFiles(files, 'images', 'uploaded', 'notes').length, 1);
  assert.equal(filterDriveFiles(files, 'images', 'ai', '').length, 0);
});

test('filterWorks, groupAttachments, inferDriveCategoryFromFile, and exportDocAsFormat', () => {
  const works: WorkArtifactItem[] = [
    {
      id: 'w1',
      kind: 'task',
      keyLabel: 'Task T-2',
      title: 'Arabic',
      status: 'backlog',
      agentId: 'tamim',
      agentName: 'Tamim',
      agentColor: '#FF4D79',
      createdAt: 'Dec 29',
      tokensLabel: '316K tokens',
      excerpt: 'excerpt',
      bodyPreview: 'body',
    },
  ];
  assert.equal(filterWorks(works, 'tasks', 'tamim').length, 1);
  assert.equal(filterWorks(works, 'canvas', 'all').length, 0);

  const attachments: LibraryAttachmentItem[] = [
    { id: 'a1', name: 'shot.png', group: 'chats', sizeBytes: 28876, createdAt: '2026-12-29', usageLabel: 'Unused', kind: 'image' },
    { id: 'a2', name: 'avatar.webp', group: 'avatars', sizeBytes: 46489, createdAt: '2026-12-29', usageLabel: 'Project icon', kind: 'image' },
  ];
  assert.equal(groupAttachments(attachments, 'all').length, 2);
  assert.equal(groupAttachments(attachments, 'channel').length, 0);

  assert.equal(inferDriveCategoryFromFile('photo.webp', ''), 'images');
  assert.equal(inferDriveCategoryFromFile('report.pdf', 'application/pdf'), 'documents');
  assert.equal(inferDriveCategoryFromFile('clip.mp4', 'video/mp4'), 'videos');

  const html = exportDocAsFormat({ title: 'A < B', content: 'Line 1\nLine 2' }, 'html');
  assert.ok(html.body.includes('A &lt; B'));
  assert.ok(html.body.includes('<br/>'));
});
