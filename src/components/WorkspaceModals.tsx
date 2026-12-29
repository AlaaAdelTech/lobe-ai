import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sun,
  Moon,
  RotateCcw,
  LogIn,
  LogOut,
  BookOpen,
  Feather,
  History,
  Download,
  MessageCircle,
  Check,
} from 'lucide-react';
import { AGENT_COLORS, DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../features/onboarding/onboardingLogic';
import type { HelpCenterTab } from '../types/workspace';
import { AxozLogo } from './BrandMarks';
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
    isSettingsOpen,
    isHelpOpen,
    helpCenterTab,
    preferredLanguage,
    setModal,
    openHelpCenter,
    createAgent,
    settings,
    authUser,
    updateSettings,
    reopenOnboarding,
    openAuth,
    signOut,
    resetAllData,
    showToast,
  } = useWorkspaceStore();

  const locale = resolveEffectiveLocale(
    preferredLanguage,
    typeof navigator !== 'undefined' ? navigator.language : 'ar'
  );
  const isAr = locale === 'ar';

  // Add Agent form state
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [greetingHint, setGreetingHint] = useState('كيف أساعدك اليوم؟');
  const [instructions, setInstructions] = useState('');
  const [color, setColor] = useState(AGENT_COLORS[2].value);
  const [defaultModelId, setDefaultModelId] = useState(DEFAULT_MODELS[0].id);
  const [agentError, setAgentError] = useState('');
  const [feedbackNote, setFeedbackNote] = useState('');

  const handleCreateAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setAgentError('يرجى إدخال اسم الوكيل.');
      return;
    }
    createAgent({
      name: name.trim(),
      role: role.trim() || 'وكيل مخصص',
      greetingHint: greetingHint.trim() || 'ما الذي ترغب في العمل عليه؟',
      instructions: instructions.trim() || 'ساعد المستخدم بدقة واختصار باللغة العربية.',
      color,
      defaultModelId,
    });
    setName('');
    setRole('');
    setInstructions('');
    setAgentError('');
  };

  const helpTabs: Array<{ id: HelpCenterTab; ar: string; en: string; icon: typeof BookOpen }> = [
    { id: 'docs', ar: 'التوثيق', en: 'Documentation', icon: BookOpen },
    { id: 'contact', ar: 'تواصل معنا', en: 'Contact us', icon: Feather },
    { id: 'changelog', ar: 'سجل التغييرات', en: 'Changelog', icon: History },
    { id: 'download', ar: 'احصل على التطبيق', en: 'Get app', icon: Download },
    { id: 'community', ar: 'المجتمع', en: 'Community', icon: MessageCircle },
  ];

  return (
    <>
      {/* 1. Add Agent Modal */}
      <ModalShell
        open={isAddAgentOpen}
        onClose={() => setModal('addAgent', false)}
        title="إضافة وكيل جديد"
      >
        <form onSubmit={handleCreateAgent} className="space-y-4">
          <div className="flex items-center gap-4 rounded-xl bg-[var(--surface-subtle)] p-3.5">
            <AxozLogo color={color} size="md" animated className="h-12 w-12" />
            <div className="flex flex-wrap gap-2">
              {AGENT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  aria-label={`لون ${c.name}`}
                  className={cn(
                    'h-7 w-7 rounded-full transition-transform',
                    color === c.value ? 'scale-110 ring-2 ring-offset-2 ring-[var(--ink-primary)]' : 'hover:scale-105'
                  )}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                اسم الوكيل
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (agentError) setAgentError('');
                }}
                placeholder="مثال: محلل البيانات"
                className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              />
              {agentError && <p className="mt-1 text-[12px] text-red-600">{agentError}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                الدور التخصصي
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="مثال: تحليل التقارير والأرقام"
                className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                النموذج الافتراضي
              </label>
              <select
                dir="ltr"
                value={defaultModelId}
                onChange={(e) => setDefaultModelId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              >
                {DEFAULT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                عبارة الترحيب
              </label>
              <input
                type="text"
                value={greetingHint}
                onChange={(e) => setGreetingHint(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
              التعليمات الأساسية للوكيل
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={3}
              placeholder="اكتب أسلوب الرد والمهام التي يركز عليها هذا الوكيل..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModal('addAgent', false)}
              className="h-9 rounded-xl px-4 text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-9 rounded-xl bg-[#FF6700] px-5 text-[13px] font-medium text-white hover:bg-[#e85d00]"
            >
              إنشاء الوكيل
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Search modal is mounted separately in CommandPaletteModal */}

      {/* 3. Settings Modal */}
      <ModalShell
        open={isSettingsOpen}
        onClose={() => setModal('settings', false)}
        title="إعدادات مساحة العمل"
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              {authUser?.photoURL && (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-full object-cover border border-[var(--border-hairline)]"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
                    {authUser ? authUser.displayName : 'حساب Axoz'}
                  </span>
                  {authUser?.provider === 'google' && (
                    <span className="shrink-0 text-[11px] font-medium text-[var(--ink-muted)]">
                      Google
                    </span>
                  )}
                </div>
                <div className="truncate text-[12px] text-[var(--ink-muted)]" dir={authUser ? 'ltr' : 'rtl'}>
                  {authUser ? authUser.email : 'غير مسجّل الدخول حالياً'}
                </div>
              </div>
            </div>

            {authUser ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>تسجيل الخروج</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuth()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3 text-[12px] font-medium text-[var(--surface-canvas)] transition hover:opacity-90"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>تسجيل الدخول</span>
              </button>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
              الاسم المعروض
            </label>
            <input
              type="text"
              value={settings.displayName}
              onChange={(e) => updateSettings({ displayName: e.target.value })}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-4">
            <div>
              <div className="text-[13.5px] font-medium text-[var(--ink-primary)]">المظهر</div>
              <div className="text-[12px] text-[var(--ink-muted)]">
                اختر بين الوضع الفاتح الهادئ والوضع الداكن.
              </div>
            </div>
            <div className="inline-flex rounded-xl bg-[var(--surface-sidebar)] p-1">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition',
                  settings.theme === 'light'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-muted)]'
                )}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>فاتح</span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition',
                  settings.theme === 'dark'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-muted)]'
                )}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>داكن</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <label className="flex cursor-pointer items-center justify-between text-[13.5px] text-[var(--ink-primary)]">
              <span>إرسال الرسالة باستخدام Enter</span>
              <input
                type="checkbox"
                checked={settings.enterToSend}
                onChange={(e) => updateSettings({ enterToSend: e.target.checked })}
                className="h-4 w-4 accent-[#FF6700]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between text-[13.5px] text-[var(--ink-primary)]">
              <span>إظهار شريط النماذج الجديدة (جديد)</span>
              <input
                type="checkbox"
                checked={settings.showNewStrip}
                onChange={(e) => updateSettings({ showNewStrip: e.target.checked })}
                className="h-4 w-4 accent-[#FF6700]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between text-[13.5px] text-[var(--ink-primary)]">
              <span>إظهار فقاعة سؤال الوكيل في الرئيسية</span>
              <input
                type="checkbox"
                checked={settings.showMascotBubble}
                onChange={(e) => updateSettings({ showMascotBubble: e.target.checked })}
                className="h-4 w-4 accent-[#FF6700]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => reopenOnboarding()}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة تشغيل جولة الإعداد</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setModal('settings', false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-red-600 hover:bg-red-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة ضبط البيانات المحلية</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModal('settings', false)}
              className="h-9 rounded-xl bg-[var(--ink-primary)] px-5 text-[13px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
            >
              تم
            </button>
          </div>
        </div>
      </ModalShell>

      {/* 4. Help Center Dialog */}
      <ModalShell
        open={isHelpOpen}
        onClose={() => setModal('help', false)}
        title={isAr ? 'مركز مساعدة Axoz' : 'Axoz Help Center'}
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
                  ? 'أرسل اقتراحك أو ملاحظتك لتحسين تجربة العمل في Axoz.'
                  : 'Share feedback or feature requests to help improve Axoz.'}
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
                  ? 'يمكنك تثبيت Axoz كتطبيق سريع من قائمة المتصفح (Add to Dock / Install app) للوصول المباشر من سطح المكتب أو الجوال.'
                  : 'You can install Axoz directly from your browser menu (Install app / Add to Dock) for instant desktop or mobile access.'}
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
                  ? 'انضم إلى مجتمع مطوري ومستخدمي Axoz لمشاركة القوالب والمهارات وطرح الأسئلة.'
                  : 'Connect with the Axoz community to share templates, skills, and workflows.'}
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
