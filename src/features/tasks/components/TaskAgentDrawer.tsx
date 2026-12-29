/**
 * @file src/features/tasks/components/TaskAgentDrawer.tsx
 * @description Split-pane Task Agent side drawer (`Topic`) with agent switcher popover,
 * web search mode toggle (`Off` / `Auto`), provider-grouped model picker, and topic history.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Check,
  ChevronDown,
  Globe,
  GlobeLock,
  History,
  PanelRightClose,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { DEFAULT_MODELS } from '../../../data/seedData';
import type { Agent, ModelOption } from '../../../types/workspace';
import { MarkdownMessage } from '../../../components/MarkdownMessage';
import { cn } from '../../../utils/cn';
import type { TaskAgentTopic, WebSearchMode } from '../types';

interface TaskAgentDrawerProps {
  open: boolean;
  onClose: () => void;
  agents: Agent[];
  topics: TaskAgentTopic[];
  activeTopicId: string | null;
  onSelectTopic: (topicId: string) => void;
  onNewTopic: () => void;
  onSendMessage: (params: {
    content: string;
    agentId: string;
    modelId: string;
    webSearchMode: WebSearchMode;
  }) => void;
  isRtl: boolean;
}

export function TaskAgentDrawer({
  open,
  onClose,
  agents,
  topics,
  activeTopicId,
  onSelectTopic,
  onNewTopic,
  onSendMessage,
  isRtl,
}: TaskAgentDrawerProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState(agents[0]?.id ?? 'axoz');
  const [selectedModelId, setSelectedModelId] = useState(DEFAULT_MODELS[0].id);
  const [webSearchMode, setWebSearchMode] = useState<WebSearchMode>('off');

  const [historyOpen, setHistoryOpen] = useState(false);
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [webMenuOpen, setWebMenuOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [modelQuery, setModelQuery] = useState('');
  const [activeProvider, setActiveProvider] = useState<string>('all');

  const historyRef = useRef<HTMLDivElement>(null);
  const agentRef = useRef<HTMLDivElement>(null);
  const webRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const activeTopic = topics.find((topic) => topic.id === activeTopicId) ?? null;
  const activeAgent = agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  const activeModel =
    DEFAULT_MODELS.find((m) => m.id === selectedModelId) ?? DEFAULT_MODELS[0];

  const providers = Array.from(new Set(DEFAULT_MODELS.map((m) => m.provider)));
  const filteredModels: ModelOption[] = DEFAULT_MODELS.filter((m) => {
    const matchesProvider = activeProvider === 'all' || m.provider === activeProvider;
    const matchesQuery =
      !modelQuery.trim() ||
      m.label.toLowerCase().includes(modelQuery.trim().toLowerCase()) ||
      m.provider.toLowerCase().includes(modelQuery.trim().toLowerCase());
    return matchesProvider && matchesQuery;
  });

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTopic?.messages.length]);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (historyRef.current && !historyRef.current.contains(target)) setHistoryOpen(false);
      if (agentRef.current && !agentRef.current.contains(target)) setAgentMenuOpen(false);
      if (webRef.current && !webRef.current.contains(target)) setWebMenuOpen(false);
      if (modelRef.current && !modelRef.current.contains(target)) setModelMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSend = () => {
    const clean = draft.trim();
    if (!clean) return;
    onSendMessage({
      content: clean,
      agentId: activeAgent?.id ?? 'axoz',
      modelId: activeModel.id,
      webSearchMode,
    });
    setDraft('');
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Mobile backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-30 bg-black/20 lg:hidden"
          />

          <motion.aside
            initial={{ opacity: 0, x: isRtl ? -24 : 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isRtl ? -24 : 24 }}
            transition={{ duration: 0.16 }}
            aria-label={t('taskDrawer.taskAgentLabel')}
            className={cn(
              'flex h-full flex-col border-s border-[var(--border-hairline)] bg-[var(--surface-canvas)]',
              'fixed inset-y-0 end-0 z-40 w-[340px] max-w-[92vw] shadow-xl lg:static lg:z-auto lg:w-[360px] lg:shrink-0 lg:shadow-none xl:w-[400px]'
            )}
          >
            {/* Drawer header */}
            <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4">
              <span className="truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                {activeTopic?.title ?? t('taskDrawer.topic')}
              </span>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={onNewTopic}
                  aria-label={t('taskDrawer.newTopicAria')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-4 w-4" />
                </button>

                <div className="relative" ref={historyRef}>
                  <button
                    type="button"
                    onClick={() => setHistoryOpen((v) => !v)}
                    aria-label={t('taskDrawer.historyAria')}
                    aria-expanded={historyOpen}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <History className="h-3.5 w-3.5" />
                  </button>

                  {historyOpen && (
                    <div className="popover-surface absolute end-0 top-full z-50 mt-1.5 w-60 rounded-xl p-1.5">
                      {topics.length === 0 ? (
                        <div className="px-2.5 py-3 text-center text-[12px] text-[var(--ink-muted)]">
                          {t('taskDrawer.noTopics')}
                        </div>
                      ) : (
                        topics.map((topic) => (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => {
                              onSelectTopic(topic.id);
                              setHistoryOpen(false);
                            }}
                            className={cn(
                              'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] transition',
                              topic.id === activeTopicId
                                ? 'bg-[var(--surface-active)] text-[var(--ink-primary)] font-medium'
                                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                            )}
                          >
                            <span className="truncate">{topic.title}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('taskDrawer.closeAria')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <PanelRightClose className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages / Empty state */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {!activeTopic || activeTopic.messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center">
                  <p className="text-[13.5px] text-[var(--ink-muted)]">
                    {t('taskDrawer.emptyTitle')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeTopic.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex flex-col',
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      )}
                    >
                      <div
                        className={cn(
                          'max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-6',
                          msg.role === 'user'
                            ? 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                            : 'bg-[var(--surface-subtle)] text-[var(--ink-primary)] border border-[var(--border-hairline)]'
                        )}
                      >
                        {msg.role === 'assistant' ? (
                          <MarkdownMessage content={msg.content} />
                        ) : (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={scrollEndRef} />
                </div>
              )}
            </div>

            {/* Bottom Composer matching image_0965562c.png */}
            <div className="shrink-0 p-3">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 shadow-sm">
                <textarea
                  rows={2}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={t('taskDrawer.placeholder')}
                  className="w-full resize-none bg-transparent px-1 text-[13px] leading-5 text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 min-w-0">
                    {/* Agent switcher popover (image_4110b028.png) */}
                    <div className="relative" ref={agentRef}>
                      <button
                        type="button"
                        onClick={() => setAgentMenuOpen((v) => !v)}
                        aria-label={t('taskDrawer.taskAgentLabel')}
                        aria-expanded={agentMenuOpen}
                        className="inline-flex h-7 items-center gap-1 rounded-lg px-1.5 text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                      >
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                          style={{ backgroundColor: activeAgent?.color ?? '#FF6700' }}
                        >
                          {(activeAgent?.name ?? 'A').slice(0, 1).toUpperCase()}
                        </span>
                        <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
                      </button>

                      {agentMenuOpen && (
                        <div className="popover-surface absolute start-0 bottom-full z-50 mb-2 w-56 max-h-60 overflow-y-auto rounded-xl p-1">
                          <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                            {t('taskDrawer.taskAgentLabel')}
                          </div>
                          {agents.map((agent) => (
                            <button
                              key={agent.id}
                              type="button"
                              onClick={() => {
                                setSelectedAgentId(agent.id);
                                setAgentMenuOpen(false);
                              }}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span
                                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
                                  style={{ backgroundColor: agent.color }}
                                >
                                  {agent.name.slice(0, 1).toUpperCase()}
                                </span>
                                <span className="truncate">{agent.name}</span>
                              </span>
                              {agent.id === activeAgent?.id && (
                                <Check className="h-3.5 w-3.5 text-[#FF6700] shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Web Search Off / Auto popover (image_818ff54e.png) */}
                    <div className="relative" ref={webRef}>
                      <button
                        type="button"
                        onClick={() => setWebMenuOpen((v) => !v)}
                        aria-label="Web search mode"
                        aria-expanded={webMenuOpen}
                        className={cn(
                          'inline-flex h-7 w-7 items-center justify-center rounded-lg transition',
                          webSearchMode === 'auto'
                            ? 'bg-blue-500/10 text-blue-600'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                        )}
                      >
                        <Globe className="h-4 w-4" strokeWidth={1.8} />
                      </button>

                      {webMenuOpen && (
                        <div className="popover-surface absolute start-0 bottom-full z-50 mb-2 w-60 rounded-xl p-1.5 space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setWebSearchMode('off');
                              setWebMenuOpen(false);
                            }}
                            className={cn(
                              'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-start transition',
                              webSearchMode === 'off'
                                ? 'bg-[var(--surface-hover)]'
                                : 'hover:bg-[var(--surface-hover)]'
                            )}
                          >
                            <GlobeLock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                            <div>
                              <div className="text-[12.5px] font-medium text-[var(--ink-primary)]">
                                {t('taskDrawer.webSearchOff')}
                              </div>
                              <div className="text-[11.5px] text-[var(--ink-muted)]">
                                {t('taskDrawer.webSearchOffDesc')}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setWebSearchMode('auto');
                              setWebMenuOpen(false);
                            }}
                            className={cn(
                              'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-start transition',
                              webSearchMode === 'auto'
                                ? 'bg-[var(--surface-hover)]'
                                : 'hover:bg-[var(--surface-hover)]'
                            )}
                          >
                            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
                            <div>
                              <div className="text-[12.5px] font-medium text-[var(--ink-primary)]">
                                {t('taskDrawer.webSearchAuto')}
                              </div>
                              <div className="text-[11.5px] text-[var(--ink-muted)]">
                                {t('taskDrawer.webSearchAutoDesc')}
                              </div>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    {/* Model picker with provider rail (image_b3229a30.png) */}
                    <div className="relative" ref={modelRef}>
                      <button
                        type="button"
                        onClick={() => setModelMenuOpen((v) => !v)}
                        aria-expanded={modelMenuOpen}
                        className="inline-flex h-7 max-w-[185px] items-center gap-1 rounded-lg px-2 text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <span dir="ltr" className="truncate font-mono text-[11.5px]">
                          {activeModel.label}
                        </span>
                        <ChevronDown className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
                      </button>

                      {modelMenuOpen && (
                        <div className="popover-surface absolute end-0 bottom-full z-50 mb-2 flex w-[300px] max-w-[85vw] overflow-hidden rounded-xl">
                          {/* Provider icon rail */}
                          <div className="flex w-11 shrink-0 flex-col items-center gap-1 border-e border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1.5">
                            <button
                              type="button"
                              onClick={() => setActiveProvider('all')}
                              title="All"
                              className={cn(
                                'flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-semibold transition',
                                activeProvider === 'all'
                                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]'
                              )}
                            >
                              All
                            </button>
                            {providers.map((provider) => (
                              <button
                                key={provider}
                                type="button"
                                onClick={() => setActiveProvider(provider)}
                                title={provider}
                                className={cn(
                                  'flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-semibold transition',
                                  activeProvider === provider
                                    ? 'bg-[var(--surface-card)] text-[#FF6700] shadow-sm'
                                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]'
                                )}
                              >
                                {provider.slice(0, 2).toUpperCase()}
                              </button>
                            ))}
                          </div>

                          {/* Model search + list */}
                          <div className="flex-1 min-w-0">
                            <div className="border-b border-[var(--border-hairline)] p-2">
                              <input
                                type="text"
                                autoFocus
                                value={modelQuery}
                                onChange={(e) => setModelQuery(e.target.value)}
                                placeholder={t('taskDrawer.searchModelsPlaceholder')}
                                className="w-full bg-transparent px-1 text-[12px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                              />
                            </div>
                            <div className="max-h-56 overflow-y-auto p-1">
                              {filteredModels.map((model) => (
                                <button
                                  key={model.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedModelId(model.id);
                                    setModelMenuOpen(false);
                                  }}
                                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                                >
                                  <span className="truncate">{model.label}</span>
                                  {model.id === activeModel.id && (
                                    <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6700]" />
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!draft.trim()}
                      onClick={handleSend}
                      aria-label={t('taskDrawer.sendAria')}
                      className={cn(
                        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FF6700] text-white transition',
                        draft.trim() ? 'hover:bg-[#e85d00]' : 'opacity-45 cursor-not-allowed'
                      )}
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
