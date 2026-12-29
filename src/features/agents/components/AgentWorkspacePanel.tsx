import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  FileText,
  Library,
  MessageSquare,
} from 'lucide-react';
import type { Conversation } from '../../../types/workspace';
import { cn } from '../../../utils/cn';

interface AgentWorkspacePanelProps {
  isAr: boolean;
  activeTopic: Conversation | null;
  activeSkillsCount: number;
  knowledgeBaseCount: number;
  onOpenSkills: () => void;
  onOpenKnowledgeBase: () => void;
  className?: string;
}

/**
 * Floating Workspace side card (marker 6 in 04-agents/00-overview):
 * displays empty "Ready to work" state or active topic outputs plus
 * quick navigation links to Skills and Knowledge base.
 */
export function AgentWorkspacePanel({
  isAr,
  activeTopic,
  activeSkillsCount,
  knowledgeBaseCount,
  onOpenSkills,
  onOpenKnowledgeBase,
  className,
}: AgentWorkspacePanelProps) {
  const ChevronEnd = isAr ? ChevronLeft : ChevronRight;
  const attachmentCount =
    activeTopic?.messages.reduce((sum, msg) => sum + (msg.attachments?.length ?? 0), 0) ?? 0;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={cn(
        'w-[292px] shrink-0 overflow-y-auto px-4 pt-3 pb-6',
        className
      )}
    >
      <section
        aria-label={isAr ? 'لوحة مساحة العمل' : 'Workspace panel'}
        className="rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-7 shadow-[0_1px_3px_rgba(20,18,14,0.03)]"
      >
        {/* Empty or Active Status Block */}
        {!activeTopic || activeTopic.messages.length === 0 ? (
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ink-muted)]/75">
              <Boxes className="h-8 w-8" strokeWidth={1.35} />
            </div>
            <h2 className="font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
              {isAr ? 'جاهز للعمل' : 'Ready to work'}
            </h2>
            <p className="mt-1.5 max-w-[215px] text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
              {isAr
                ? 'ستظهر أنشطة مساحة العمل والمخرجات هنا أثناء عمل الوكيل.'
                : 'Workspace activity and outputs will appear here as the agent works.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {isAr ? 'نشاط الموضوع الحالي' : 'Topic activity'}
              </h2>
              <span className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                {activeTopic.messages.length}
              </span>
            </div>
            <div className="space-y-2 rounded-[12px] bg-[var(--surface-subtle)] p-3 text-[12px] text-[var(--ink-secondary)]">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                <span className="truncate">{activeTopic.title}</span>
              </div>
              {attachmentCount > 0 && (
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  <span>
                    {isAr
                      ? `${attachmentCount} مرفقات في المحادثة`
                      : `${attachmentCount} attachment${attachmentCount === 1 ? '' : 's'} in topic`}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Quick Links: Skills & Knowledge base */}
        <div className="mt-6 space-y-1">
          <button
            type="button"
            onClick={onOpenSkills}
            className="flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          >
            <span className="flex items-center gap-2.5">
              <Boxes className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.7} />
              <span>{isAr ? 'المهارات' : 'Skills'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              {activeSkillsCount > 0 && (
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {activeSkillsCount}
                </span>
              )}
              <ChevronEnd className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenKnowledgeBase}
            className="flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-start text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
          >
            <span className="flex items-center gap-2.5">
              <Library className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.7} />
              <span>{isAr ? 'قاعدة المعرفة' : 'Knowledge base'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              {knowledgeBaseCount > 0 && (
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {knowledgeBaseCount}
                </span>
              )}
              <ChevronEnd className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
