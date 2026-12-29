import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Library,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { Agent, AgentKnowledgeConfig } from '../../../types/workspace';
import type { KnowledgeBaseItem, LibraryDoc } from '../../library/types';
import { AxozLogo } from '../../../components/BrandMarks';
import { cn } from '../../../utils/cn';
import {
  formatAttachmentBytes,
  normalizeKnowledgeConfig,
  toggleKnowledgeBaseEnabled,
} from '../agentsLogic';

interface AgentKnowledgeBaseTabProps {
  agent: Agent;
  knowledgeBases: KnowledgeBaseItem[];
  libraryDocs: LibraryDoc[];
  isAr: boolean;
  onUpdateAgent: (agentId: string, partial: Partial<Omit<Agent, 'id'>>) => void;
  onOpenLibrary: () => void;
  onNotify: (message: string) => void;
}

/**
 * Agent Knowledge base settings tab matching 04-agents/05-knowledge-base-tab:
 * grouped tinted card for Knowledge bases (default agent KB with Document rules +
 * toggleable attached Library KBs + Add knowledge base) and grouped tinted card
 * for standalone Files (+ Add file picker).
 */
export function AgentKnowledgeBaseTab({
  agent,
  knowledgeBases,
  libraryDocs,
  isAr,
  onUpdateAgent,
  onOpenLibrary,
  onNotify,
}: AgentKnowledgeBaseTabProps) {
  const [addKbOpen, setAddKbOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [rulesDraft, setRulesDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const config = normalizeKnowledgeConfig(agent);
  const ChevronIcon = isAr ? ChevronLeft : ChevronRight;

  const commitConfig = (next: AgentKnowledgeConfig) => {
    onUpdateAgent(agent.id, { knowledgeConfig: next });
  };

  const attachedKbs = useMemo(
    () =>
      config.attachedKbIds
        .map((id) => knowledgeBases.find((kb) => kb.id === id))
        .filter((kb): kb is KnowledgeBaseItem => Boolean(kb)),
    [config.attachedKbIds, knowledgeBases]
  );

  const unattachedKbs = useMemo(
    () => knowledgeBases.filter((kb) => !config.attachedKbIds.includes(kb.id)),
    [knowledgeBases, config.attachedKbIds]
  );

  const countDocsInKb = (kbId: string) =>
    libraryDocs.filter((doc) => doc.kbId === kbId).length;

  const handleAttachKb = (kb: KnowledgeBaseItem) => {
    if (config.attachedKbIds.includes(kb.id)) return;
    commitConfig({
      ...config,
      attachedKbIds: [...config.attachedKbIds, kb.id],
    });
    setAddKbOpen(false);
    onNotify(
      isAr ? `تم ربط قاعدة «${kb.name}» بالوكيل` : `Attached "${kb.name}"`
    );
  };

  const handleDetachKb = (kbId: string) => {
    commitConfig({
      ...config,
      attachedKbIds: config.attachedKbIds.filter((id) => id !== kbId),
      disabledKbIds: config.disabledKbIds.filter((id) => id !== kbId),
    });
  };

  const handleToggleKb = (kbId: string) => {
    commitConfig(toggleKnowledgeBaseEnabled(config, kbId));
  };

  const handleFilesPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;
    const now = new Date().toISOString();
    const added = picked.map((file, idx) => ({
      id: `agent-file-${Date.now()}-${idx}`,
      name: file.name,
      sizeLabel: formatAttachmentBytes(file.size),
      addedAt: now,
    }));
    commitConfig({
      ...config,
      files: [...config.files, ...added],
    });
    onNotify(
      isAr
        ? `تم إرفاق ${added.length} ملف`
        : `Attached ${added.length} file${added.length === 1 ? '' : 's'}`
    );
    e.target.value = '';
  };

  const handleRemoveFile = (fileId: string) => {
    commitConfig({
      ...config,
      files: config.files.filter((f) => f.id !== fileId),
    });
  };

  const openRulesModal = () => {
    setRulesDraft(config.documentRules);
    setRulesOpen(true);
  };

  const saveRules = (e: React.FormEvent) => {
    e.preventDefault();
    commitConfig({
      ...config,
      documentRules: rulesDraft.trim(),
    });
    setRulesOpen(false);
    onNotify(isAr ? 'تم حفظ قواعد المستندات' : 'Document rules saved');
  };

  const totalKbsCount = 1 + attachedKbs.length;

  return (
    <div className="mx-auto max-w-[880px] space-y-6 pt-2 pb-12">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFilesPicked}
        aria-hidden="true"
      />

      {/* Page Heading */}
      <div>
        <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-[24px]">
          {isAr ? 'قاعدة المعرفة' : 'Knowledge base'}
        </h1>
        <p className="mt-1.5 text-[13.5px] text-[var(--ink-secondary)]">
          {isAr
            ? 'قواعد المعرفة والملفات التي يمكن للوكيل البحث فيها عند الإجابة.'
            : 'The knowledge bases and files it can search when it answers.'}
        </p>
      </div>

      {/* Section 1: Knowledge bases */}
      <section className="rounded-[16px] bg-[var(--surface-subtle)]/80 p-1">
        <div className="px-3.5 pt-3 pb-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
              {isAr ? 'قواعد المعرفة' : 'Knowledge bases'}
            </h2>
            <span className="text-[12.5px] font-medium text-[var(--ink-muted)] tabular-nums">
              {totalKbsCount}
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-[var(--ink-secondary)]">
            {isAr
              ? 'قواعد المعرفة التي تديرها في المكتبة. أوقف تشغيل أي قاعدة للاحتفاظ بها دون البحث فيها.'
              : 'Knowledge bases you manage in Library. Switch one off to keep it without searching it.'}
          </p>
        </div>

        <div className="overflow-hidden rounded-[13px] border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {/* Built-in Agent Knowledge Base */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60">
                <AxozLogo color={agent.color} size="xs" className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {isAr
                    ? `قاعدة معرفة ${agent.name}`
                    : `${agent.name}'s knowledge base`}
                </div>
                <p className="truncate text-[12.5px] text-[var(--ink-muted)]">
                  {isAr
                    ? 'ما يكتبه الوكيل وما تضعه هنا. يمكنه دائماً القراءة والتعديل عليها.'
                    : 'What it writes and what you put in here. It can always read and change this one.'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                {isAr ? '0 عناصر' : '0 items'}
              </span>
              <button
                type="button"
                onClick={openRulesModal}
                className="inline-flex h-[28px] items-center rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
              >
                {isAr ? 'قواعد المستندات' : 'Document rules'}
              </button>
              <button
                type="button"
                onClick={onOpenLibrary}
                aria-label={isAr ? 'فتح في المكتبة' : 'Open in Library'}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <ChevronIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Attached Library Knowledge Bases */}
          {attachedKbs.map((kb) => {
            const enabled = !config.disabledKbIds.includes(kb.id);
            const itemsCount = countDocsInKb(kb.id);
            return (
              <div
                key={kb.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 text-[var(--ink-secondary)]">
                    <Library className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-medium text-[var(--ink-primary)]">
                      {kb.name}
                    </div>
                    <p className="truncate text-[12px] text-[var(--ink-muted)]">
                      {kb.description || (isAr ? 'قاعدة معرفة من المكتبة' : 'Managed in Library')}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                    {isAr
                      ? `${itemsCount} عنصر`
                      : `${itemsCount} item${itemsCount === 1 ? '' : 's'}`}
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={
                      isAr
                        ? `تفعيل البحث في ${kb.name}`
                        : `Enable searching ${kb.name}`
                    }
                    onClick={() => handleToggleKb(kb.id)}
                    className={cn(
                      'relative inline-flex h-[20px] w-[36px] shrink-0 items-center rounded-full transition-colors',
                      enabled ? 'bg-[var(--ink-primary)]' : 'bg-[#d4d2cb] dark:bg-[#3f3e3a]'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-[16px] w-[16px] rounded-full bg-[var(--surface-card)] shadow-sm transition-transform',
                        enabled
                          ? isAr
                            ? '-translate-x-[18px]'
                            : 'translate-x-[18px]'
                          : isAr
                            ? '-translate-x-[2px]'
                            : 'translate-x-[2px]'
                      )}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDetachKb(kb.id)}
                    aria-label={isAr ? `إزالة ${kb.name}` : `Remove ${kb.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add knowledge base row */}
          <button
            type="button"
            onClick={() => setAddKbOpen(true)}
            className="flex w-full items-center gap-2 border-t border-[var(--border-hairline)] px-4 py-3 text-start text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={2} />
            <span>{isAr ? 'إضافة قاعدة معرفة' : 'Add knowledge base'}</span>
          </button>
        </div>
      </section>

      {/* Section 2: Files */}
      <section className="rounded-[16px] bg-[var(--surface-subtle)]/80 p-1">
        <div className="px-3.5 pt-3 pb-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
              {isAr ? 'الملفات' : 'Files'}
            </h2>
            <span className="text-[12.5px] font-medium text-[var(--ink-muted)] tabular-nums">
              {config.files.length}
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-[var(--ink-secondary)]">
            {isAr
              ? 'ملفات فردية يمكن للوكيل قراءتها دون الحاجة لقاعدة معرفة.'
              : 'Single files it can read without a knowledge base.'}
          </p>
        </div>

        <div className="overflow-hidden rounded-[13px] border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {config.files.length === 0 ? (
            <div className="px-4 py-4 text-[13px] text-[var(--ink-muted)]">
              {isAr ? 'لا يوجد ملف مرفق بعد' : 'No file attached yet'}
            </div>
          ) : (
            config.files.map((file, idx) => (
              <div
                key={file.id}
                className={cn(
                  'flex items-center justify-between gap-3 px-4 py-3',
                  idx > 0 && 'border-t border-[var(--border-hairline)]'
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                  <span className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                    {file.name}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                    {file.sizeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(file.id)}
                    aria-label={isAr ? `إزالة ${file.name}` : `Remove ${file.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}

          {/* Add file row */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-2 border-t border-[var(--border-hairline)] px-4 py-3 text-start text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--ink-secondary)]" strokeWidth={2} />
            <span>{isAr ? 'إضافة ملف' : 'Add file'}</span>
          </button>
        </div>
      </section>

      {/* Add Knowledge Base Modal */}
      <AnimatePresence>
        {addKbOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4 backdrop-blur-[1px]">
            <motion.div
              role="dialog"
              aria-label={isAr ? 'إضافة قاعدة معرفة' : 'Add knowledge base'}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="popover-surface w-full max-w-[440px] overflow-hidden rounded-[16px]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
                <h3 className="font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
                  {isAr ? 'ربط قاعدة معرفة من المكتبة' : 'Attach knowledge base'}
                </h3>
                <button
                  type="button"
                  onClick={() => setAddKbOpen(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-[300px] overflow-y-auto p-2 space-y-1">
                {unattachedKbs.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <p className="text-[13px] text-[var(--ink-muted)]">
                      {isAr
                        ? 'كل قواعد المعرفة المتاحة مربوطة بالفعل.'
                        : 'All available Library knowledge bases are already attached.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setAddKbOpen(false);
                        onOpenLibrary();
                      }}
                      className="mt-3 inline-flex h-8 items-center rounded-lg bg-[var(--surface-active)] px-3 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      {isAr ? 'إنشاء قاعدة في المكتبة' : 'Manage in Library'}
                    </button>
                  </div>
                ) : (
                  unattachedKbs.map((kb) => (
                    <button
                      key={kb.id}
                      type="button"
                      onClick={() => handleAttachKb(kb)}
                      className="flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-start transition-colors hover:bg-[var(--surface-hover)]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Library className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                            {kb.name}
                          </div>
                          {kb.description && (
                            <div className="truncate text-[11.5px] text-[var(--ink-muted)]">
                              {kb.description}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="text-[11.5px] font-medium text-[var(--ink-secondary)]">
                        {isAr ? 'ربط' : 'Attach'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Document Rules Modal */}
      <AnimatePresence>
        {rulesOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 px-4 backdrop-blur-[1px]">
            <motion.form
              role="dialog"
              aria-label={isAr ? 'قواعد المستندات' : 'Document rules'}
              onSubmit={saveRules}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="popover-surface w-full max-w-[480px] overflow-hidden rounded-[16px]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
                <h3 className="font-display text-[14.5px] font-semibold text-[var(--ink-primary)]">
                  {isAr ? 'قواعد المستندات' : 'Document rules'}
                </h3>
                <button
                  type="button"
                  onClick={() => setRulesOpen(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                <p className="text-[12.5px] text-[var(--ink-secondary)]">
                  {isAr
                    ? 'حدّد كيف ينظّم الوكيل ويستشهد بالمستندات الموجودة في قاعدة معرفته.'
                    : 'Set rules for how this agent organizes, writes, and cites documents in its knowledge base.'}
                </p>
                <textarea
                  rows={4}
                  value={rulesDraft}
                  onChange={(e) => setRulesDraft(e.target.value)}
                  placeholder={
                    isAr
                      ? 'مثال: استشهد بعنوان المستند عند استخدامه، ولا تستبدل الملاحظات المؤرخة...'
                      : 'e.g. Always cite the document title when referencing facts, and keep dated notes intact.'
                  }
                  className="w-full resize-y rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-[13px] leading-relaxed text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRulesOpen(false)}
                    className="h-8 rounded-lg border border-[var(--border-hairline)] px-3 text-[12.5px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-[12.5px] font-medium text-[var(--surface-canvas)] hover:opacity-90"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{isAr ? 'حفظ القواعد' : 'Save rules'}</span>
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
