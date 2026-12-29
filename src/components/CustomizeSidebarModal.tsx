import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  GripVertical,
  Eye,
  EyeOff,
  Pin,
  RotateCcw,
  ListChecks,
  Library,
  Layers,
  Image as ImageIcon,
  MessagesSquare,
  BrainCircuit,
  LayoutGrid,
  Star,
  Folder,
  Sparkles,
  Hash,
  Clock,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import type {
  SidebarLayoutConfig,
  SidebarNavId,
  SidebarSectionId,
} from '../types/workspace';
import {
  cloneDefaultSidebarLayout,
  reorderByIndex,
  toggleNavItemVisibility,
  toggleSectionVisibility,
} from '../utils/sidebarConfig';
import { cn } from '../utils/cn';

const NAV_META: Record<SidebarNavId, { ar: string; en: string; icon: typeof ListChecks }> = {
  tasks: { ar: 'المهام والأهداف', en: 'Tasks and goals', icon: ListChecks },
  library: { ar: 'المكتبة', en: 'Library', icon: Library },
  generation: { ar: 'التوليد', en: 'Generation', icon: ImageIcon },
  skills: { ar: 'المهارات', en: 'Skills', icon: Layers },
  memory: { ar: 'الذاكرة', en: 'Memory', icon: BrainCircuit },
  market: { ar: 'السوق', en: 'Marketplace', icon: LayoutGrid },
  inbox: { ar: 'خدمة العملاء', en: 'Inbox', icon: MessagesSquare },
};

const SECTION_META: Record<SidebarSectionId, { ar: string; en: string; icon: typeof Star }> = {
  favorites: { ar: 'المفضلة', en: 'Favorites', icon: Star },
  projects: { ar: 'المشاريع', en: 'Projects', icon: Folder },
  agents: { ar: 'الوكلاء', en: 'Agents', icon: Sparkles },
  recents: { ar: 'الأخيرة', en: 'Recents', icon: Clock },
  channels: { ar: 'القنوات', en: 'Channels', icon: Hash },
};

type DragGroup = 'nav' | 'section';

/**
 * Customize sidebar dialog allowing users to reorder and toggle visibility
 * for primary navigation links and collapsible sidebar sections.
 * Changes remain staged in local draft state until Confirm is pressed.
 */
export function CustomizeSidebarModal() {
  const {
    isCustomizeSidebarOpen,
    sidebarLayout,
    preferredLanguage,
    setModal,
    setSidebarLayout,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  const [draft, setDraft] = useState<SidebarLayoutConfig>(sidebarLayout);
  const [dragState, setDragState] = useState<{ group: DragGroup; index: number } | null>(null);
  const [dropIndex, setDropIndex] = useState<{ group: DragGroup; index: number } | null>(null);

  useEffect(() => {
    if (isCustomizeSidebarOpen) {
      setDraft({
        navItems: sidebarLayout.navItems.map((i) => ({ ...i })),
        sections: sidebarLayout.sections.map((s) => ({ ...s })),
      });
    }
  }, [isCustomizeSidebarOpen, sidebarLayout]);

  useEffect(() => {
    if (!isCustomizeSidebarOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setModal('customizeSidebar', false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCustomizeSidebarOpen, setModal]);

  const handleDrop = (group: DragGroup, targetIndex: number) => {
    if (!dragState || dragState.group !== group) {
      setDragState(null);
      setDropIndex(null);
      return;
    }

    setDraft((prev) =>
      group === 'nav'
        ? { ...prev, navItems: reorderByIndex(prev.navItems, dragState.index, targetIndex) }
        : { ...prev, sections: reorderByIndex(prev.sections, dragState.index, targetIndex) }
    );
    setDragState(null);
    setDropIndex(null);
  };

  const handleKeyReorder = (
    e: React.KeyboardEvent,
    group: DragGroup,
    index: number,
    length: number
  ) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const targetIndex = e.key === 'ArrowUp' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= length) return;

    setDraft((prev) =>
      group === 'nav'
        ? { ...prev, navItems: reorderByIndex(prev.navItems, index, targetIndex) }
        : { ...prev, sections: reorderByIndex(prev.sections, index, targetIndex) }
    );
  };

  return (
    <AnimatePresence>
      {isCustomizeSidebarOpen && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'تخصيص الشريط الجانبي' : 'Customize sidebar'}
        >
          {/* Soft backdrop; clicking outside discards unsaved draft changes. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setModal('customizeSidebar', false)}
            className="absolute inset-0 bg-black/20 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="popover-surface relative z-10 w-full max-w-[368px] rounded-[20px] p-4"
          >
            {/* Header */}
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
                {isAr ? 'تخصيص الشريط الجانبي' : 'Customize sidebar'}
              </h2>
              <button
                type="button"
                onClick={() => setModal('customizeSidebar', false)}
                aria-label={isAr ? 'إغلاق نافذة تخصيص الشريط الجانبي' : 'Close customize sidebar dialog'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[68vh] overflow-y-auto space-y-2.5">
              {/* Group 1: Primary Navigation Items */}
              <div
                className="space-y-0.5"
                role="list"
                aria-label={isAr ? 'عناصر القائمة الرئيسية' : 'Primary navigation items'}
              >
                {draft.navItems.map((item, idx) => {
                  const meta = NAV_META[item.id];
                  const Icon = meta.icon;
                  const label = isAr ? meta.ar : meta.en;
                  const isDropTarget =
                    dropIndex?.group === 'nav' && dropIndex.index === idx;
                  const isDragging =
                    dragState?.group === 'nav' && dragState.index === idx;

                  return (
                    <div
                      key={item.id}
                      role="listitem"
                      draggable
                      onDragStart={() => setDragState({ group: 'nav', index: idx })}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragState?.group === 'nav') {
                          setDropIndex({ group: 'nav', index: idx });
                        }
                      }}
                      onDragLeave={() => setDropIndex(null)}
                      onDrop={() => handleDrop('nav', idx)}
                      onDragEnd={() => {
                        setDragState(null);
                        setDropIndex(null);
                      }}
                      onKeyDown={(e) => handleKeyReorder(e, 'nav', idx, draft.navItems.length)}
                      tabIndex={0}
                      className={cn(
                        'flex h-10 items-center justify-between rounded-xl px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                        isDragging && 'opacity-40',
                        isDropTarget
                          ? 'bg-[var(--surface-active)] ring-1 ring-[#FF6700]/40'
                          : 'hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GripVertical
                          className="h-4 w-4 shrink-0 cursor-grab text-[var(--ink-muted)]/70 active:cursor-grabbing"
                          aria-hidden="true"
                        />
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            item.visible ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                          )}
                          strokeWidth={1.75}
                        />
                        <span
                          className={cn(
                            'truncate text-[13.5px] font-medium',
                            item.visible ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                          )}
                        >
                          {label}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            navItems: toggleNavItemVisibility(prev.navItems, item.id),
                          }))
                        }
                        aria-label={
                          item.visible
                            ? isAr
                              ? `إخفاء ${label}`
                              : `Hide ${label}`
                            : isAr
                              ? `إظهار ${label}`
                              : `Show ${label}`
                        }
                        aria-pressed={item.visible}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]"
                      >
                        {item.visible ? (
                          <Eye className="h-4 w-4" strokeWidth={1.75} />
                        ) : (
                          <EyeOff className="h-4 w-4 opacity-70" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Group 2: Collapsible Sections enclosed in subtle dashed frame */}
              <div
                className="rounded-2xl border border-dashed border-[var(--border-hairline)] p-1.5 space-y-0.5"
                role="list"
                aria-label={isAr ? 'أقسام الشريط الجانبي' : 'Sidebar sections'}
              >
                {draft.sections.map((section, idx) => {
                  const meta = SECTION_META[section.id];
                  const Icon = meta.icon;
                  const label = isAr ? meta.ar : meta.en;
                  const isDropTarget =
                    dropIndex?.group === 'section' && dropIndex.index === idx;
                  const isDragging =
                    dragState?.group === 'section' && dragState.index === idx;

                  return (
                    <div
                      key={section.id}
                      role="listitem"
                      draggable
                      onDragStart={() => setDragState({ group: 'section', index: idx })}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragState?.group === 'section') {
                          setDropIndex({ group: 'section', index: idx });
                        }
                      }}
                      onDragLeave={() => setDropIndex(null)}
                      onDrop={() => handleDrop('section', idx)}
                      onDragEnd={() => {
                        setDragState(null);
                        setDropIndex(null);
                      }}
                      onKeyDown={(e) =>
                        handleKeyReorder(e, 'section', idx, draft.sections.length)
                      }
                      tabIndex={0}
                      className={cn(
                        'flex h-10 items-center justify-between rounded-xl px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                        isDragging && 'opacity-40',
                        isDropTarget
                          ? 'bg-[var(--surface-active)] ring-1 ring-[#FF6700]/40'
                          : 'hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GripVertical
                          className="h-4 w-4 shrink-0 cursor-grab text-[var(--ink-muted)]/70 active:cursor-grabbing"
                          aria-hidden="true"
                        />
                        {section.id !== 'agents' && section.id !== 'favorites' && (
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              section.visible
                                ? 'text-[var(--ink-primary)]'
                                : 'text-[var(--ink-muted)]'
                            )}
                            strokeWidth={1.75}
                          />
                        )}
                        <span
                          className={cn(
                            'truncate text-[13.5px] font-medium',
                            section.visible
                              ? 'text-[var(--ink-primary)]'
                              : 'text-[var(--ink-muted)]'
                          )}
                        >
                          {label}
                        </span>
                      </div>

                      {section.pinned ? (
                        <span
                          title={isAr ? 'مثبّت دائماً' : 'Always pinned'}
                          aria-label={isAr ? `${label} مثبّت دائماً` : `${label} always pinned`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-[var(--ink-muted)]/70"
                        >
                          <Pin className="h-4 w-4 rotate-45" strokeWidth={1.75} />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              sections: toggleSectionVisibility(prev.sections, section.id),
                            }))
                          }
                          aria-label={
                            section.visible
                              ? isAr
                                ? `إخفاء ${label}`
                                : `Hide ${label}`
                              : isAr
                                ? `إظهار ${label}`
                                : `Show ${label}`
                          }
                          aria-pressed={section.visible}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-active)] hover:text-[var(--ink-primary)]"
                        >
                          {section.visible ? (
                            <Eye className="h-4 w-4" strokeWidth={1.75} />
                          ) : (
                            <EyeOff className="h-4 w-4 opacity-70" strokeWidth={1.75} />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer actions: Reset to default + Brand Confirm */}
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDraft(cloneDefaultSidebarLayout())}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isAr ? 'إعادة التعيين' : 'Reset to default'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarLayout(draft)}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#FF6700] px-4 text-[13.5px] font-semibold text-white transition hover:bg-[#e85d00] whitespace-nowrap"
              >
                {isAr ? 'تأكيد' : 'Confirm'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
