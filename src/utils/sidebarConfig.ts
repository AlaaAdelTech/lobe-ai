import type {
  SidebarLayoutConfig,
  SidebarNavId,
  SidebarNavItemConfig,
  SidebarSectionConfig,
  SidebarSectionId,
} from '../types/workspace';

/**
 * Default sidebar layout mirroring 02-shell (00-sidebar-overview, 01-more-menu,
 * and 02-customize-sidebar):
 * Home, Tasks and goals, Library, Skills, and Marketplace sit in the main group,
 * while Generation, Memory, and Inbox live under the More flyout until enabled.
 * Agents remains pinned so users never lose access to their assistant.
 */
export const DEFAULT_SIDEBAR_LAYOUT: SidebarLayoutConfig = {
  navItems: [
    { id: 'tasks', visible: true },
    { id: 'library', visible: true },
    { id: 'generation', visible: false },
    { id: 'skills', visible: true },
    { id: 'memory', visible: false },
    { id: 'market', visible: true },
    { id: 'inbox', visible: false },
  ],
  sections: [
    { id: 'favorites', visible: false },
    { id: 'projects', visible: true },
    { id: 'agents', visible: true, pinned: true },
    { id: 'recents', visible: true },
    { id: 'channels', visible: false },
  ],
};

/**
 * Returns a deep clone of the default sidebar layout to prevent accidental mutation.
 */
export function cloneDefaultSidebarLayout(): SidebarLayoutConfig {
  return {
    navItems: DEFAULT_SIDEBAR_LAYOUT.navItems.map((item) => ({ ...item })),
    sections: DEFAULT_SIDEBAR_LAYOUT.sections.map((section) => ({ ...section })),
  };
}

/**
 * Moves an item within an immutable array from sourceIndex to targetIndex.
 * Returns the original array when indices are invalid or unchanged.
 */
export function reorderByIndex<T>(items: readonly T[], sourceIndex: number, targetIndex: number): T[] {
  if (
    sourceIndex === targetIndex ||
    sourceIndex < 0 ||
    targetIndex < 0 ||
    sourceIndex >= items.length ||
    targetIndex >= items.length
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

/**
 * Toggles visibility for a navigation item in the primary sidebar group.
 */
export function toggleNavItemVisibility(
  navItems: readonly SidebarNavItemConfig[],
  id: SidebarNavId
): SidebarNavItemConfig[] {
  return navItems.map((item) =>
    item.id === id ? { ...item, visible: !item.visible } : item
  );
}

export const DEFAULT_SECTION_LIMIT = 5;
export const SECTION_LIMIT_OPTIONS = [5, 10, 20, 0] as const;

/**
 * Returns the configured item display limit for a sidebar section (0 = unlimited).
 */
export function getSectionLimit(section?: Pick<SidebarSectionConfig, 'limit'> | null): number {
  if (!section || typeof section.limit !== 'number' || Number.isNaN(section.limit)) {
    return DEFAULT_SECTION_LIMIT;
  }
  return section.limit <= 0 ? 0 : Math.floor(section.limit);
}

/**
 * Updates the display limit for a single sidebar section.
 */
export function setSectionLimit(
  sections: readonly SidebarSectionConfig[],
  id: SidebarSectionId,
  limit: number
): SidebarSectionConfig[] {
  const normalized = limit <= 0 ? 0 : Math.floor(limit);
  return sections.map((section) =>
    section.id === id ? { ...section, limit: normalized } : section
  );
}

/**
 * Hides a non-pinned section in the sidebar.
 */
export function hideSection(
  sections: readonly SidebarSectionConfig[],
  id: SidebarSectionId
): SidebarSectionConfig[] {
  return sections.map((section) =>
    section.id === id && !section.pinned ? { ...section, visible: false } : section
  );
}

/**
 * Moves a visible section up (-1) or down (+1) relative to the other visible sections
 * so the reorder is always immediately reflected in the rendered sidebar.
 */
export function moveVisibleSection(
  sections: readonly SidebarSectionConfig[],
  id: SidebarSectionId,
  delta: -1 | 1
): SidebarSectionConfig[] {
  const currentIndex = sections.findIndex((s) => s.id === id);
  if (currentIndex < 0) return [...sections];

  let targetIndex = currentIndex + delta;
  while (targetIndex >= 0 && targetIndex < sections.length && !sections[targetIndex].visible) {
    targetIndex += delta;
  }
  if (targetIndex < 0 || targetIndex >= sections.length) {
    return [...sections];
  }
  return reorderByIndex(sections, currentIndex, targetIndex);
}

/**
 * Toggles visibility for a collapsible sidebar section.
 * Pinned sections cannot be hidden.
 */
export function toggleSectionVisibility(
  sections: readonly SidebarSectionConfig[],
  id: SidebarSectionId
): SidebarSectionConfig[] {
  return sections.map((section) => {
    if (section.id !== id || section.pinned) return section;
    return { ...section, visible: !section.visible };
  });
}

/**
 * Returns primary navigation items currently pinned to the main sidebar.
 */
export function getVisibleNavItems(config: SidebarLayoutConfig): SidebarNavItemConfig[] {
  return config.navItems.filter((item) => item.visible);
}

/**
 * Returns hidden navigation items that automatically surface inside the More menu.
 */
export function getHiddenNavItems(config: SidebarLayoutConfig): SidebarNavItemConfig[] {
  return config.navItems.filter((item) => !item.visible);
}

/**
 * Safely merges a persisted sidebar layout with current defaults so newly
 * introduced navigation items or sections are never dropped after upgrades.
 */
export function normalizeSidebarLayout(raw?: Partial<SidebarLayoutConfig> | null): SidebarLayoutConfig {
  const defaults = cloneDefaultSidebarLayout();
  if (!raw) return defaults;

  const validNavIds = new Set<SidebarNavId>(defaults.navItems.map((i) => i.id));
  const mergedNav: SidebarNavItemConfig[] = [];
  if (Array.isArray(raw.navItems)) {
    for (const item of raw.navItems) {
      if (validNavIds.has(item.id) && !mergedNav.some((m) => m.id === item.id)) {
        mergedNav.push({ id: item.id, visible: Boolean(item.visible) });
      }
    }
  }
  for (let i = 0; i < defaults.navItems.length; i += 1) {
    const fallback = defaults.navItems[i];
    if (!mergedNav.some((m) => m.id === fallback.id)) {
      const prevDefault = i > 0 ? defaults.navItems[i - 1].id : null;
      const anchorIdx = prevDefault ? mergedNav.findIndex((m) => m.id === prevDefault) : -1;
      if (anchorIdx >= 0) {
        mergedNav.splice(anchorIdx + 1, 0, fallback);
      } else {
        mergedNav.push(fallback);
      }
    }
  }

  const validSectionIds = new Set<SidebarSectionId>(defaults.sections.map((s) => s.id));
  const mergedSections: SidebarSectionConfig[] = [];
  if (Array.isArray(raw.sections)) {
    for (const section of raw.sections) {
      if (validSectionIds.has(section.id) && !mergedSections.some((m) => m.id === section.id)) {
        const defaultSection = defaults.sections.find((d) => d.id === section.id);
        mergedSections.push({
          id: section.id,
          visible: defaultSection?.pinned ? true : Boolean(section.visible),
          pinned: defaultSection?.pinned,
          ...(typeof section.limit === 'number' && !Number.isNaN(section.limit)
            ? { limit: section.limit <= 0 ? 0 : Math.floor(section.limit) }
            : {}),
        });
      }
    }
  }
  for (const fallback of defaults.sections) {
    if (!mergedSections.some((m) => m.id === fallback.id)) {
      mergedSections.push(fallback);
    }
  }

  return { navItems: mergedNav, sections: mergedSections };
}
