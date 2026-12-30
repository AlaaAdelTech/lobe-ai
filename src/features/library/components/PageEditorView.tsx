/**
 * @file src/features/library/components/PageEditorView.tsx
 * @description Rich document page editor with header toolbar, Share popover, More menu,
 * Find-in-page bar, Version history modal, slash commands, and resizable/collapsible Page agent drawer.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Code2,
  Copy,
  Download,
  FileText,
  Globe,
  Heading1,
  Heading2,
  History,
  Info,
  Link2,
  List,
  ListTodo,
  Lock,
  Minus,
  MoreHorizontal,
  PanelRightClose,
  Plus,
  Quote,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { DEFAULT_MODELS } from '../../../data/seedData';
import type { Agent } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import { AxozLogo, ModelGlyph } from '../../../components/BrandMarks';
import {
  applySlashSnippetAtCursor,
  detectSlashTrigger,
  exportDocAsFormat,
  formatShortClockOrDate,
} from '../libraryLogic';
import { useResizablePane } from '../hooks/useResizablePane';
import type { DocVisibility, LibraryDoc, PageAgentTopic } from '../types';
import { ResizablePaneHandle } from './ResizablePaneHandle';

interface PageEditorViewProps {
  doc: LibraryDoc;
  agents: Agent[];
  topics: PageAgentTopic[];
  isRtl: boolean;
  locale: 'ar' | 'en';
  drawerOpen: boolean;
  drawerWidth: number;
  onDrawerOpenChange: (open: boolean) => void;
  onDrawerWidthChange: (width: number) => void;
  onBack: () => void;
  onUpdateDoc: (docId: string, partial: Partial<LibraryDoc>) => void;
  onToggleFavorite: (docId: string) => void;
  onDuplicateDoc: (docId: string) => void;
  onDeleteDoc: (docId: string) => void;
  onRestoreVersion: (docId: string, versionId: string) => void;
  onSendAgentMessage: (payload: { docId: string; topicId: string | null; prompt: string; locale: 'ar' | 'en' }) => void;
  onCreateAgentTopic: (docId: string) => string;
  onConnectMarket: () => void;
  onToast: (message: string) => void;
}

export function PageEditorView({
  doc,
  agents,
  topics,
  isRtl,
  locale,
  drawerOpen,
  drawerWidth,
  onDrawerOpenChange,
  onDrawerWidthChange,
  onBack,
  onUpdateDoc,
  onToggleFavorite,
  onDuplicateDoc,
  onDeleteDoc,
  onRestoreVersion,
  onSendAgentMessage,
  onCreateAgentTopic,
  onConnectMarket,
  onToast,
}: PageEditorViewProps) {
  const { t } = useTranslation();

  // Header popover states
  const [shareOpen, setShareOpen] = useState(false);
  const [visMenuOpen, setVisMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [askTooltipOpen, setAskTooltipOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');

  // Editor states
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashTriggerIndex, setSlashTriggerIndex] = useState<number | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  // Page agent states
  const [promptSetIdx, setPromptSetIdx] = useState(0);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [agentPrompt, setAgentPrompt] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState(agents[0]?.id ?? 'axoz');
  const [selectedModelId, setSelectedModelId] = useState(DEFAULT_MODELS[0]?.id ?? 'deepseek-v4.1-flash:free');
  const [webEnabled, setWebEnabled] = useState(true);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [agentPickerOpen, setAgentPickerOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);

  const shareRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastCursorPosRef = useRef<number>(0);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const agentScrollRef = useRef<HTMLDivElement>(null);
  const agentPickerRef = useRef<HTMLDivElement>(null);
  const modelPickerRef = useRef<HTMLDivElement>(null);

  const docTopics = useMemo(() => topics.filter((topic) => topic.docId === doc.id), [topics, doc.id]);
  const activeTopic = useMemo(
    () => docTopics.find((topic) => topic.id === activeTopicId) ?? docTopics[0] ?? null,
    [docTopics, activeTopicId]
  );

  // Sync active topic and focus/select title when opening a fresh blank document
  useEffect(() => {
    setActiveTopicId(docTopics[0]?.id ?? null);
    setSlashOpen(false);
    setSlashTriggerIndex(null);
    setFindOpen(false);
    setFindQuery('');
    setSavedFlag(false);
    const isFreshDefaultDoc =
      doc.content === '' &&
      (doc.title.trim() === '' || doc.title === 'Untitled' || doc.title === 'بدون عنوان');
    if (isFreshDefaultDoc) {
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
        titleInputRef.current?.select();
      });
    }
  }, [doc.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll agent messages to latest
  useEffect(() => {
    if (agentScrollRef.current && activeTopic?.messages.length) {
      agentScrollRef.current.scrollTop = agentScrollRef.current.scrollHeight;
    }
  }, [activeTopic?.messages.length]);

  // Close popovers on outside click
  useEffect(() => {
    function onOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (shareRef.current && !shareRef.current.contains(target)) {
        setShareOpen(false);
        setVisMenuOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
        setExportOpen(false);
      }
      if (agentPickerRef.current && !agentPickerRef.current.contains(target)) {
        setAgentPickerOpen(false);
      }
      if (modelPickerRef.current && !modelPickerRef.current.contains(target)) {
        setModelPickerOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+] toggles Page agent, Alt+F toggles favorite, Ctrl/Cmd+F toggles Find in page
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === ']') {
        event.preventDefault();
        onDrawerOpenChange(!drawerOpen);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setFindOpen(true);
      }
      if (event.altKey && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        onToggleFavorite(doc.id);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc.id, drawerOpen, onDrawerOpenChange, onToggleFavorite]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Resizable & snap-collapsible Page agent drawer
  const { isDragging: isAgentDragging, startResize: startAgentResize, resetWidth: resetAgentWidth } =
    useResizablePane({
      width: drawerWidth,
      collapsed: !drawerOpen,
      onWidthChange: onDrawerWidthChange,
      onCollapsedChange: (collapsed) => onDrawerOpenChange(!collapsed),
      side: 'inline-end',
      isRtl,
      minWidth: 290,
      maxWidth: 560,
      defaultWidth: 360,
      collapseThreshold: 190,
    });

  const markSavedTransient = () => {
    setSavedFlag(true);
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  };

  const handleTitleChange = (value: string) => {
    onUpdateDoc(doc.id, { title: value });
    markSavedTransient();
  };

  const handleContentChange = (value: string, cursorPos?: number) => {
    const safeCursor = cursorPos ?? value.length;
    lastCursorPosRef.current = safeCursor;
    onUpdateDoc(doc.id, { content: value });
    markSavedTransient();
    const triggerIdx = detectSlashTrigger(value, safeCursor);
    if (triggerIdx >= 0) {
      setSlashTriggerIndex(triggerIdx);
      setSlashOpen(true);
    } else if (slashOpen) {
      setSlashOpen(false);
      setSlashTriggerIndex(null);
    }
  };

  const applySlashCommand = (snippet: string, isAiAction?: 'continue' | 'summarize') => {
    const activeTrigger = slashTriggerIndex;
    const cursorPos = lastCursorPosRef.current;
    setSlashOpen(false);
    setSlashTriggerIndex(null);

    const stripped =
      activeTrigger !== null
        ? applySlashSnippetAtCursor({
            text: doc.content,
            triggerIndex: activeTrigger,
            cursorPos,
            snippet: '',
          }).nextText
        : doc.content;

    if (isAiAction === 'continue') {
      onDrawerOpenChange(true);
      onSendAgentMessage({
        docId: doc.id,
        topicId: activeTopic?.id ?? null,
        prompt:
          locale === 'ar'
            ? `أكمل كتابة هذا المستند بعنوان "${doc.title.trim() || 'بدون عنوان'}" بأسلوب واضح ومرتب.`
            : `Continue writing this document titled "${doc.title.trim() || 'Untitled'}" cleanly.`,
        locale,
      });
      onUpdateDoc(doc.id, { content: stripped });
      return;
    }

    if (isAiAction === 'summarize') {
      onDrawerOpenChange(true);
      onSendAgentMessage({
        docId: doc.id,
        topicId: activeTopic?.id ?? null,
        prompt:
          locale === 'ar'
            ? 'لخّص هذه الصفحة في 5 نقاط مركزة.'
            : 'Summarize this page in 5 concise bullet points.',
        locale,
      });
      onUpdateDoc(doc.id, { content: stripped });
      return;
    }

    const { nextText, nextCursor } = applySlashSnippetAtCursor({
      text: doc.content,
      triggerIndex: activeTrigger,
      cursorPos,
      snippet,
    });
    onUpdateDoc(doc.id, { content: nextText });
    lastCursorPosRef.current = nextCursor;
    markSavedTransient();
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const copyShareLink = async () => {
    const fakeShareUrl = `${window.location.origin}${window.location.pathname}#library-doc-${doc.id}`;
    try {
      await navigator.clipboard.writeText(fakeShareUrl);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
    onToast(t('libraryModule.editor.linkCopied'));
  };

  const handleExport = (format: 'markdown' | 'html' | 'txt') => {
    const file = exportDocAsFormat(doc, format);
    const blob = new Blob([file.body], { type: file.mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.filename;
    anchor.click();
    URL.revokeObjectURL(url);
    setMoreOpen(false);
    setExportOpen(false);
  };

  const handleSendAgent = (customPrompt?: string) => {
    const clean = (customPrompt ?? agentPrompt).trim();
    if (!clean) return;
    onSendAgentMessage({
      docId: doc.id,
      topicId: activeTopic?.id ?? null,
      prompt: clean,
      locale,
    });
    setAgentPrompt('');
  };

  const promptSets = t('libraryModule.pageAgent.promptSets', { returnObjects: true }) as Array<
    Array<{ title: string; desc: string }>
  >;
  const currentPrompts = promptSets[promptSetIdx % promptSets.length] ?? [];
  const selectedAgent = agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  const selectedModel = DEFAULT_MODELS.find((m) => m.id === selectedModelId) ?? DEFAULT_MODELS[0];

  const findMatchCount = useMemo(() => {
    const needle = findQuery.trim().toLowerCase();
    if (!needle) return 0;
    const text = `${doc.title}\n${doc.content}`.toLowerCase();
    return text.split(needle).length - 1;
  }, [doc.title, doc.content, findQuery]);

  const slashItems = [
    { id: 'h1', label: t('libraryModule.editor.slashHeading1'), icon: Heading1, snippet: '# ' },
    { id: 'h2', label: t('libraryModule.editor.slashHeading2'), icon: Heading2, snippet: '## ' },
    { id: 'bullet', label: t('libraryModule.editor.slashBullet'), icon: List, snippet: '- ' },
    { id: 'todo', label: t('libraryModule.editor.slashTodo'), icon: ListTodo, snippet: '- [ ] ' },
    { id: 'quote', label: t('libraryModule.editor.slashQuote'), icon: Quote, snippet: '> ' },
    { id: 'code', label: t('libraryModule.editor.slashCode'), icon: Code2, snippet: '```\n\n```' },
    { id: 'hr', label: t('libraryModule.editor.slashDivider'), icon: Minus, snippet: '\n---\n' },
    {
      id: 'ai-cont',
      label: t('libraryModule.editor.slashAiContinue'),
      icon: Sparkles,
      snippet: '',
      aiAction: 'continue' as const,
    },
    {
      id: 'ai-sum',
      label: t('libraryModule.editor.slashAiSummarize'),
      icon: Wand2,
      snippet: '',
      aiAction: 'summarize' as const,
    },
  ];

  const lastEditedFormatted = formatShortClockOrDate(doc.updatedAt, locale);

  return (
    <div className="flex h-full min-w-0 overflow-hidden bg-[var(--surface-canvas)]">
      {/* Main Editor Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Editor Header Bar */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label={t('libraryModule.common.back')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
            </button>

            <span dir="auto" className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {doc.title.trim() || t('libraryModule.editor.titlePlaceholder')}
            </span>

            <button
              type="button"
              onClick={() => onToggleFavorite(doc.id)}
              aria-label={t('libraryModule.docMenu.addFavorite')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
            >
              <Star
                className={cn('h-3.5 w-3.5', doc.favorite && 'fill-amber-400 text-amber-500')}
                strokeWidth={1.8}
              />
            </button>

            <span className="hidden items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)] sm:inline-flex">
              <Cloud className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>
                {savedFlag ? t('libraryModule.editor.savedAgo') : t('libraryModule.editor.latestVersion')}
              </span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {/* Share button & popover */}
            <div className="relative" ref={shareRef}>
              <button
                type="button"
                onClick={() => setShareOpen((prev) => !prev)}
                aria-label={t('libraryModule.editor.share')}
                aria-expanded={shareOpen}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
                  shareOpen && 'border-[var(--border-hairline)] bg-[var(--surface-active)] text-[var(--ink-primary)]'
                )}
              >
                <Share2 className="h-4 w-4" strokeWidth={1.75} />
              </button>

              {shareOpen && (
                <div className="popover-surface absolute end-0 top-full z-50 mt-2 w-[308px] rounded-2xl p-4 space-y-3.5">
                  <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                    {t('libraryModule.editor.sharePage')}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] text-[var(--ink-secondary)]">
                        {t('libraryModule.editor.visibility')}
                      </span>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setVisMenuOpen((prev) => !prev)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          {doc.visibility === 'private' ? (
                            <Lock className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                          ) : (
                            <Globe className="h-3.5 w-3.5 text-[#1d78f2]" />
                          )}
                          <span>
                            {doc.visibility === 'private'
                              ? t('libraryModule.editor.private')
                              : t('libraryModule.editor.anyoneWithLink')}
                          </span>
                          <ChevronDown className="h-3 w-3 text-[var(--ink-muted)]" />
                        </button>

                        {visMenuOpen && (
                          <div className="popover-surface absolute end-0 top-full z-50 mt-1 w-48 rounded-xl p-1">
                            {(['private', 'link'] as DocVisibility[]).map((vis) => (
                              <button
                                key={vis}
                                type="button"
                                onClick={() => {
                                  onUpdateDoc(doc.id, { visibility: vis });
                                  setVisMenuOpen(false);
                                }}
                                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <span className="inline-flex items-center gap-2">
                                  {vis === 'private' ? (
                                    <Lock className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                                  ) : (
                                    <Globe className="h-3.5 w-3.5 text-[#1d78f2]" />
                                  )}
                                  <span>
                                    {vis === 'private'
                                      ? t('libraryModule.editor.private')
                                      : t('libraryModule.editor.anyoneWithLink')}
                                  </span>
                                </span>
                                {doc.visibility === vis && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="text-[11.5px] text-[var(--ink-muted)]">
                      {doc.visibility === 'private'
                        ? t('libraryModule.editor.privateDesc')
                        : t('libraryModule.editor.anyoneWithLinkDesc')}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                    <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                      {t('libraryModule.editor.views', { count: doc.views })}
                    </span>
                    <button
                      type="button"
                      onClick={copyShareLink}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3 text-[12px] font-medium text-white transition hover:bg-[#e85d00]"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span>{t('libraryModule.editor.copyLink')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* More "..." menu */}
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-label="More actions"
                aria-expanded={moreOpen}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
                  moreOpen && 'bg-[var(--surface-active)] text-[var(--ink-primary)]'
                )}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>

              {moreOpen && (
                <div className="popover-surface absolute end-0 top-full z-50 mt-2 w-60 rounded-2xl p-1.5 text-[12.5px]">
                  {/* Full width toggle */}
                  <button
                    type="button"
                    onClick={() => onUpdateDoc(doc.id, { fullWidth: !doc.fullWidth })}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span>{t('libraryModule.editor.fullWidth')}</span>
                    <span
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors',
                        doc.fullWidth ? 'bg-[#FF6700]' : 'bg-[var(--border-strong)]'
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 inline-block h-4 w-4 rounded-full bg-white shadow transition-transform',
                          doc.fullWidth
                            ? isRtl
                              ? '-translate-x-4 me-0.5'
                              : 'translate-x-4 ms-0.5'
                            : isRtl
                              ? '-translate-x-0.5'
                              : 'translate-x-0.5'
                        )}
                      />
                    </span>
                  </button>

                  <div className="my-1 border-t border-[var(--border-hairline)]" />

                  <button
                    type="button"
                    onClick={() => {
                      onToggleFavorite(doc.id);
                      setMoreOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Star className={cn('h-3.5 w-3.5 text-[var(--ink-secondary)]', doc.favorite && 'fill-amber-400 text-amber-500')} />
                      <span>
                        {doc.favorite
                          ? t('libraryModule.docMenu.removeFavorite')
                          : t('libraryModule.docMenu.addFavorite')}
                      </span>
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">Alt F</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFindOpen(true);
                      setMoreOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Search className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                      <span>{t('libraryModule.editor.findInPage')}</span>
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">Ctrl F</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateDoc(doc.id);
                      setMoreOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <Copy className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    <span>{t('libraryModule.docMenu.duplicate')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      copyShareLink();
                      setMoreOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <Link2 className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    <span>{t('libraryModule.editor.copyLink')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setHistoryOpen(true);
                      setMoreOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    <History className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                    <span>{t('libraryModule.editor.versionHistory')}</span>
                  </button>

                  {/* Export submenu */}
                  <div
                    className="relative"
                    onMouseEnter={() => setExportOpen(true)}
                    onMouseLeave={() => setExportOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setExportOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Download className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                        <span>{t('libraryModule.editor.export')}</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)] rtl:rotate-180" />
                    </button>

                    {exportOpen && (
                      <div className="popover-surface absolute end-full top-0 z-50 me-1 w-36 rounded-xl p-1">
                        {(['markdown', 'html', 'txt'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => handleExport(fmt)}
                            className="flex w-full items-center rounded-lg px-2.5 py-1.5 text-start text-[12px] font-medium uppercase text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                          >
                            {fmt === 'markdown' ? 'Markdown (.md)' : fmt === 'html' ? 'HTML (.html)' : 'Text (.txt)'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="my-1 border-t border-[var(--border-hairline)]" />

                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onDeleteDoc(doc.id);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-rose-600 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t('libraryModule.docMenu.delete')}</span>
                  </button>

                  <div className="mt-1 border-t border-[var(--border-hairline)] px-2.5 pt-2 pb-1 text-[11px] text-[var(--ink-muted)] tabular-nums">
                    {t('libraryModule.editor.lastEdited', { date: lastEditedFormatted })}
                  </div>
                </div>
              )}
            </div>

            {/* Ask Axoz AI / Page agent toggle button with tooltip */}
            <div
              className="relative"
              onMouseEnter={() => setAskTooltipOpen(true)}
              onMouseLeave={() => setAskTooltipOpen(false)}
            >
              <button
                type="button"
                onClick={() => onDrawerOpenChange(!drawerOpen)}
                aria-label={t('libraryModule.editor.askAi')}
                aria-pressed={drawerOpen}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg transition',
                  drawerOpen
                    ? 'bg-[#FF6700]/12 text-[#FF6700]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              </button>

              {askTooltipOpen && (
                <div className="popover-surface pointer-events-none absolute end-0 top-full z-50 mt-2 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11.5px] text-[var(--ink-primary)] whitespace-nowrap">
                  <span>{t('libraryModule.editor.askAi')}</span>
                  <span className="rounded bg-[var(--surface-active)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                    {t('libraryModule.editor.askAiShortcut')}
                  </span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Inline Find-in-page bar */}
        <AnimatePresence>
          {findOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]"
            >
              <div className="flex items-center gap-2 px-4 py-2">
                <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  autoFocus
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                  placeholder={t('libraryModule.editor.findPlaceholder')}
                  className="flex-1 bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                {findQuery.trim() && (
                  <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                    {findMatchCount}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFindOpen(false);
                    setFindQuery('');
                  }}
                  aria-label={t('libraryModule.common.close')}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Editor Canvas */}
        <div className="relative flex-1 overflow-y-auto px-6 py-10 sm:px-12">
          <div
            className={cn(
              'mx-auto w-full transition-[max-width] duration-200',
              doc.fullWidth ? 'max-w-none' : 'max-w-[740px]'
            )}
          >
            <input
              ref={titleInputRef}
              type="text"
              dir="auto"
              value={doc.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder={t('libraryModule.editor.titlePlaceholder')}
              className="w-full bg-transparent font-display text-[32px] font-bold leading-tight tracking-tight text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none"
            />

            <div className="group/body relative mt-5">
              {/* Subtle margin quick-insert button matching reference blank/filled editor */}
              <button
                type="button"
                onClick={() => {
                  const cursor = textareaRef.current?.selectionStart ?? doc.content.length;
                  lastCursorPosRef.current = cursor;
                  setSlashTriggerIndex(null);
                  setSlashOpen((prev) => !prev);
                }}
                aria-label={t('libraryModule.editor.insertBlockAria')}
                aria-expanded={slashOpen}
                className="absolute -start-9 top-0.5 hidden h-6 w-6 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] sm:inline-flex"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <textarea
                ref={textareaRef}
                dir="auto"
                value={doc.content}
                onChange={(e) => handleContentChange(e.target.value, e.target.selectionStart)}
                onClick={(e) => {
                  lastCursorPosRef.current = e.currentTarget.selectionStart;
                }}
                onKeyUp={(e) => {
                  lastCursorPosRef.current = e.currentTarget.selectionStart;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && slashOpen) {
                    setSlashOpen(false);
                    setSlashTriggerIndex(null);
                  }
                }}
                placeholder={t('libraryModule.editor.placeholder')}
                rows={18}
                className="min-h-[55vh] w-full resize-none bg-transparent text-[15px] leading-[1.75] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/80 focus:outline-none"
              />

              {/* Slash Command Menu */}
              {slashOpen && (
                <div className="popover-surface absolute start-0 top-10 z-40 w-60 rounded-2xl p-1.5">
                  <div className="flex items-center justify-between px-2.5 py-1 text-[10.5px] font-semibold tracking-wider text-[var(--ink-muted)]">
                    <span>/</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSlashOpen(false);
                        setSlashTriggerIndex(null);
                      }}
                      className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto space-y-0.5">
                    {slashItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => applySlashCommand(item.snippet, item.aiAction)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-start text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              item.aiAction ? 'text-[#FF6700]' : 'text-[var(--ink-secondary)]'
                            )}
                            strokeWidth={1.75}
                          />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Resizable Page Agent Split Drawer */}
      <AnimatePresence initial={false}>
        {drawerOpen && (
          <>
            <ResizablePaneHandle
              position="end"
              isDragging={isAgentDragging}
              onPointerDown={startAgentResize}
              onDoubleClick={resetAgentWidth}
              ariaLabel={t('libraryModule.common.resizeSidebar')}
            />
            <motion.aside
              initial={{ opacity: 0, x: isRtl ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isRtl ? -20 : 20 }}
              transition={{ duration: isAgentDragging ? 0 : 0.18 }}
              style={{ width: drawerWidth }}
              className="fixed inset-y-0 end-0 z-40 flex max-w-[92vw] shrink-0 flex-col border-s border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl lg:static lg:z-10 lg:shadow-none"
            >
              {/* Drawer Header */}
              <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-3.5">
                <span className="truncate text-[13px] font-semibold text-[var(--ink-secondary)]">
                  {activeTopic?.title ?? t('libraryModule.pageAgent.topic')}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      const id = onCreateAgentTopic(doc.id);
                      setActiveTopicId(id);
                    }}
                    aria-label={t('libraryModule.common.newTab')}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDrawerOpenChange(false)}
                    aria-label={t('libraryModule.common.close')}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <PanelRightClose className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              <div ref={agentScrollRef} className="flex-1 overflow-y-auto px-4 py-4">
                {!activeTopic || activeTopic.messages.length === 0 ? (
                  <div className="flex min-h-full flex-col justify-end gap-4 pb-2">
                    <div className="flex flex-col items-start gap-2">
                      <AxozLogo color={selectedAgent?.color ?? '#FF6700'} size="md" />
                      <h3 className="font-display text-[19px] font-bold text-[var(--ink-primary)]">
                        {t('libraryModule.pageAgent.title')}
                      </h3>
                    </div>

                    <div className="space-y-2">
                      {currentPrompts.map((prompt) => (
                        <button
                          key={prompt.title}
                          type="button"
                          onClick={() => handleSendAgent(prompt.title)}
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-start transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
                        >
                          <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                            {prompt.title}
                          </div>
                          <div className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--ink-muted)]">
                            {prompt.desc}
                          </div>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPromptSetIdx((prev) => prev + 1)}
                      className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{t('libraryModule.pageAgent.switchPrompts')}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeTopic.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          'rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed',
                          msg.role === 'user'
                            ? 'ms-6 bg-[var(--surface-active)] text-[var(--ink-primary)]'
                            : 'me-2 border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
                        )}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        {msg.role === 'assistant' && msg.suggestedContent && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateDoc(doc.id, { content: msg.suggestedContent });
                              onToast(t('libraryModule.pageAgent.appliedToast'));
                            }}
                            className="mt-2.5 inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[11.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                          >
                            <FileText className="h-3 w-3 text-[#FF6700]" />
                            <span>{t('libraryModule.pageAgent.applyToPage')}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Dismissible Info Banner */}
              {!bannerDismissed && (
                <div className="mx-3 mb-2.5 flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/75 p-3 text-[12px] text-[var(--ink-primary)] dark:border-blue-500/25 dark:bg-blue-500/10">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1d78f2]" />
                  <p className="flex-1 leading-snug text-[var(--ink-secondary)]">
                    {t('libraryModule.pageAgent.bannerText')}
                  </p>
                  <button
                    type="button"
                    onClick={onConnectMarket}
                    className="shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                  >
                    {t('libraryModule.pageAgent.connectMarket')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerDismissed(true)}
                    aria-label={t('libraryModule.common.close')}
                    className="shrink-0 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Bottom Composer */}
              <div className="shrink-0 px-3 pb-3">
                <div className="composer-surface rounded-2xl p-2.5">
                  <textarea
                    rows={2}
                    dir={isRtl ? 'rtl' : 'ltr'}
                    value={agentPrompt}
                    onChange={(e) => setAgentPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendAgent();
                      }
                    }}
                    placeholder={t('libraryModule.pageAgent.placeholder')}
                    className="w-full resize-none bg-transparent px-1 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                  />

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {/* Agent picker */}
                      <div className="relative" ref={agentPickerRef}>
                        <button
                          type="button"
                          onClick={() => setAgentPickerOpen((prev) => !prev)}
                          aria-label={selectedAgent?.name}
                          className="inline-flex h-7 items-center gap-1 rounded-lg px-1.5 hover:bg-[var(--surface-hover)]"
                        >
                          <AxozLogo color={selectedAgent?.color ?? '#FF6700'} size="xs" />
                        </button>
                        {agentPickerOpen && (
                          <div className="popover-surface absolute bottom-full start-0 z-50 mb-1.5 w-44 rounded-xl p-1">
                            {agents.map((ag) => (
                              <button
                                key={ag.id}
                                type="button"
                                onClick={() => {
                                  setSelectedAgentId(ag.id);
                                  setAgentPickerOpen(false);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <AxozLogo color={ag.color} size="xs" />
                                <span className="truncate">{ag.name}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Web search toggle */}
                      <button
                        type="button"
                        onClick={() => setWebEnabled((prev) => !prev)}
                        aria-label="Web search"
                        className={cn(
                          'inline-flex h-7 w-7 items-center justify-center rounded-lg transition',
                          webEnabled
                            ? 'bg-blue-500/12 text-[#1d78f2]'
                            : 'text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]'
                        )}
                      >
                        <Globe className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Model selector */}
                      <div className="relative" ref={modelPickerRef}>
                        <button
                          type="button"
                          onClick={() => setModelPickerOpen((prev) => !prev)}
                          className="inline-flex h-7 max-w-[140px] items-center gap-1 rounded-lg px-2 text-[11.5px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                        >
                          <ModelGlyph glyph={selectedModel.glyph} className="h-3.5 w-3.5" />
                          <span className="truncate">{selectedModel.label}</span>
                          <ChevronDown className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" />
                        </button>
                        {modelPickerOpen && (
                          <div className="popover-surface absolute bottom-full end-0 z-50 mb-1.5 w-52 rounded-xl p-1">
                            {DEFAULT_MODELS.slice(0, 5).map((model) => (
                              <button
                                key={model.id}
                                type="button"
                                onClick={() => {
                                  setSelectedModelId(model.id);
                                  setModelPickerOpen(false);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                              >
                                <ModelGlyph glyph={model.glyph} className="h-3.5 w-3.5" />
                                <span className="truncate">{model.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSendAgent()}
                        disabled={!agentPrompt.trim()}
                        aria-label="Send"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF6700] text-white transition hover:bg-[#e85d00] disabled:opacity-45"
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

      {/* Version History Modal */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHistoryOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="popover-surface w-full max-w-md rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  {t('libraryModule.editor.versionHistory')}
                </h2>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {doc.versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                        {ver.title || t('libraryModule.editor.titlePlaceholder')}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                        {formatShortClockOrDate(ver.savedAt, locale)} · {ver.author}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreVersion(doc.id, ver.id);
                        setHistoryOpen(false);
                        onToast(t('libraryModule.editor.versionRestored'));
                      }}
                      className="shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      {t('libraryModule.editor.restoreVersion')}
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
