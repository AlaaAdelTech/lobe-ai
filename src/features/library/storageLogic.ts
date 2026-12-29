/**
 * @file src/features/library/storageLogic.ts
 * @description Pure logic for Axoz Drive storage quotas, external cloud storage channels
 * (Google Drive, Cloudflare R2, Dropbox, OneDrive, Amazon S3), Market install gating,
 * consent status, and cross-channel file move/copy transfers.
 */

import type {
  DriveFileItem,
  ExternalStorageProviderId,
  StorageChannelState,
  StorageProviderId,
  StorageProviderMeta,
} from './types';

export const MB = 1024 * 1024;
export const GB = 1024 * 1024 * 1024;

export const AXOZ_QUOTA_BYTES = 5 * GB;

export const STORAGE_PROVIDERS: StorageProviderMeta[] = [
  {
    id: 'axoz',
    name: 'Zinok Storage',
    nameAr: 'مساحة Zinok',
    descriptionAr: 'مساحة العمل المحلية والسحابية الأساسية لحفظ ملفاتك ومستنداتك ومرفقاتك.',
    descriptionEn: 'Primary workspace storage for your documents, attachments, and uploaded Drive files.',
    quotaBytes: AXOZ_QUOTA_BYTES,
    accentColor: '#FF6700',
    isExternal: false,
    marketCategory: 'storage',
  },
  {
    id: 'gdrive',
    name: 'Google Drive',
    nameAr: 'جوجل درايف',
    descriptionAr: 'زامن مستنداتك وصورك وملفاتك مباشرة من حساب Google Drive وتحكم فيها من المكتبة.',
    descriptionEn: 'Sync and manage documents, images, and shared folders directly from Google Drive.',
    quotaBytes: 15 * GB,
    accentColor: '#1d78f2',
    isExternal: true,
    marketCategory: 'تخزين سحابي',
  },
  {
    id: 'r2',
    name: 'Cloudflare R2',
    nameAr: 'كلاود فلير R2',
    descriptionAr: 'تخزين كائني سريع بدون رسوم نقل بيانات للملفات الكبيرة والأصول والنسخ الاحتياطية.',
    descriptionEn: 'Zero-egress object storage ideal for large media assets, backups, and datasets.',
    quotaBytes: 10 * GB,
    accentColor: '#f59e0b',
    isExternal: true,
    marketCategory: 'تخزين سحابي',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    nameAr: 'دروب بوكس',
    descriptionAr: 'اربط مجلدات Dropbox لاستعراض الملفات ونقلها بين مساحتك وZinok بسهولة.',
    descriptionEn: 'Connect Dropbox folders to browse and move files seamlessly into Zinok.',
    quotaBytes: 5 * GB,
    accentColor: '#0061ff',
    isExternal: true,
    marketCategory: 'تخزين سحابي',
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    nameAr: 'ون درايف',
    descriptionAr: 'وصول موحّد لملفات العمل والعروض التقديمية ومشاركات Microsoft 365.',
    descriptionEn: 'Unified access to work documents, presentations, and Microsoft 365 shares.',
    quotaBytes: 5 * GB,
    accentColor: '#0078d4',
    isExternal: true,
    marketCategory: 'تخزين سحابي',
  },
  {
    id: 's3',
    name: 'Amazon S3',
    nameAr: 'أمازون S3',
    descriptionAr: 'حاويات تخزين سحابية عالية الموثوقية للأرشيف والبيانات الضخمة.',
    descriptionEn: 'Highly durable cloud buckets for archives, exports, and production assets.',
    quotaBytes: 20 * GB,
    accentColor: '#10b981',
    isExternal: true,
    marketCategory: 'تخزين سحابي',
  },
];

export const EXTERNAL_STORAGE_PROVIDERS: StorageProviderMeta[] = STORAGE_PROVIDERS.filter(
  (provider) => provider.isExternal
);

export const EXTERNAL_PROVIDER_IDS: ExternalStorageProviderId[] = EXTERNAL_STORAGE_PROVIDERS.map(
  (provider) => provider.id as ExternalStorageProviderId
);

/** Realistic baseline usage (in bytes) per channel so storage bars reflect existing workspace assets cleanly. */
export const PROVIDER_BASELINE_USED_BYTES: Record<StorageProviderId, number> = {
  axoz: Math.round(1.38 * GB),
  gdrive: Math.round(6.4 * GB),
  r2: Math.round(3.15 * GB),
  dropbox: Math.round(1.85 * GB),
  onedrive: Math.round(2.4 * GB),
  s3: Math.round(7.6 * GB),
};

export function createInitialStorageChannels(): Record<ExternalStorageProviderId, StorageChannelState> {
  return {
    gdrive: {
      providerId: 'gdrive',
      consentGranted: false,
      connectedAt: null,
      accountLabel: 'alaa@gmail.com',
      lastSyncedAt: null,
      quotaBytes: 15 * GB,
    },
    r2: {
      providerId: 'r2',
      consentGranted: false,
      connectedAt: null,
      accountLabel: 'zinok-media-bucket',
      lastSyncedAt: null,
      quotaBytes: 10 * GB,
    },
    dropbox: {
      providerId: 'dropbox',
      consentGranted: false,
      connectedAt: null,
      accountLabel: 'Dropbox Personal',
      lastSyncedAt: null,
      quotaBytes: 5 * GB,
    },
    onedrive: {
      providerId: 'onedrive',
      consentGranted: false,
      connectedAt: null,
      accountLabel: 'OneDrive Work',
      lastSyncedAt: null,
      quotaBytes: 5 * GB,
    },
    s3: {
      providerId: 's3',
      consentGranted: false,
      connectedAt: null,
      accountLabel: 'eu-west-2 / zinok-archive',
      lastSyncedAt: null,
      quotaBytes: 20 * GB,
    },
  };
}

/** Deterministic remote sample files seeded into each external channel once authorized. */
export function buildSampleFilesForProvider(
  providerId: ExternalStorageProviderId,
  startOrderIndex: number
): DriveFileItem[] {
  const now = new Date().toISOString();
  const catalog: Record<
    ExternalStorageProviderId,
    Array<Pick<DriveFileItem, 'name' | 'category' | 'mimeType' | 'sizeBytes'>>
  > = {
    gdrive: [
      {
        name: 'Q4-Product-Roadmap.pdf',
        category: 'documents',
        mimeType: 'application/pdf',
        sizeBytes: Math.round(18.4 * MB),
      },
      {
        name: 'Brand-Guidelines-v3.pdf',
        category: 'documents',
        mimeType: 'application/pdf',
        sizeBytes: Math.round(42.8 * MB),
      },
      {
        name: 'Design-Review-Recording.mp4',
        category: 'videos',
        mimeType: 'video/mp4',
        sizeBytes: Math.round(185 * MB),
      },
    ],
    r2: [
      {
        name: 'landing-hero-bundle.zip',
        category: 'files',
        mimeType: 'application/zip',
        sizeBytes: Math.round(124 * MB),
      },
      {
        name: 'podcast-episode-12.mp3',
        category: 'audio',
        mimeType: 'audio/mpeg',
        sizeBytes: Math.round(64 * MB),
      },
    ],
    dropbox: [
      {
        name: 'Client-Proposal-2027.docx',
        category: 'documents',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: Math.round(6.2 * MB),
      },
      {
        name: 'Workshop-Photos-Archive.zip',
        category: 'files',
        mimeType: 'application/zip',
        sizeBytes: Math.round(92 * MB),
      },
    ],
    onedrive: [
      {
        name: 'Financial-Forecast.xlsx',
        category: 'documents',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: Math.round(4.8 * MB),
      },
      {
        name: 'Team-Keynote-Deck.pptx',
        category: 'documents',
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        sizeBytes: Math.round(31 * MB),
      },
    ],
    s3: [
      {
        name: 'db-snapshot-2026-12.sql.gz',
        category: 'files',
        mimeType: 'application/gzip',
        sizeBytes: Math.round(310 * MB),
      },
      {
        name: 'training-corpus-part1.jsonl',
        category: 'files',
        mimeType: 'application/json',
        sizeBytes: Math.round(215 * MB),
      },
    ],
  };

  return catalog[providerId].map((item, idx) => ({
    id: `ext-${providerId}-${idx + 1}`,
    name: item.name,
    category: item.category,
    mimeType: item.mimeType,
    sizeBytes: item.sizeBytes,
    createdAt: now,
    updatedAt: now,
    kbId: null,
    folderId: null,
    source: 'uploaded',
    storageProvider: providerId,
    orderIndex: startOrderIndex + idx,
  }));
}

export type ExternalChannelStatus = 'not_installed' | 'pending_consent' | 'connected';

export function getExternalChannelStatus(
  providerId: ExternalStorageProviderId,
  installedIds: ExternalStorageProviderId[],
  channels: Record<ExternalStorageProviderId, StorageChannelState>
): ExternalChannelStatus {
  if (!installedIds.includes(providerId)) return 'not_installed';
  const state = channels[providerId];
  if (!state?.consentGranted) return 'pending_consent';
  return 'connected';
}

export function getProviderMeta(providerId: StorageProviderId): StorageProviderMeta {
  return STORAGE_PROVIDERS.find((p) => p.id === providerId) ?? STORAGE_PROVIDERS[0];
}

export function formatStorageSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < GB) return `${(bytes / MB).toFixed(1)} MB`;
  return `${(bytes / GB).toFixed(2)} GB`;
}

export function clampPercent(used: number, quota: number): number {
  if (quota <= 0 || used <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / quota) * 1000) / 10));
}

export interface ChannelStorageStats {
  providerId: StorageProviderId;
  meta: StorageProviderMeta;
  status: 'connected' | ExternalChannelStatus;
  usedBytes: number;
  quotaBytes: number;
  freeBytes: number;
  percent: number;
  fileCount: number;
}

export interface StorageSummary {
  totalUsedBytes: number;
  totalQuotaBytes: number;
  totalFreeBytes: number;
  totalPercent: number;
  connectedChannelCount: number;
  axoz: ChannelStorageStats;
  externalChannels: ChannelStorageStats[];
  categoryBreakdown: Array<{
    category: Exclude<DriveFileItem['category'], never>;
    bytes: number;
    percentOfAxoz: number;
  }>;
  segments: Array<{
    providerId: StorageProviderId;
    labelAr: string;
    labelEn: string;
    color: string;
    bytes: number;
    shareOfTotalQuota: number;
  }>;
}

export function getEffectiveProvider(file: DriveFileItem): StorageProviderId {
  return file.storageProvider ?? 'axoz';
}

export function filterVisibleDriveFiles(
  files: DriveFileItem[],
  installedIds: ExternalStorageProviderId[],
  channels: Record<ExternalStorageProviderId, StorageChannelState>,
  providerFilter: 'all' | StorageProviderId
): DriveFileItem[] {
  return files.filter((file) => {
    const provider = getEffectiveProvider(file);
    if (provider !== 'axoz') {
      const status = getExternalChannelStatus(provider, installedIds, channels);
      if (status !== 'connected') return false;
    }
    if (providerFilter !== 'all' && provider !== providerFilter) return false;
    return true;
  });
}

export function computeStorageSummary(params: {
  files: DriveFileItem[];
  attachmentsBytes: number;
  installedIds: ExternalStorageProviderId[];
  channels: Record<ExternalStorageProviderId, StorageChannelState>;
  includeBaseline?: boolean;
}): StorageSummary {
  const { files, attachmentsBytes, installedIds, channels, includeBaseline = true } = params;

  const axozFiles = files.filter((file) => getEffectiveProvider(file) === 'axoz');
  const axozFilesBytes = axozFiles.reduce((sum, f) => sum + f.sizeBytes, 0);
  const axozBase = includeBaseline ? PROVIDER_BASELINE_USED_BYTES.axoz : 0;
  const axozUsed = Math.min(AXOZ_QUOTA_BYTES, axozBase + axozFilesBytes + attachmentsBytes);

  const axoz: ChannelStorageStats = {
    providerId: 'axoz',
    meta: getProviderMeta('axoz'),
    status: 'connected',
    usedBytes: axozUsed,
    quotaBytes: AXOZ_QUOTA_BYTES,
    freeBytes: Math.max(0, AXOZ_QUOTA_BYTES - axozUsed),
    percent: clampPercent(axozUsed, AXOZ_QUOTA_BYTES),
    fileCount: axozFiles.length,
  };

  const externalChannels: ChannelStorageStats[] = EXTERNAL_STORAGE_PROVIDERS.map((meta) => {
    const id = meta.id as ExternalStorageProviderId;
    const status = getExternalChannelStatus(id, installedIds, channels);
    const channelFiles = files.filter((file) => getEffectiveProvider(file) === id);
    const filesBytes = channelFiles.reduce((sum, f) => sum + f.sizeBytes, 0);
    const quotaBytes = channels[id]?.quotaBytes ?? meta.quotaBytes;
    const baseline = includeBaseline ? PROVIDER_BASELINE_USED_BYTES[id] : 0;
    const usedBytes = status === 'connected' ? Math.min(quotaBytes, baseline + filesBytes) : 0;

    return {
      providerId: id,
      meta,
      status,
      usedBytes,
      quotaBytes,
      freeBytes: Math.max(0, quotaBytes - usedBytes),
      percent: clampPercent(usedBytes, quotaBytes),
      fileCount: status === 'connected' ? channelFiles.length : 0,
    };
  });

  const activeChannels = [axoz, ...externalChannels.filter((c) => c.status === 'connected')];
  const totalUsedBytes = activeChannels.reduce((sum, c) => sum + c.usedBytes, 0);
  const totalQuotaBytes = activeChannels.reduce((sum, c) => sum + c.quotaBytes, 0);

  const categories: Array<DriveFileItem['category']> = [
    'documents',
    'images',
    'videos',
    'audio',
    'files',
  ];
  const categoryBreakdown = categories.map((cat) => {
    const bytes = axozFiles
      .filter((f) => f.category === cat)
      .reduce((sum, f) => sum + f.sizeBytes, 0);
    return {
      category: cat,
      bytes,
      percentOfAxoz: clampPercent(bytes, AXOZ_QUOTA_BYTES),
    };
  });

  const segments = activeChannels.map((c) => ({
    providerId: c.providerId,
    labelAr: c.meta.nameAr,
    labelEn: c.meta.name,
    color: c.meta.accentColor,
    bytes: c.usedBytes,
    shareOfTotalQuota: clampPercent(c.usedBytes, totalQuotaBytes),
  }));

  return {
    totalUsedBytes,
    totalQuotaBytes,
    totalFreeBytes: Math.max(0, totalQuotaBytes - totalUsedBytes),
    totalPercent: clampPercent(totalUsedBytes, totalQuotaBytes),
    connectedChannelCount: activeChannels.length,
    axoz,
    externalChannels,
    categoryBreakdown,
    segments,
  };
}

export function transferDriveFile(params: {
  files: DriveFileItem[];
  fileId: string;
  targetProvider: StorageProviderId;
  mode: 'move' | 'copy';
  newId?: string;
}): DriveFileItem[] {
  const { files, fileId, targetProvider, mode, newId } = params;
  const source = files.find((f) => f.id === fileId);
  if (!source) return files;

  const now = new Date().toISOString();
  if (mode === 'move') {
    return files.map((file) =>
      file.id === fileId ? { ...file, storageProvider: targetProvider, updatedAt: now } : file
    );
  }

  const copyItem: DriveFileItem = {
    ...source,
    id: newId ?? `copy-${fileId}-${Date.now()}`,
    storageProvider: targetProvider,
    createdAt: now,
    updatedAt: now,
    orderIndex: files.length,
  };
  return [copyItem, ...files];
}
