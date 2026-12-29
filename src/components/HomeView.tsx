import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, RefreshCw, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_MODELS } from '../data/seedData';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { getArabicGreeting } from '../utils/workspaceLogic';
import { AxozLogo } from './BrandMarks';
import { ComposerCard } from './ComposerCard';
import { MarkdownMessage } from './MarkdownMessage';

export function HomeView() {
  const {
    agents,
    activeAgentId,
    conversations,
    activeConversationId,
    isGenerating,
    settings,
    startNewChat,
    regenerateLastReply,
  } = useWorkspaceStore();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeAgent = agents.find((a) => a.id === activeAgentId) ?? agents[0];
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  const greeting = getArabicGreeting(new Date().getHours());

  useEffect(() => {
    if (activeConversation) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeConversation?.messages.length, isGenerating]);

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  // Active Conversation Thread View
  if (activeConversation) {
    const modelLabel =
      DEFAULT_MODELS.find((m) => m.id === activeConversation.modelId)?.label ??
      activeConversation.modelId;

    return (
      <div className="flex h-full flex-col">
        {/* Minimal Conversation Header */}
        <header className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pr-14 pl-4 py-3 sm:pr-14 sm:pl-6 lg:pr-8 lg:pl-14">
          <div className="flex min-w-0 items-center gap-2.5">
            <AxozLogo color={activeAgent.color} size="xs" animated />
            <h1 className="truncate font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
              {activeConversation.title}
            </h1>
            <span className="hidden text-[12px] text-[var(--ink-muted)] sm:inline" aria-hidden="true">
              ·
            </span>
            <span dir="ltr" className="hidden font-mono text-[11.5px] text-[var(--ink-muted)] sm:inline">
              {modelLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={startNewChat}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--surface-active)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>محادثة جديدة</span>
          </button>
        </header>

        {/* Scrollable Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-[740px] space-y-6">
            <AnimatePresence initial={false}>
              {activeConversation.messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLastAssistant =
                  !isUser && idx === activeConversation.messages.length - 1;
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={isUser ? 'flex justify-start' : 'flex items-start gap-3'}
                  >
                    {!isUser && (
                      <AxozLogo color={activeAgent.color} size="sm" animated className="mt-0.5" />
                    )}

                    <div
                      className={
                        isUser
                          ? 'max-w-[85%] rounded-2xl bg-[var(--surface-active)] px-4 py-3 text-[14.5px] leading-relaxed text-[var(--ink-primary)]'
                          : 'min-w-0 flex-1'
                      }
                    >
                      {isUser ? (
                        <div>
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
                              {msg.attachments.map((att) => (
                                <span key={att.id}>
                                  مرفق: {att.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="mb-1 flex items-center gap-2 text-[12px] text-[var(--ink-muted)]">
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {activeAgent.name}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr" className="font-mono text-[11px]">
                              {msg.modelId}
                            </span>
                          </div>
                          <MarkdownMessage content={msg.content} />
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                            >
                              {copiedId === msg.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>{copiedId === msg.id ? 'تم النسخ' : 'نسخ'}</span>
                            </button>
                            {isLastAssistant && !isGenerating && (
                              <button
                                type="button"
                                onClick={regenerateLastReply}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>إعادة التوليد</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {isGenerating && (
              <div className="flex items-center gap-3 text-[13px] text-[var(--ink-muted)]">
                <AxozLogo color={activeAgent.color} size="sm" animated />
                <span>جارٍ إعداد الإجابة...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Sticky Bottom Composer */}
        <div className="px-4 pb-5 pt-2 sm:px-8">
          <div className="mx-auto max-w-[740px]">
            <ComposerCard compact />
          </div>
        </div>
      </div>
    );
  }

  // Calm Centered Hero View (Exact match to attached screenshot)
  return (
    <div className="flex h-full flex-col items-center justify-center px-4 py-12 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[710px]"
      >
        {/* Greeting + Mascot Row positioned directly above the Composer */}
        <div className="relative flex items-end justify-between gap-4 px-1">
          {/* Right side (RTL start): Agent name lockup + Greeting headline */}
          <div className="pb-3.5 text-right">
            <div className="mb-1.5 inline-flex items-center gap-2">
              <AxozLogo color={activeAgent.color} size="xs" animated />
              <span className="font-display text-[13px] font-semibold text-[var(--ink-primary)]">
                {activeAgent.name}
              </span>
            </div>
            <h1 className="font-display text-[24px] sm:text-[26px] font-semibold leading-tight tracking-[-0.015em] text-[var(--ink-primary)]">
              {greeting}
            </h1>
          </div>

          {/* Left side (RTL end): Speech bubble + peeking large mascot */}
          <div className="flex items-end gap-3 pl-0">
            {settings.showMascotBubble && (
              <motion.div
                initial={{ opacity: 0, x: -8, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="mb-9 hidden rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2 text-[12.5px] text-[var(--ink-secondary)] shadow-[0_4px_14px_rgba(20,18,14,0.04)] sm:block whitespace-nowrap"
              >
                {activeAgent.greetingHint}
              </motion.div>
            )}

            <div className="-mb-[34px] z-0">
              <AxozLogo color={activeAgent.color} size="hero" animated />
            </div>
          </div>
        </div>

        {/* Central Composer Card */}
        <ComposerCard />
      </motion.div>
    </div>
  );
}
