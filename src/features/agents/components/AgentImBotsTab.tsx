import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
  Webhook,
  X,
} from 'lucide-react';
import type { Agent } from '../../../types/workspace';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  getPersonalDeviceLabel,
  IM_BOT_CHANNELS,
  isImBotConnected,
  normalizeImBotsConfig,
  shouldShowPersonalDeviceBanner,
  toggleImBotConnection,
  validateWebhookCallbackUrl,
  type ImBotChannelCatalogItem,
  type ImBotChannelId,
} from '../agentsLogic';

interface AgentImBotsTabProps {
  agent: Agent;
  isAr: boolean;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onNotify: (message: string) => void;
}

/** Crisp brand glyphs matching the 13 messaging channels in 04-agents/11-im-bots-tab. */
function ChannelGlyph({ id }: { id: ImBotChannelId }) {
  switch (id) {
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden="true">
          <path
            fill="#5865F2"
            d="M19.27 5.33A17.9 17.9 0 0 0 14.85 4a.07.07 0 0 0-.07.03c-.19.34-.4.78-.55 1.13a16.5 16.5 0 0 0-4.96 0 11.4 11.4 0 0 0-.56-1.13.07.07 0 0 0-.07-.03 17.8 17.8 0 0 0-4.42 1.33.06.06 0 0 0-.03.03C1.42 9.57.64 13.68 1.02 17.74a.08.08 0 0 0 .03.05 18 18 0 0 0 5.42 2.74.08.08 0 0 0 .08-.03c.42-.57.79-1.17 1.11-1.8a.07.07 0 0 0-.04-.1 11.8 11.8 0 0 1-1.69-.8.07.07 0 0 1-.01-.12c.11-.09.23-.17.34-.26a.07.07 0 0 1 .08-.01c3.54 1.62 7.38 1.62 10.88 0a.07.07 0 0 1 .08.01c.11.09.22.18.34.26a.07.07 0 0 1-.01.12c-.54.32-1.1.59-1.69.8a.07.07 0 0 0-.04.1c.33.63.7 1.23 1.11 1.8a.07.07 0 0 0 .08.03 18 18 0 0 0 5.43-2.74.07.07 0 0 0 .03-.05c.45-4.69-.75-8.76-3.19-12.38a.06.06 0 0 0-.03-.03ZM8.68 15.27c-1.07 0-1.95-.98-1.95-2.18 0-1.2.86-2.18 1.95-2.18 1.1 0 1.96.99 1.95 2.18 0 1.2-.86 2.18-1.95 2.18Zm6.64 0c-1.07 0-1.95-.98-1.95-2.18 0-1.2.86-2.18 1.95-2.18 1.1 0 1.96.99 1.95 2.18 0 1.2-.86 2.18-1.95 2.18Z"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#26A5E4" />
          <path
            fill="#FFFFFF"
            d="M16.92 7.53c.16-.75-.26-1.05-.95-.78L6.26 10.5c-.66.26-.65.63-.11.8l2.49.78 5.77-3.64c.27-.17.52-.07.31.11l-4.67 4.22-.18 2.66c.26 0 .38-.12.52-.26l1.24-1.2 2.58 1.9c.48.26.82.13.94-.44l1.77-8.9Z"
          />
        </svg>
      );
    case 'slack':
      return (
        <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden="true">
          <path fill="#E01E5A" d="M6.2 14.3a2 2 0 1 1-2-2h2v2Zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5Z" />
          <path fill="#36C5F0" d="M9.2 6.2a2 2 0 1 1 2-2v2h-2Zm0 1a2 2 0 1 1 0 4h-5a2 2 0 1 1 0-4h5Z" />
          <path fill="#2EB67D" d="M17.3 9.2a2 2 0 1 1 2 2h-2v-2Zm-1 0a2 2 0 1 1-4 0v-5a2 2 0 1 1 4 0v5Z" />
          <path fill="#ECB22E" d="M14.3 17.3a2 2 0 1 1-2 2v-2h2Zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5Z" />
        </svg>
      );
    case 'feishu':
    case 'lark':
      return (
        <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden="true">
          <path fill="#00D6B9" d="M3.5 6.8 11.2 12l4.8-3.4c-3.8-2.3-7.9-2.8-12.5-1.8Z" />
          <path fill="#3370FF" d="M11.2 12 3.5 17.2c4.4 2.1 10.7 1.4 16.9-2.2-1.8-.8-3.9-1.9-4.4-6.4L11.2 12Z" />
          <path fill="#1456F0" d="m14.8 4.2-3.6 7.8 9.2 3c.2-5.4-2.1-9.2-5.6-10.8Z" opacity="0.88" />
        </svg>
      );
    case 'qq':
      return (
        <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden="true">
          <ellipse cx="12" cy="14" rx="5.5" ry="6.2" fill="#18181B" />
          <path fill="#18181B" d="M7.2 10.8c0-3.8 2.1-6.8 4.8-6.8s4.8 3 4.8 6.8c1.1 1.6 1.5 3.6 1 4.4-.4.6-1.1.3-1.4-.4-1 2.7-2.6 4.4-4.4 4.4s-3.4-1.7-4.4-4.4c-.3.7-1 1-1.4.4-.5-.8-.1-2.8 1-4.4Z" />
          <ellipse cx="12" cy="15.3" rx="3.4" ry="3.7" fill="#FFFFFF" />
          <path fill="#E53935" d="M7.4 11.7c2.9 1.2 6.3 1.2 9.2 0v1.9c-2.9 1.1-6.3 1.1-9.2 0v-1.9Z" />
          <ellipse cx="12" cy="10.2" rx="2.6" ry="1.2" fill="#F59E0B" />
          <circle cx="10.3" cy="8.1" r="1.2" fill="#FFFFFF" />
          <circle cx="13.7" cy="8.1" r="1.2" fill="#FFFFFF" />
          <circle cx="10.6" cy="8.2" r="0.55" fill="#18181B" />
          <circle cx="13.4" cy="8.2" r="0.55" fill="#18181B" />
        </svg>
      );
    case 'wechat':
      return (
        <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden="true">
          <ellipse cx="9.6" cy="10.3" rx="6.6" ry="5.5" fill="#07C160" />
          <path fill="#07C160" d="m6.2 14.7-.8 2.4 2.8-1.4z" />
          <circle cx="7.4" cy="9.4" r="0.85" fill="#FFFFFF" />
          <circle cx="11.6" cy="9.4" r="0.85" fill="#FFFFFF" />
          <ellipse cx="15.4" cy="14.2" rx="5.1" ry="4.2" fill="#2AD374" />
          <path fill="#2AD374" d="m18.5 17.5.7 1.9-2.3-1.1z" />
          <circle cx="13.8" cy="13.5" r="0.7" fill="#FFFFFF" />
          <circle cx="16.9" cy="13.5" r="0.7" fill="#FFFFFF" />
        </svg>
      );
    case 'line':
      return (
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" aria-hidden="true">
          <rect x="2" y="2.5" width="20" height="19" rx="5.5" fill="#06C755" />
          <path
            fill="#FFFFFF"
            d="M12 6.6c-3.6 0-6.5 2.3-6.5 5.1 0 2.5 2.3 4.6 5.4 5 .2.1.5.2.6.4l.1.8c0 .3.1.9.8.5s3.3-1.9 4.5-3.3c.9-.9 1.6-2 1.6-3.4 0-2.8-2.9-5.1-6.5-5.1Z"
          />
          <text
            x="12"
            y="13"
            textAnchor="middle"
            fontSize="3.8"
            fontWeight="700"
            fill="#06C755"
            fontFamily="system-ui, sans-serif"
          >
            LINE
          </text>
        </svg>
      );
    case 'wecom':
      return (
        <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden="true">
          <path
            fill="none"
            stroke="#2985FF"
            strokeWidth="2.1"
            d="M12 4.3c4.6 0 8.2 3 8.2 6.8 0 3.7-3.6 6.7-8.2 6.7-1.1 0-2.2-.2-3.2-.5L5.3 19l.8-3.1C4.9 14.6 3.8 13 3.8 11.1c0-3.8 3.6-6.8 8.2-6.8Z"
          />
          <circle cx="15.8" cy="14.5" r="2.2" fill="#2985FF" />
          <circle cx="18.8" cy="17.2" r="1.5" fill="#F59E0B" />
          <circle cx="13.5" cy="17.4" r="1.4" fill="#22C55E" />
        </svg>
      );
    case 'dingtalk':
      return (
        <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden="true">
          <path
            fill="#1677FF"
            d="M4.2 5.4c3.9 2.3 9.7 4 15.8 3.4-.5 2.4-2.1 4.2-4.6 5.1l2.4 1.3-6.6 5.4 1.3-4.6-2.4-.7c.3-1.4.8-2.3 1.7-3-3.6-.5-6.6-2.4-7.6-6.9Z"
          />
        </svg>
      );
    case 'webhook':
      return (
        <span className="inline-flex h-[22px] w-[22px] items-center justify-center text-[var(--ink-primary)]">
          <Webhook className="h-[20px] w-[20px]" strokeWidth={1.8} aria-hidden="true" />
        </span>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" aria-hidden="true">
          <circle cx="12" cy="11.6" r="8.2" fill="none" stroke="#25D366" strokeWidth="2.1" />
          <path fill="#25D366" d="m6.4 16.9-1.1 3.3 3.5-1.1z" />
          <path
            fill="#25D366"
            d="M9.6 8.3c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.1.3 0 .5.4.8 1.2 1.6 2.1 2.1.2.1.4.1.5 0l.6-.6c.2-.1.4-.2.6-.1l1.5.8c.2.1.3.3.3.5 0 .7-.5 1.5-1.3 1.7-.7.2-1.8.1-3.3-.8-1.5-.8-2.6-2.2-3.1-3.5-.4-1.2-.2-2.6.3-3.4Z"
          />
        </svg>
      );
    case 'imessage':
      return (
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#22C55E" />
          <path
            fill="#FFFFFF"
            d="M12 6.5c-3.5 0-6.3 2.3-6.3 5.1 0 1.6.9 3 2.3 3.9l-.7 2.2 2.4-1.3c.7.2 1.5.3 2.3.3 3.5 0 6.3-2.3 6.3-5.1S15.5 6.5 12 6.5Z"
          />
        </svg>
      );
  }
}

/**
 * Agent Settings — IM bots tab matching 04-agents/11-im-bots-tab:
 * optional personal-device warning banner with one-click cloud machine switch,
 * inline mascot heading, 3-column messaging channel grid (with Coming soon badges
 * on WhatsApp and iMessage), and a clean per-channel connection modal with zero
 * secret/API-key inputs.
 */
export function AgentImBotsTab({
  agent,
  isAr,
  onUpdateAgent,
  onNotify,
}: AgentImBotsTabProps) {
  const [selectedChannel, setSelectedChannel] = useState<ImBotChannelCatalogItem | null>(null);
  const [draftWebhookUrl, setDraftWebhookUrl] = useState('');
  const [webhookError, setWebhookError] = useState('');

  const imBotsConfig = useMemo(
    () => normalizeImBotsConfig(agent.imBotsConfig),
    [agent.imBotsConfig]
  );

  const showDeviceBanner = shouldShowPersonalDeviceBanner(agent.environment);
  const deviceLabel = getPersonalDeviceLabel(agent.environment, isAr);
  const SwitchArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const handleSwitchToCloud = () => {
    onUpdateAgent(agent.id, { environment: 'cloud' });
    onNotify(
      isAr
        ? 'تم التبديل إلى الآلة السحابية للتشغيل المتواصل 24/7'
        : 'Switched to cloud machine for 24/7 availability'
    );
  };

  const openChannelModal = (channel: ImBotChannelCatalogItem) => {
    if (channel.comingSoon) return;
    setSelectedChannel(channel);
    setDraftWebhookUrl(imBotsConfig.webhookUrl ?? '');
    setWebhookError('');
  };

  const handleToggleConnection = () => {
    if (!selectedChannel) return;
    const currentlyConnected = isImBotConnected(imBotsConfig, selectedChannel.id);

    if (!currentlyConnected && selectedChannel.id === 'webhook') {
      const check = validateWebhookCallbackUrl(draftWebhookUrl);
      if (!check.valid) {
        setWebhookError(
          isAr
            ? 'يرجى إدخال رابط HTTPS أو HTTP صالح.'
            : 'Please enter a valid http:// or https:// callback URL.'
        );
        return;
      }
      const next = toggleImBotConnection(
        { ...imBotsConfig, webhookUrl: check.normalized },
        selectedChannel.id,
        true
      );
      onUpdateAgent(agent.id, { imBotsConfig: next });
      onNotify(
        isAr ? 'تم ربط الويب هوك المخصص بالوكيل' : 'Custom Webhook connected'
      );
      setSelectedChannel(null);
      return;
    }

    const next = toggleImBotConnection(imBotsConfig, selectedChannel.id, !currentlyConnected);
    onUpdateAgent(agent.id, { imBotsConfig: next });
    const name = isAr ? selectedChannel.nameAr : selectedChannel.nameEn;
    onNotify(
      isAr
        ? !currentlyConnected
          ? `تم ربط ${name} بالوكيل ${agent.name}`
          : `تم فصل ${name} عن الوكيل ${agent.name}`
        : !currentlyConnected
          ? `Connected ${name} to ${agent.name}`
          : `Disconnected ${name} from ${agent.name}`
    );
    setSelectedChannel(null);
  };

  return (
    <div className="mx-auto max-w-[1060px] pb-12 pt-1">
      {/* Personal Device Warning Banner */}
      <AnimatePresence initial={false}>
        {showDeviceBanner && (
          <motion.section
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0, marginBottom: 0, overflow: 'hidden' }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-amber-200/80 bg-[#fffaf0] px-4 py-3.5 dark:border-amber-800/50 dark:bg-amber-950/25 sm:px-5"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
              <AlertTriangle
                className="mt-0.5 h-[18px] w-[18px] shrink-0 text-amber-500 sm:mt-0"
                strokeWidth={1.9}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                  {isAr
                    ? `يعمل على الجهاز الشخصي «${deviceLabel}»`
                    : `Running on personal device “${deviceLabel}”`}
                </h2>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {isAr
                    ? 'إذا دخل هذا الحاسوب في وضع السكون أو انقطع اتصاله، فلن تتمكن المهام المُشغّلة من استخدام الملفات أو الأوامر. بدّل إلى آلة سحابية لتوفّر مستمر 24/7.'
                    : 'If this computer sleeps or goes offline, triggered runs cannot use files or commands. Switch to a cloud machine for 24/7 availability.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwitchToCloud}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40"
            >
              <SwitchArrowIcon className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={1.85} />
              <span>{isAr ? 'التبديل إلى آلة سحابية' : 'Switch to cloud machine'}</span>
            </button>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Main Heading with Inline Agent Mascot */}
      <h1 className="mb-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[25px]">
        <span>{isAr ? 'تحدّث مع' : 'Chat with'}</span>
        <span className="inline-flex items-center gap-2">
          <AxozLogo color={agent.color} size="xs" className="h-[28px] w-[28px]" />
          <span>{agent.name}</span>
        </span>
        <span>
          {isAr ? 'عبر تطبيق المحادثة المفضّل لديك' : 'on your favorite chat app'}
        </span>
      </h1>

      {/* 3-Column Channel Cards Grid */}
      <div
        role="list"
        aria-label={isAr ? 'تطبيقات المحادثة المدعومة' : 'Supported chat apps'}
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {IM_BOT_CHANNELS.map((channel) => {
          const connected = isImBotConnected(imBotsConfig, channel.id);
          const name = isAr ? channel.nameAr : channel.nameEn;
          const desc = isAr ? channel.descAr : channel.descEn;
          const isSoon = Boolean(channel.comingSoon);

          return (
            <div key={channel.id} role="listitem">
              <button
                type="button"
                disabled={isSoon}
                aria-disabled={isSoon}
                aria-label={
                  isSoon
                    ? `${name} — ${isAr ? 'قريباً' : 'Coming soon'}`
                    : connected
                      ? `${name} — ${isAr ? 'متصل' : 'Connected'}`
                      : name
                }
                onClick={() => openChannelModal(channel)}
                className={cn(
                  'group flex h-full w-full flex-col rounded-[14px] border bg-[var(--surface-card)] p-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6700]/40',
                  isSoon
                    ? 'cursor-not-allowed border-[var(--border-hairline)]/80 opacity-80'
                    : connected
                      ? 'border-emerald-300/80 hover:border-emerald-400 dark:border-emerald-800/70'
                      : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]/40'
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center">
                      <ChannelGlyph id={channel.id} />
                    </span>
                    <span className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
                      {name}
                    </span>
                  </div>

                  {isSoon ? (
                    <span className="shrink-0 rounded-[6px] bg-[var(--surface-active)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                      {isAr ? 'قريباً' : 'Coming soon'}
                    </span>
                  ) : connected ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-[6px] bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3 w-3" strokeWidth={2.2} />
                      <span>{isAr ? 'متصل' : 'Connected'}</span>
                    </span>
                  ) : null}
                </div>

                <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-[1.55] text-[var(--ink-muted)]">
                  {desc}
                </p>
              </button>
            </div>
          );
        })}
      </div>

      {/* Channel Connection Dialog (no secret / API-key inputs) */}
      <AnimatePresence>
        {selectedChannel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
            onClick={() => setSelectedChannel(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={isAr ? selectedChannel.nameAr : selectedChannel.nameEn}
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.18)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
                    <ChannelGlyph id={selectedChannel.id} />
                  </span>
                  <div>
                    <h3 className="font-display text-[16px] font-semibold text-[var(--ink-primary)]">
                      {isAr ? selectedChannel.nameAr : selectedChannel.nameEn}
                    </h3>
                    <p className="text-[12px] text-[var(--ink-muted)]">
                      {isAr ? selectedChannel.scopeAr : selectedChannel.scopeEn}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedChannel(null)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-4 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {isAr ? selectedChannel.setupHintAr : selectedChannel.setupHintEn}
              </p>

              {selectedChannel.id === 'webhook' && (
                <div className="mt-4">
                  <label
                    htmlFor="im-bot-webhook-url"
                    className="mb-1.5 block text-[12px] font-medium text-[var(--ink-secondary)]"
                  >
                    {isAr ? 'رابط الاستدعاء (Callback URL)' : 'Callback URL'}
                  </label>
                  <input
                    id="im-bot-webhook-url"
                    dir="ltr"
                    type="url"
                    value={draftWebhookUrl}
                    onChange={(e) => {
                      setDraftWebhookUrl(e.target.value);
                      if (webhookError) setWebhookError('');
                    }}
                    placeholder="https://your-service.example/webhook"
                    className="h-9 w-full rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                  />
                  {webhookError && (
                    <p className="mt-1.5 text-[12px] text-red-600">{webhookError}</p>
                  )}
                </div>
              )}

              <div className="mt-4 flex items-start gap-2 rounded-[11px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-[var(--ink-muted)]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                <span>
                  {isAr
                    ? 'يتم حفظ رموز الربط ومفاتيح التوقيع بأمان على الخادم ولا تُدخل أبداً في المتصفح.'
                    : 'Bot tokens and signing secrets stay managed server-side and are never entered in the browser.'}
                </span>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedChannel(null)}
                  className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleToggleConnection}
                  className={cn(
                    'h-8 rounded-lg px-4 text-[12.5px] font-medium transition-colors',
                    isImBotConnected(imBotsConfig, selectedChannel.id)
                      ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400'
                      : 'bg-[var(--ink-primary)] text-[var(--surface-canvas)] hover:opacity-90'
                  )}
                >
                  {isImBotConnected(imBotsConfig, selectedChannel.id)
                    ? isAr
                      ? 'فصل القناة'
                      : 'Disconnect'
                    : isAr
                      ? 'ربط القناة'
                      : 'Connect'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
