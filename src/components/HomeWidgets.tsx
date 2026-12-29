import {
  MessageSquare,
  Target,
  Sparkles,
  Clock,
  Inbox,
  Newspaper,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { hasAnyHomeWidgetEnabled } from '../utils/homeLayout';
import { cn } from '../utils/cn';

/**
 * Modular Home widgets rendered cleanly below the ComposerCard whenever
 * enabled via the Customize Home panel. Zero widgets render in Minimal preset.
 */
export function HomeWidgets({ isAr }: { isAr: boolean }) {
  const {
    homeLayout,
    conversations,
    tasks,
    isGenerating,
    openConversation,
    setActiveView,
    setComposerDraft,
  } = useWorkspaceStore();

  if (!hasAnyHomeWidgetEnabled(homeLayout)) return null;

  const recentThreads = conversations.slice(0, homeLayout.recentThreadsLimit);
  const pendingGoals = tasks.filter((t) => t.kind === 'goal' && t.status !== 'done').slice(0, 3);
  const needsYouTasks = tasks.filter((t) => t.status === 'pending').slice(0, 3);

  const suggestions = isAr
    ? [
        'لخّص أولويات المشروع لهذا الأسبوع',
        'راجع خطة نظام التصميم واقترح تحسينات',
        'اكتب قائمة تحقق قبل إطلاق النسخة الأولى',
      ]
    : [
        'Summarize this week’s project priorities',
        'Review our design system plan for improvements',
        'Draft a pre-launch checklist for v1',
      ];

  const newsItems = isAr
    ? [
        { title: 'تحديث منتقي النماذج بشريط المزوّدين ومستوى الاستدلال', tag: 'جديد' },
        { title: 'لوحة تخصيص الرئيسية متاحة الآن بالأنماط الثلاثة', tag: 'تحديث' },
      ]
    : [
        { title: 'Updated model picker with provider rail & effort slider', tag: 'New' },
        { title: 'Customize Home presets and widgets are now live', tag: 'Update' },
      ];

  const showStatusStrip =
    homeLayout.showUnread || homeLayout.showNeedsYou || homeLayout.showRunning;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="mt-5 w-full space-y-3"
    >
      {/* Compact Agent Status Row: Unread / Needs you / Running */}
      {showStatusStrip && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {homeLayout.showUnread && (
            <button
              type="button"
              onClick={() => setActiveView('inbox')}
              className="flex items-center justify-between rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2.5 text-start transition-colors hover:bg-[var(--surface-hover)]"
            >
              <span className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-secondary)]">
                <Inbox className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                {isAr ? 'غير المقروء' : 'Unread'}
              </span>
              <span className="font-mono text-[13px] font-semibold text-[var(--ink-primary)]">
                0
              </span>
            </button>
          )}

          {homeLayout.showNeedsYou && (
            <button
              type="button"
              onClick={() => setActiveView('tasks')}
              className="flex items-center justify-between rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2.5 text-start transition-colors hover:bg-[var(--surface-hover)]"
            >
              <span className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-secondary)]">
                <AlertCircle className="h-3.5 w-3.5 text-[#FF6700]" />
                {isAr ? 'تحتاج إليك' : 'Needs you'}
              </span>
              <span className="font-mono text-[13px] font-semibold text-[var(--ink-primary)]">
                {needsYouTasks.length}
              </span>
            </button>
          )}

          {homeLayout.showRunning && (
            <div className="flex items-center justify-between rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2.5 text-start">
              <span className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-secondary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                {isAr ? 'قيد التشغيل' : 'Running'}
              </span>
              <span className="font-mono text-[13px] font-semibold text-[var(--ink-primary)]">
                {isGenerating ? 1 : 0}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Recent Threads Widget */}
      {homeLayout.showRecentThreads && (
        <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)]">
              <MessageSquare className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              {isAr ? 'المواضيع الأخيرة' : 'Recent threads'}
            </span>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              {recentThreads.length}/{homeLayout.recentThreadsLimit}
            </span>
          </div>
          {recentThreads.length === 0 ? (
            <p className="py-1.5 text-[12.5px] text-[var(--ink-muted)]">
              {isAr
                ? 'لا توجد محادثات بعد. ابدأ بكتابة سؤالك أعلاه.'
                : 'No threads yet. Start a conversation above.'}
            </p>
          ) : (
            <div className="space-y-1">
              {recentThreads.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => openConversation(conv.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <span className="truncate">{conv.title}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Goals / News / Suggestions Grid */}
      {(homeLayout.showGoals || homeLayout.showNews || homeLayout.showSuggestions) && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {homeLayout.showGoals && (
            <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)]">
                  <Target className="h-3.5 w-3.5 text-[#FF6700]" />
                  {isAr ? 'الأهداف' : 'Goals'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveView('tasks')}
                  className="text-[11.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {isAr ? 'عرض الكل' : 'View all'}
                </button>
              </div>
              <div className="space-y-1.5">
                {pendingGoals.length === 0 ? (
                  <p className="text-[12.5px] text-[var(--ink-muted)]">
                    {isAr ? 'جميع أهدافك مكتملة!' : 'All goals completed!'}
                  </p>
                ) : (
                  pendingGoals.map((goal) => (
                    <div
                      key={goal.id}
                      className="flex items-center justify-between gap-2 text-[12.5px] text-[var(--ink-primary)]"
                    >
                      <span className="truncate">{goal.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-[var(--ink-muted)]">
                        {goal.progress}%
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {homeLayout.showSuggestions && (
            <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                {isAr ? 'اقتراحات' : 'Suggestions'}
              </div>
              <div className="space-y-1">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setComposerDraft(prompt)}
                    className="block w-full truncate rounded-[8px] px-2 py-1 text-start text-[12.5px] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {homeLayout.showNews && (
            <div
              className={cn(
                'rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5',
                homeLayout.showGoals && homeLayout.showSuggestions && 'sm:col-span-2'
              )}
            >
              <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)]">
                <Newspaper className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                {isAr ? 'الأخبار والتحديثات' : 'News'}
              </div>
              <div className="space-y-1.5">
                {newsItems.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between gap-2 text-[12.5px]"
                  >
                    <span className="truncate text-[var(--ink-primary)]">{item.title}</span>
                    <span className="shrink-0 rounded bg-emerald-500/12 px-1.5 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {item.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
