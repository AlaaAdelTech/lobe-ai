export type HomePreset = 'minimal' | 'balanced' | 'full';

export interface HomeLayoutConfig {
  preset: HomePreset;
  portraitDecoration: boolean;
  showUnread: boolean;
  showNeedsYou: boolean;
  showRunning: boolean;
  showRecentThreads: boolean;
  showGoals: boolean;
  showNews: boolean;
  showSuggestions: boolean;
  recentThreadsLimit: number;
}

export const MIN_RECENT_THREADS_LIMIT = 1;
export const MAX_RECENT_THREADS_LIMIT = 12;

export const HOME_PRESETS: Record<HomePreset, Omit<HomeLayoutConfig, 'preset'>> = {
  minimal: {
    portraitDecoration: true,
    showUnread: false,
    showNeedsYou: false,
    showRunning: false,
    showRecentThreads: false,
    showGoals: false,
    showNews: false,
    showSuggestions: false,
    recentThreadsLimit: 5,
  },
  balanced: {
    portraitDecoration: true,
    showUnread: false,
    showNeedsYou: true,
    showRunning: false,
    showRecentThreads: true,
    showGoals: true,
    showNews: false,
    showSuggestions: true,
    recentThreadsLimit: 5,
  },
  full: {
    portraitDecoration: true,
    showUnread: true,
    showNeedsYou: true,
    showRunning: true,
    showRecentThreads: true,
    showGoals: true,
    showNews: true,
    showSuggestions: true,
    recentThreadsLimit: 8,
  },
};

export function cloneDefaultHomeLayout(): HomeLayoutConfig {
  return {
    preset: 'minimal',
    ...HOME_PRESETS.minimal,
  };
}

export function clampRecentThreadsLimit(value: number): number {
  if (!Number.isFinite(value)) return HOME_PRESETS.minimal.recentThreadsLimit;
  return Math.min(
    MAX_RECENT_THREADS_LIMIT,
    Math.max(MIN_RECENT_THREADS_LIMIT, Math.round(value))
  );
}

export function applyHomePreset(preset: HomePreset): HomeLayoutConfig {
  return {
    preset,
    ...HOME_PRESETS[preset],
  };
}

export function normalizeHomeLayout(raw: unknown): HomeLayoutConfig {
  const defaults = cloneDefaultHomeLayout();
  if (!raw || typeof raw !== 'object') return defaults;
  const candidate = raw as Partial<HomeLayoutConfig>;
  const preset: HomePreset =
    candidate.preset === 'minimal' ||
    candidate.preset === 'balanced' ||
    candidate.preset === 'full'
      ? candidate.preset
      : 'minimal';

  return {
    preset,
    portraitDecoration:
      typeof candidate.portraitDecoration === 'boolean'
        ? candidate.portraitDecoration
        : defaults.portraitDecoration,
    showUnread:
      typeof candidate.showUnread === 'boolean'
        ? candidate.showUnread
        : defaults.showUnread,
    showNeedsYou:
      typeof candidate.showNeedsYou === 'boolean'
        ? candidate.showNeedsYou
        : defaults.showNeedsYou,
    showRunning:
      typeof candidate.showRunning === 'boolean'
        ? candidate.showRunning
        : defaults.showRunning,
    showRecentThreads:
      typeof candidate.showRecentThreads === 'boolean'
        ? candidate.showRecentThreads
        : defaults.showRecentThreads,
    showGoals:
      typeof candidate.showGoals === 'boolean'
        ? candidate.showGoals
        : defaults.showGoals,
    showNews:
      typeof candidate.showNews === 'boolean'
        ? candidate.showNews
        : defaults.showNews,
    showSuggestions:
      typeof candidate.showSuggestions === 'boolean'
        ? candidate.showSuggestions
        : defaults.showSuggestions,
    recentThreadsLimit:
      typeof candidate.recentThreadsLimit === 'number'
        ? clampRecentThreadsLimit(candidate.recentThreadsLimit)
        : defaults.recentThreadsLimit,
  };
}

export function hasAnyHomeWidgetEnabled(layout: HomeLayoutConfig): boolean {
  return (
    layout.showUnread ||
    layout.showNeedsYou ||
    layout.showRunning ||
    layout.showRecentThreads ||
    layout.showGoals ||
    layout.showNews ||
    layout.showSuggestions
  );
}
