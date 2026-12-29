export type AgentWorkspaceSection =
  | 'chat'
  | 'tasks'
  | 'scheduled'
  | 'skills'
  | 'settings';

export type AgentExecutionMode = 'manual' | 'auto' | 'supervised';

export type AgentEnvironmentId = 'auto' | 'local' | 'cloud' | 'sandbox';

export type AgentSearchScope = 'all' | 'topic' | 'message' | 'task' | 'goal';

export type AgentSearchTimeRange = 'all' | 'today' | '7d' | '30d';

export type AgentSearchSortOrder = 'newest' | 'oldest';

export interface AgentMentionMatch {
  startIndex: number;
  endIndex: number;
  query: string;
}

export interface AgentSearchResult {
  id: string;
  kind: Exclude<AgentSearchScope, 'all'>;
  title: string;
  snippet: string;
  updatedAt?: string;
  targetId: string;
}

export type AgentSettingsTab =
  | 'profile'
  | 'character-card'
  | 'instruction'
  | 'knowledge-base'
  | 'engine'
  | 'environment'
  | 'tools'
  | 'skills'
  | 'credentials'
  | 'im-bots'
  | 'statistics';

