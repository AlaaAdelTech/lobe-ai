/**
 * @file src/features/memory/types.ts
 * @description Domain types for the Zinok Memory module (Home, Identities, Preferences, Contexts, Activities).
 */

export type MemoryLayer = 'identities' | 'preferences' | 'contexts' | 'activities';

export type MemoryTab = 'home' | MemoryLayer;

export type MemoryContextType = 'projects' | 'goals' | 'relationships' | 'events' | 'other';

export type MemoryViewMode = 'timeline' | 'grid' | 'table';

export interface MemoryAnalysisRange {
  /** Inclusive ISO date string (YYYY-MM-DD) or empty string. */
  startDate: string;
  /** Inclusive ISO date string (YYYY-MM-DD) or empty string. */
  endDate: string;
}

export interface ContextCategorySpec {
  id: MemoryContextType;
  iconBgClass: string;
  iconColorClass: string;
}
