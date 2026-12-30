import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  BookOpen,
  Feather,
  History,
  Download,
  MessageCircle,
  Check,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import { CreateAgentModal } from '../features/agents/components/CreateAgentModal';
import type { HelpCenterTab } from '../types/workspace';
import { cn } from '../utils/cn';

function ModalShell({
  open,
  onClose,
  title,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'popover-surface relative z-10 w-full rounded-2xl overflow-hidden',
              maxWidth
            )}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
              <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق النافذة"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[80vh] overflow-y-auto p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function WorkspaceModals() {
  const {
    isAddAgentOpen,
    isHelpOpen,
    helpCenterTab,
    preferredLanguage,
    setModal,
    openHelpCenter,
    createAgent,
    showToast,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  const [feedbackNote, setFeedbackNote] = useState('');

  const helpTabs: Array<{ id: HelpCenterTab; ar: string; en: string; icon: typeof BookOpen }> = [
    { id: 'docs', ar: 'التوثيق', en: 'Documentation', icon: BookOpen },
    { id: 'contact', ar: 'تواصل معنا', en: 'Contact us', icon: Feather },
    { id: 'changelog', ar: 'سجل التغييرات', en: 'Changelog', icon: History },
    { id: 'download', ar: 'احصل على التطبيق', en: 'Get app', icon: Download },
    { id: 'community', ar: 'المجتمع', en: 'Community', icon: MessageCircle },
  ];

  return (
    <>
      {/* 1. Create Agent Modal (04-agents/01-add-agent) */}
      <CreateAgentModal
        open={isAddAgentOpen}
        isAr={isAr}
        onClose={() => setModal('addAgent', false)}
        onCreate={(payload) => createAgent(payload)}
      />

      {/* Search modal is mounted separately in CommandPaletteModal */}
      {/* Settings renders as a full-bleed view via SettingsView */}

      {/* 4. Help Center Dialog */}
      <ModalShell
        open={isHelpOpen}
        onClose={() => setModal('help', false)}
        title={isAr ? 'مركز مساعدة Zinok' : 'Zinok Help Center'}
        maxWidth="max-w-xl"
      >
        <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-4">
          <div className="flex flex-wrap gap-1 border-b border-[var(--border-hairline)] pb-3">
            {helpTabs.map((tab) => {
              const Icon = tab.icon;
              const active = helpCenterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => openHelpCenter(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
                    active
                      ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{isAr ? tab.ar : tab.en}</span>
                </button>
              );
            })}
          </div>

          {helpCenterTab === 'docs' && (
            <div className="space-y-3 text-[13.5px]">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                <span className="text-[var(--ink-secondary)]">
                  {isAr ? 'البحث السريع ولوحة الأوامر' : 'Search & command palette'}
                </span>
                <kbd
                  dir="ltr"
                  className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
                >
                  ⌘ / Ctrl + K
                </kbd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                <span className="text-[var(--ink-secondary)]">
                  {isAr ? 'إرسال الرسالة' : 'Send message'}
                </span>
                <kbd
                  dir="ltr"
                  className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
                >
                  Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                <span className="text-[var(--ink-secondary)]">
                  {isAr ? 'سطر جديد داخل المحادثة' : 'New line in composer'}
                </span>
                <kbd
                  dir="ltr"
                  className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
                >
                  Shift + Enter
                </kbd>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-secondary)]">
                  {isAr ? 'إغلاق النوافذ المنبثقة' : 'Close overlays'}
                </span>
                <kbd
                  dir="ltr"
                  className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
                >
                  Esc
                </kbd>
              </div>
              <p className="pt-2 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                {isAr
                  ? 'تُحفظ محادثاتك ووكلاؤك ومهامك ومستنداتك محلياً في المتصفح مع إمكانية المزامنة عبر تسجيل الدخول بحساب Google.'
                  : 'Conversations, agents, tasks, and documents are saved locally in your browser, with optional Google sign-in.'}
              </p>
            </div>
          )}

          {helpCenterTab === 'contact' && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!feedbackNote.trim()) return;
                setFeedbackNote('');
                showToast(
                  isAr
                    ? 'تم حفظ ملاحظتك محلياً بنجاح'
                    : 'Your feedback note has been saved'
                );
                setModal('help', false);
              }}
            >
              <p className="text-[13px] text-[var(--ink-secondary)]">
                {isAr
                  ? 'أرسل اقتراحك أو ملاحظتك لتحسين تجربة العمل في Zinok.'
                  : 'Share feedback or feature requests to help improve Zinok.'}
              </p>
              <textarea
                rows={4}
                value={feedbackNote}
                onChange={(e) => setFeedbackNote(e.target.value)}
                placeholder={isAr ? 'اكتب رسالتك هنا...' : 'Write your message here...'}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF6700] px-4 text-[13px] font-medium text-white hover:bg-[#e85d00]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إرسال' : 'Send'}</span>
                </button>
              </div>
            </form>
          )}

          {helpCenterTab === 'changelog' && (
            <div className="space-y-3 text-[13px]">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
                <div className="flex items-center justify-between font-medium text-[var(--ink-primary)]">
                  <span>{isAr ? 'تحديث الشريط الجانبي ولوحة الأوامر' : 'Sidebar & Command Palette'}</span>
                  <span className="font-mono text-[11.5px] text-[var(--ink-muted)]">2026-12</span>
                </div>
                <p className="mt-1.5 text-[var(--ink-secondary)]">
                  {isAr
                    ? 'إضافة لوحة البحث الشاملة (⌘K)، قائمة المزيد، تخصيص الشريط الجانبي، مركز المساعدة، بطاقة الحساب، وخيارات كل قسم.'
                    : 'Added global Command Palette (⌘K), More menu, Customize Sidebar dialog, Help Center menu, User card, and per-section menus.'}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
                <div className="flex items-center justify-between font-medium text-[var(--ink-primary)]">
                  <span>{isAr ? 'تسجيل الدخول وحساب Google' : 'Authentication & Google Sign-In'}</span>
                  <span className="font-mono text-[11.5px] text-[var(--ink-muted)]">2026-12</span>
                </div>
                <p className="mt-1.5 text-[var(--ink-secondary)]">
                  {isAr
                    ? 'إضافة تدفق إنشاء الحساب وتسجيل الدخول عبر البريد أو Google مع مزامنة الصورة والملف الشخصي.'
                    : 'Added email and Google sign-in flows with profile and avatar sync.'}
                </p>
              </div>
            </div>
          )}

          {helpCenterTab === 'download' && (
            <div className="space-y-3 text-[13.5px]">
              <p className="text-[var(--ink-secondary)]">
                {isAr
                  ? 'يمكنك تثبيت Zinok كتطبيق سريع من قائمة المتصفح (Add to Dock / Install app) للوصول المباشر من سطح المكتب أو الجوال.'
                  : 'You can install Zinok directly from your browser menu (Install app / Add to Dock) for instant desktop or mobile access.'}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                  <div className="font-medium text-[var(--ink-primary)]">macOS / Windows</div>
                  <div className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                    {isAr ? 'تثبيت من شريط العنوان في Chrome أو Edge' : 'Install from address bar in Chrome or Edge'}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
                  <div className="font-medium text-[var(--ink-primary)]">iOS / Android</div>
                  <div className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                    {isAr ? 'إضافة إلى الشاشة الرئيسية' : 'Add to Home Screen'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {helpCenterTab === 'community' && (
            <div className="space-y-3 text-[13.5px]">
              <p className="text-[var(--ink-secondary)]">
                {isAr
                  ? 'انضم إلى مجتمع مطوري ومستخدمي Zinok لمشاركة القوالب والمهارات وطرح الأسئلة.'
                  : 'Connect with the Zinok community to share templates, skills, and workflows.'}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
                  <div className="font-semibold text-[var(--ink-primary)]">Discord</div>
                  <div className="mt-1 text-[12px] text-[var(--ink-muted)]">
                    {isAr ? 'نقاشات يومية ودعم المجتمع' : 'Daily discussions & peer support'}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
                  <div className="font-semibold text-[var(--ink-primary)]">GitHub</div>
                  <div className="mt-1 text-[12px] text-[var(--ink-muted)]">
                    {isAr ? 'المستودع والمقترحات المفتوحة' : 'Repository, issues & roadmap'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ModalShell>
    </>
  );
}
