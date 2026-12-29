import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Contact,
  Cpu,
  HelpCircle,
  ImagePlus,
  KeyRound,
  Library,
  Menu,
  MonitorSmartphone,
  MoreHorizontal,
  Pencil,
  Radio,
  ScrollText,
  Search,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type { Agent, Conversation, TaskItem } from '../../../types/workspace';
import type { WorkTaskItem } from '../../tasks/types';
import type { KnowledgeBaseItem, LibraryDoc } from '../../library/types';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  buildTokenActivityGrid,
  computeAgentProfileMetrics,
  deriveAgentHandle,
  filterAgentsForSwitcher,
} from '../agentsLogic';
import type { AgentSettingsTab } from '../types';
import { AgentCharacterCardTab } from './AgentCharacterCardTab';
import { AgentInstructionTab } from './AgentInstructionTab';
import { AgentKnowledgeBaseTab } from './AgentKnowledgeBaseTab';
import { AgentEngineTab } from './AgentEngineTab';
import { AgentToolsTab } from './AgentToolsTab';
import { AgentCredentialsTab } from './AgentCredentialsTab';
import { AgentImBotsTab } from './AgentImBotsTab';
import { AgentStatisticsTab } from './AgentStatisticsTab';

interface AgentSettingsViewProps {
  agent: Agent;
  agents: Agent[];
  conversations: Conversation[];
  tasks: TaskItem[];
  workTasks: WorkTaskItem[];
  knowledgeBases: KnowledgeBaseItem[];
  libraryDocs: LibraryDoc[];
  isAr: boolean;
  onBackToChat: () => void;
  onSwitchAgent: (agentId: string) => void;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onOpenLibrary: () => void;
  onOpenHelp: () => void;
  onOpenWorkspaceSettings: () => void;
  onNotify: (message: string) => void;
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const HEATMAP_COLORS = [
  'bg-[#f1f0ec] dark:bg-[#2a2925]',
  'bg-[#d8f3dc] dark:bg-[#1e3d28]',
  'bg-[#95d5b2] dark:bg-[#2d6a4f]',
  'bg-[#52b788] dark:bg-[#40916c]',
  'bg-[#2d6a4f] dark:bg-[#74c69d]',
];

interface NavGroup {
  labelAr: string;
  labelEn: string;
  items: Array<{
    id: AgentSettingsTab;
    ar: string;
    en: string;
    icon: typeof User;
  }>;
}

const SETTINGS_GROUPS: NavGroup[] = [
  {
    labelAr: 'الشكل',
    labelEn: 'Shape',
    items: [
      { id: 'character-card', ar: 'بطاقة الشخصية', en: 'Character card', icon: Contact },
      { id: 'instruction', ar: 'التعليمات', en: 'Instruction', icon: ScrollText },
      { id: 'knowledge-base', ar: 'قاعدة المعرفة', en: 'Knowledge base', icon: Library },
    ],
  },
  {
    labelAr: 'القدرات',
    labelEn: 'Capabilities',
    items: [
      { id: 'engine', ar: 'المحرك والنموذج', en: 'Engine', icon: Cpu },
      { id: 'environment', ar: 'بيئة التشغيل', en: 'Environment', icon: MonitorSmartphone },
      { id: 'tools', ar: 'الأدوات والموصّلات', en: 'Tools & connectors', icon: Wrench },
      { id: 'skills', ar: 'المهارات', en: 'Skills', icon: Boxes },
      { id: 'credentials', ar: 'بيانات الاعتماد', en: 'Credentials', icon: KeyRound },
    ],
  },
  {
    labelAr: 'الاتصالات الخارجية',
    labelEn: 'External connections',
    items: [{ id: 'im-bots', ar: 'روبوتات المحادثة', en: 'IM bots', icon: Radio }],
  },
  {
    labelAr: 'النمو',
    labelEn: 'Growth',
    items: [{ id: 'statistics', ar: 'الإحصاءات', en: 'Statistics', icon: BarChart3 }],
  },
];

/**
 * Full-screen Agent Settings workspace matching 04-agents/02-agent-settings:
 * dedicated grouped navigation sidebar on the start side and Profile tab with
 * cover image, avatar, handle, inline editor, metric counters, and yearly token heatmap.
 */
export function AgentSettingsView({
  agent,
  agents,
  conversations,
  tasks,
  workTasks,
  knowledgeBases,
  libraryDocs,
  isAr,
  onBackToChat,
  onSwitchAgent,
  onUpdateAgent,
  onOpenLibrary,
  onOpenHelp,
  onOpenWorkspaceSettings,
  onNotify,
}: AgentSettingsViewProps) {
  const [activeTab, setActiveTab] = useState<AgentSettingsTab>('profile');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(agent.name);
  const [draftHandle, setDraftHandle] = useState(deriveAgentHandle(agent));
  const [draftDescription, setDraftDescription] = useState(agent.description ?? '');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);

  const switcherRef = useRef<HTMLDivElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(agent.name);
    setDraftHandle(deriveAgentHandle(agent));
    setDraftDescription(agent.description ?? '');
    setIsEditing(false);
  }, [agent.id, agent.name, agent.handle, agent.description]);

  useEffect(() => {
    if (!switcherOpen && !moreMenuOpen) return;
    function onOutside(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [switcherOpen, moreMenuOpen]);

  const metrics = useMemo(
    () =>
      computeAgentProfileMetrics({
        agentId: agent.id,
        conversations,
        tasks,
        workTasks,
      }),
    [agent.id, conversations, tasks, workTasks]
  );

  const activityGrid = useMemo(
    () => buildTokenActivityGrid({ agentId: agent.id, conversations }),
    [agent.id, conversations]
  );

  const handleSlug = deriveAgentHandle(agent);
  const filteredAgents = filterAgentsForSwitcher(agents, switcherQuery);
  const BackIcon = isAr ? ChevronRight : ChevronLeft;
  const months = isAr ? MONTHS_AR : MONTHS_EN;

  const handleCoverPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateAgent(agent.id, { coverImage: reader.result });
        onNotify(isAr ? 'تم تحديث صورة الغلاف' : 'Cover image updated');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim();
    if (!cleanName) return;
    onUpdateAgent(agent.id, {
      name: cleanName,
      handle: draftHandle.trim().replace(/^@+/, '') || undefined,
      description: draftDescription.trim() || undefined,
    });
    setIsEditing(false);
    onNotify(isAr ? 'تم حفظ الملف التعريفي' : 'Profile saved');
  };

  const tabItemClass = (isActive: boolean) =>
    cn(
      'flex h-[34px] w-full items-center gap-2.5 rounded-[9px] px-2.5 text-start text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
      isActive
        ? 'bg-[var(--surface-active)] font-medium text-[var(--ink-primary)]'
        : 'font-normal text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
    );

  const activeTabMeta = SETTINGS_GROUPS.flatMap((g) => g.items).find(
    (item) => item.id === activeTab
  );

  const sidebarContent = (
    <aside
      dir={isAr ? 'rtl' : 'ltr'}
      aria-label={isAr ? 'قائمة إعدادات الوكيل' : 'Agent settings navigation'}
      className="flex h-full w-[252px] shrink-0 flex-col border-e border-[var(--border-hairline)] bg-[var(--surface-sidebar)] select-none"
    >
      {/* Back to chat + Agent Switcher */}
      <div className="px-2.5 pt-2.5 pb-1">
        <button
          type="button"
          onClick={onBackToChat}
          className="flex h-8 w-full items-center gap-1.5 rounded-[9px] px-2 text-start text-[12.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <BackIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
          <span>{isAr ? 'العودة للمحادثة' : 'Back to chat'}</span>
        </button>

        <div className="relative mt-1" ref={switcherRef}>
          <button
            type="button"
            onClick={() => setSwitcherOpen((open) => !open)}
            aria-expanded={switcherOpen}
            className="flex h-9 w-full items-center gap-2 rounded-[9px] px-2 text-start transition-colors hover:bg-[var(--surface-hover)]"
          >
            <AxozLogo color={agent.color} size="xs" />
            <span className="truncate font-display text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {agent.name}
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
          </button>

          <AnimatePresence>
            {switcherOpen && (
              <motion.div
                role="dialog"
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.12 }}
                className="popover-surface absolute top-10 start-0 z-50 w-[232px] overflow-hidden rounded-[14px]"
              >
                <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-2.5 py-2">
                  <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={switcherQuery}
                    onChange={(e) => setSwitcherQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث عن وكيل...' : 'Search agent...'}
                    className="w-full bg-transparent text-[12.5px] focus:outline-none"
                  />
                </div>
                <div className="max-h-[200px] overflow-y-auto p-1.5 space-y-0.5">
                  {filteredAgents.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSwitchAgent(item.id);
                        setSwitcherOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-start text-[12.5px]',
                        item.id === agent.id
                          ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <AxozLogo color={item.color} size="xs" />
                      <span className="truncate">{item.name}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Grouped Settings Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-1.5 space-y-4">
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              setMobileMenuOpen(false);
            }}
            className={tabItemClass(activeTab === 'profile')}
          >
            <User className="h-[15px] w-[15px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
            <span className="truncate">{isAr ? 'الملف التعريفي' : 'Profile'}</span>
          </button>
        </div>

        {SETTINGS_GROUPS.map((group) => (
          <div key={group.labelEn} className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
              {isAr ? group.labelAr : group.labelEn}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={tabItemClass(activeTab === item.id)}
                >
                  <Icon className="h-[15px] w-[15px] shrink-0 text-[var(--ink-muted)]" strokeWidth={1.75} />
                  <span className="truncate">{isAr ? item.ar : item.en}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Footer Icons */}
      <div className="flex items-center gap-1 border-t border-[var(--border-hairline)]/60 px-2.5 py-2">
        <button
          type="button"
          onClick={onOpenHelp}
          aria-label={isAr ? 'مركز المساعدة' : 'Help center'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <HelpCircle className="h-[15px] w-[15px]" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onOpenWorkspaceSettings}
          aria-label={isAr ? 'إعدادات مساحة العمل' : 'Workspace settings'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Settings className="h-[15px] w-[15px]" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="flex h-full w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
    >
      {/* Desktop Settings Sidebar */}
      <div className="hidden h-full lg:block">{sidebarContent}</div>

      {/* Mobile Settings Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: isAr ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isAr ? '100%' : '-100%' }}
              transition={{ duration: 0.18 }}
              className="relative z-10 h-full shadow-xl"
            >
              {sidebarContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-canvas)]">
        {/* Top Utility Toolbar */}
        <header
          className={cn(
            'flex shrink-0 items-center justify-between px-4 sm:px-6',
            activeTab === 'profile' ||
              activeTab === 'instruction' ||
              activeTab === 'knowledge-base' ||
              activeTab === 'engine' ||
              activeTab === 'credentials' ||
              activeTab === 'im-bots'
              ? 'h-[50px]'
              : 'h-[28px] lg:h-[18px]'
          )}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={isAr ? 'فتح قائمة الإعدادات' : 'Open settings menu'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>

          {activeTab === 'profile' ||
          activeTab === 'instruction' ||
          activeTab === 'knowledge-base' ||
          activeTab === 'engine' ||
          activeTab === 'credentials' ||
          activeTab === 'im-bots' ? (
          <div className="flex items-center gap-1">
            {activeTab !== 'im-bots' && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(handleSlug).catch(() => {});
                  onNotify(isAr ? 'تم نسخ معرّف الوكيل' : 'Agent handle copied');
                }}
                aria-label={isAr ? 'مشاركة الملف التعريفي' : 'Share profile'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Share2 className="h-[15px] w-[15px]" strokeWidth={1.75} />
              </button>
            )}

            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreMenuOpen((open) => !open)}
                aria-label={isAr ? 'المزيد من الخيارات' : 'More options'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <MoreHorizontal className="h-[16px] w-[16px]" strokeWidth={1.75} />
              </button>

              <AnimatePresence>
                {moreMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.12 }}
                    className="popover-surface absolute top-9 end-0 z-40 w-[190px] rounded-[12px] p-1"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('profile');
                        setIsEditing(true);
                        setMoreMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      <span>{isAr ? 'تعديل الملف' : 'Edit profile'}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        coverInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                      <span>{isAr ? 'رفع صورة غلاف' : 'Upload background'}</span>
                    </button>
                    {agent.coverImage && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onUpdateAgent(agent.id, { coverImage: undefined });
                          setMoreMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-start text-[12.5px] text-red-600 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إزالة الغلاف' : 'Remove cover'}</span>
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {activeTab !== 'im-bots' && (
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'instruction') {
                    setBuilderOpen(true);
                  } else {
                    setActiveTab('instruction');
                    setBuilderOpen(true);
                  }
                }}
                aria-label={isAr ? 'مساعد بناء الوكيل' : 'Agent builder'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <Sparkles className="h-[15px] w-[15px]" strokeWidth={1.75} />
              </button>
            )}
          </div>
          ) : null}
        </header>

        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleCoverPicked}
          aria-hidden="true"
        />

        {/* Scrollable Tab Viewport */}
        <div className="flex-1 overflow-y-auto px-5 pb-12 sm:px-10">
          {activeTab === 'profile' ? (
            <div className="mx-auto max-w-[780px] space-y-6">
              {/* Cover Image Zone (subtle & clean, reveals upload on hover) */}
              <div
                className={cn(
                  'group relative overflow-hidden rounded-[16px] transition-colors',
                  agent.coverImage ? 'h-36 border border-[var(--border-hairline)]' : 'h-8 hover:bg-[var(--surface-subtle)]'
                )}
              >
                {agent.coverImage && (
                  <img
                    src={agent.coverImage}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className={cn(
                    'absolute end-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/90 px-2.5 py-1 text-[11.5px] font-medium text-[var(--ink-secondary)] opacity-0 backdrop-blur-sm transition-opacity hover:text-[var(--ink-primary)] group-hover:opacity-100 focus:opacity-100'
                  )}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إضافة صورة غلاف' : 'Add a cover image'}</span>
                </button>
              </div>

              {/* Avatar + Name + Edit Profile */}
              <div className="space-y-4">
                <AxozLogo color={agent.color} size="md" className="h-[68px] w-[68px]" />

                {isEditing ? (
                  <form
                    onSubmit={handleSaveProfile}
                    className="space-y-3 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 p-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="profile-edit-name"
                          className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
                        >
                          {isAr ? 'الاسم' : 'Name'}
                        </label>
                        <input
                          id="profile-edit-name"
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          className="h-9 w-full rounded-[9px] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-[13.5px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="profile-edit-handle"
                          className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
                        >
                          {isAr ? 'المعرّف' : 'Handle'}
                        </label>
                        <input
                          id="profile-edit-handle"
                          dir="ltr"
                          type="text"
                          value={draftHandle}
                          onChange={(e) => setDraftHandle(e.target.value)}
                          className="h-9 w-full rounded-[9px] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 font-mono text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="profile-edit-desc"
                        className="mb-1 block text-[12px] font-medium text-[var(--ink-secondary)]"
                      >
                        {isAr ? 'الوصف' : 'Description'}
                      </label>
                      <textarea
                        id="profile-edit-desc"
                        value={draftDescription}
                        onChange={(e) => setDraftDescription(e.target.value)}
                        rows={2}
                        placeholder={isAr ? 'أضف وصفاً موجزاً لهذا الوكيل...' : 'Add a short description...'}
                        className="w-full rounded-[9px] border border-[var(--border-strong)] bg-[var(--surface-card)] p-2.5 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{isAr ? 'حفظ' : 'Save'}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h1 className="font-display text-[26px] font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                        {agent.name}
                      </h1>

                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[var(--surface-hover)]"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.75} />
                        <span>{isAr ? 'تعديل الملف' : 'Edit profile'}</span>
                      </button>
                    </div>

                    <p dir="ltr" className="mt-1 font-mono text-[13px] text-[var(--ink-muted)] text-start">
                      {handleSlug}
                    </p>

                    <p className="mt-3 text-[13.5px] text-[var(--ink-muted)]">
                      {agent.description?.trim()
                        ? agent.description
                        : isAr
                          ? 'لا يوجد وصف بعد'
                          : 'No description yet'}
                    </p>
                  </div>
                )}
              </div>

              {/* Metrics Summary Card */}
              <div className="grid grid-cols-2 overflow-hidden rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] sm:grid-cols-4">
                {[
                  {
                    value: metrics.totalTokens.toLocaleString(),
                    label: isAr ? 'إجمالي التوكنات' : 'Total tokens',
                  },
                  {
                    value: metrics.tasksDelivered.toLocaleString(),
                    label: isAr ? 'المهام المنجزة' : 'Tasks delivered',
                  },
                  {
                    value: metrics.medianTaskTime,
                    label: isAr ? 'متوسط زمن المهمة' : 'Median task time',
                  },
                  {
                    value: metrics.avgTokensPerTask,
                    label: isAr ? 'متوسط التوكنات/مهمة' : 'Avg. tokens per task',
                  },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    className={cn(
                      'px-4 py-5 text-center',
                      idx % 2 === 1 && 'border-s border-[var(--border-hairline)]',
                      idx >= 2 && 'border-t border-[var(--border-hairline)] sm:border-t-0',
                      idx > 0 && 'sm:border-s sm:border-[var(--border-hairline)]'
                    )}
                  >
                    <div className="font-display text-[20px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--ink-muted)]">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Token Activity Yearly Heatmap */}
              <section
                aria-label={isAr ? 'نشاط التوكنات' : 'Token activity'}
                className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
                    {isAr ? 'نشاط التوكنات' : 'Token activity'}
                  </h2>
                  <span className="text-[12.5px] text-[var(--ink-muted)] tabular-nums">
                    {isAr
                      ? `${metrics.totalTokens.toLocaleString()} توكن خلال العام الماضي`
                      : `${metrics.totalTokens.toLocaleString()} tokens in the past year`}
                  </span>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="min-w-[660px]">
                    <div className="mb-2 grid grid-cols-12 px-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                      {months.map((m) => (
                        <span key={m}>{m}</span>
                      ))}
                    </div>

                    <div
                      dir="ltr"
                      className="grid gap-[3px]"
                      style={{ gridTemplateColumns: 'repeat(52, minmax(0, 1fr))' }}
                    >
                      {activityGrid.map((col, wIdx) => (
                        <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                          {col.map((level, dIdx) => (
                            <span
                              key={`${wIdx}-${dIdx}`}
                              className={cn('aspect-square w-full rounded-[2px]', HEATMAP_COLORS[level])}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <span>{isAr ? 'غير نشط' : 'Inactive'}</span>
                  {HEATMAP_COLORS.map((cls, idx) => (
                    <span
                      key={idx}
                      className={cn('h-[10px] w-[10px] rounded-[2px]', cls)}
                      aria-hidden="true"
                    />
                  ))}
                  <span>{isAr ? 'نشط' : 'Active'}</span>
                </div>
              </section>
            </div>
          ) : activeTab === 'character-card' ? (
            <AgentCharacterCardTab
              agent={agent}
              isAr={isAr}
              onUpdateAgent={onUpdateAgent}
              onNotify={onNotify}
            />
          ) : activeTab === 'instruction' ? (
            <AgentInstructionTab
              agent={agent}
              isAr={isAr}
              builderOpen={builderOpen}
              onCloseBuilder={() => setBuilderOpen(false)}
              onUpdateAgent={onUpdateAgent}
              onNotify={onNotify}
            />
          ) : activeTab === 'knowledge-base' ? (
            <AgentKnowledgeBaseTab
              agent={agent}
              knowledgeBases={knowledgeBases}
              libraryDocs={libraryDocs}
              isAr={isAr}
              onUpdateAgent={onUpdateAgent}
              onOpenLibrary={onOpenLibrary}
              onNotify={onNotify}
            />
          ) : activeTab === 'engine' ? (
            <AgentEngineTab
              agent={agent}
              isAr={isAr}
              onUpdateAgent={onUpdateAgent}
              onNotify={onNotify}
            />
          ) : activeTab === 'tools' ? (
            <AgentToolsTab
              agent={agent}
              isAr={isAr}
              onUpdateAgent={onUpdateAgent}
              onNotify={onNotify}
            />
          ) : activeTab === 'credentials' ? (
            <AgentCredentialsTab
              agent={agent}
              isAr={isAr}
              onUpdateAgent={onUpdateAgent}
              onNotify={onNotify}
            />
          ) : activeTab === 'im-bots' ? (
            <AgentImBotsTab
              agent={agent}
              isAr={isAr}
              onUpdateAgent={onUpdateAgent}
              onNotify={onNotify}
            />
          ) : activeTab === 'statistics' ? (
            <AgentStatisticsTab
              agent={agent}
              conversations={conversations}
              isAr={isAr}
            />
          ) : (
            <div className="mx-auto max-w-[760px] pt-6">
              <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-8 text-center">
                {activeTabMeta && (
                  <activeTabMeta.icon
                    className="mx-auto mb-3 h-7 w-7 text-[var(--ink-muted)]"
                    strokeWidth={1.5}
                  />
                )}
                <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                  {activeTabMeta ? (isAr ? activeTabMeta.ar : activeTabMeta.en) : ''}
                </h2>
                <p className="mt-1.5 text-[13px] text-[var(--ink-muted)]">
                  {isAr
                    ? `إعدادات هذا القسم الخاصة بالوكيل ${agent.name} جاهزة للإضافة.`
                    : `${activeTabMeta?.en ?? 'Section'} settings for ${agent.name} are ready to be configured.`}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="mt-4 inline-flex h-8 items-center rounded-lg bg-[var(--surface-active)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {isAr ? 'العودة للملف التعريفي' : 'Back to Profile'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
