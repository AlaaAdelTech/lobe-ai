import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Boxes,
  FileText,
  Library,
  PanelLeftClose,
  PanelRightClose,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { SkillItem } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  cycleAgentWorkspaceKbSort,
  sortAgentWorkspaceKbItems,
  type AgentWorkspaceKbItem,
  type AgentWorkspaceKbSort,
} from '../agentsLogic';

export type AgentWorkspaceDockTab = 'knowledge' | 'skills';

interface AgentWorkspaceDockProps {
  isAr: boolean;
  activeTab: AgentWorkspaceDockTab;
  items: AgentWorkspaceKbItem[];
  skills: SkillItem[];
  onSelectTab: (tab: AgentWorkspaceDockTab) => void;
  onCloseDock: () => void;
  onCollapsePanel: () => void;
  onCreateDocument: (title: string) => void;
  onDeleteItem: (item: AgentWorkspaceKbItem) => void;
  onOpenLibrary: () => void;
  onToggleSkill: (skillId: string) => void;
  onOpenAllSkills: () => void;
}

const SORT_LABELS: Record<AgentWorkspaceKbSort, { en: string; ar: string }> = {
  newest: { en: 'Newest first', ar: 'الأحدث أولًا' },
  oldest: { en: 'Oldest first', ar: 'الأقدم أولًا' },
  title: { en: 'Title A–Z', ar: 'الاسم أ–ي' },
};

/**
 * Full-height right-side Workspace dock (04-agents/17-workspace-knowledge-base):
 * replaces the floating Ready to work card with tabbed Knowledge base and Skills panels.
 */
export function AgentWorkspaceDock({
  isAr,
  activeTab,
  items,
  skills,
  onSelectTab,
  onCloseDock,
  onCollapsePanel,
  onCreateDocument,
  onDeleteItem,
  onOpenLibrary,
  onToggleSkill,
  onOpenAllSkills,
}: AgentWorkspaceDockProps) {
  const [sortOrder, setSortOrder] = useState<AgentWorkspaceKbSort>('newest');
  const [creating, setCreating] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  const CollapseIcon = isAr ? PanelLeftClose : PanelRightClose;

  const sortedItems = useMemo(
    () => sortAgentWorkspaceKbItems(items, sortOrder),
    [items, sortOrder]
  );

  useEffect(() => {
    if (!creating) return;
    const frame = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [creating]);

  const handleStartCreate = () => {
    onSelectTab('knowledge');
    setCreating(true);
  };

  const handleCommitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed) return;
    onCreateDocument(trimmed);
    setDraftTitle('');
    setCreating(false);
  };

  const handleCancelCreate = () => {
    setDraftTitle('');
    setCreating(false);
  };

  const sortLabel = isAr ? SORT_LABELS[sortOrder].ar : SORT_LABELS[sortOrder].en;

  return (
    <aside
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? 'لوحة قاعدة معرفة الوكيل' : 'Workspace dock'}
      className="hidden h-full w-[348px] shrink-0 flex-col border-s border-[var(--border-hairline)] bg-[var(--surface-card)] xl:flex 2xl:w-[392px]"
    >
      {/* Top Tab Bar aligned with the chat header */}
      <div className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectTab('skills')}
            className={cn(
              'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] font-medium transition-colors',
              activeTab === 'skills'
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <Boxes className="h-3.5 w-3.5 text-[var(--ink-muted)]" strokeWidth={1.7} />
            <span>{isAr ? 'المهارات' : 'Skills'}</span>
          </button>

          <div
            className={cn(
              'inline-flex h-8 min-w-0 items-center gap-1.5 rounded-[9px] ps-2.5 pe-1.5 text-[12.5px] font-medium transition-colors',
              activeTab === 'knowledge'
                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            <button
              type="button"
              onClick={() => onSelectTab('knowledge')}
              className="flex min-w-0 items-center gap-1.5"
            >
              <Library className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.7} />
              <span className="truncate">{isAr ? 'قاعدة المعرفة' : 'Knowledge base'}</span>
            </button>
            <button
              type="button"
              onClick={onCloseDock}
              aria-label={isAr ? 'إغلاق تبويب قاعدة المعرفة' : 'Close Knowledge base tab'}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-card)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3 w-3" strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleStartCreate}
            aria-label={isAr ? 'مستند جديد' : 'New document'}
            title={isAr ? 'مستند جديد' : 'New document'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.85} />
          </button>
        </div>

        <button
          type="button"
          onClick={onCollapsePanel}
          aria-label={isAr ? 'طي لوحة مساحة العمل' : 'Collapse workspace panel'}
          title={isAr ? 'طي اللوحة' : 'Collapse panel'}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <CollapseIcon className="h-[15px] w-[15px]" strokeWidth={1.75} />
        </button>
      </div>

      {activeTab === 'knowledge' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Knowledge Base Sub-header */}
          <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
            <h2 className="text-[13px] font-medium text-[var(--ink-secondary)]">
              {isAr ? 'قاعدة المعرفة' : 'Knowledge base'}
            </h2>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onOpenLibrary}
                aria-label={isAr ? 'فتح المكتبة' : 'Open Library'}
                title={isAr ? 'فتح المكتبة' : 'Open Library'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Library className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => setSortOrder((prev) => cycleAgentWorkspaceKbSort(prev))}
                aria-label={isAr ? `ترتيب المستندات (${sortLabel})` : `Sort documents (${sortLabel})`}
                title={sortLabel}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => setCreating(true)}
                aria-label={isAr ? 'إضافة مستند' : 'Create document'}
                title={isAr ? 'إضافة مستند' : 'Create document'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.9} />
              </button>
            </div>
          </div>

          {/* Inline Document Creation Form */}
          {creating && (
            <form
              onSubmit={handleCommitCreate}
              className="mx-3 mb-2 space-y-2 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5"
            >
              <input
                ref={titleInputRef}
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    handleCancelCreate();
                  }
                }}
                placeholder={isAr ? 'عنوان المستند الجديد...' : 'New document title...'}
                aria-label={isAr ? 'عنوان المستند' : 'Document title'}
                className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={handleCancelCreate}
                  className="inline-flex h-7 items-center rounded-lg px-2.5 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!draftTitle.trim()}
                  className="inline-flex h-7 items-center rounded-lg bg-[var(--ink-primary)] px-2.5 text-[12px] font-medium text-[var(--surface-card)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isAr ? 'إنشاء' : 'Create'}
                </button>
              </div>
            </form>
          )}

          {/* Body: Empty state or Documents list */}
          <div className="flex-1 overflow-y-auto px-3 pb-4">
            {sortedItems.length === 0 && !creating ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center px-6 text-center">
                <FileText
                  className="mb-3 h-7 w-7 text-[var(--ink-muted)]/60"
                  strokeWidth={1.5}
                />
                <p className="text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                  {isAr
                    ? 'لا توجد مستندات بعد. أنشئ واحدًا باستخدام + أعلاه.'
                    : 'No documents yet. Create one with the + above.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {sortedItems.map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="group flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <button
                      type="button"
                      onClick={onOpenLibrary}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
                    >
                      <FileText
                        className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                        strokeWidth={1.65}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                          {item.title}
                        </div>
                        <div className="truncate text-[11.5px] text-[var(--ink-muted)]">
                          {item.kind === 'file'
                            ? item.sizeLabel ?? (isAr ? 'ملف مرفق' : 'Attached file')
                            : isAr
                              ? 'مستند في المكتبة'
                              : 'Document'}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item)}
                      aria-label={
                        isAr ? `حذف ${item.title}` : `Delete ${item.title}`
                      }
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] opacity-0 transition-all hover:bg-red-500/10 hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Skills Sub-header */}
          <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
            <h2 className="text-[13px] font-medium text-[var(--ink-secondary)]">
              {isAr ? 'المهارات' : 'Skills'}
            </h2>
            <button
              type="button"
              onClick={onOpenAllSkills}
              className="rounded-lg px-2 py-1 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              {isAr ? 'كل المهارات' : 'All skills'}
            </button>
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-4">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--border-hairline)] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-medium text-[var(--ink-primary)]">
                    {skill.name}
                  </div>
                  <div className="truncate text-[11.5px] text-[var(--ink-muted)]">
                    {skill.description}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSkill(skill.id)}
                  aria-pressed={skill.enabled}
                  className={cn(
                    'inline-flex h-6 shrink-0 items-center rounded-md px-2 text-[11.5px] font-medium transition-colors',
                    skill.enabled
                      ? 'bg-[#FF6700]/12 text-[#FF6700]'
                      : 'bg-[var(--surface-active)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  {skill.enabled
                    ? isAr ? 'مفعّلة' : 'On'
                    : isAr ? 'معطّلة' : 'Off'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
