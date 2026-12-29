import { useEffect } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { useWorkspaceStore } from './store/useWorkspaceStore';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { TasksView } from './components/TasksView';
import { LibraryView } from './components/LibraryView';
import { SkillsView } from './components/SkillsView';
import { InboxView } from './components/InboxView';
import { MemoryView } from './components/MemoryView';
import { MarketView } from './components/MarketView';
import { FloatingCornerControls } from './components/FloatingCornerControls';
import { WorkspaceModals } from './components/WorkspaceModals';
import { CustomizeSidebarModal } from './components/CustomizeSidebarModal';

export default function App() {
  const { activeView, settings, toastMessage, clearToast, setModal } = useWorkspaceStore();

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Global Cmd/Ctrl + K search shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModal('search', true);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setModal]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(clearToast, 2600);
    return () => clearTimeout(t);
  }, [toastMessage, clearToast]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        dir="rtl"
        className="relative flex h-screen w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
      >
        {/* Main Workspace Sidebar (hidden inside dedicated full-screen Library & Inbox) */}
        {activeView !== 'library' && activeView !== 'inbox' && <Sidebar />}

        {/* Main Workspace Viewport */}
        <main className="relative flex-1 min-w-0 h-full overflow-hidden bg-[var(--surface-canvas)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="h-full w-full"
            >
              {activeView === 'home' && <HomeView />}
              {activeView === 'tasks' && <TasksView />}
              {activeView === 'library' && <LibraryView />}
              {activeView === 'skills' && <SkillsView />}
              {activeView === 'inbox' && <InboxView />}
              {activeView === 'memory' && <MemoryView />}
              {activeView === 'market' && <MarketView />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Reference Floating Corner Controls */}
        <FloatingCornerControls />

        {/* Modals & Command Palette */}
        <WorkspaceModals />
        <CustomizeSidebarModal />

        {/* Subtle Transient Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              role="status"
              aria-live="polite"
              className="popover-surface fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-[13px] font-medium text-[var(--ink-primary)] whitespace-nowrap"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
