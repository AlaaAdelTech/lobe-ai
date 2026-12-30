import { useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import { useWorkspaceStore } from './store/useWorkspaceStore';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { AgentView } from './components/AgentView';
import { TasksView } from './components/TasksView';
import { LibraryView } from './components/LibraryView';
import { SkillsView } from './components/SkillsView';
import { InboxView } from './components/InboxView';
import { MemoryView } from './components/MemoryView';
import { MarketView } from './components/MarketView';
import { SettingsView } from './components/SettingsView';
import { FloatingCornerControls } from './components/FloatingCornerControls';
import { WorkspaceModals } from './components/WorkspaceModals';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { CustomizeSidebarModal } from './components/CustomizeSidebarModal';
import { CustomizeHomeModal } from './components/CustomizeHomeModal';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import {
  parseOnboardingQueryFlags,
  resolveEffectiveLocale,
  resolveEffectiveTheme,
} from './features/onboarding/onboardingLogic';
import { AuthFlow } from './features/auth/AuthFlow';
import { parseAuthQueryFlag } from './features/auth/authLogic';
import { subscribeFirebaseAuth } from './lib/firebase';
import i18n from './i18n';

export default function App() {
  const {
    activeView,
    settings,
    toastMessage,
    clearToast,
    setModal,
    onboardingCompleted,
    preferredLanguage,
    themeMode,
    isAuthOpen,
    closeAuth,
    signInWithGoogle,
  } = useWorkspaceStore();

  const [queryFlags] = useState(() =>
    typeof window !== 'undefined'
      ? {
          ...parseOnboardingQueryFlags(window.location.search),
          forceAuth: parseAuthQueryFlag(window.location.search),
        }
      : { forceAutostart: false, forceOnboarding: false, forceAuth: false }
  );
  const [dismissedForcedOnboarding, setDismissedForcedOnboarding] = useState(false);
  const [dismissedForcedAuth, setDismissedForcedAuth] = useState(false);

  const showAuth = isAuthOpen || (queryFlags.forceAuth && !dismissedForcedAuth);
  const showOnboarding =
    !showAuth &&
    ((queryFlags.forceOnboarding && !dismissedForcedOnboarding) ||
      (!onboardingCompleted && !queryFlags.forceAutostart));

  const dismissAuth = () => {
    setDismissedForcedAuth(true);
    closeAuth();
    if (queryFlags.forceAuth && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('auth');
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Sync Tailwind dark class on <html> including OS theme tracking
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const effective = resolveEffectiveTheme(themeMode, Boolean(media?.matches));
      root.classList.toggle('dark', effective === 'dark');
    };

    applyTheme();
    if (themeMode === 'system' && media) {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [themeMode, settings.theme]);

  // Sync document language & i18n locale
  useEffect(() => {
    const effectiveLocale = resolveEffectiveLocale(
      preferredLanguage,
      typeof navigator !== 'undefined' ? navigator.language : 'ar'
    );
    document.documentElement.lang = effectiveLocale;
    i18n.changeLanguage(effectiveLocale).catch(() => {});
  }, [preferredLanguage]);

  // Keep active Google Sign-In session synchronized with Firebase Auth
  useEffect(() => {
    const unsubscribe = subscribeFirebaseAuth((profile) => {
      if (!profile) return;
      const effectiveLocale = resolveEffectiveLocale(
        useWorkspaceStore.getState().preferredLanguage,
        typeof navigator !== 'undefined' ? navigator.language : 'ar'
      );
      signInWithGoogle(profile, effectiveLocale, { silent: true });
    });
    return unsubscribe;
  }, [signInWithGoogle]);

  // Global Cmd/Ctrl + K search shortcut (disabled while onboarding or auth)
  useEffect(() => {
    if (showOnboarding || showAuth) return;
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModal('search', true);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setModal, showOnboarding, showAuth]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(clearToast, 2600);
    return () => clearTimeout(t);
  }, [toastMessage, clearToast]);

  return (
    <MotionConfig reducedMotion="user">
      {showAuth ? (
        <AuthFlow onSuccess={dismissAuth} onClose={dismissAuth} />
      ) : showOnboarding ? (
        <OnboardingFlow
          onFinished={() => {
            setDismissedForcedOnboarding(true);
            if (queryFlags.forceOnboarding && typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('onboarding');
              window.history.replaceState({}, '', url.toString());
            }
          }}
        />
      ) : (
        <div
          dir="rtl"
          className="relative flex h-screen w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
        >
          {/* Main Workspace Sidebar (hidden inside dedicated full-screen Library, Skills, Market, Inbox, Memory, Agent & Settings) */}
          {activeView !== 'library' && activeView !== 'skills' && activeView !== 'market' && activeView !== 'inbox' && activeView !== 'memory' && activeView !== 'agent' && activeView !== 'settings' && <Sidebar />}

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
                {activeView === 'agent' && <AgentView />}
                {activeView === 'tasks' && <TasksView />}
                {activeView === 'library' && <LibraryView />}
                {activeView === 'skills' && <SkillsView />}
                {activeView === 'inbox' && <InboxView />}
                {activeView === 'memory' && <MemoryView />}
                {activeView === 'market' && <MarketView />}
                {activeView === 'settings' && <SettingsView />}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Reference Floating Corner Controls */}
          <FloatingCornerControls />

          {/* Modals & Command Palette */}
          <WorkspaceModals />
          <CommandPaletteModal />
          <CustomizeSidebarModal />
          <CustomizeHomeModal />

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
                dir="auto"
                className="popover-surface fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-[13px] font-medium text-[var(--ink-primary)] whitespace-nowrap"
              >
                {toastMessage}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </MotionConfig>
  );
}
