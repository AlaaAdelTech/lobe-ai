/**
 * @file src/features/inbox/components/InboxPrimitives.tsx
 * @description Shared UI primitives for the Omnichannel Inbox module:
 * channel badges, status/priority pills, avatars, modal shell, and the required
 * AI agent attribution badge showing "إجنت" + agent name + responsible employee name.
 */

import { useEffect, useState, type ReactNode } from 'react';
import {
  Bot,
  Globe,
  Instagram,
  Mail,
  MessageCircle,
  Send,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../../utils/cn';
import {
  CONVERSATION_STATUS_META,
  getChannelMeta,
} from '../inboxLogic';
import type { ConversationStatus, InboxChannelId } from '../types';

export function ChannelIcon({
  channel,
  className = 'h-3.5 w-3.5',
}: {
  channel: InboxChannelId;
  className?: string;
}) {
  switch (channel) {
    case 'whatsapp':
      return <MessageCircle className={className} style={{ color: '#16a34a' }} />;
    case 'instagram':
      return <Instagram className={className} style={{ color: '#e1306c' }} />;
    case 'telegram':
      return <Send className={className} style={{ color: '#0088cc' }} />;
    case 'email':
      return <Mail className={className} style={{ color: '#6366f1' }} />;
    case 'webchat':
    default:
      return <Globe className={className} style={{ color: '#FF6700' }} />;
  }
}

export function ChannelBadge({
  channel,
  subtle = false,
}: {
  channel: InboxChannelId;
  subtle?: boolean;
}) {
  const meta = getChannelMeta(channel);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md text-[11px] font-medium whitespace-nowrap',
        subtle ? 'text-[var(--ink-secondary)]' : cn('px-2 py-0.5', meta.bgClass, meta.textClass)
      )}
    >
      <ChannelIcon channel={channel} className="h-3 w-3 shrink-0" />
      <span>{meta.labelAr}</span>
    </span>
  );
}

export function StatusDotLabel({ status }: { status: ConversationStatus }) {
  const meta = CONVERSATION_STATUS_META[status];
  return (
    <span className={cn('inline-flex items-center gap-1 text-[11px] font-medium', meta.textClass)}>
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{meta.labelAr}</span>
    </span>
  );
}

export function CustomerAvatar({
  name,
  color = '#FF6700',
  size = 'md',
  avatarUrl,
  sourceChannel,
  showChannelBadge = false,
}: {
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  avatarUrl?: string | null;
  sourceChannel?: InboxChannelId | null;
  showChannelBadge?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const initial = (name.trim().charAt(0) || 'ع').toUpperCase();
  const dims =
    size === 'xs'
      ? 'h-6 w-6 text-[11px]'
      : size === 'sm'
        ? 'h-8 w-8 text-[12px]'
        : size === 'lg'
          ? 'h-12 w-12 text-[18px]'
          : 'h-9 w-9 text-[13.5px]';
  const showImage = Boolean(avatarUrl && !imgFailed);
  const badgeTitle = sourceChannel
    ? `صورة مسحوبة تلقائياً من ${getChannelMeta(sourceChannel).labelAr}`
    : undefined;

  return (
    <span className="relative inline-flex shrink-0" title={badgeTitle}>
      {showImage ? (
        <img
          src={avatarUrl!}
          alt={name}
          onError={() => setImgFailed(true)}
          className={cn(
            'rounded-full object-cover shadow-sm ring-1 ring-[var(--border-hairline)]',
            dims
          )}
        />
      ) : (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full font-semibold text-white shadow-sm',
            dims
          )}
          style={{ backgroundColor: color }}
          aria-hidden="true"
        >
          {initial}
        </span>
      )}
      {showChannelBadge && sourceChannel && size !== 'xs' && (
        <span
          className="absolute -bottom-0.5 -end-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--surface-card)] ring-1 ring-[var(--border-hairline)] shadow-sm"
          aria-label={badgeTitle}
        >
          <ChannelIcon channel={sourceChannel} className="h-2.5 w-2.5" />
        </span>
      )}
    </span>
  );
}

/**
 * Required badge rendered inside chat whenever an AI agent sends a customer reply.
 * Strictly displays English "Agent - <EmployeeName>" without exposing the internal agent name.
 */
export function AgentAttributionBadge({
  responsibleMemberName,
}: {
  responsibleMemberName: string;
}) {
  const cleanName = responsibleMemberName.trim() || 'Team';
  return (
    <div className="mb-1 inline-flex items-center gap-1.5 text-[11px]">
      <span
        dir="ltr"
        className="inline-flex items-center gap-1 rounded-md bg-[#FF6700]/12 px-2 py-0.5 font-semibold text-[#FF6700]"
      >
        <Bot className="h-3 w-3 shrink-0" />
        <span>Agent - {cleanName}</span>
      </span>
    </div>
  );
}

export function InboxModalShell({
  open,
  title,
  description,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  maxWidth?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/30 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cn(
              'relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl',
              maxWidth
            )}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
              <div>
                <h2 className="font-display text-[16px] font-bold text-[var(--ink-primary)]">
                  {title}
                </h2>
                {description && (
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
