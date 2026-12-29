/**
 * @file src/features/library/storageLogic.test.ts
 * @description Unit tests for external storage channels, quota progress math, consent gating, and cross-channel file transfers.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AXOZ_QUOTA_BYTES,
  MB,
  clampPercent,
  computeStorageSummary,
  createInitialStorageChannels,
  filterVisibleDriveFiles,
  formatStorageSize,
  getExternalChannelStatus,
  transferDriveFile,
} from './storageLogic';
import type { DriveFileItem } from './types';

const sampleFiles: DriveFileItem[] = [
  {
    id: 'f-axoz',
    name: 'notes.png',
    category: 'images',
    mimeType: 'image/png',
    sizeBytes: 50 * MB,
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z',
    kbId: null,
    folderId: null,
    source: 'uploaded',
    storageProvider: 'axoz',
    orderIndex: 0,
  },
  {
    id: 'f-gdrive',
    name: 'roadmap.pdf',
    category: 'documents',
    mimeType: 'application/pdf',
    sizeBytes: 120 * MB,
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z',
    kbId: null,
    folderId: null,
    source: 'uploaded',
    storageProvider: 'gdrive',
    orderIndex: 1,
  },
];

test('getExternalChannelStatus enforces Market install -> consent -> connected pipeline', () => {
  const channels = createInitialStorageChannels();
  assert.equal(getExternalChannelStatus('gdrive', [], channels), 'not_installed');
  assert.equal(getExternalChannelStatus('gdrive', ['gdrive'], channels), 'pending_consent');

  channels.gdrive.consentGranted = true;
  assert.equal(getExternalChannelStatus('gdrive', ['gdrive'], channels), 'connected');
});

test('filterVisibleDriveFiles hides external files until installed and approved', () => {
  const channels = createInitialStorageChannels();
  assert.equal(filterVisibleDriveFiles(sampleFiles, [], channels, 'all').length, 1);
  assert.equal(filterVisibleDriveFiles(sampleFiles, ['gdrive'], channels, 'all').length, 1);

  channels.gdrive.consentGranted = true;
  assert.equal(filterVisibleDriveFiles(sampleFiles, ['gdrive'], channels, 'all').length, 2);
  assert.equal(filterVisibleDriveFiles(sampleFiles, ['gdrive'], channels, 'gdrive').length, 1);
  assert.equal(filterVisibleDriveFiles(sampleFiles, ['gdrive'], channels, 'axoz').length, 1);
});

test('computeStorageSummary aggregates Axoz and connected external channel quotas accurately', () => {
  const channels = createInitialStorageChannels();
  const baseSummary = computeStorageSummary({
    files: sampleFiles,
    attachmentsBytes: 10 * MB,
    installedIds: [],
    channels,
    includeBaseline: false,
  });

  assert.equal(baseSummary.connectedChannelCount, 1);
  assert.equal(baseSummary.axoz.usedBytes, 60 * MB);
  assert.equal(baseSummary.totalQuotaBytes, AXOZ_QUOTA_BYTES);

  channels.gdrive.consentGranted = true;
  const connectedSummary = computeStorageSummary({
    files: sampleFiles,
    attachmentsBytes: 10 * MB,
    installedIds: ['gdrive'],
    channels,
    includeBaseline: false,
  });

  assert.equal(connectedSummary.connectedChannelCount, 2);
  assert.equal(connectedSummary.totalUsedBytes, 180 * MB);
  assert.equal(connectedSummary.segments.length, 2);
});

test('transferDriveFile supports moving and copying files across storage channels', () => {
  const moved = transferDriveFile({
    files: sampleFiles,
    fileId: 'f-gdrive',
    targetProvider: 'axoz',
    mode: 'move',
  });
  assert.equal(moved.length, 2);
  assert.equal(moved.find((f) => f.id === 'f-gdrive')?.storageProvider, 'axoz');

  const copied = transferDriveFile({
    files: sampleFiles,
    fileId: 'f-axoz',
    targetProvider: 'r2',
    mode: 'copy',
    newId: 'copy-r2',
  });
  assert.equal(copied.length, 3);
  assert.equal(copied.find((f) => f.id === 'copy-r2')?.storageProvider, 'r2');
  assert.equal(copied.find((f) => f.id === 'f-axoz')?.storageProvider, 'axoz');
});

test('formatStorageSize and clampPercent format edge values cleanly', () => {
  assert.equal(formatStorageSize(0), '0 B');
  assert.equal(formatStorageSize(50 * MB), '50.0 MB');
  assert.equal(formatStorageSize(1.5 * 1024 * 1024 * 1024), '1.50 GB');
  assert.equal(clampPercent(25, 100), 25);
  assert.equal(clampPercent(250, 100), 100);
  assert.equal(clampPercent(0, 0), 0);
});
