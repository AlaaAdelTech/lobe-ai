/**
 * @file src/features/settings/components/ConversationSection.tsx
 * @description Conversation settings: Replies, Chat assist, Input & sending, Message display,
 * Transition animation, Key Highlights, Code highlight theme preview, and Mermaid theme preview.
 */

import { useTranslation } from 'react-i18next';
import { CODE_THEME_OPTIONS, MERMAID_THEME_OPTIONS } from '../catalogData';
import type {
  CodeHighlightThemeId,
  FollowUpBehaviorMode,
  MermaidThemeId,
  TransitionAnimationMode,
} from '../types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { SettingsCard, SettingsRow, SettingsToggle } from './SettingsPrimitives';

export function ConversationSection() {
  const { t } = useTranslation();
  const { settings, settingsExtended, updateSettings, updateSettingsExtended } =
    useWorkspaceStore();

  const conv = settingsExtended.conversation;
  const activeCodeTheme =
    CODE_THEME_OPTIONS.find((c) => c.id === conv.codeHighlightTheme) ?? CODE_THEME_OPTIONS[0];
  const activeMermaidTheme =
    MERMAID_THEME_OPTIONS.find((m) => m.id === conv.mermaidTheme) ?? MERMAID_THEME_OPTIONS[0];

  function patch(partial: Partial<typeof conv>) {
    updateSettingsExtended({
      conversation: { ...conv, ...partial },
    });
  }

  return (
    <div className="space-y-5">
      {/* Replies */}
      <SettingsCard
        title={t('settingsModule.conversation.repliesCard')}
        syncedLabel={t('settingsModule.syncedNote')}
      >
        <SettingsRow label={t('settingsModule.conversation.responseLanguage')}>
          <select
            value={conv.responseLanguage}
            onChange={(e) =>
              patch({ responseLanguage: e.target.value as 'auto' | 'ar' | 'en' })
            }
            aria-label={t('settingsModule.conversation.responseLanguage')}
            className="h-9 min-w-[150px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            <option value="auto">{t('settingsModule.conversation.auto')}</option>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
        </SettingsRow>

        <SettingsRow label={t('settingsModule.conversation.autoScroll')}>
          <SettingsToggle
            checked={conv.autoScroll}
            onChange={(v) => patch({ autoScroll: v })}
            ariaLabel={t('settingsModule.conversation.autoScroll')}
          />
        </SettingsRow>

        <SettingsRow label={t('settingsModule.conversation.expandTools')}>
          <SettingsToggle
            checked={conv.expandToolSteps}
            onChange={(v) => patch({ expandToolSteps: v })}
            ariaLabel={t('settingsModule.conversation.expandTools')}
          />
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.conversation.showImageReads')}
          description={t('settingsModule.conversation.showImageReadsDesc')}
        >
          <SettingsToggle
            checked={conv.showImageReadsSeparately}
            onChange={(v) => patch({ showImageReadsSeparately: v })}
            ariaLabel={t('settingsModule.conversation.showImageReads')}
          />
        </SettingsRow>
      </SettingsCard>

      {/* Chat assist */}
      <SettingsCard
        title={t('settingsModule.conversation.chatAssistCard')}
        description={t('settingsModule.conversation.chatAssistDesc')}
      >
        <SettingsRow
          label={t('settingsModule.conversation.followUpSuggestions')}
          description={t('settingsModule.conversation.followUpSuggestionsDesc')}
        >
          <SettingsToggle
            checked={conv.followUpSuggestions}
            onChange={(v) => patch({ followUpSuggestions: v })}
            ariaLabel={t('settingsModule.conversation.followUpSuggestions')}
          />
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.conversation.inputSuggestions')}
          description={t('settingsModule.conversation.inputSuggestionsDesc')}
        >
          <SettingsToggle
            checked={conv.inputSuggestions}
            onChange={(v) => patch({ inputSuggestions: v })}
            ariaLabel={t('settingsModule.conversation.inputSuggestions')}
          />
        </SettingsRow>
      </SettingsCard>

      {/* Input & sending */}
      <SettingsCard
        title={t('settingsModule.conversation.inputCard')}
        syncedLabel={t('settingsModule.syncedNote')}
      >
        <SettingsRow
          label={t('settingsModule.conversation.sendMessage')}
          description={t('settingsModule.conversation.sendMessageDesc')}
        >
          <select
            value={settings.enterToSend ? 'enter' : 'mod-enter'}
            onChange={(e) =>
              updateSettings({ enterToSend: e.target.value === 'enter' })
            }
            aria-label={t('settingsModule.conversation.sendMessage')}
            className="h-9 min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            <option value="enter">{t('settingsModule.conversation.sendEnter')}</option>
            <option value="mod-enter">{t('settingsModule.conversation.sendModEnter')}</option>
          </select>
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.conversation.formatMarkdown')}
          description={t('settingsModule.conversation.formatMarkdownDesc')}
        >
          <SettingsToggle
            checked={conv.formatMarkdownOnPaste}
            onChange={(v) => patch({ formatMarkdownOnPaste: v })}
            ariaLabel={t('settingsModule.conversation.formatMarkdown')}
          />
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.conversation.voiceMessage')}
          description={t('settingsModule.conversation.voiceMessageDesc')}
        >
          <SettingsToggle
            checked={conv.voiceMessage}
            onChange={(v) => patch({ voiceMessage: v })}
            ariaLabel={t('settingsModule.conversation.voiceMessage')}
          />
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.conversation.followUpBehavior')}
          description={t('settingsModule.conversation.followUpBehaviorDesc')}
        >
          <select
            value={conv.followUpBehavior}
            onChange={(e) =>
              patch({ followUpBehavior: e.target.value as FollowUpBehaviorMode })
            }
            aria-label={t('settingsModule.conversation.followUpBehavior')}
            className="h-9 min-w-[140px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            <option value="steer">{t('settingsModule.conversation.behaviorSteer')}</option>
            <option value="queue">{t('settingsModule.conversation.behaviorQueue')}</option>
          </select>
        </SettingsRow>

        <SettingsRow
          label={t('settingsModule.conversation.restartAgents')}
          description={t('settingsModule.conversation.restartAgentsDesc')}
        >
          <SettingsToggle
            checked={conv.restartAgentsCantSteer}
            onChange={(v) => patch({ restartAgentsCantSteer: v })}
            ariaLabel={t('settingsModule.conversation.restartAgents')}
          />
        </SettingsRow>
      </SettingsCard>

      {/* Message display */}
      <SettingsCard title={t('settingsModule.conversation.displayCard')}>
        <SettingsRow label={t('settingsModule.conversation.fontSize')}>
          <div className="flex items-center gap-3">
            <span className="text-[11.5px] text-[var(--ink-muted)]">A</span>
            <input
              type="range"
              min={12}
              max={18}
              step={1}
              value={conv.messageFontSize}
              onChange={(e) => {
                const size = Number(e.target.value);
                patch({ messageFontSize: size });
                updateSettings({ fontSize: size >= 16 ? 'comfortable' : 'normal' });
              }}
              aria-label={t('settingsModule.conversation.fontSize')}
              className="w-32 accent-[var(--ink-primary)]"
            />
            <span className="text-[15.5px] font-medium text-[var(--ink-muted)]">A</span>
            <span className="min-w-[60px] text-end text-[12px] text-[var(--ink-muted)] tabular-nums">
              {conv.messageFontSize === 14
                ? t('settingsModule.conversation.fontStandard')
                : `${conv.messageFontSize}px`}
            </span>
          </div>
        </SettingsRow>

        <SettingsRow label={t('settingsModule.conversation.showLinkIcons')}>
          <SettingsToggle
            checked={conv.showLinkIcons}
            onChange={(v) => patch({ showLinkIcons: v })}
            ariaLabel={t('settingsModule.conversation.showLinkIcons')}
          />
        </SettingsRow>

        <SettingsRow label={t('settingsModule.conversation.showModelTokens')}>
          <SettingsToggle
            checked={conv.showModelAndTokens}
            onChange={(v) => patch({ showModelAndTokens: v })}
            ariaLabel={t('settingsModule.conversation.showModelTokens')}
          />
        </SettingsRow>

        <SettingsRow label={t('settingsModule.conversation.transitionAnimation')}>
          <select
            value={conv.transitionAnimation}
            onChange={(e) =>
              patch({ transitionAnimation: e.target.value as TransitionAnimationMode })
            }
            aria-label={t('settingsModule.conversation.transitionAnimation')}
            className="h-9 min-w-[140px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            <option value="none">{t('settingsModule.conversation.transitionNone')}</option>
            <option value="fade">{t('settingsModule.conversation.transitionFade')}</option>
            <option value="smooth">{t('settingsModule.conversation.transitionSmooth')}</option>
          </select>
        </SettingsRow>
      </SettingsCard>

      {/* Key Highlights */}
      <SettingsCard title={t('settingsModule.conversation.keyHighlightsCard')}>
        <SettingsRow
          label={t('settingsModule.conversation.keyHighlights')}
          description={t('settingsModule.conversation.keyHighlightsDesc')}
        >
          <SettingsToggle
            checked={conv.keyHighlights}
            onChange={(v) => patch({ keyHighlights: v })}
            ariaLabel={t('settingsModule.conversation.keyHighlights')}
          />
        </SettingsRow>
      </SettingsCard>

      {/* Code highlight theme */}
      <SettingsCard
        title={t('settingsModule.conversation.codeHighlightTheme')}
        headerAction={
          <select
            value={conv.codeHighlightTheme}
            onChange={(e) =>
              patch({ codeHighlightTheme: e.target.value as CodeHighlightThemeId })
            }
            aria-label={t('settingsModule.conversation.codeHighlightTheme')}
            className="h-8 min-w-[150px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            {CODE_THEME_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        }
      >
        <div
          dir="ltr"
          className="overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.75] text-left"
          style={{ backgroundColor: activeCodeTheme.bg, color: activeCodeTheme.text }}
        >
          <div>
            <span style={{ color: activeCodeTheme.keyword }}>const</span> person = {'{ '}
            <span style={{ color: activeCodeTheme.number }}>name</span>:{' '}
            <span style={{ color: activeCodeTheme.string }}>&quot;Alice&quot;</span>,{' '}
            <span style={{ color: activeCodeTheme.number }}>age</span>:{' '}
            <span style={{ color: activeCodeTheme.number }}>30</span>
            {' }'};
          </div>
          <div>
            <span style={{ color: activeCodeTheme.keyword }}>type</span>{' '}
            <span style={{ color: activeCodeTheme.type }}>PersonType</span> ={' '}
            <span style={{ color: activeCodeTheme.keyword }}>typeof</span> person;{' '}
            <span style={{ color: activeCodeTheme.comment }}>
              {'// { name: string; age: number }'}
            </span>
          </div>
          <div className="mt-2" style={{ color: activeCodeTheme.comment }}>
            {"// 'satisfies' to ensure a type matches but allows more specific types"}
          </div>
          <div>
            <span style={{ color: activeCodeTheme.keyword }}>type</span>{' '}
            <span style={{ color: activeCodeTheme.type }}>Animal</span> = {'{ '}
            <span style={{ color: activeCodeTheme.number }}>name</span>:{' '}
            <span style={{ color: activeCodeTheme.type }}>string</span>
            {' }'};
          </div>
          <div>
            <span style={{ color: activeCodeTheme.keyword }}>const</span> dog = {'{ '}
            <span style={{ color: activeCodeTheme.number }}>name</span>:{' '}
            <span style={{ color: activeCodeTheme.string }}>&quot;Buddy&quot;</span>,{' '}
            <span style={{ color: activeCodeTheme.number }}>breed</span>:{' '}
            <span style={{ color: activeCodeTheme.string }}>&quot;Golden Retriever&quot;</span>
            {' }'}{' '}
            <span style={{ color: activeCodeTheme.keyword }}>satisfies</span>{' '}
            <span style={{ color: activeCodeTheme.type }}>Animal</span>;
          </div>
        </div>
      </SettingsCard>

      {/* Mermaid theme */}
      <SettingsCard
        title={t('settingsModule.conversation.mermaidTheme')}
        headerAction={
          <select
            value={conv.mermaidTheme}
            onChange={(e) =>
              patch({ mermaidTheme: e.target.value as MermaidThemeId })
            }
            aria-label={t('settingsModule.conversation.mermaidTheme')}
            className="h-8 min-w-[150px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            {MERMAID_THEME_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        }
      >
        <div
          dir="ltr"
          className="flex items-center justify-center p-6"
          style={{ backgroundColor: activeMermaidTheme.bg }}
        >
          <div className="w-full max-w-[260px]">
            <div className="flex justify-between">
              <div
                className="rounded-lg border px-4 py-1.5 text-[12.5px] font-medium"
                style={{
                  backgroundColor: activeMermaidTheme.nodeBg,
                  borderColor: activeMermaidTheme.nodeBorder,
                  color: activeMermaidTheme.nodeText,
                }}
              >
                Alice
              </div>
              <div
                className="rounded-lg border px-4 py-1.5 text-[12.5px] font-medium"
                style={{
                  backgroundColor: activeMermaidTheme.nodeBg,
                  borderColor: activeMermaidTheme.nodeBorder,
                  color: activeMermaidTheme.nodeText,
                }}
              >
                John
              </div>
            </div>
            <div className="relative mx-7 my-2 h-24 border-x border-[var(--border-strong)]/40">
              <div className="pt-2 text-center">
                <div className="text-[11px]" style={{ color: activeMermaidTheme.nodeText }}>
                  Hello John, how are you?
                </div>
                <div
                  className="mx-1 mt-0.5 h-[1.5px]"
                  style={{ backgroundColor: activeMermaidTheme.lineColor }}
                />
              </div>
              <div className="pt-2.5 text-center">
                <div className="text-[11px]" style={{ color: activeMermaidTheme.nodeText }}>
                  Great!
                </div>
                <div
                  className="mx-1 mt-0.5 border-t border-dashed"
                  style={{ borderColor: activeMermaidTheme.lineColor }}
                />
              </div>
              <div className="pt-2.5 text-center">
                <div className="text-[11px]" style={{ color: activeMermaidTheme.nodeText }}>
                  See you later!
                </div>
                <div
                  className="mx-1 mt-0.5 h-[1.5px]"
                  style={{ backgroundColor: activeMermaidTheme.lineColor }}
                />
              </div>
            </div>
            <div className="flex justify-between">
              <div
                className="rounded-lg border px-4 py-1.5 text-[12.5px] font-medium"
                style={{
                  backgroundColor: activeMermaidTheme.nodeBg,
                  borderColor: activeMermaidTheme.nodeBorder,
                  color: activeMermaidTheme.nodeText,
                }}
              >
                Alice
              </div>
              <div
                className="rounded-lg border px-4 py-1.5 text-[12.5px] font-medium"
                style={{
                  backgroundColor: activeMermaidTheme.nodeBg,
                  borderColor: activeMermaidTheme.nodeBorder,
                  color: activeMermaidTheme.nodeText,
                }}
              >
                John
              </div>
            </div>
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}
