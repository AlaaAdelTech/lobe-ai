/**
 * @file src/features/skills/components/ImportSkillModal.tsx
 * @description Centered modal for importing skills from GitHub, a direct SKILL.md URL,
 * or a local .zip / .skill / .md package file, matching the 02-import-skill reference screens.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { FileUp, GitBranch, Link2, Upload, X } from 'lucide-react';
import type { SkillItem } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import {
  extractSkillDraftFromMarkdown,
  parseGithubRepoUrl,
  tryExtractSkillMarkdownFromBytes,
  validateSkillPackageFileName,
  validateSkillUrl,
  type SkillImportTab,
} from '../skillsLogic';

interface ImportSkillModalProps {
  open: boolean;
  initialTab?: SkillImportTab;
  onClose: () => void;
  onImport: (skill: Omit<SkillItem, 'id' | 'usageCount'>) => void;
}

export function ImportSkillModal({
  open,
  initialTab = 'github',
  onClose,
  onImport,
}: ImportSkillModalProps) {
  const { t, i18n } = useTranslation();
  const isRtl = !i18n.language?.startsWith('en');

  const [activeTab, setActiveTab] = useState<SkillImportTab>(initialTab);
  const [githubUrl, setGithubUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [parsedGithubDraft, setParsedGithubDraft] = useState<Omit<SkillItem, 'id' | 'usageCount'> | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setError('');
    setNotice('');
    setParsedGithubDraft(null);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const switchTab = (tab: SkillImportTab) => {
    setActiveTab(tab);
    setError('');
    setNotice('');
  };

  const handleParseGithub = async () => {
    const parsed = parseGithubRepoUrl(githubUrl);
    if (!parsed) {
      setError(t('skillsModule.import.githubInvalid'));
      setNotice('');
      setParsedGithubDraft(null);
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');

    let fetchedMarkdown: string | null = null;
    for (const candidateUrl of parsed.rawSkillCandidates) {
      try {
        const res = await fetch(candidateUrl);
        if (res.ok) {
          const text = await res.text();
          if (text.trim().length > 0) {
            fetchedMarkdown = text;
            break;
          }
        }
      } catch {
        // Network/CORS may prevent direct client fetch; handled with honest fallback below.
      }
    }

    const fallbackName = parsed.repo.replace(/[-_]+/g, ' ');
    const fallbackDesc = `GitHub skill imported from ${parsed.owner}/${parsed.repo}`;
    const draft = extractSkillDraftFromMarkdown({
      rawMarkdown:
        fetchedMarkdown ??
        `---\nname: ${fallbackName}\ndescription: ${fallbackDesc}\ncategory: Git & GitHub\n---\nApply the instructions from ${parsed.owner}/${parsed.repo}.`,
      fallbackName,
      fallbackDescription: fallbackDesc,
      defaultCategory: 'Git & GitHub',
      source: 'github',
      sourceUrl: githubUrl.trim(),
    });

    setParsedGithubDraft(draft);
    setNotice(
      fetchedMarkdown
        ? t('skillsModule.import.githubParsed', { repo: `${parsed.owner}/${parsed.repo}` })
        : t('skillsModule.import.githubFallbackNote')
    );
    setBusy(false);
  };

  const handleConfirmGithubImport = () => {
    if (!parsedGithubDraft) return;
    onImport(parsedGithubDraft);
    setGithubUrl('');
    setParsedGithubDraft(null);
    onClose();
  };

  const handleLinkImport = async () => {
    const check = validateSkillUrl(linkUrl);
    if (!check.valid) {
      setError(t('skillsModule.import.linkInvalid'));
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');

    try {
      const res = await fetch(check.normalizedUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const rawMarkdown = await res.text();
      const urlParts = check.normalizedUrl.split('/').filter(Boolean);
      const tail = urlParts[urlParts.length - 1] ?? 'linked-skill';
      const fallbackName = tail.replace(/\.md$/i, '').replace(/[-_]+/g, ' ') || 'Linked skill';
      const draft = extractSkillDraftFromMarkdown({
        rawMarkdown,
        fallbackName,
        fallbackDescription: `Imported from ${check.normalizedUrl}`,
        defaultCategory: 'AI & LLMs',
        source: 'link',
        sourceUrl: check.normalizedUrl,
      });
      onImport(draft);
      setLinkUrl('');
      onClose();
    } catch {
      setError(t('skillsModule.import.linkFetchFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleSelectFile = (file: File | null) => {
    if (!file) return;
    const validation = validateSkillPackageFileName(file.name);
    if (!validation.valid) {
      setSelectedFile(null);
      setError(t('skillsModule.import.fileInvalid'));
      setNotice('');
      return;
    }
    setSelectedFile(file);
    setError('');
    setNotice(t('skillsModule.import.fileSelected', { name: file.name }));
  };

  const handleFileImport = async () => {
    if (!selectedFile) {
      setError(t('skillsModule.import.fileInvalid'));
      return;
    }

    setBusy(true);
    setError('');
    try {
      const buffer = await selectedFile.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const extracted = tryExtractSkillMarkdownFromBytes(bytes);
      const fallbackName = selectedFile.name.replace(/\.(zip|skill|md)$/i, '').replace(/[-_]+/g, ' ').trim() || selectedFile.name;

      const draft = extractSkillDraftFromMarkdown({
        rawMarkdown:
          extracted ??
          `---\nname: ${fallbackName}\ndescription: Local skill package (${selectedFile.name})\n---\nApply skill instructions from ${selectedFile.name}.`,
        fallbackName,
        fallbackDescription: `Local skill package (${selectedFile.name})`,
        defaultCategory: 'Productivity & tasks',
        source: 'file',
      });

      onImport(draft);
      setSelectedFile(null);
      onClose();
    } catch {
      setError(t('skillsModule.import.fileInvalid'));
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: SkillImportTab; label: string; icon: typeof GitBranch }> = [
    { id: 'github', label: t('skillsModule.import.tabGithub'), icon: GitBranch },
    { id: 'link', label: t('skillsModule.import.tabLink'), icon: Link2 },
    { id: 'file', label: t('skillsModule.import.tabFile'), icon: FileUp },
  ];

  const githubReady = Boolean(githubUrl.trim());
  const linkReady = Boolean(linkUrl.trim());
  const fileReady = Boolean(selectedFile);

  return (
    <AnimatePresence>
      {open && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-skill-dialog-title"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            className="popover-surface relative z-10 w-full max-w-[540px] rounded-2xl p-6 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <h2
                id="import-skill-dialog-title"
                className="text-[15.5px] font-semibold text-[var(--ink-primary)]"
              >
                {t('skillsModule.import.title')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('skillsModule.import.close')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Segmented Tab Switcher: GitHub | Link | File */}
            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchTab(tab.id)}
                    className={cn(
                      'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-medium transition whitespace-nowrap',
                      active
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="mt-5">
              {activeTab === 'github' && (
                <div className="space-y-4">
                  <div className="relative">
                    <GitBranch className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                    <input
                      type="url"
                      dir="ltr"
                      autoFocus
                      value={githubUrl}
                      onChange={(e) => {
                        setGithubUrl(e.target.value);
                        setError('');
                        setParsedGithubDraft(null);
                        setNotice('');
                      }}
                      placeholder={t('skillsModule.import.githubPlaceholder')}
                      aria-label={t('skillsModule.import.tabGithub')}
                      className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-[12px] text-rose-600">
                      {error}
                    </p>
                  )}

                  {notice && (
                    <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-[12px] leading-relaxed text-[var(--ink-secondary)]">
                      {notice}
                    </p>
                  )}

                  {parsedGithubDraft && (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3">
                      <div dir="auto" className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {parsedGithubDraft.name}
                      </div>
                      <p dir="auto" className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
                        {parsedGithubDraft.description}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    {parsedGithubDraft ? (
                      <>
                        <button
                          type="button"
                          onClick={onClose}
                          className="h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                        >
                          {t('skillsModule.import.cancel')}
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmGithubImport}
                          className="h-9 rounded-xl bg-[#FF6700] px-4 text-[12.5px] font-medium text-white transition hover:bg-[#e85d00]"
                        >
                          {t('skillsModule.import.importAction')}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={!githubReady || busy}
                        onClick={handleParseGithub}
                        className="h-9 rounded-xl bg-[var(--ink-primary)] px-4 text-[12.5px] font-medium text-[var(--surface-card)] transition hover:opacity-90 disabled:opacity-45"
                      >
                        {busy ? t('skillsModule.import.parsing') : t('skillsModule.import.parseSkills')}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'link' && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="import-skill-url-input"
                      className="mb-1.5 block text-[13px] font-medium text-[var(--ink-primary)]"
                    >
                      {t('skillsModule.import.linkLabel')}
                    </label>
                    <div className="relative">
                      <Link2 className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                      <input
                        id="import-skill-url-input"
                        type="url"
                        dir="ltr"
                        autoFocus
                        value={linkUrl}
                        onChange={(e) => {
                          setLinkUrl(e.target.value);
                          setError('');
                        }}
                        placeholder={t('skillsModule.import.linkPlaceholder')}
                        className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-9 pe-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                    <p className="mt-2 text-[12px] text-[var(--ink-muted)]">
                      {t('skillsModule.import.linkHint')}
                    </p>
                  </div>

                  {error && (
                    <p role="alert" className="text-[12px] text-rose-600">
                      {error}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      {t('skillsModule.import.cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={!linkReady || busy}
                      onClick={handleLinkImport}
                      className="h-9 rounded-xl bg-[var(--ink-primary)] px-4 text-[12.5px] font-medium text-[var(--surface-card)] transition hover:opacity-90 disabled:opacity-45"
                    >
                      {busy ? t('skillsModule.import.parsing') : t('skillsModule.import.importAction')}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'file' && (
                <div className="space-y-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".zip,.skill,.md"
                    className="hidden"
                    onChange={(e) => {
                      handleSelectFile(e.target.files?.[0] ?? null);
                      e.target.value = '';
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleSelectFile(e.dataTransfer.files?.[0] ?? null);
                    }}
                    className={cn(
                      'flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition',
                      isDragging
                        ? 'border-[#FF6700] bg-[#FF6700]/6'
                        : 'border-[var(--border-strong)] bg-[var(--surface-subtle)]/70 hover:border-[var(--ink-muted)] hover:bg-[var(--surface-hover)]'
                    )}
                  >
                    <Upload className="h-5 w-5 text-[var(--ink-primary)]" strokeWidth={1.85} />
                    <span className="mt-3 text-[13.5px] font-semibold text-[var(--ink-primary)]">
                      {t('skillsModule.import.fileDropTitle')}
                    </span>
                    <span className="mt-1 text-[12px] text-[var(--ink-muted)]">
                      {t('skillsModule.import.fileTypes')}
                    </span>
                  </button>

                  <p className="text-[12px] text-[var(--ink-muted)]">
                    {t('skillsModule.import.fileHint')}
                  </p>

                  {notice && (
                    <p className="text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
                      {notice}
                    </p>
                  )}

                  {error && (
                    <p role="alert" className="text-[12px] text-rose-600">
                      {error}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      {t('skillsModule.import.cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={!fileReady || busy}
                      onClick={handleFileImport}
                      className="h-9 rounded-xl bg-[var(--ink-primary)] px-4 text-[12.5px] font-medium text-[var(--surface-card)] transition hover:opacity-90 disabled:opacity-45"
                    >
                      {t('skillsModule.import.importAction')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
