import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Search,
  MessageSquare,
  ListChecks,
  Library,
  Sun,
  Moon,
  RotateCcw,
} from 'lucide-react';
import { AGENT_COLORS, DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { searchWorkspace } from '../utils/workspaceLogic';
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
    isSearchOpen,
    isSettingsOpen,
    isHelpOpen,
    setModal,
    createAgent,
    agents,
    conversations,
    tasks,
    library,
    settings,
    selectAgent,
    openConversation,
    setActiveView,
    useLibraryPrompt,
    updateSettings,
    resetAllData,
  } = useWorkspaceStore();

  // Add Agent form state
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [greetingHint, setGreetingHint] = useState('كيف أساعدك اليوم؟');
  const [instructions, setInstructions] = useState('');
  const [color, setColor] = useState(AGENT_COLORS[2].value);
  const [defaultModelId, setDefaultModelId] = useState(DEFAULT_MODELS[0].id);
  const [agentError, setAgentError] = useState('');

  // Search modal state
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      setSearchQuery('');
    }
  }, [isSearchOpen]);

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

  const results = searchWorkspace(searchQuery, {
    conversations,
    tasks,
    library,
    agents,
  });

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

      {/* 2. Search / Command Palette Modal */}
      <ModalShell
        open={isSearchOpen}
        onClose={() => setModal('search', false)}
        title="البحث السريع"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن محادثة، وكيل، مهمة، أو قالب..."
              className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] pr-10 pl-4 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
            />
          </div>

          <div className="space-y-4">
            {results.agents.length > 0 && (
              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
                  الوكلاء
                </div>
                <div className="space-y-0.5">
                  {results.agents.map((agent) => (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => {
                        selectAgent(agent.id);
                        setModal('search', false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-[13.5px] hover:bg-[var(--surface-hover)]"
                    >
                      <AxozLogo color={agent.color} size="xs" />
                      <span className="font-medium text-[var(--ink-primary)]">{agent.name}</span>
                      <span className="text-[12px] text-[var(--ink-muted)]">{agent.role}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.conversations.length > 0 && (
              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
                  المحادثات
                </div>
                <div className="space-y-0.5">
                  {results.conversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => openConversation(conv.id)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-[13.5px] hover:bg-[var(--surface-hover)]"
                    >
                      <MessageSquare className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span className="truncate text-[var(--ink-primary)]">{conv.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.tasks.length > 0 && (
              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
                  المهام والأهداف
                </div>
                <div className="space-y-0.5">
                  {results.tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        setActiveView('tasks');
                        setModal('search', false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-[13.5px] hover:bg-[var(--surface-hover)]"
                    >
                      <ListChecks className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span className="truncate text-[var(--ink-primary)]">{task.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.library.length > 0 && (
              <div>
                <div className="mb-1.5 text-[11.5px] font-medium text-[var(--ink-muted)]">
                  المكتبة
                </div>
                <div className="space-y-0.5">
                  {results.library.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        useLibraryPrompt(item.content);
                        setModal('search', false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-[13.5px] hover:bg-[var(--surface-hover)]"
                    >
                      <Library className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span className="truncate text-[var(--ink-primary)]">{item.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.agents.length === 0 &&
              results.conversations.length === 0 &&
              results.tasks.length === 0 &&
              results.library.length === 0 && (
                <p className="py-6 text-center text-[13px] text-[var(--ink-muted)]">
                  لا توجد نتائج مطابقة لعبارة «{searchQuery}»
                </p>
              )}
          </div>
        </div>
      </ModalShell>

      {/* 3. Settings Modal */}
      <ModalShell
        open={isSettingsOpen}
        onClose={() => setModal('settings', false)}
        title="إعدادات مساحة العمل"
      >
        <div className="space-y-5">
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

          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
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

      {/* 4. Help & Shortcuts Modal */}
      <ModalShell
        open={isHelpOpen}
        onClose={() => setModal('help', false)}
        title="المساعدة واختصارات لوحة المفاتيح"
      >
        <div className="space-y-3 text-[13.5px]">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <span className="text-[var(--ink-secondary)]">البحث السريع في المساحة</span>
            <kbd
              dir="ltr"
              className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
            >
              ⌘ / Ctrl + K
            </kbd>
          </div>
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <span className="text-[var(--ink-secondary)]">إرسال الرسالة</span>
            <kbd
              dir="ltr"
              className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
            >
              Enter
            </kbd>
          </div>
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
            <span className="text-[var(--ink-secondary)]">سطر جديد داخل المحادثة</span>
            <kbd
              dir="ltr"
              className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
            >
              Shift + Enter
            </kbd>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">إغلاق النوافذ المنبثقة</span>
            <kbd
              dir="ltr"
              className="rounded-md bg-[var(--surface-active)] px-2 py-0.5 font-mono text-[12px] text-[var(--ink-primary)]"
            >
              Esc
            </kbd>
          </div>
          <p className="pt-3 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
            تُحفظ جميع المحادثات والوكلاء والمهام والقوالب تلقائياً على جهازك داخل المتصفح لتتمكن من المتابعة في أي وقت.
          </p>
        </div>
      </ModalShell>
    </>
  );
}
