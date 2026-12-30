/**
 * @file src/features/library/types.ts
 * @description Domain types for the Axoz Library module (Home, Drive, Knowledge bases,
 * Works, Attachments & generations, Page editor, and resizable panel shell).
 */

export type LibrarySection = 'home' | 'drive' | 'kbs' | 'works' | 'attachments';

export type LibraryViewMode = 'list' | 'grid';

export type LibrarySortField = 'custom' | 'name' | 'date' | 'size';
export type LibrarySortDirection = 'asc' | 'desc';

export interface LibrarySortConfig {
  field: LibrarySortField;
  direction: LibrarySortDirection;
}

export type DocVisibility = 'private' | 'link';

export interface DocVersionSnapshot {
  id: string;
  savedAt: string;
  title: string;
  content: string;
  author: string;
}

export interface LibraryDoc {
  id: string;
  title: string;
  content: string;
  locationLabel: string;
  kbId: string | null;
  folderId: string | null;
  creator: string;
  createdByMe: boolean;
  createdAt: string;
  updatedAt: string;
  favorite: boolean;
  fullWidth: boolean;
  visibility: DocVisibility;
  views: number;
  sizeBytes: number;
  orderIndex: number;
  versions: DocVersionSnapshot[];
}

export interface KnowledgeBaseCoverPreset {
  id: string;
  label: string;
  cssGradient: string;
}

export interface KnowledgeBaseFolder {
  id: string;
  kbId: string;
  parentId: string | null;
  name: string;
  createdAt: string;
  orderIndex: number;
}

export interface KnowledgeBaseItem {
  id: string;
  name: string;
  description: string;
  coverPresetId: string;
  customCoverUrl: string | null;
  favorite: boolean;
  isAgentKb: boolean;
  createdAt: string;
  updatedAt: string;
  connectedSources: Array<'notion'>;
}

export type DriveCategory = 'all' | 'documents' | 'images' | 'videos' | 'audio' | 'files';
export type DriveImageSource = 'all' | 'ai' | 'uploaded' | 'acceptance';
export type DriveViewTab = DriveCategory | 'channels' | 'storage';

export type ExternalStorageProviderId = 'gdrive' | 'r2' | 'dropbox' | 'onedrive' | 's3';
export type StorageProviderId = 'axoz' | ExternalStorageProviderId;

export interface StorageProviderMeta {
  id: StorageProviderId;
  name: string;
  nameAr: string;
  descriptionAr: string;
  descriptionEn: string;
  quotaBytes: number;
  accentColor: string;
  isExternal: boolean;
  marketCategory: string;
}

export interface StorageChannelState {
  providerId: ExternalStorageProviderId;
  consentGranted: boolean;
  connectedAt: string | null;
  accountLabel: string;
  lastSyncedAt: string | null;
  quotaBytes: number;
}

export type DriveFileProcessingStatus = 'chunking' | 'ready';

export interface DriveFileItem {
  id: string;
  name: string;
  category: Exclude<DriveCategory, 'all'>;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
  kbId: string | null;
  folderId: string | null;
  source: Exclude<DriveImageSource, 'all'>;
  storageProvider?: StorageProviderId;
  creator?: string;
  processingStatus?: DriveFileProcessingStatus;
  previewUrl?: string;
  orderIndex: number;
}

export type WorksTab = 'all' | 'tasks' | 'documents' | 'canvas' | 'artifacts';

export interface WorkArtifactItem {
  id: string;
  kind: 'task' | 'document' | 'canvas' | 'artifact';
  keyLabel: string;
  title: string;
  status?: 'backlog' | 'in_progress' | 'completed';
  agentId: string;
  agentName: string;
  agentColor: string;
  createdAt: string;
  tokensLabel: string;
  excerpt: string;
  bodyPreview: string;
}

export type AttachmentGroup = 'chats' | 'channel' | 'page_images' | 'avatars' | 'ai_generations';

export interface LibraryAttachmentItem {
  id: string;
  name: string;
  group: AttachmentGroup;
  sizeBytes: number;
  createdAt: string;
  usageLabel: string;
  previewUrl?: string;
  kind: 'image' | 'file';
}

export interface PageAgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedTitle?: string;
  suggestedContent?: string;
}

export interface PageAgentTopic {
  id: string;
  docId: string;
  title: string;
  messages: PageAgentMessage[];
  updatedAt: string;
}

export type LibraryTabKind =
  | { type: 'section'; section: LibrarySection }
  | { type: 'doc'; docId: string }
  | { type: 'kb'; kbId: string; showSettings?: boolean };

export interface LibraryTab {
  id: string;
  title: string;
  target: LibraryTabKind;
}

export interface LibraryModuleState {
  libraryDocs: LibraryDoc[];
  knowledgeBases: KnowledgeBaseItem[];
  kbFolders: KnowledgeBaseFolder[];
  driveFiles: DriveFileItem[];
  libraryAttachments: LibraryAttachmentItem[];
  pageAgentTopics: PageAgentTopic[];
  librarySidebarWidth: number;
  librarySidebarCollapsed: boolean;
  pageAgentDrawerWidth: number;
  pageAgentDrawerOpen: boolean;
  myDocsPanelWidth: number;
  mainSidebarWidth: number;
  mainSidebarCollapsed: boolean;
  installedStorageIds: ExternalStorageProviderId[];
  storageChannels: Record<ExternalStorageProviderId, StorageChannelState>;
}
