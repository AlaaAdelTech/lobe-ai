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

const NAV_META: Record<SidebarNavId, { label: string; icon: typeof ListChecks }> = {
  tasks: { label: 'المهام والأهداف', icon: ListChecks },
  library: { label: 'المكتبة', icon: Library },
  skills: { label: 'Skills', icon: Layers },
  inbox: { label: 'خدمة العملاء', icon: MessagesSquare },
  memory: { label: 'الذاكرة', icon: BrainCircuit },
  market: { label: 'السوق', icon: LayoutGrid },
};

const SECTION_META: Record<SidebarSectionId, { label: string; icon: typeof Star }> = {
  favorites: { label: 'المفضلة', icon: Star },
  projects: { label: 'المشاريع', icon: Folder },
  agents: { label: 'الوكيل', icon: Sparkles },
  channels: { label: 'القنوات', icon: Hash },
  recents: { label: 'الأخيرة', icon: Clock },
};

type DragGroup = 'nav' | 'section';

/**
 * Customize sidebar dialog allowing users to reorder and toggle visibility
 * for primary navigation links and collapsible sidebar sections.
 * Changes remain staged in local draft state until Confirm is pressed.
 */
export function CustomizeSidebarModal() {
  const { isCustomizeSidebarOpen, sidebarLayout, setModal, setSidebarLayout } =
    useWorkspaceStore();

  const [draft, setDraft] = useState<SidebarLayoutConfig>(sidebarLayout);
  const [dragState, setDragState] = useState<{ group: DragGroup; index: number } | null>(null);
  const [dropIndex, setDropIndex] = useState<{ group: DragGroup; index: number } | null>(null);

  // Sync draft with persisted layout whenever the dialog opens.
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:items-center lg:justify-start lg:pr-[272px]"
          role="dialog"
          aria-modal="true"
          aria-label="تخصيص الشريط الجانبي"
        >
          {/* Subtle backdrop; clicking outside discards unsaved draft changes. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setModal('customizeSidebar', false)}
            className="absolute inset-0 bg-black/15 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, x: 10 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.97, x: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="popover-surface relative z-10 w-full max-w-[360px] rounded-[20px] p-4"
          >
            {/* Header */}
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                تخصيص الشريط الجانبي
              </h2>
              <button
                type="button"
                onClick={() => setModal('customizeSidebar', false)}
                aria-label="إغلاق نافذة تخصيص الشريط الجانبي"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto space-y-2.5">
              {/* Group 1: Primary Navigation Items */}
              <div className="space-y-0.5" role="list" aria-label="عناصر القائمة الرئيسية">
                {draft.navItems.map((item, idx) => {
                  const meta = NAV_META[item.id];
                  const Icon = meta.icon;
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
                          {meta.label}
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
                          item.visible ? `إخفاء ${meta.label}` : `إظهار ${meta.label}`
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
                aria-label="أقسام الشريط الجانبي"
              >
                {draft.sections.map((section, idx) => {
                  const meta = SECTION_META[section.id];
                  const Icon = meta.icon;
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
                          {meta.label}
                        </span>
                      </div>

                      {section.pinned ? (
                        <span
                          title="مثبّت دائماً"
                          aria-label={`${meta.label} مثبّت دائماً`}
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
                            section.visible ? `إخفاء ${meta.label}` : `إظهار ${meta.label}`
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

            {/* Footer actions matching reference: Reset to default + Orange Confirm */}
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDraft(cloneDefaultSidebarLayout())}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة التعيين</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarLayout(draft)}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#FF6700] px-4 text-[13.5px] font-semibold text-white transition hover:bg-[#e85d00] whitespace-nowrap"
              >
                تأكيد
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
