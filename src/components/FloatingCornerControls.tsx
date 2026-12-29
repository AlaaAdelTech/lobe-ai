import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  UsersRound,
  Menu,
  Sun,
  Moon,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { cn } from '../utils/cn';

export function FloatingCornerControls() {
  const {
    activeView,
    isTaskAgentDrawerOpen,
    pageAgentDrawerOpen,
    settings,
    agents,
    tasks,
    workTasks,
    conversations,
    updateSettings,
    setModal,
    resetAllData,
  } = useWorkspaceStore();

  const [displayOpen, setDisplayOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const displayRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (displayRef.current && !displayRef.current.contains(e.target as Node)) {
        setDisplayOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    if (displayOpen || accountOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [displayOpen, accountOpen]);

  return (
    <>
      {/* Mobile Sidebar Toggle (top-right inside main area, hidden on desktop and inside full-screen Library/Inbox) */}
      {activeView !== 'library' && activeView !== 'inbox' && (
        <button
          type="button"
          onClick={() => setModal('mobileSidebar', true)}
          aria-label="فتح القائمة الجانبية"
          className="fixed right-3 top-3 z-30 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]/90 text-[var(--ink-secondary)] shadow-sm backdrop-blur-sm transition hover:text-[var(--ink-primary)] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* Top-Left Display Sliders Button (hidden on Tasks, Library & Inbox views which provide their own toolbars) */}
      {activeView !== 'tasks' && activeView !== 'library' && activeView !== 'inbox' && (
      <div className="fixed left-4 top-3.5 z-30 hidden lg:block" ref={displayRef}>
        <button
          type="button"
          onClick={() => setDisplayOpen((v) => !v)}
          aria-label="خيارات العرض والمظهر"
          aria-expanded={displayOpen}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
        >
          <SlidersHorizontal className="h-[16px] w-[16px]" strokeWidth={1.75} />
        </button>

        <AnimatePresence>
          {displayOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="popover-surface absolute left-0 top-10 w-64 rounded-2xl p-3 space-y-3"
            >
              <div className="text-[12px] font-semibold text-[var(--ink-primary)]">
                خيارات العرض
              </div>

              {/* Theme toggle */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] text-[var(--ink-secondary)]">المظهر</span>
                <div className="inline-flex rounded-lg bg-[var(--surface-sidebar)] p-0.5">
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'light' })}
                    aria-label="الوضع الفاتح"
                    className={cn(
                      'inline-flex h-7 w-8 items-center justify-center rounded-md transition',
                      settings.theme === 'light'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-muted)]'
                    )}
                  >
                    <Sun className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'dark' })}
                    aria-label="الوضع الداكن"
                    className={cn(
                      'inline-flex h-7 w-8 items-center justify-center rounded-md transition',
                      settings.theme === 'dark'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-muted)]'
                    )}
                  >
                    <Moon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between text-[12.5px] text-[var(--ink-secondary)]">
                <span>شريط النماذج الجديدة</span>
                <input
                  type="checkbox"
                  checked={settings.showNewStrip}
                  onChange={(e) => updateSettings({ showNewStrip: e.target.checked })}
                  className="h-4 w-4 accent-[#FF6700]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between text-[12.5px] text-[var(--ink-secondary)]">
                <span>فقاعة ترحيب الوكيل</span>
                <input
                  type="checkbox"
                  checked={settings.showMascotBubble}
                  onChange={(e) => updateSettings({ showMascotBubble: e.target.checked })}
                  className="h-4 w-4 accent-[#FF6700]"
                />
              </label>

              <div className="border-t border-[var(--border-hairline)] pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDisplayOpen(false);
                    setModal('settings', true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Settings className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>فتح كافة الإعدادات</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      )}

      {/* Bottom-Left Floating Account Circle Button (hidden when side drawer occupies corner or in full-screen Inbox) */}
      {activeView !== 'inbox' &&
        !(activeView === 'tasks' && isTaskAgentDrawerOpen) &&
        !(activeView === 'library' && pageAgentDrawerOpen) && (
      <div className="fixed bottom-4 left-4 z-30 hidden lg:block" ref={accountRef}>
        <button
          type="button"
          onClick={() => setAccountOpen((v) => !v)}
          aria-label="ملف مساحة العمل والفريق"
          aria-expanded={accountOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] shadow-[0_3px_14px_rgba(20,18,14,0.08)] transition hover:scale-[1.03] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
        >
          <UsersRound className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>

        <AnimatePresence>
          {accountOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="popover-surface absolute bottom-12 left-0 w-64 rounded-2xl p-3.5 space-y-3"
            >
              <div>
                <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {settings.displayName}
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
                  {agents.length} وكيل · {workTasks.length + tasks.length} مهمة · {conversations.length} محادثة
                </div>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-2 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    setModal('settings', true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Settings className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>إعدادات المساحة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    resetAllData();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-red-600 hover:bg-red-500/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>استعادة البيانات الافتراضية</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      )}
    </>
  );
}
