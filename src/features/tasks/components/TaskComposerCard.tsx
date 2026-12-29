/**
 * @file src/features/tasks/components/TaskComposerCard.tsx
 * @description Inline collapsible task composer matching the Tasks tab reference screenshot.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Paperclip, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Agent, ChatAttachment, WorkspaceFolder } from '../../../types/workspace';
import { createId } from '../../../utils/workspaceLogic';
import { cn } from '../../../utils/cn';
import type { WorkTaskPriority, WorkTaskStatus } from '../types';
import { AgentPicker, LabelsPicker, PriorityPicker, ProjectPicker } from './TaskPickers';

interface TaskComposerCardProps {
  agents: Agent[];
  folders: WorkspaceFolder[];
  allLabels: string[];
  onCreateLabel: (label: string) => void;
  defaultStatus?: WorkTaskStatus;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onSubmit: (payload: {
    title: string;
    instruction: string;
    priority: WorkTaskPriority;
    labels: string[];
    projectId: string | null;
    agentId: string | null;
    status: WorkTaskStatus;
    attachments: ChatAttachment[];
  }) => void;
}

export function TaskComposerCard({
  agents,
  folders,
  allLabels,
  onCreateLabel,
  defaultStatus = 'backlog',
  collapsed,
  onToggleCollapsed,
  inputRef,
  onSubmit,
}: TaskComposerCardProps) {
  const { t } = useTranslation();
  const [instruction, setInstruction] = useState('');
  const [priority, setPriority] = useState<WorkTaskPriority>('none');
  const [labels, setLabels] = useState<string[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!splitMenuOpen) return;
    function handleOutside(event: MouseEvent) {
      if (splitRef.current && !splitRef.current.contains(event.target as Node)) {
        setSplitMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [splitMenuOpen]);

  const canSubmit = instruction.trim().length > 0;

  const commit = (status: WorkTaskStatus) => {
    const clean = instruction.trim();
    if (!clean) return;

    onSubmit({
      title: clean.length > 90 ? `${clean.slice(0, 90).trim()}…` : clean,
      instruction: clean,
      priority,
      labels,
      projectId,
      agentId,
      status,
      attachments,
    });

    setInstruction('');
    setPriority('none');
    setLabels([]);
    setProjectId(null);
    setAgentId(null);
    setAttachments([]);
    setSplitMenuOpen(false);
  };

  const handleToggleLabel = (label: string) => {
    setLabels((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const mapped: ChatAttachment[] = files.map((file) => ({
      id: createId('att'),
      name: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      kind: file.type.startsWith('image/') ? 'image' : 'file',
    }));
    setAttachments((prev) => [...prev, ...mapped]);
    event.target.value = '';
  };

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
      {/* Top input row */}
      <div className="flex items-center gap-2 px-3.5 py-2.5">
        <input
          ref={inputRef}
          type="text"
          value={instruction}
          onChange={(e) => {
            setInstruction(e.target.value);
            if (collapsed && e.target.value.trim()) onToggleCollapsed();
          }}
          onFocus={() => {
            if (collapsed) onToggleCollapsed();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && canSubmit) {
              e.preventDefault();
              commit(defaultStatus);
            }
          }}
          placeholder={t('tasksModule.composer.placeholder')}
          aria-label={t('tasksModule.composer.placeholder')}
          className="h-7 flex-1 bg-transparent text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
        />
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={
            collapsed
              ? t('tasksModule.composer.expandAria')
              : t('tasksModule.composer.collapseAria')
          }
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </div>

      {/* Expandable toolbar + attachments */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="overflow-visible border-t border-[var(--border-hairline)]/80"
          >
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-3.5 pt-2.5">
                {attachments.map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1 text-[11.5px] text-[var(--ink-secondary)]"
                  >
                    <span className="max-w-[160px] truncate">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                      aria-label={`Remove ${att.name}`}
                      className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2">
              <div className="flex flex-wrap items-center gap-0.5">
                <PriorityPicker value={priority} onChange={setPriority} />
                <LabelsPicker
                  selectedLabels={labels}
                  allLabels={allLabels}
                  onToggleLabel={handleToggleLabel}
                  onCreateLabel={onCreateLabel}
                />
                <ProjectPicker value={projectId} folders={folders} onChange={setProjectId} />
                <AgentPicker value={agentId} agents={agents} onChange={setAgentId} />

                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label={t('tasksModule.composer.addAttachment')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Orange split Create task button */}
              <div className="flex items-center gap-1" ref={splitRef}>
                <div className="relative inline-flex items-center">
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={() => commit(defaultStatus)}
                    className={cn(
                      'inline-flex h-8 items-center rounded-lg bg-[#FF6700] px-3.5 text-[12.5px] font-medium text-white transition whitespace-nowrap',
                      canSubmit
                        ? 'hover:bg-[#e85d00]'
                        : 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    {t('tasksModule.composer.createTask')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMenuOpen((v) => !v)}
                    aria-label="More create actions"
                    aria-expanded={splitMenuOpen}
                    className="ms-0.5 inline-flex h-8 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  <AnimatePresence>
                    {splitMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.12 }}
                        className="popover-surface absolute end-0 top-full z-40 mt-1.5 w-48 rounded-xl p-1"
                      >
                        <button
                          type="button"
                          disabled={!canSubmit}
                          onClick={() => commit('in_progress')}
                          className="flex w-full items-center rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-45"
                        >
                          {t('tasksModule.composer.createAndStart')}
                        </button>
                        <button
                          type="button"
                          disabled={!canSubmit}
                          onClick={() => commit('pending_review')}
                          className="flex w-full items-center rounded-lg px-2.5 py-2 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-45"
                        >
                          {t('tasksModule.composer.createInReview')}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
