/**
 * @file src/features/library/components/CreateKnowledgeBaseModal.tsx
 * @description Modal for creating a new Knowledge Base with name, description, gradient swatches, and cover upload.
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { validateKnowledgeBaseDraft } from '../libraryLogic';
import { CoverPicker } from './LibraryPrimitives';

interface CreateKnowledgeBaseModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    description: string;
    coverPresetId: string;
    customCoverUrl: string | null;
  }) => void;
}

export function CreateKnowledgeBaseModal({
  open,
  onClose,
  onCreate,
}: CreateKnowledgeBaseModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverPresetId, setCoverPresetId] = useState('sunset-peach');
  const [customCoverUrl, setCustomCoverUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setError('');
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const { valid, cleanName } = validateKnowledgeBaseDraft(name);
    if (!valid) {
      setError(t('libraryModule.kbModal.nameRequired'));
      return;
    }
    onCreate({
      name: cleanName,
      description: description.trim(),
      coverPresetId,
      customCoverUrl,
    });
    setName('');
    setDescription('');
    setCoverPresetId('sunset-peach');
    setCustomCoverUrl(null);
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
        >
          <motion.form
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-kb-dialog-title"
            className="popover-surface w-full max-w-[420px] rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="create-kb-dialog-title"
                className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]"
              >
                {t('libraryModule.kbModal.title')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('libraryModule.common.close')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <input
                id="create-kb-name"
                type="text"
                dir="auto"
                autoFocus
                aria-label={t('libraryModule.kbModal.namePlaceholder')}
                aria-invalid={Boolean(error)}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder={t('libraryModule.kbModal.namePlaceholder')}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
              />
              {error && (
                <p role="alert" className="text-[12px] text-rose-600">
                  {error}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-kb-desc"
                className="block text-[12.5px] font-medium text-[var(--ink-primary)]"
              >
                {t('libraryModule.kbModal.descriptionLabel')}
              </label>
              <textarea
                id="create-kb-desc"
                dir="auto"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('libraryModule.kbModal.descriptionPlaceholder')}
                className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12.5px] font-medium text-[var(--ink-primary)]">
                {t('libraryModule.kbModal.coverLabel')}
              </label>
              <CoverPicker
                presetId={coverPresetId}
                customCoverUrl={customCoverUrl}
                onSelectPreset={(id) => {
                  setCoverPresetId(id);
                  setCustomCoverUrl(null);
                }}
                onUploadImage={setCustomCoverUrl}
                uploadLabel={t('libraryModule.kbModal.uploadImage')}
                hintLabel={t('libraryModule.kbModal.coverHint')}
              />
            </div>

            <button
              type="submit"
              className="h-9 w-full rounded-lg bg-[#FF6700] text-[13px] font-medium text-white transition hover:bg-[#e85d00]"
            >
              {t('libraryModule.kbModal.submit')}
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
