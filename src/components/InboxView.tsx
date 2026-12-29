/**
 * @file src/components/InboxView.tsx
 * @description Full-screen Unified Customer Service & Omnichannel Inbox workspace
 * matching reference screenshots 01–12: 4-column desktop RTL shell (Navigation rail,
 * Resizable Conversations Inbox, Active Chat Stage, Resizable Agent Copilot Drawer),
 * CRM Customer Profile, Directory, Orders, Store Ordering with Autofill, and Agent Missions.
 */

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowRight,
  Bot,
  ChevronDown,
  FolderPlus,
  Forward,
  Home,
  Inbox,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Send,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  StickyNote,
  Store,
  Target,
  Trash2,
  UserCircle2,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { useInboxStore } from '../features/inbox/useInboxStore';
import {
  CONVERSATION_PRIORITY_META,
  CONVERSATION_STATUS_META,
  filterInboxConversations,
  formatAgentChatLabel,
  formatInboxTime,
  INBOX_CHANNELS,
  resolveAgentAttribution,
  resolveCustomerAvatar,
} from '../features/inbox/inboxLogic';
import type {
  ConversationContextTab,
  ConversationPriority,
  ConversationStatus,
  InboxChannelId,
  InboxViewSection,
  MessageAuthorRole,
} from '../features/inbox/types';
import { AxozLogo } from './BrandMarks';
import { cn } from '../utils/cn';
import { useResizablePane } from '../features/library/hooks/useResizablePane';
import { ResizablePaneHandle } from '../features/library/components/ResizablePaneHandle';
import {
  AgentAttributionBadge,
  ChannelBadge,
  CustomerAvatar,
  StatusDotLabel,
} from '../features/inbox/components/InboxPrimitives';
import { InboxAgentDrawer } from '../features/inbox/components/InboxAgentDrawer';
import { InboxSideProfilePanel } from '../features/inbox/components/InboxSideProfilePanel';
import {
  AddCustomerModal,
  DelegateAgentModal,
  InboxSettingsModal,
  NewConversationModal,
  PlaceOrderModal,
  TransferConversationModal,
  type InboxSettingsTab,
} from '../features/inbox/components/InboxModals';
import { CustomerProfileView } from '../features/inbox/components/CustomerProfileView';
import {
  CustomersDirectoryView,
  OrdersManagementView,
} from '../features/inbox/components/CustomersAndOrdersViews';

export function InboxView() {
  const { setActiveView, agents: workspaceAgents } = useWorkspaceStore();
  const {
    inboxFolders,
    inboxTeamMembers,
    inboxAgents,
    inboxMissions,
    inboxCustomers,
    inboxStores,
    inboxOrders,
    inboxConversations,
    inboxQuickReplies,
    inboxCopilotThreads,
    inboxActiveCopilotThreadId,
    inboxNavWidth,
    inboxNavCollapsed,
    inboxListWidth,
    inboxAgentDrawerWidth,
    inboxAgentDrawerOpen,
    inboxSideDrawerTab,
    inboxChatSideSwapped,
    toast,
    clearToast,
    createConversation,
    deleteConversation,
    markConversationRead,
    updateConversationStatus,
    updateConversationPriority,
    sendConversationMessage,
    transferConversation,
    delegateAgentMission,
    completeMission,
    sendCopilotPrompt,
    createCopilotThread,
    selectCopilotThread,
    updateCopilotThreadCategory,
    toggleArchiveCopilotThread,
    deleteCopilotThread,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addCustomerNote,
    updateCustomerNote,
    deleteCustomerNote,
    addCustomerCustomField,
    deleteCustomerCustomField,
    linkCustomerChannel,
    addCustomerAddress,
    deleteCustomerAddress,
    toggleCustomerPreference,
    createOrder,
    updateOrderStatus,
    deleteOrder,
    toggleStoreConnection,
    addTeamMember,
    deleteTeamMember,
    addInboxAgent,
    hostWorkspaceAgent,
    updateInboxAgent,
    deleteInboxAgent,
    addInboxFolder,
    deleteInboxFolder,
    setInboxNavWidth,
    setInboxNavCollapsed,
    setInboxListWidth,
    setInboxAgentDrawerWidth,
    setInboxAgentDrawerOpen,
    setInboxSideDrawerTab,
    setInboxChatSideSwapped,
  } = useInboxStore();

  // Navigation state
  const [section, setSection] = useState<InboxViewSection>('conversations');
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [contextTab, setContextTab] = useState<ConversationContextTab>('chat');
  const [directoryCustomerId, setDirectoryCustomerId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Filters
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [channelFilter, setChannelFilter] = useState<'all' | InboxChannelId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ConversationStatus>('all');
  const [folderFilter, setFolderFilter] = useState<'all' | string>('all');

  // Composer
  const [composerMode, setComposerMode] = useState<MessageAuthorRole>('human');
  const [composerText, setComposerText] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState<string>(inboxAgents[0]?.id ?? '');
  const [quickRepliesOpen, setQuickRepliesOpen] = useState(false);

  // Modals & Popovers
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<InboxSettingsTab>('agents');
  const [transferOpen, setTransferOpen] = useState(false);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [newConvOpen, setNewConvOpen] = useState(false);
  const [placeOrderOpen, setPlaceOrderOpen] = useState(false);
  const [delegateOpen, setDelegateOpen] = useState(false);
  const [listCollapsed, setListCollapsed] = useState(false);

  const [localToast, setLocalToast] = useState<string | null>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const visibleToast = localToast ?? toast;

  // Auto-dismiss module toast
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(clearToast, 2600);
    return () => clearTimeout(id);
  }, [toast, clearToast]);

  useEffect(() => {
    if (!localToast) return;
    const id = setTimeout(() => setLocalToast(null), 2600);
    return () => clearTimeout(id);
  }, [localToast]);

  // Close settings popover on outside click
  useEffect(() => {
    if (!settingsMenuOpen) return;
    function onOutside(e: MouseEvent) {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(e.target as Node)) {
        setSettingsMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [settingsMenuOpen]);

  const activeConv = useMemo(
    () => inboxConversations.find((c) => c.id === selectedConvId) ?? null,
    [inboxConversations, selectedConvId]
  );

  const activeCustomer = useMemo(
    () =>
      activeConv
        ? inboxCustomers.find((c) => c.id === activeConv.customerId) ?? null
        : null,
    [inboxCustomers, activeConv]
  );

  const viewedProfileCustomer = useMemo(() => {
    if (selectedConvId && contextTab === 'profile') return activeCustomer;
    if (directoryCustomerId) {
      return inboxCustomers.find((c) => c.id === directoryCustomerId) ?? null;
    }
    return null;
  }, [selectedConvId, contextTab, activeCustomer, directoryCustomerId, inboxCustomers]);

  const filteredConversations = useMemo(
    () =>
      filterInboxConversations(inboxConversations, inboxCustomers, {
        query,
        channel: channelFilter,
        status: statusFilter,
        folderId: folderFilter,
      }),
    [inboxConversations, inboxCustomers, query, channelFilter, statusFilter, folderFilter]
  );

  useEffect(() => {
    if (activeConv) {
      setSelectedAgentId(activeConv.assignedAgentId ?? inboxAgents[0]?.id ?? '');
    }
  }, [activeConv?.id, activeConv?.assignedAgentId, inboxAgents]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, selectedConvId]);

  // Resizable Column 1 (Nav Rail), Column 2 (Inbox List), and Column 4 (Agent Copilot Drawer)
  const {
    isDragging: isNavDragging,
    startResize: startNavResize,
    resetWidth: resetNavWidth,
  } = useResizablePane({
    width: inboxNavWidth,
    collapsed: inboxNavCollapsed,
    onWidthChange: setInboxNavWidth,
    onCollapsedChange: setInboxNavCollapsed,
    side: 'inline-start',
    isRtl: true,
    minWidth: 180,
    maxWidth: 340,
    defaultWidth: 224,
    collapseThreshold: 120,
  });

  const {
    isDragging: isListDragging,
    startResize: startListResize,
    resetWidth: resetListWidth,
  } = useResizablePane({
    width: inboxListWidth,
    collapsed: listCollapsed,
    onWidthChange: setInboxListWidth,
    onCollapsedChange: setListCollapsed,
    side: 'inline-start',
    isRtl: true,
    minWidth: 220,
    maxWidth: 520,
    defaultWidth: 296,
    collapseThreshold: 130,
  });

  const isEffectivelySwapped = Boolean(activeConv && inboxChatSideSwapped);
  const sideDrawerResizeSide = isEffectivelySwapped ? 'inline-start' : 'inline-end';
  const {
    isDragging: isAgentDragging,
    startResize: startAgentResize,
    resetWidth: resetAgentWidth,
  } = useResizablePane({
    width: inboxAgentDrawerWidth,
    collapsed: !inboxAgentDrawerOpen,
    onWidthChange: setInboxAgentDrawerWidth,
    onCollapsedChange: (collapsed) => setInboxAgentDrawerOpen(!collapsed),
    side: sideDrawerResizeSide,
    isRtl: true,
    minWidth: 260,
    maxWidth: 680,
    defaultWidth: 360,
    collapseThreshold: 140,
  });

  const handleInsertDraftToComposer = (content: string) => {
    setComposerText(content);
    setComposerMode('agent');
    setContextTab('chat');
    setLocalToast('تم إدراج اقتراح الوكيل في صندوق الرد — راجعه ثم اضغط إرسال');
    requestAnimationFrame(() => composerRef.current?.focus());
  };

  const openConversation = (convId: string) => {
    setSelectedConvId(convId);
    setContextTab('chat');
    setSection('conversations');
    setDirectoryCustomerId(null);
    markConversationRead(convId);
    setMobileNavOpen(false);
  };

  const exitConversation = () => {
    setSelectedConvId(null);
    setContextTab('chat');
  };

  const handleSendComposer = () => {
    if (!activeConv || !composerText.trim()) return;
    sendConversationMessage({
      conversationId: activeConv.id,
      role: composerMode,
      content: composerText.trim(),
      agentId: composerMode === 'agent' ? selectedAgentId : undefined,
    });
    setComposerText('');
  };

  const openSettings = (tab: InboxSettingsTab) => {
    setSettingsTab(tab);
    setSettingsMenuOpen(false);
    setSettingsModalOpen(true);
  };

  const currentMember = inboxTeamMembers[0] ?? null;
  const activeAgentObj =
    inboxAgents.find((a) => a.id === selectedAgentId) ?? inboxAgents[0];
  const activeAttribution = resolveAgentAttribution(activeAgentObj, inboxTeamMembers);
  const activeAgentChatLabel = formatAgentChatLabel(activeAttribution.responsibleMemberName);
  const activeCustomerAvatar = activeCustomer ? resolveCustomerAvatar(activeCustomer) : null;

  const navRailContent = (
    <div className="flex h-full w-full flex-col bg-[var(--surface-sidebar)] text-[var(--ink-primary)] select-none">
      {/* Brand header (clicking returns to main Axoz workspace) */}
      <div className="flex items-center justify-between gap-2 px-3 py-3">
        <button
          type="button"
          onClick={() => setActiveView('home')}
          title="العودة إلى الرئيسية في Zinok"
          className="flex min-w-0 items-center gap-2.5 rounded-xl p-1 text-start transition hover:bg-[var(--surface-hover)]"
        >
          <AxozLogo color="#FF6700" size="sm" className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <div className="truncate font-display text-[13.5px] font-bold leading-tight">Zinok</div>
            <div className="truncate text-[10.5px] text-[var(--ink-muted)]">
              مركز خدمة العملاء الموحد
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setInboxNavCollapsed(true)}
          title="إخفاء الشريط الجانبي"
          aria-label="إخفاء الشريط الجانبي"
          className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] lg:inline-flex"
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
        </button>
        {mobileNavOpen && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--surface-hover)] lg:hidden"
            aria-label="إغلاق القائمة"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Mode Switch: Inside Conversation Context vs Global Inbox Rail */}
      <div className="flex-1 overflow-y-auto px-2.5">
        {activeConv && activeCustomer ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={exitConversation}
              className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج من المحادثة</span>
            </button>

            <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-card)]/75 px-2.5 py-2 border border-[var(--border-hairline)]/80">
              <CustomerAvatar
                name={activeCustomer.name}
                color={activeCustomer.avatarColor}
                size="sm"
                avatarUrl={activeCustomerAvatar?.avatarUrl}
                sourceChannel={activeCustomerAvatar?.sourceChannel}
                showChannelBadge
              />
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-semibold">{activeCustomer.name}</div>
                <div className="text-[10.5px] text-[var(--ink-muted)]">
                  <ChannelBadge channel={activeConv.channel} subtle />
                </div>
              </div>
            </div>

            <nav className="space-y-0.5 pt-1">
              {(
                [
                  ['chat', 'المحادثة', MessageSquare],
                  ['profile', 'ملف العميل', Users],
                  ['orders', 'الطلبات', ShoppingBag],
                ] as const
              ).map(([tabId, label, Icon]) => {
                const active = contextTab === tabId;
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => {
                      setContextTab(tabId);
                      setMobileNavOpen(false);
                    }}
                    className={cn(
                      'flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-[13px] transition',
                      active
                        ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        ) : (
          <nav className="space-y-0.5 pt-1">
            {(
              [
                ['conversations', 'المحادثات', Inbox],
                ['customers', 'العملاء', Users],
                ['orders', 'الطلبات', ShoppingBag],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = section === id && !directoryCustomerId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSection(id);
                    setDirectoryCustomerId(null);
                    setMobileNavOpen(false);
                  }}
                  className={cn(
                    'flex h-9.5 w-full items-center gap-2.5 rounded-xl px-2.5 text-[13px] transition',
                    active
                      ? 'bg-[var(--surface-active)] font-semibold text-[var(--ink-primary)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Bottom Settings Popover (screenshot 11) + Back to Axoz */}
      <div className="relative border-t border-[var(--border-hairline)]/60 p-2 space-y-0.5" ref={settingsMenuRef}>
        <AnimatePresence>
          {settingsMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.14 }}
              className="popover-surface absolute bottom-full start-2 end-2 z-50 mb-1.5 rounded-2xl p-1.5 space-y-0.5"
            >
              <div className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                الإعدادات
              </div>
              {(
                [
                  ['agents', 'الوكلاء والإيجنت', Bot],
                  ['keys', 'مفاتيح الوكلاء', KeyRound],
                  ['folders', 'المجلدات والشارات', FolderPlus],
                  ['team', 'فريق العمل', Users],
                  ['stores', 'المتاجر المربوطة', Store],
                ] as const
              ).map(([tabId, label, Icon]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => openSettings(tabId)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Icon className="h-4 w-4 text-[var(--ink-secondary)]" />
                  <span>{label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setSettingsMenuOpen((v) => !v)}
          className={cn(
            'flex h-9 w-full items-center justify-between rounded-xl px-2.5 text-[12.5px] font-medium transition',
            settingsMenuOpen
              ? 'bg-[#FF6700]/10 text-[#FF6700]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
          )}
        >
          <span className="inline-flex items-center gap-2">
            <Settings className="h-4 w-4" />
            <span>الإعدادات</span>
          </span>
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', settingsMenuOpen && 'rotate-180')} />
        </button>

        <button
          type="button"
          onClick={() => setActiveView('home')}
          className="flex h-8.5 w-full items-center gap-2 rounded-xl px-2.5 text-[12px] text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          <Home className="h-3.5 w-3.5" />
          <span>العودة إلى الرئيسية</span>
        </button>
      </div>
    </div>
  );

  // Determine main center workspace pane
  const showConversationsLayout =
    (section === 'conversations' && !activeConv && !directoryCustomerId) ||
    (activeConv !== null && contextTab === 'chat');

  return (
    <div
      dir="rtl"
      className="relative flex h-full w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]"
    >
      {/* Column 1: Desktop Resizable & Collapsible Navigation Rail */}
      {!inboxNavCollapsed ? (
        <>
          <aside
            style={{ width: inboxNavWidth }}
            className="hidden h-full shrink-0 border-e border-[var(--border-hairline)] lg:block"
          >
            {navRailContent}
          </aside>
          <ResizablePaneHandle
            position="start"
            isDragging={isNavDragging}
            onPointerDown={startNavResize}
            onDoubleClick={resetNavWidth}
            ariaLabel="تغيير عرض شريط التنقل"
          />
        </>
      ) : (
        /* Top-aligned collapsed reopen rail (replaces bottom floating button) */
        <div className="hidden h-full w-11 shrink-0 flex-col items-center border-e border-[var(--border-hairline)] bg-[var(--surface-sidebar)] pt-2 lg:flex">
          <button
            type="button"
            onClick={() => setInboxNavCollapsed(false)}
            title="إظهار الشريط الجانبي"
            aria-label="إظهار الشريط الجانبي"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] shadow-sm transition hover:border-[#FF6700] hover:text-[#FF6700]"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 z-40 bg-black/25 lg:hidden"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2 }}
              className="fixed inset-y-0 right-0 z-50 w-[240px] border-e border-[var(--border-hairline)] shadow-xl lg:hidden"
            >
              {navRailContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Workspace */}
      {showConversationsLayout ? (
        <div
          className={cn(
            'flex min-w-0 flex-1 overflow-hidden',
            isEffectivelySwapped ? 'flex-row-reverse' : 'flex-row'
          )}
        >
          {/* Column 2: Conversations Inbox List — auto-hidden whenever a customer conversation is open */}
          {!activeConv && !listCollapsed && (
            <>
              <section
                style={{ '--inbox-list-w': `${inboxListWidth}px` } as CSSProperties}
                className={cn(
                  'h-full shrink-0 flex-col border-e border-[var(--border-hairline)] bg-[var(--surface-card)]',
                  activeConv ? 'hidden md:flex md:w-[var(--inbox-list-w)]' : 'flex w-full md:w-[var(--inbox-list-w)]'
                )}
              >
                {/* Header */}
                <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-3">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-secondary)]">
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(true)}
                      aria-label="القائمة"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--surface-hover)] lg:hidden"
                    >
                      <Menu className="h-4 w-4" />
                    </button>
                    <Inbox className="h-4 w-4 text-[#FF6700]" />
                    <span>المحادثات</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setListCollapsed(true)}
                    aria-label="إخفاء قائمة المحادثات"
                    className="hidden h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] md:inline-flex"
                  >
                    <PanelLeftClose className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Inbox Title + New Conversation Button */}
                <div className="flex items-center justify-between gap-2 px-3 py-3">
                  <div className="flex items-baseline gap-1.5">
                    <h2 className="text-[14.5px] font-bold text-[var(--ink-primary)]">
                      صندوق المحادثات
                    </h2>
                    <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                      {filteredConversations.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewConvOpen(true)}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#FF6700] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#e85d00]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>محادثة جديدة</span>
                  </button>
                </div>

                {/* Search + Filter Toggle (screenshot 03) */}
                <div className="space-y-2 border-b border-[var(--border-hairline)] px-3 pb-3">
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                      <input
                        ref={searchRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="ابحث في المحادثات أو العملاء..."
                        className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] ps-8 pe-2.5 text-[12px] focus:border-[#FF6700] focus:bg-[var(--surface-card)] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowFilters((v) => !v)}
                      aria-label="تصفية القنوات"
                      className={cn(
                        'inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg border transition',
                        showFilters || channelFilter !== 'all' || statusFilter !== 'all'
                          ? 'border-[#FF6700] bg-[#FF6700]/10 text-[#FF6700]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)]'
                      )}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {showFilters && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={channelFilter}
                        onChange={(e) => setChannelFilter(e.target.value as 'all' | InboxChannelId)}
                        aria-label="تصفية القناة"
                        className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11.5px]"
                      >
                        <option value="all">الكل — القناة</option>
                        {INBOX_CHANNELS.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.labelAr}
                          </option>
                        ))}
                      </select>
                      <select
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(e.target.value as 'all' | ConversationStatus)
                        }
                        aria-label="تصفية الحالة"
                        className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11.5px]"
                      >
                        <option value="all">الكل — الحالة</option>
                        {(Object.keys(CONVERSATION_STATUS_META) as ConversationStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {CONVERSATION_STATUS_META[st].labelAr}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  )}

                  {/* Folder Chips */}
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setFolderFilter('all')}
                      className={cn(
                        'shrink-0 rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition',
                        folderFilter === 'all'
                          ? 'bg-[#FF6700]/12 text-[#FF6700]'
                          : 'bg-[var(--surface-sidebar)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      الكل
                    </button>
                    {inboxFolders.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFolderFilter(f.id)}
                        className={cn(
                          'shrink-0 rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition',
                          folderFilter === f.id
                            ? 'bg-[#FF6700]/12 text-[#FF6700]'
                            : 'bg-[var(--surface-sidebar)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        {f.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => openSettings('folders')}
                      aria-label="إضافة مجلد"
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-[#FF6700] hover:text-[#FF6700]"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Conversation Cards */}
                <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)]/60">
                  {filteredConversations.length === 0 ? (
                    <div className="p-6 text-center text-[12.5px] text-[var(--ink-muted)]">
                      لا توجد محادثات مطابقة حالياً.
                    </div>
                  ) : (
                    filteredConversations.map((conv) => {
                      const cust = inboxCustomers.find((c) => c.id === conv.customerId);
                      const lastMsg = conv.messages[conv.messages.length - 1];
                      const active = conv.id === selectedConvId;
                        const custAvatar = cust ? resolveCustomerAvatar(cust) : null;
                        return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => openConversation(conv.id)}
                          className={cn(
                            'flex w-full items-start gap-2.5 px-3 py-3 text-start transition',
                            active ? 'bg-[var(--surface-active)]/75' : 'hover:bg-[var(--surface-hover)]'
                          )}
                        >
                          <CustomerAvatar
                            name={cust?.name ?? '؟'}
                            color={cust?.avatarColor ?? '#FF6700'}
                            avatarUrl={custAvatar?.avatarUrl}
                            sourceChannel={custAvatar?.sourceChannel}
                            showChannelBadge
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
                                {cust?.name ?? 'عميل'}
                              </span>
                              <span className="shrink-0 text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                                {formatInboxTime(conv.updatedAt)}
                              </span>
                            </div>
                            <p className="truncate text-[12px] text-[var(--ink-secondary)]">
                              {lastMsg
                                ? lastMsg.role === 'agent'
                                  ? (
                                      <>
                                        <bdi dir="ltr" className="font-medium text-[#FF6700]">Agent:</bdi>{' '}
                                        {lastMsg.content}
                                      </>
                                    )
                                  : lastMsg.content
                                : 'لا توجد رسائل في هذه المحادثة بعد.'}
                            </p>
                            <div className="flex items-center justify-between gap-2">
                              <ChannelBadge channel={conv.channel} subtle />
                              <div className="flex items-center gap-1.5">
                                {conv.unreadCount > 0 && (
                                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF6700] px-1 text-[10px] font-bold text-white tabular-nums">
                                    {conv.unreadCount}
                                  </span>
                                )}
                                <StatusDotLabel status={conv.status} />
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </section>

              <ResizablePaneHandle
                position="start"
                isDragging={isListDragging}
                onPointerDown={startListResize}
                onDoubleClick={resetListWidth}
                ariaLabel="تغيير عرض قائمة المحادثات"
              />
            </>
          )}

          {/* Column 3: Active Chat Stage */}
          <main
            className={cn(
              'min-w-0 flex-1 flex-col bg-[var(--surface-canvas)]',
              !activeConv ? 'hidden md:flex' : 'flex'
            )}
          >
            {/* Chat Header */}
            <header className="shrink-0 border-b border-[var(--border-hairline)] bg-[var(--surface-card)]">
              <div className="flex min-h-11 items-center justify-between gap-2 px-3 py-1.5">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {!activeConv && listCollapsed && (
                    <button
                      type="button"
                      onClick={() => setListCollapsed(false)}
                      aria-label="إظهار قائمة المحادثات"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                    >
                      <PanelLeftOpen className="h-4 w-4" />
                    </button>
                  )}
                  {activeConv && activeCustomer ? (
                    <>
                      <button
                        type="button"
                        onClick={exitConversation}
                        aria-label="العودة لصندوق المحادثات"
                        title="العودة لصندوق المحادثات"
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">المحادثات</span>
                      </button>
                      <CustomerAvatar
                        name={activeCustomer.name}
                        color={activeCustomer.avatarColor}
                        size="xs"
                        avatarUrl={activeCustomerAvatar?.avatarUrl}
                        sourceChannel={activeCustomerAvatar?.sourceChannel}
                      />
                      <span className="truncate text-[13.5px] font-bold text-[var(--ink-primary)]">
                        {activeCustomer.name}
                      </span>
                      <span className="shrink-0 hidden sm:inline-flex">
                        <ChannelBadge channel={activeConv.channel} subtle />
                      </span>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-[12.5px] text-[var(--ink-muted)]">
                      <MessageSquare className="h-4 w-4 text-[#FF6700]" />
                      <span>اختر محادثة لعرض التفاصيل والرد من هنا.</span>
                    </div>
                  )}
                </div>

                {!activeConv && !inboxAgentDrawerOpen && (
                  <button
                    type="button"
                    onClick={() => setInboxAgentDrawerOpen(true)}
                    title="إظهار شات الوكيل"
                    aria-label="إظهار شات الوكيل"
                    className="hidden h-7.5 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[11.5px] font-medium text-[var(--ink-secondary)] hover:border-[#FF6700] hover:text-[#FF6700] lg:inline-flex"
                  >
                    <Bot className="h-3.5 w-3.5 text-[#FF6700]" />
                    <span>شات الوكيل</span>
                  </button>
                )}

                {activeConv && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <select
                      value={activeConv.status}
                      onChange={(e) =>
                        updateConversationStatus(activeConv.id, e.target.value as ConversationStatus)
                      }
                      aria-label="حالة المحادثة"
                      className="hidden h-7.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11.5px] sm:block"
                    >
                      {(Object.keys(CONVERSATION_STATUS_META) as ConversationStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {CONVERSATION_STATUS_META[st].labelAr}
                        </option>
                      ))}
                    </select>

                    <select
                      value={activeConv.priority}
                      onChange={(e) =>
                        updateConversationPriority(
                          activeConv.id,
                          e.target.value as ConversationPriority
                        )
                      }
                      aria-label="الأولوية"
                      className="hidden h-7.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-[11.5px] xl:block"
                    >
                      {(Object.keys(CONVERSATION_PRIORITY_META) as ConversationPriority[]).map(
                        (pr) => (
                          <option key={pr} value={pr}>
                            {CONVERSATION_PRIORITY_META[pr].labelAr}
                          </option>
                        )
                      )}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        deleteConversation(activeConv.id);
                        exitConversation();
                      }}
                      aria-label="حذف المحادثة"
                      className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-rose-500/40 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setInboxSideDrawerTab('profile');
                        setInboxAgentDrawerOpen(true);
                      }}
                      title="فتح ملف العميل بجانب المحادثة"
                      aria-label="فتح ملف العميل بجانب المحادثة"
                      className={cn(
                        'hidden h-7.5 items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium transition lg:inline-flex',
                        inboxAgentDrawerOpen && inboxSideDrawerTab === 'profile'
                          ? 'border-[#FF6700]/45 bg-[#FF6700]/10 text-[#FF6700]'
                          : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <UserCircle2 className="h-3.5 w-3.5" />
                      <span className="hidden xl:inline">ملف العميل</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setInboxSideDrawerTab('agent');
                        setInboxAgentDrawerOpen(true);
                      }}
                      title="فتح شات الوكيل"
                      aria-label="فتح شات الوكيل"
                      className={cn(
                        'hidden h-7.5 w-7.5 items-center justify-center rounded-lg border transition lg:inline-flex',
                        inboxAgentDrawerOpen && inboxSideDrawerTab === 'agent'
                          ? 'border-[#FF6700]/45 bg-[#FF6700]/10 text-[#FF6700]'
                          : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <Bot className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setInboxChatSideSwapped(!inboxChatSideSwapped)}
                      title={
                        inboxChatSideSwapped
                          ? 'نقل الشات لليمين والواجهة الجانبية لليسار'
                          : 'نقل الشات لليسار والواجهة الجانبية لليمين'
                      }
                      aria-label="تبديل جهة المحادثة والواجهة الجانبية"
                      className={cn(
                        'hidden h-7.5 w-7.5 items-center justify-center rounded-lg border transition lg:inline-flex',
                        inboxChatSideSwapped
                          ? 'border-[#FF6700]/45 bg-[#FF6700]/10 text-[#FF6700]'
                          : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]'
                      )}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setInboxAgentDrawerOpen(!inboxAgentDrawerOpen)}
                      title={inboxAgentDrawerOpen ? 'إخفاء الواجهة الجانبية' : 'إظهار الواجهة الجانبية'}
                      aria-label="إظهار أو إخفاء الواجهة الجانبية"
                      className="hidden h-7.5 w-7.5 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] lg:inline-flex"
                    >
                      {inboxAgentDrawerOpen ? (
                        <PanelLeftClose className="h-3.5 w-3.5" />
                      ) : (
                        <PanelLeftOpen className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {activeConv && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)]/60 bg-[var(--surface-subtle)]/50 px-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => setPlaceOrderOpen(true)}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[11.5px] font-medium hover:bg-[var(--surface-hover)]"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-[#FF6700]" />
                    <span>تسجيل طلب</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTransferOpen(true)}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[11.5px] font-medium hover:bg-[var(--surface-hover)]"
                  >
                    <Forward className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    <span>تحويل لزميل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDelegateOpen(true)}
                    title="توكيل وكيل بمهمة"
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FF6700]/10 px-2.5 text-[11.5px] font-semibold text-[#FF6700] hover:bg-[#FF6700]/18"
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span>توكيل وكيل</span>
                  </button>

                  <span className="inline-flex sm:hidden">
                    <ChannelBadge channel={activeConv.channel} subtle />
                  </span>
                </div>
              )}
            </header>

            {/* Empty State vs Messages */}
            {!activeConv || !activeCustomer ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <MessageSquare className="mb-3 h-10 w-10 text-[var(--ink-muted)]/60" strokeWidth={1.6} />
                <h2 className="font-display text-[20px] font-bold text-[var(--ink-primary)]">
                  مركز خدمة العملاء الموحد
                </h2>
                <p className="mt-1.5 text-[13.5px] text-[var(--ink-muted)]">
                  اختر محادثة لعرض التفاصيل والرد من هنا.
                </p>
              </div>
            ) : (
              <>
                <div
                  data-testid="inbox-chat-thread"
                  className="flex-1 overflow-y-auto px-4 py-5 space-y-3"
                >
                  {activeConv.messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-[13px] text-[var(--ink-muted)]">
                      <MessageSquare className="mb-2 h-8 w-8 opacity-40" />
                      <span>لا توجد رسائل في هذه المحادثة بعد.</span>
                    </div>
                  ) : (
                    activeConv.messages.map((msg) => {
                      if (msg.role === 'note') {
                        return (
                          <div key={msg.id} className="mx-auto max-w-xl">
                            <div className="rounded-xl border border-amber-400/40 bg-amber-50/70 px-3.5 py-2 text-[12px] text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                              <div className="mb-0.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                                <StickyNote className="h-3 w-3" />
                                <span>ملاحظة داخلية · {msg.senderName}</span>
                                <span className="ms-auto tabular-nums font-normal opacity-75">
                                  {formatInboxTime(msg.createdAt)}
                                </span>
                              </div>
                              <p className="leading-relaxed">{msg.content}</p>
                            </div>
                          </div>
                        );
                      }

                      const isCustomer = msg.role === 'customer';
                      const isAgent = msg.role === 'agent';

                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            'flex flex-col',
                            isCustomer ? 'items-start' : 'items-end'
                          )}
                        >
                          {/* Required English attribution badge ONLY: Agent - <EmployeeName> (no internal agent name) */}
                          {isAgent && (
                            <AgentAttributionBadge
                              responsibleMemberName={msg.responsibleMemberName ?? 'Team'}
                            />
                          )}

                          <div
                            className={cn(
                              'max-w-[78%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed shadow-sm',
                              isCustomer
                                ? 'rounded-ss-sm border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)]'
                                : isAgent
                                  ? 'rounded-se-sm border border-[#FF6700]/25 bg-[#FF6700]/8 text-[var(--ink-primary)]'
                                  : 'rounded-se-sm bg-[#FF6700] text-white'
                            )}
                          >
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                            <span dir={isAgent ? 'ltr' : undefined}>
                              {isCustomer
                                ? activeCustomer.name
                                : isAgent
                                  ? formatAgentChatLabel(msg.responsibleMemberName ?? 'Team')
                                  : msg.senderName}
                            </span>
                            <span>·</span>
                            <span>{formatInboxTime(msg.createdAt)}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Bottom Composer (matching screenshot 02) */}
                <div className="shrink-0 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] p-3">
                  <div className="mx-auto max-w-3xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 shadow-sm">
                    <div className="mb-2 flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2 text-[11.5px] text-[var(--ink-muted)]">
                        <AxozLogo color="#FF6700" size="sm" className="h-5 w-5" />
                        <span>
                          {composerMode === 'agent' ? (
                            <>
                              سيظهر الرد في الشات باسم «<bdi dir="ltr">{activeAgentChatLabel}</bdi>»
                            </>
                          ) : composerMode === 'note'
                            ? 'ملاحظة داخلية خاصة بالفريق (لن يراها العميل)'
                            : composerMode === 'customer'
                              ? 'تسجيل رسالة واردة من العميل للمحاكاة'
                              : `رد مباشر إلى ${activeCustomer.name}`}
                        </span>
                      </div>
                    </div>

                    <textarea
                      ref={composerRef}
                      rows={2}
                      value={composerText}
                      onChange={(e) => setComposerText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendComposer();
                        }
                      }}
                      placeholder="اكتب ردك هنا... (Enter للإرسال، Shift+Enter لسطر جديد)"
                      className="w-full resize-none bg-transparent px-1 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                    />

                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]/60 pt-2">
                      <div className="relative flex min-w-0 flex-wrap items-center gap-1">
                        {(
                          [
                            ['human', 'رد للعميل', Send],
                            ['agent', 'وكيل (Agent)', Bot],
                            ['note', 'ملاحظة', StickyNote],
                            ['customer', 'رسالة عميل', UserPlus],
                          ] as const
                        ).map(([mode, label, Icon]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setComposerMode(mode)}
                            className={cn(
                              'inline-flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-medium transition',
                              composerMode === mode
                                ? 'bg-[#FF6700]/12 text-[#FF6700]'
                                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                            )}
                          >
                            <Icon className="h-3 w-3" />
                            <span>{label}</span>
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => setQuickRepliesOpen((v) => !v)}
                          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                        >
                          <Zap className="h-3 w-3 text-[#FF6700]" />
                          <span>ردود سريعة</span>
                        </button>

                        {quickRepliesOpen && (
                          <div className="popover-surface absolute bottom-full start-0 z-40 mb-1.5 w-64 rounded-xl p-1.5 space-y-0.5">
                            {inboxQuickReplies.map((qr) => (
                              <button
                                key={qr.id}
                                type="button"
                                onClick={() => {
                                  setComposerText(qr.body);
                                  setQuickRepliesOpen(false);
                                }}
                                className="w-full rounded-lg px-2.5 py-1.5 text-start hover:bg-[var(--surface-hover)]"
                              >
                                <div className="text-[12px] font-semibold">{qr.title}</div>
                                <div className="truncate text-[11px] text-[var(--ink-muted)]">
                                  {qr.body}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!composerText.trim()}
                        onClick={handleSendComposer}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3.5 text-[12px] font-semibold text-white hover:bg-[#e85d00] disabled:opacity-40"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>إرسال</span>
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </main>

          {/* Column 4: Resizable & Swappable Side Drawer (Agent Copilot | Full Live Customer Profile) */}
          {inboxAgentDrawerOpen && (
            <>
              <ResizablePaneHandle
                position={sideDrawerResizeSide === 'inline-start' ? 'start' : 'end'}
                isDragging={isAgentDragging}
                onPointerDown={startAgentResize}
                onDoubleClick={resetAgentWidth}
                ariaLabel="تغيير عرض الواجهة الجانبية"
              />
              <aside
                style={{ width: inboxAgentDrawerWidth }}
                className={cn(
                  'hidden h-full shrink-0 flex-col bg-[var(--surface-sidebar)]/40 lg:flex',
                  isEffectivelySwapped
                    ? 'border-e border-[var(--border-hairline)]'
                    : 'border-s border-[var(--border-hairline)]'
                )}
              >
                {/* Side Drawer Tab Bar + Swap Sides + Close */}
                {activeConv && activeCustomer && (
                  <div className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b border-[var(--border-hairline)] bg-[var(--surface-card)] px-2">
                    <div className="flex min-w-0 flex-1 items-center gap-1 rounded-lg bg-[var(--surface-sidebar)] p-0.5">
                      <button
                        type="button"
                        onClick={() => setInboxSideDrawerTab('agent')}
                        className={cn(
                          'inline-flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-semibold transition',
                          inboxSideDrawerTab === 'agent'
                            ? 'bg-[var(--surface-card)] text-[#FF6700] shadow-sm'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        <Bot className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">شات الوكيل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInboxSideDrawerTab('profile')}
                        className={cn(
                          'inline-flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-semibold transition',
                          inboxSideDrawerTab === 'profile'
                            ? 'bg-[var(--surface-card)] text-[#FF6700] shadow-sm'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        <UserCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">ملف العميل</span>
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setInboxChatSideSwapped(!inboxChatSideSwapped)}
                        title={
                          inboxChatSideSwapped
                            ? 'نقل الواجهة الجانبية لليسار والشات لليمين'
                            : 'نقل الواجهة الجانبية لليمين والشات لليسار'
                        }
                        aria-label="تبديل الجهة"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[#FF6700]"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInboxAgentDrawerOpen(false)}
                        title="إغلاق الواجهة الجانبية"
                        aria-label="إغلاق الواجهة الجانبية"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="min-h-0 flex-1 overflow-hidden">
                  {activeConv && activeCustomer && inboxSideDrawerTab === 'profile' ? (
                    <InboxSideProfilePanel
                      customer={activeCustomer}
                      orders={inboxOrders}
                      conversations={inboxConversations}
                      activeConversationId={activeConv.id}
                      onOpenFullProfile={() => setContextTab('profile')}
                      onOpenPlaceOrder={() => setPlaceOrderOpen(true)}
                      onUpdateOrderStatus={updateOrderStatus}
                      onDeleteOrder={deleteOrder}
                      onUpdateCustomer={(partial) => updateCustomer(activeCustomer.id, partial)}
                      onAddNote={(content) => addCustomerNote(activeCustomer.id, content)}
                      onUpdateNote={(noteId, content) =>
                        updateCustomerNote(activeCustomer.id, noteId, content)
                      }
                      onDeleteNote={(noteId) => deleteCustomerNote(activeCustomer.id, noteId)}
                      onAddCustomField={(f) => addCustomerCustomField(activeCustomer.id, f)}
                      onDeleteCustomField={(fid) => deleteCustomerCustomField(activeCustomer.id, fid)}
                      onLinkChannel={(ch, h) => linkCustomerChannel(activeCustomer.id, ch, h)}
                      onAddAddress={(a) => addCustomerAddress(activeCustomer.id, a)}
                      onDeleteAddress={(aid) => deleteCustomerAddress(activeCustomer.id, aid)}
                      onTogglePreference={(k) => toggleCustomerPreference(activeCustomer.id, k)}
                      onOpenConversation={openConversation}
                    />
                  ) : (
                    <InboxAgentDrawer
                      conversation={activeConv}
                      customer={activeCustomer}
                      conversations={inboxConversations}
                      customers={inboxCustomers}
                      agents={inboxAgents}
                      teamMembers={inboxTeamMembers}
                      currentMemberId={currentMember?.id ?? null}
                      missions={inboxMissions}
                      threads={inboxCopilotThreads}
                      activeThreadId={inboxActiveCopilotThreadId}
                      selectedAgentId={selectedAgentId}
                      onSelectAgent={setSelectedAgentId}
                      onOpenDelegateModal={() => setDelegateOpen(true)}
                      onOpenAgentsSettings={() => openSettings('agents')}
                      onSendCopilotPrompt={(prompt, threadId, scope) => {
                        sendCopilotPrompt({
                          conversationId: scope === 'customer' ? (activeConv?.id ?? null) : null,
                          prompt,
                          agentId: selectedAgentId,
                          threadId,
                          scope,
                        });
                      }}
                      onInsertDraftToComposer={handleInsertDraftToComposer}
                      onCompleteMission={completeMission}
                      onCreateThread={(options) => {
                        const targetScope =
                          options?.scope ?? (activeConv ? 'customer' : 'general');
                        createCopilotThread({
                          conversationId:
                            targetScope === 'customer' ? (activeConv?.id ?? null) : null,
                          agentId: selectedAgentId,
                          category: options?.category,
                          scope: targetScope,
                        });
                      }}
                      onSelectThread={selectCopilotThread}
                      onUpdateThreadCategory={updateCopilotThreadCategory}
                      onToggleArchiveThread={toggleArchiveCopilotThread}
                      onDeleteThread={deleteCopilotThread}
                      onOpenConversation={openConversation}
                      onCollapseDrawer={
                        !activeConv ? () => setInboxAgentDrawerOpen(false) : undefined
                      }
                      hideHeaderBar={Boolean(activeConv && activeCustomer)}
                    />
                  )}
                </div>
              </aside>
            </>
          )}
        </div>
      ) : viewedProfileCustomer ? (
        <div className="flex-1 min-w-0 overflow-hidden bg-[var(--surface-canvas)]">
          <CustomerProfileView
            customer={viewedProfileCustomer}
            orders={inboxOrders}
            conversations={inboxConversations}
            stores={inboxStores}
            scopedToConversation={Boolean(selectedConvId && contextTab === 'profile')}
            onShowAllCustomers={() => {
              setSelectedConvId(null);
              setDirectoryCustomerId(null);
              setSection('customers');
            }}
            onBack={() => {
              if (selectedConvId) setContextTab('chat');
              else setDirectoryCustomerId(null);
            }}
            onUpdateCustomer={(partial) => updateCustomer(viewedProfileCustomer.id, partial)}
            onDeleteCustomer={() => {
              deleteCustomer(viewedProfileCustomer.id);
              setDirectoryCustomerId(null);
              setSelectedConvId(null);
            }}
            onAddNote={(content) => addCustomerNote(viewedProfileCustomer.id, content)}
            onUpdateNote={(noteId, content) =>
              updateCustomerNote(viewedProfileCustomer.id, noteId, content)
            }
            onDeleteNote={(noteId) => deleteCustomerNote(viewedProfileCustomer.id, noteId)}
            onAddCustomField={(f) => addCustomerCustomField(viewedProfileCustomer.id, f)}
            onDeleteCustomField={(fid) => deleteCustomerCustomField(viewedProfileCustomer.id, fid)}
            onLinkChannel={(ch, h) => linkCustomerChannel(viewedProfileCustomer.id, ch, h)}
            onAddAddress={(a) => addCustomerAddress(viewedProfileCustomer.id, a)}
            onDeleteAddress={(aid) => deleteCustomerAddress(viewedProfileCustomer.id, aid)}
            onTogglePreference={(k) => toggleCustomerPreference(viewedProfileCustomer.id, k)}
            onOpenPlaceOrder={() => setPlaceOrderOpen(true)}
            onQuickCreateOrder={(ord) =>
              createOrder({
                customerId: viewedProfileCustomer.id,
                ...ord,
                quantity: 1,
                saveCustomerForAutofill: true,
              })
            }
            onOpenConversation={openConversation}
          />
        </div>
      ) : section === 'customers' ? (
        <div className="flex-1 min-w-0 overflow-hidden bg-[var(--surface-canvas)]">
          <CustomersDirectoryView
            customers={inboxCustomers}
            orders={inboxOrders}
            onSelectCustomer={(id) => setDirectoryCustomerId(id)}
            onOpenAddCustomer={() => setAddCustomerOpen(true)}
          />
        </div>
      ) : (
        <div className="flex-1 min-w-0 overflow-hidden bg-[var(--surface-canvas)]">
          <OrdersManagementView
            orders={inboxOrders}
            customers={inboxCustomers}
            stores={inboxStores}
            scopedCustomerId={selectedConvId && contextTab === 'orders' ? activeCustomer?.id ?? null : null}
            onClearCustomerScope={() => {
              setSelectedConvId(null);
              setSection('orders');
            }}
            onOpenPlaceOrder={() => setPlaceOrderOpen(true)}
            onUpdateStatus={updateOrderStatus}
            onDeleteOrder={deleteOrder}
          />
        </div>
      )}

      {/* Modals */}
      <TransferConversationModal
        open={transferOpen}
        teamMembers={inboxTeamMembers}
        onClose={() => setTransferOpen(false)}
        onAddTeamMember={addTeamMember}
        onTransfer={(memberId, comment) => {
          if (!activeConv) return;
          transferConversation({ conversationId: activeConv.id, memberId, comment });
        }}
      />

      <AddCustomerModal
        open={addCustomerOpen}
        onClose={() => setAddCustomerOpen(false)}
        onSubmit={(payload) => {
          const newId = addCustomer(payload);
          setDirectoryCustomerId(newId);
        }}
      />

      <NewConversationModal
        open={newConvOpen}
        customers={inboxCustomers}
        folders={inboxFolders}
        onClose={() => setNewConvOpen(false)}
        onQuickAddCustomer={(name, phone) => addCustomer({ name, phone })}
        onCreate={(payload) => {
          const id = createConversation(payload);
          openConversation(id);
        }}
      />

      <PlaceOrderModal
        open={placeOrderOpen}
        customers={inboxCustomers}
        stores={inboxStores}
        defaultCustomerId={viewedProfileCustomer?.id ?? activeCustomer?.id ?? null}
        onClose={() => setPlaceOrderOpen(false)}
        onOpenStoreSettings={() => openSettings('stores')}
        onSubmit={(payload) => createOrder(payload)}
      />

      <DelegateAgentModal
        open={delegateOpen}
        agents={inboxAgents}
        workspaceAgents={workspaceAgents}
        currentMember={currentMember}
        folders={inboxFolders}
        activeConversation={activeConv}
        activeCustomer={activeCustomer}
        onClose={() => setDelegateOpen(false)}
        onHostWorkspaceAgent={(wsAgent, ownerId) =>
          hostWorkspaceAgent({
            workspaceAgentId: wsAgent.id,
            name: wsAgent.name,
            color: wsAgent.color || '#FF6700',
            systemGoal: wsAgent.instructions || wsAgent.role || '',
            responsibleMemberId: ownerId,
          })
        }
        onDelegate={(payload) => {
          delegateAgentMission({
            agentId: payload.agentId,
            responsibleMemberId: payload.responsibleMemberId,
            targetType: payload.targetType,
            targetId: payload.targetId,
            targetLabel: payload.targetLabel,
            goal: payload.goal,
            autoReply: payload.autoReply,
          });
          if (payload.insertOpeningDraft && payload.targetType === 'conversation') {
            handleInsertDraftToComposer(
              `مرحباً ${payload.targetLabel}! سأساعدك الآن لإتمام طلبك بأفضل عرض متاح. هل تود تأكيد التفاصيل؟`
            );
          }
        }}
      />

      <InboxSettingsModal
        open={settingsModalOpen}
        initialTab={settingsTab}
        agents={inboxAgents}
        workspaceAgents={workspaceAgents}
        teamMembers={inboxTeamMembers}
        folders={inboxFolders}
        stores={inboxStores}
        onClose={() => setSettingsModalOpen(false)}
        onAddAgent={addInboxAgent}
        onHostWorkspaceAgent={(wsAgent, ownerId) =>
          hostWorkspaceAgent({
            workspaceAgentId: wsAgent.id,
            name: wsAgent.name,
            color: wsAgent.color || '#FF6700',
            systemGoal: wsAgent.instructions || wsAgent.role || '',
            responsibleMemberId: ownerId,
          })
        }
        onUpdateAgent={updateInboxAgent}
        onDeleteAgent={deleteInboxAgent}
        onOpenWorkspaceAgents={() => setActiveView('home')}
        onAddMember={addTeamMember}
        onDeleteMember={deleteTeamMember}
        onAddFolder={(name) => addInboxFolder(name)}
        onDeleteFolder={deleteInboxFolder}
        onToggleStore={toggleStoreConnection}
      />

      {/* Transient Module Toast */}
      <AnimatePresence>
        {visibleToast && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="popover-surface fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-[13px] font-medium text-[var(--ink-primary)] whitespace-nowrap"
          >
            {visibleToast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
