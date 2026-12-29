import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  Brain,
  Calculator,
  CalendarClock,
  Clapperboard,
  FileText,
  FolderClosed,
  Globe,
  Inbox,
  KeyRound,
  LayoutGrid,
  Palette,
  Search,
  SlidersHorizontal,
  Store,
  Terminal,
  Webhook,
  X,
} from 'lucide-react';
import type { Agent } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  BUILTIN_AGENT_TOOLS,
  countEnabledAgentTools,
  isAgentToolEnabled,
  normalizeToolsConfig,
  setAllAgentToolsEnabled,
  toggleAgentTool,
  type AgentToolCatalogItem,
} from '../agentsLogic';

interface AgentToolsTabProps {
  agent: Agent;
  isAr: boolean;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onNotify: (message: string) => void;
}

const TOOL_ICONS: Record<AgentToolCatalogItem['iconKey'], typeof Brain> = {
  brain: Brain,
  globe: Globe,
  store: Store,
  folder: FolderClosed,
  key: KeyRound,
  works: FolderClosed,
  palette: Palette,
  video: Clapperboard,
  bot: Bot,
  cards: LayoutGrid,
  calc: Calculator,
  terminal: Terminal,
  calendar: CalendarClock,
  doc: FileText,
  inbox: Inbox,
  webhook: Webhook,
};

function ToolToggleSwitch({
  checked,
  label,
  isAr,
  onToggle,
}: {
  checked: boolean;
  label: string;
  isAr: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn(
        'relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-[2.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
        checked
          ? 'bg-[#18181B] dark:bg-zinc-100'
          : 'bg-[#d4d2cb] dark:bg-[#3f3e3a]'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'h-[17px] w-[17px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-transform dark:bg-[#18181B]',
          !checked && 'dark:bg-zinc-200',
          checked
            ? isAr
              ? '-translate-x-[16px]'
              : 'translate-x-[16px]'
            : 'translate-x-0'
        )}
      />
    </button>
  );
}

/**
 * Agent Settings — Tools & connectors tab matching 04-agents/08-tools-tab:
 * flat hairline-divided list of 16 built-in tools with tinted icon badges,
 * live enabled counter, Memory settings modal, and Manage library dialog.
 */
export function AgentToolsTab({
  agent,
  isAr,
  onUpdateAgent,
  onNotify,
}: AgentToolsTabProps) {
  const [manageOpen, setManageOpen] = useState(false);
  const [manageQuery, setManageQuery] = useState('');
  const [manageFilter, setManageFilter] = useState<'all' | 'on' | 'off'>('all');
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);

  const toolsConfig = useMemo(
    () => normalizeToolsConfig(agent.toolsConfig),
    [agent.toolsConfig]
  );
  const [draftMaxItems, setDraftMaxItems] = useState(toolsConfig.memoryConfig.maxItems);
  const [draftAutoSave, setDraftAutoSave] = useState(toolsConfig.memoryConfig.autoSave);

  const enabledCount = countEnabledAgentTools(toolsConfig);
  const totalCount = BUILTIN_AGENT_TOOLS.length;

  const filteredTools = useMemo(() => {
    const q = manageQuery.trim().toLowerCase();
    return BUILTIN_AGENT_TOOLS.filter((tool) => {
      const enabled = isAgentToolEnabled(toolsConfig, tool.id);
      if (manageFilter === 'on' && !enabled) return false;
      if (manageFilter === 'off' && enabled) return false;
      if (!q) return true;
      return (
        tool.nameEn.toLowerCase().includes(q) ||
        tool.nameAr.includes(q) ||
        tool.descEn.toLowerCase().includes(q) ||
        tool.descAr.includes(q)
      );
    });
  }, [manageFilter, manageQuery, toolsConfig]);

  const handleToggleTool = (tool: AgentToolCatalogItem) => {
    const nextConfig = toggleAgentTool(toolsConfig, tool.id);
    const nowEnabled = isAgentToolEnabled(nextConfig, tool.id);
    onUpdateAgent(agent.id, { toolsConfig: nextConfig });
    const label = isAr ? tool.nameAr : tool.nameEn;
    onNotify(
      isAr
        ? `${nowEnabled ? 'تم تفعيل' : 'تم إيقاف'} ${label}`
        : `${label} ${nowEnabled ? 'turned on' : 'turned off'}`
    );
  };

  const handleBulkSet = (enabled: boolean) => {
    const nextConfig = setAllAgentToolsEnabled(toolsConfig, enabled);
    onUpdateAgent(agent.id, { toolsConfig: nextConfig });
    onNotify(
      isAr
        ? enabled
          ? `تم تفعيل جميع الأدوات (${totalCount})`
          : 'تم إيقاف جميع الأدوات'
        : enabled
          ? `Turned on all ${totalCount} tools`
          : 'Turned off all tools'
    );
  };

  const openMemoryModal = () => {
    setDraftMaxItems(toolsConfig.memoryConfig.maxItems);
    setDraftAutoSave(toolsConfig.memoryConfig.autoSave);
    setMemoryModalOpen(true);
  };

  const saveMemoryConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const clamped = Math.max(5, Math.min(100, Math.round(draftMaxItems)));
    onUpdateAgent(agent.id, {
      toolsConfig: {
        ...toolsConfig,
        memoryConfig: { maxItems: clamped, autoSave: draftAutoSave },
      },
    });
    setMemoryModalOpen(false);
    onNotify(isAr ? 'تم حفظ إعدادات الذاكرة' : 'Memory settings saved');
  };

  return (
    <div className="mx-auto max-w-[820px] pb-10">
      {/* Page Title */}
      <div className="mb-7">
        <h1 className="font-display text-[25px] font-bold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[27px]">
          {isAr ? 'الأدوات والموصّلات' : 'Tools and connectors'}
        </h1>
        <p className="mt-1.5 text-[13.5px] text-[var(--ink-muted)]">
          {isAr
            ? 'اربط ما يمكن للوكيل التفاعل معه: البحث، قراءة الملفات، واستدعاء خدماتك.'
            : 'Connect what it can act on: look things up, read files, call your services.'}
        </p>
      </div>

      {/* Sub-header row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            {isAr ? 'أدوات هذا الوكيل' : "This agent's tools"}
          </h2>
          <span className="text-[12.5px] text-[var(--ink-muted)] tabular-nums">
            {isAr
              ? `${enabledCount} من ${totalCount} مفعّلة`
              : `${enabledCount} of ${totalCount} turned on`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setManageQuery('');
            setManageFilter('all');
            setManageOpen(true);
          }}
          className="text-[12.5px] font-semibold text-[var(--ink-primary)] transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40 rounded-md px-1 py-0.5"
        >
          {isAr ? 'إدارة المكتبة' : 'Manage library'}
        </button>
      </div>

      {/* Flat hairline-divided tool list */}
      <ul
        className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]"
        aria-label={isAr ? 'أدوات هذا الوكيل' : "This agent's tools"}
      >
        {BUILTIN_AGENT_TOOLS.map((tool) => {
          const Icon = TOOL_ICONS[tool.iconKey];
          const enabled = isAgentToolEnabled(toolsConfig, tool.id);
          const name = isAr ? tool.nameAr : tool.nameEn;
          const description = isAr ? tool.descAr : tool.descEn;
          const countLabel = isAr ? `${tool.toolCount} أداة` : `${tool.toolCount} tools`;

          return (
            <li
              key={tool.id}
              className="flex items-center gap-3.5 py-3.5 transition-colors"
            >
              <span
                className={cn(
                  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]',
                  tool.tintBg,
                  tool.tintColor,
                  !enabled && 'opacity-60'
                )}
                aria-hidden="true"
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </span>

              <div className={cn('min-w-0 flex-1', !enabled && 'opacity-70')}>
                <div className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {name}
                </div>
                <p className="mt-0.5 truncate text-[12.5px] text-[var(--ink-muted)]">
                  {description}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
                <span className="hidden text-[12px] text-[var(--ink-muted)] tabular-nums sm:inline">
                  {countLabel}
                </span>

                <span className="hidden rounded-[6px] bg-[var(--surface-active)]/80 px-2 py-0.5 text-[11.5px] font-medium text-[var(--ink-secondary)] md:inline-block">
                  {isAr ? 'أداة مدمجة' : 'Built-in tool'}
                </span>

                {tool.configurable && (
                  <button
                    type="button"
                    onClick={openMemoryModal}
                    aria-label={isAr ? `إعدادات ${name}` : `Configure ${name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
                  >
                    <SlidersHorizontal className="h-[15px] w-[15px]" strokeWidth={1.75} />
                  </button>
                )}

                <ToolToggleSwitch
                  checked={enabled}
                  label={
                    isAr
                      ? `${enabled ? 'إيقاف' : 'تفعيل'} ${name}`
                      : `${enabled ? 'Turn off' : 'Turn on'} ${name}`
                  }
                  isAr={isAr}
                  onToggle={() => handleToggleTool(tool)}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Manage Library Modal */}
      <AnimatePresence>
        {manageOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
            onClick={() => setManageOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={isAr ? 'إدارة مكتبة الأدوات' : 'Manage tool library'}
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[0_24px_60px_rgba(0,0,0,0.18)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
                <div>
                  <h3 className="font-display text-[16px] font-semibold text-[var(--ink-primary)]">
                    {isAr ? 'إدارة مكتبة الأدوات' : 'Manage tool library'}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
                    {isAr
                      ? `${enabledCount} من ${totalCount} أداة مفعّلة لهذا الوكيل`
                      : `${enabledCount} of ${totalCount} tools turned on for ${agent.name}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 border-b border-[var(--border-hairline)] px-5 py-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    value={manageQuery}
                    onChange={(e) => setManageQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث في الأدوات...' : 'Search tools...'}
                    className="h-9 w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-[9px] bg-[var(--surface-subtle)] p-0.5 text-[12px]">
                    {(
                      [
                        { id: 'all', ar: 'الكل', en: 'All' },
                        { id: 'on', ar: 'المفعّلة', en: 'Turned on' },
                        { id: 'off', ar: 'الموقوفة', en: 'Turned off' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setManageFilter(tab.id)}
                        className={cn(
                          'rounded-[7px] px-2.5 py-1 font-medium transition-colors',
                          manageFilter === tab.id
                            ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        {isAr ? tab.ar : tab.en}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-[12px] font-medium">
                    <button
                      type="button"
                      onClick={() => handleBulkSet(true)}
                      className="rounded-md px-2 py-1 text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      {isAr ? 'تفعيل الكل' : 'Turn all on'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkSet(false)}
                      className="rounded-md px-2 py-1 text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      {isAr ? 'إيقاف الكل' : 'Turn all off'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-2">
                {filteredTools.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-[var(--ink-muted)]">
                    {isAr ? 'لا توجد أدوات مطابقة.' : 'No matching tools found.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {filteredTools.map((tool) => {
                      const Icon = TOOL_ICONS[tool.iconKey];
                      const enabled = isAgentToolEnabled(toolsConfig, tool.id);
                      const name = isAr ? tool.nameAr : tool.nameEn;
                      return (
                        <li key={tool.id} className="flex items-center gap-3 py-2.5">
                          <span
                            className={cn(
                              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px]',
                              tool.tintBg,
                              tool.tintColor
                            )}
                            aria-hidden="true"
                          >
                            <Icon className="h-4 w-4" strokeWidth={1.85} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                              {name}
                            </div>
                            <div className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                              {isAr ? `${tool.toolCount} أداة` : `${tool.toolCount} tools`}
                            </div>
                          </div>
                          <ToolToggleSwitch
                            checked={enabled}
                            label={
                              isAr
                                ? `${enabled ? 'إيقاف' : 'تفعيل'} ${name} في المكتبة`
                                : `${enabled ? 'Turn off' : 'Turn on'} ${name} in library`
                            }
                            isAr={isAr}
                            onToggle={() => handleToggleTool(tool)}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="flex justify-end border-t border-[var(--border-hairline)] px-5 py-3">
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-4 text-[12.5px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
                >
                  {isAr ? 'تم' : 'Done'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Memory Configuration Modal */}
      <AnimatePresence>
        {memoryModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
            onClick={() => setMemoryModalOpen(false)}
          >
            <motion.form
              role="dialog"
              aria-modal="true"
              aria-label={isAr ? 'إعدادات أداة الذاكرة' : 'Memory tool settings'}
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveMemoryConfig}
              className="w-full max-w-md rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.18)]"
            >
              <div className="flex items-center justify-between pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-pink-50 text-pink-500 dark:bg-pink-950/40 dark:text-pink-400">
                    <Brain className="h-4 w-4" strokeWidth={1.85} />
                  </span>
                  <h3 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
                    {isAr ? 'إعدادات الذاكرة' : 'Memory settings'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMemoryModalOpen(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[13px]">
                    <label
                      htmlFor="agent-memory-max-items"
                      className="font-medium text-[var(--ink-primary)]"
                    >
                      {isAr ? 'الحد الأقصى لعناصر الذاكرة المستدعاة' : 'Max recalled memory items'}
                    </label>
                    <span className="font-mono text-[12px] text-[var(--ink-muted)] tabular-nums">
                      {draftMaxItems}
                    </span>
                  </div>
                  <input
                    id="agent-memory-max-items"
                    type="range"
                    min={5}
                    max={100}
                    step={5}
                    value={draftMaxItems}
                    onChange={(e) => setDraftMaxItems(Number(e.target.value))}
                    className="w-full accent-[#18181B] dark:accent-zinc-100"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-[var(--ink-muted)] tabular-nums">
                    <span>5</span>
                    <span>100</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 px-3.5 py-3">
                  <div>
                    <div className="text-[13px] font-medium text-[var(--ink-primary)]">
                      {isAr ? 'الحفظ التلقائي للتفضيلات' : 'Auto-save preferences'}
                    </div>
                    <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                      {isAr
                        ? 'يستخلص الوكيل التفضيلات المهمة تلقائياً أثناء المحادثة.'
                        : 'Automatically capture useful preferences during chats.'}
                    </p>
                  </div>
                  <ToolToggleSwitch
                    checked={draftAutoSave}
                    label={isAr ? 'الحفظ التلقائي للتفضيلات' : 'Auto-save preferences'}
                    isAr={isAr}
                    onToggle={() => setDraftAutoSave((prev) => !prev)}
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMemoryModalOpen(false)}
                  className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="h-8 rounded-lg bg-[var(--ink-primary)] px-4 text-[12.5px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
