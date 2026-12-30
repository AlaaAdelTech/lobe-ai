/**
 * @file src/features/settings/components/ProfileSection.tsx
 * @description Account profile page with avatar, fullname, username, bio, 18 interest chips,
 * password/passkeys/email controls, and signed-in devices card.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Briefcase,
  Camera,
  Code2,
  Compass,
  GraduationCap,
  Handshake,
  Heart,
  Home,
  LineChart,
  Monitor,
  Palette,
  PenTool,
  Percent,
  Plus,
  Scale,
  Settings,
  Smile,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { INTEREST_OPTIONS } from '../../onboarding/data';
import { ONBOARDING_COPY } from '../../onboarding/i18n';
import type { InterestId, InterestOption } from '../../onboarding/types';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { cn } from '../../../utils/cn';
import { SettingsCard, SettingsDialog } from './SettingsPrimitives';

const INTEREST_ICONS: Record<InterestOption['icon'], typeof PenTool> = {
  pen: PenTool,
  code: Code2,
  palette: Palette,
  graduation: GraduationCap,
  trending: TrendingUp,
  percent: Percent,
  target: Target,
  handshake: Handshake,
  settings: Settings,
  users: Users,
  scale: Scale,
  camera: Camera,
  chart: LineChart,
  smile: Smile,
  heart: Heart,
  compass: Compass,
  home: Home,
  briefcase: Briefcase,
};

export function ProfileSection() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const interestCopy = ONBOARDING_COPY[isRtl ? 'ar' : 'en'].interests.items;

  const {
    settings,
    authUser,
    userInterests,
    settingsExtended,
    updateSettings,
    updateSettingsExtended,
    toggleUserInterest,
    openAuth,
    signOut,
    showToast,
  } = useWorkspaceStore();

  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailDraft, setEmailDraft] = useState(authUser?.email ?? '');
  const [signOutAllOpen, setSignOutAllOpen] = useState(false);

  const displayInitial = (settings.displayName || authUser?.displayName || 'Z')
    .trim()
    .charAt(0)
    .toUpperCase();

  function handleSaveEmail() {
    const clean = emailDraft.trim();
    if (!clean || !clean.includes('@')) return;
    setEmailModalOpen(false);
    showToast(t('settingsModule.profile.emailUpdated'));
  }

  function handleAddPasskey() {
    updateSettingsExtended({
      profile: {
        ...settingsExtended.profile,
        passkeysCount: settingsExtended.profile.passkeysCount + 1,
      },
    });
    showToast(t('settingsModule.profile.passkeyAdded'));
  }

  return (
    <div className="space-y-5">
      <SettingsCard title={t('settingsModule.profile.accountCard')}>
        {/* Avatar */}
        <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="w-[140px] shrink-0 text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t('settingsModule.profile.avatar')}
          </div>
          <div className="flex flex-1 items-center justify-end">
            {authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt={settings.displayName}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-lg border border-[var(--border-hairline)] object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#FF6700] via-amber-500 to-rose-500 text-[14px] font-semibold text-white shadow-xs"
              >
                {displayInitial}
              </div>
            )}
          </div>
        </div>

        {/* Fullname */}
        <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
          <label
            htmlFor="profile-fullname"
            className="w-[140px] shrink-0 text-[13.5px] font-medium text-[var(--ink-primary)]"
          >
            {t('settingsModule.profile.fullname')}
          </label>
          <input
            id="profile-fullname"
            type="text"
            value={settings.displayName}
            onChange={(e) => updateSettings({ displayName: e.target.value })}
            placeholder={t('settingsModule.profile.fullnamePlaceholder')}
            className="h-9 w-full max-w-[300px] rounded-lg border border-transparent bg-[var(--surface-hover)]/80 px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition focus:border-[var(--border-strong)] focus:bg-[var(--surface-card)] focus:outline-none"
          />
        </div>

        {/* Username */}
        <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
          <label
            htmlFor="profile-username"
            className="w-[140px] shrink-0 text-[13.5px] font-medium text-[var(--ink-primary)]"
          >
            {t('settingsModule.profile.username')}
          </label>
          <input
            id="profile-username"
            type="text"
            dir="ltr"
            value={settingsExtended.profile.username}
            onChange={(e) =>
              updateSettingsExtended({
                profile: {
                  ...settingsExtended.profile,
                  username: e.target.value.replace(/[^a-zA-Z0-9_]/g, ''),
                },
              })
            }
            placeholder={t('settingsModule.profile.usernamePlaceholder')}
            className={cn(
              'h-9 w-full max-w-[300px] rounded-lg border border-transparent bg-[var(--surface-hover)]/80 px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition focus:border-[var(--border-strong)] focus:bg-[var(--surface-card)] focus:outline-none',
              isRtl ? 'text-right' : 'text-left'
            )}
          />
        </div>

        {/* Bio */}
        <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
          <label
            htmlFor="profile-bio"
            className="w-[140px] shrink-0 text-[13.5px] font-medium text-[var(--ink-primary)]"
          >
            {t('settingsModule.profile.bio')}
          </label>
          <input
            id="profile-bio"
            type="text"
            value={settingsExtended.profile.bio}
            onChange={(e) =>
              updateSettingsExtended({
                profile: {
                  ...settingsExtended.profile,
                  bio: e.target.value,
                },
              })
            }
            placeholder={t('settingsModule.profile.bioPlaceholder')}
            className="h-9 w-full max-w-[300px] rounded-lg border border-transparent bg-[var(--surface-hover)]/80 px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition focus:border-[var(--border-strong)] focus:bg-[var(--surface-card)] focus:outline-none"
          />
        </div>

        {/* Interests (18 chips synced with store userInterests) */}
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start">
          <div className="w-[140px] shrink-0 pt-1 text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t('settingsModule.profile.interests')}
          </div>
          <div className="flex flex-1 flex-wrap gap-2">
            {INTEREST_OPTIONS.map((opt) => {
              const Icon = INTEREST_ICONS[opt.icon];
              const selected = userInterests.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleUserInterest(opt.id as InterestId)}
                  aria-pressed={selected}
                  className={cn(
                    'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12.5px] font-medium transition',
                    selected
                      ? 'border-[var(--border-strong)] bg-[var(--surface-active)] text-[var(--ink-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-75" strokeWidth={1.75} />
                  <span>{interestCopy[opt.id]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="w-[140px] shrink-0 text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t('settingsModule.profile.password')}
          </div>
          <div className="flex flex-1 items-center justify-end">
            <button
              type="button"
              onClick={() => {
                openAuth();
                showToast(t('settingsModule.profile.resetPasswordSent'));
              }}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              {t('settingsModule.profile.resetPassword')}
            </button>
          </div>
        </div>

        {/* Passkeys */}
        <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start">
          <div className="w-[140px] shrink-0 pt-0.5 text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t('settingsModule.profile.passkeys')}
          </div>
          <div className="flex-1 space-y-2">
            <p className="text-[12.5px] text-[var(--ink-muted)]">
              {t('settingsModule.profile.passkeysDesc')}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddPasskey}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('settingsModule.profile.addPasskey')}</span>
              </button>
              {settingsExtended.profile.passkeysCount > 0 && (
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {settingsExtended.profile.passkeysCount}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Email address */}
        <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="w-[140px] shrink-0 text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t('settingsModule.profile.email')}
          </div>
          <div className="flex flex-1 items-center justify-between gap-3">
            <span
              dir="ltr"
              className={cn(
                'truncate text-[13px] text-[var(--ink-primary)]',
                isRtl ? 'text-right' : 'text-left'
              )}
            >
              {authUser?.email || emailDraft || t('settingsModule.profile.emailLocalFallback')}
            </span>
            <button
              type="button"
              onClick={() => {
                setEmailDraft(authUser?.email ?? emailDraft);
                setEmailModalOpen(true);
              }}
              className="shrink-0 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:opacity-75"
            >
              {t('settingsModule.profile.updateEmail')}
            </button>
          </div>
        </div>

        {/* Connected accounts */}
        <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="w-[140px] shrink-0 text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t('settingsModule.profile.connectedAccounts')}
          </div>
          <div className="flex-1 text-[12.5px] text-[var(--ink-muted)]">
            {authUser?.provider === 'google'
              ? 'Google'
              : t('settingsModule.profile.connectedNone')}
          </div>
        </div>
      </SettingsCard>

      {/* Signed-in devices */}
      <SettingsCard
        title={t('settingsModule.profile.signedDevices')}
        headerAction={
          <button
            type="button"
            onClick={() => setSignOutAllOpen(true)}
            className="inline-flex h-8 items-center rounded-lg border border-red-300/80 bg-[var(--surface-card)] px-3 text-[12px] font-medium text-red-500 transition hover:bg-red-500/10"
          >
            {t('settingsModule.profile.signOutAll')}
          </button>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-[var(--ink-secondary)]">
              <Monitor className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                  Zinok Web
                </span>
                <span className="rounded-md bg-[var(--surface-active)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                  {t('settingsModule.profile.thisDevice')}
                </span>
              </div>
              <div className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                {t('settingsModule.profile.currentBrowser')}
              </div>
            </div>
          </div>

          {authUser ? (
            <button
              type="button"
              onClick={() => signOut(isRtl ? 'ar' : 'en')}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
            >
              {t('settingsModule.profile.signOut')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuth()}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-3 text-[12.5px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
            >
              {t('settingsModule.profile.signIn')}
            </button>
          )}
        </div>
      </SettingsCard>

      {/* Email update dialog */}
      <SettingsDialog
        open={emailModalOpen}
        title={t('settingsModule.profile.updateEmailTitle')}
        onClose={() => setEmailModalOpen(false)}
        isRtl={isRtl}
      >
        <div className="space-y-4">
          <input
            type="email"
            dir="ltr"
            value={emailDraft}
            onChange={(e) => setEmailDraft(e.target.value)}
            placeholder="name@example.com"
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEmailModalOpen(false)}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              {t('settingsModule.cancel')}
            </button>
            <button
              type="button"
              onClick={handleSaveEmail}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-card)] hover:opacity-90"
            >
              {t('settingsModule.save')}
            </button>
          </div>
        </div>
      </SettingsDialog>

      {/* Sign out all confirmation */}
      <SettingsDialog
        open={signOutAllOpen}
        title={t('settingsModule.profile.signOutAllConfirmTitle')}
        onClose={() => setSignOutAllOpen(false)}
        isRtl={isRtl}
      >
        <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
          {t('settingsModule.profile.signOutAllConfirmDesc')}
        </p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setSignOutAllOpen(false)}
            className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
          >
            {t('settingsModule.cancel')}
          </button>
          <button
            type="button"
            onClick={() => {
              setSignOutAllOpen(false);
              signOut(isRtl ? 'ar' : 'en');
            }}
            className="inline-flex h-8 items-center rounded-lg bg-red-600 px-3.5 text-[12.5px] font-medium text-white hover:bg-red-700"
          >
            {t('settingsModule.profile.signOut')}
          </button>
        </div>
      </SettingsDialog>
    </div>
  );
}
