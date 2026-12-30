/**
 * @file src/features/library/libraryLogic.test.ts
 * @description Unit tests verifying pure Library logic (panel resizing/collapse, sorting, filtering, export).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySlashSnippetAtCursor,
  buildLibraryHomeEntries,
  computeResizablePaneState,
  detectSlashTrigger,
  exportDocAsFormat,
  filterDriveFiles,
  filterWorks,
  formatBytes,
  formatRelativeTimestamp,
  getFileTypeBadgeMeta,
  groupAttachments,
  inferDriveCategoryFromFile,
  resolveDriveFileProcessingStatus,
  sortLibraryDocs,
  validateKnowledgeBaseDraft,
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

test('getFileTypeBadgeMeta resolves uppercase badges for common extensions and mime types', () => {
  assert.equal(getFileTypeBadgeMeta('sample-upload.txt', 'text/plain').label, 'TXT');
  assert.equal(getFileTypeBadgeMeta('architecture.md').label, 'MD');
  assert.equal(getFileTypeBadgeMeta('proposal.pdf', 'application/pdf').label, 'PDF');
  assert.equal(getFileTypeBadgeMeta('notes.docx').label, 'DOC');
  assert.equal(getFileTypeBadgeMeta('dataset.csv').label, 'CSV');
  assert.equal(getFileTypeBadgeMeta('cover.png', 'image/png').label, 'PNG');
  assert.equal(getFileTypeBadgeMeta('clip.mp4', 'video/mp4').label, 'VID');
  assert.equal(getFileTypeBadgeMeta('voice.mp3', 'audio/mpeg').label, 'AUD');
  assert.equal(getFileTypeBadgeMeta('unknown-file').label, 'FILE');
});

test('resolveDriveFileProcessingStatus handles explicit states and recent uploads', () => {
  const now = Date.parse('2026-12-29T12:10:00.000Z');
  assert.equal(
    resolveDriveFileProcessingStatus(
      { processingStatus: 'chunking', category: 'documents', createdAt: '2026-12-29T00:00:00.000Z' },
      now
    ),
    'chunking'
  );
  assert.equal(
    resolveDriveFileProcessingStatus(
      { processingStatus: 'ready', category: 'documents', createdAt: '2026-12-29T12:09:00.000Z' },
      now
    ),
    'ready'
  );
  assert.equal(
    resolveDriveFileProcessingStatus(
      { category: 'documents', createdAt: '2026-12-29T12:05:00.000Z' },
      now
    ),
    'chunking'
  );
  assert.equal(
    resolveDriveFileProcessingStatus(
      { category: 'documents', createdAt: '2026-12-29T11:00:00.000Z' },
      now
    ),
    'ready'
  );
  assert.equal(
    resolveDriveFileProcessingStatus(
      { category: 'images', createdAt: '2026-12-29T12:09:00.000Z' },
      now
    ),
    'ready'
  );
});

test('formatRelativeTimestamp returns localized concise strings across time buckets', () => {
  const now = Date.parse('2026-12-29T12:00:00.000Z');
  assert.equal(formatRelativeTimestamp('2026-12-29T11:59:45.000Z', 'en', now), 'a few seconds ago');
  assert.equal(formatRelativeTimestamp('2026-12-29T11:59:45.000Z', 'ar', now), 'منذ ثوانٍ');
  assert.equal(formatRelativeTimestamp('2026-12-29T11:59:00.000Z', 'en', now), 'a minute ago');
  assert.equal(formatRelativeTimestamp('2026-12-29T11:50:00.000Z', 'en', now), '10 minutes ago');
  assert.equal(formatRelativeTimestamp('2026-12-29T11:00:00.000Z', 'en', now), 'an hour ago');
  assert.equal(formatRelativeTimestamp('2026-12-28T12:00:00.000Z', 'en', now), 'yesterday');
  assert.equal(formatRelativeTimestamp('invalid-date', 'en', now), '');
});

test('buildLibraryHomeEntries merges My docs and root Drive files while excluding KB-scoped files', () => {
  const docs: LibraryDoc[] = [
    {
      id: 'd1',
      title: '   ',
      content: '',
      locationLabel: 'My docs',
      kbId: null,
      folderId: null,
      creator: 'Alaa',
      createdByMe: true,
      createdAt: '2026-12-29T19:04:00.000Z',
      updatedAt: '2026-12-29T19:04:00.000Z',
      favorite: false,
      fullWidth: false,
      visibility: 'private',
      views: 0,
      sizeBytes: 64,
      orderIndex: 0,
      versions: [],
    },
    {
      id: 'd2',
      title: 'Atlas Research Notes — Welcome',
      content: 'Notes',
      locationLabel: 'My docs',
      kbId: null,
      folderId: null,
      creator: 'Alaa',
      createdByMe: true,
      createdAt: '2026-12-29T19:06:00.000Z',
      updatedAt: '2026-12-29T19:07:00.000Z',
      favorite: false,
      fullWidth: false,
      visibility: 'private',
      views: 0,
      sizeBytes: 120,
      orderIndex: 1,
      versions: [],
    },
  ];
  const driveFiles: DriveFileItem[] = [
    {
      id: 'f1',
      name: 'sample-upload.txt',
      category: 'documents',
      mimeType: 'text/plain',
      sizeBytes: 42,
      createdAt: '2026-12-29T19:06:00.000Z',
      updatedAt: '2026-12-29T19:06:00.000Z',
      kbId: null,
      folderId: null,
      source: 'uploaded',
      creator: 'Alaa',
      orderIndex: 0,
    },
    {
      id: 'f-kb',
      name: 'inside-kb.pdf',
      category: 'documents',
      mimeType: 'application/pdf',
      sizeBytes: 1000,
      createdAt: '2026-12-29T19:08:00.000Z',
      updatedAt: '2026-12-29T19:08:00.000Z',
      kbId: 'kb-1',
      folderId: null,
      source: 'uploaded',
      creator: 'OtherUser',
      orderIndex: 1,
    },
  ];

  const recent = buildLibraryHomeEntries({
    docs,
    driveFiles,
    tab: 'recent',
    sortAsc: false,
    currentUserName: 'Alaa',
    untitledLabel: 'Untitled',
  });
  assert.deepEqual(
    recent.map((entry) => [entry.title, entry.locationLabel, entry.kind]),
    [
      ['Atlas Research Notes — Welcome', 'My docs', 'doc'],
      ['sample-upload.txt', 'Drive', 'drive'],
      ['Untitled', 'My docs', 'doc'],
    ]
  );

  const ascending = buildLibraryHomeEntries({
    docs,
    driveFiles,
    tab: 'recent',
    sortAsc: true,
  });
  assert.equal(ascending[0].title, 'Untitled');

  const otherDrive: DriveFileItem[] = [
    ...driveFiles,
    {
      id: 'f-other',
      name: 'shared-report.txt',
      category: 'documents',
      mimeType: 'text/plain',
      sizeBytes: 50,
      createdAt: '2026-12-29T19:05:00.000Z',
      updatedAt: '2026-12-29T19:05:00.000Z',
      kbId: null,
      folderId: null,
      source: 'uploaded',
      creator: 'Teammate',
      orderIndex: 2,
    },
  ];
  const mineOnly = buildLibraryHomeEntries({
    docs,
    driveFiles: otherDrive,
    tab: 'mine',
    sortAsc: false,
    currentUserName: 'Alaa',
  });
  assert.equal(mineOnly.some((e) => e.id === 'f-other'), false);
});

test('detectSlashTrigger and applySlashSnippetAtCursor handle mid-document editing accurately', () => {
  assert.equal(detectSlashTrigger('/', 1), 0);
  assert.equal(detectSlashTrigger('Hello\n/', 7), 6);
  assert.equal(detectSlashTrigger('Hello /', 7), 6);
  assert.equal(detectSlashTrigger('https://', 8), -1);
  assert.equal(detectSlashTrigger('a/b', 2), -1);

  const replaced = applySlashSnippetAtCursor({
    text: 'Intro\n/\nConclusion',
    triggerIndex: 6,
    cursorPos: 7,
    snippet: '## ',
  });
  assert.equal(replaced.nextText, 'Intro\n## \nConclusion');
  assert.equal(replaced.nextCursor, 9);

  const insertedFromButton = applySlashSnippetAtCursor({
    text: 'Paragraph',
    triggerIndex: null,
    cursorPos: 9,
    snippet: '- ',
  });
  assert.equal(insertedFromButton.nextText, 'Paragraph\n- ');
});

test('validateKnowledgeBaseDraft trims and rejects whitespace-only names', () => {
  assert.deepEqual(validateKnowledgeBaseDraft('   '), { valid: false, cleanName: '' });
  assert.deepEqual(validateKnowledgeBaseDraft('  Product Research Hub  '), {
    valid: true,
    cleanName: 'Product Research Hub',
  });
});
