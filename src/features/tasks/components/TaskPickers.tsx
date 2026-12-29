/**
 * @file src/features/tasks/components/TaskPickers.tsx
 * @description Reusable popover pickers for Priority (1-5 shortcuts), Labels (search & create),
 * Project selection, and Agent assignment.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bot, Check, Folder, Plus, Tag, UserRound } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Agent, WorkspaceFolder } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import { PRIORITY_OPTIONS } from '../tasksLogic';
import type { WorkTaskPriority } from '../types';
import { TaskPriorityIcon } from './TaskIcons';

/** Hook to close popovers when clicking outside or pressing Escape. */
function useDismissOnOutside(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onClose();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return ref;
}

/** Priority selector with keyboard shortcuts 1–5 matching the reference dropdown. */
export function PriorityPicker({
  value,
  onChange,
  compact = false,
}: {
  value: WorkTaskPriority;
  onChange: (next: WorkTaskPriority) => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useDismissOnOutside(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    function handleDigit(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const match = PRIORITY_OPTIONS.find((opt) => opt.shortcut === event.key);
      if (match) {
        event.preventDefault();
        onChange(match.id);
        setOpen(false);
      }
    }
    window.addEventListener('keydown', handleDigit);
    return () => window.removeEventListener('keydown', handleDigit);
  }, [open, onChange]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap',
          value === 'none'
            ? 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            : 'bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]',
          compact && 'px-1.5'
        )}
      >
        <TaskPriorityIcon priority={value} />
        <span>{t(`tasksModule.priorities.${value}`)}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            role="listbox"
            className="popover-surface absolute start-0 top-full z-40 mt-1.5 w-48 rounded-xl p-1"
          >
            {PRIORITY_OPTIONS.map((opt) => {
              const selected = value === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                    selected
                      ? 'bg-[var(--surface-hover)] text-[var(--ink-primary)] font-medium'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <TaskPriorityIcon priority={opt.id} />
                    <span>{t(`tasksModule.priorities.${opt.id}`)}</span>
                  </span>
                  <span className="flex items-center gap-2 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                    {selected && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
                    <span>{opt.shortcut}</span>
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Searchable multi-select label picker with inline creation. */
export function LabelsPicker({
  selectedLabels,
  allLabels,
  onToggleLabel,
  onCreateLabel,
}: {
  selectedLabels: string[];
  allLabels: string[];
  onToggleLabel: (label: string) => void;
  onCreateLabel: (label: string) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useDismissOnOutside(open, () => setOpen(false));

  const trimmed = query.trim();
  const filtered = allLabels.filter((lbl) =>
    lbl.toLowerCase().includes(trimmed.toLowerCase())
  );
  const canCreate =
    trimmed.length > 0 &&
    !allLabels.some((lbl) => lbl.toLowerCase() === trimmed.toLowerCase());

  const handleCreate = () => {
    if (!canCreate) return;
    onCreateLabel(trimmed);
    if (!selectedLabels.includes(trimmed)) {
      onToggleLabel(trimmed);
    }
    setQuery('');
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap',
          selectedLabels.length > 0
            ? 'bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
        )}
      >
        <Tag className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
        <span>
          {selectedLabels.length > 0
            ? selectedLabels.length === 1
              ? selectedLabels[0]
              : `${selectedLabels.length}`
            : t('tasksModule.pickers.labels')}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="popover-surface absolute start-0 top-full z-40 mt-1.5 w-64 rounded-xl overflow-hidden"
          >
            <div className="border-b border-[var(--border-hairline)] p-2">
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canCreate) {
                    e.preventDefault();
                    handleCreate();
                  }
                }}
                placeholder={t('tasksModule.pickers.searchLabels')}
                className="w-full bg-transparent px-1.5 py-1 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>

            <div className="max-h-52 overflow-y-auto p-1.5">
              {filtered.length === 0 && !canCreate && (
                <div className="px-2.5 py-4 text-center text-[12px] text-[var(--ink-muted)]">
                  {t('tasksModule.pickers.noLabels')}
                </div>
              )}

              {filtered.map((lbl) => {
                const active = selectedLabels.includes(lbl);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => onToggleLabel(lbl)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Tag className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
                      <span className="truncate">{lbl}</span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-[#FF6700] shrink-0" />}
                  </button>
                );
              })}

              {canCreate && (
                <button
                  type="button"
                  onClick={handleCreate}
                  className="mt-0.5 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#FF6700] transition hover:bg-[#FF6700]/10"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {t('tasksModule.pickers.createLabel', { name: trimmed })}
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Searchable project/folder selector matching the reference dropdown. */
export function ProjectPicker({
  value,
  folders,
  onChange,
}: {
  value: string | null;
  folders: WorkspaceFolder[];
  onChange: (projectId: string | null) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useDismissOnOutside(open, () => setOpen(false));

  const selectedFolder = folders.find((f) => f.id === value) ?? null;
  const filtered = folders.filter((f) =>
    f.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap',
          selectedFolder
            ? 'bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
        )}
      >
        <Folder className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
        <span className="max-w-[120px] truncate">
          {selectedFolder ? selectedFolder.name : t('tasksModule.pickers.project')}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="popover-surface absolute start-0 top-full z-40 mt-1.5 w-56 rounded-xl overflow-hidden"
          >
            <div className="border-b border-[var(--border-hairline)] p-2">
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('tasksModule.pickers.searchProjects')}
                className="w-full bg-transparent px-1.5 py-1 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>

            <div className="max-h-52 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <span className="flex items-center gap-2">
                  <Folder className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>{t('tasksModule.pickers.noProject')}</span>
                </span>
                {value === null && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
              </button>

              {filtered.map((folder) => {
                const selected = folder.id === value;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => {
                      onChange(folder.id);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF6700]/80 shrink-0" />
                      <span className="truncate">{folder.name}</span>
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Searchable agent selector matching the reference dropdown. */
export function AgentPicker({
  value,
  agents,
  onChange,
  triggerLabel,
  className,
}: {
  value: string | null;
  agents: Agent[];
  onChange: (agentId: string | null) => void;
  triggerLabel?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useDismissOnOutside(open, () => setOpen(false));

  const selectedAgent = agents.find((a) => a.id === value) ?? null;
  const filtered = agents.filter(
    (a) =>
      a.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      a.role.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap',
          selectedAgent
            ? 'bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]',
          className
        )}
      >
        {selectedAgent ? (
          <span
            className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
            style={{ backgroundColor: selectedAgent.color }}
            aria-hidden="true"
          >
            {selectedAgent.name.slice(0, 1).toUpperCase()}
          </span>
        ) : (
          <Bot className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
        )}
        <span className="max-w-[130px] truncate">
          {selectedAgent
            ? selectedAgent.name
            : triggerLabel ?? t('tasksModule.pickers.agent')}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="popover-surface absolute start-0 top-full z-40 mt-1.5 w-60 rounded-xl overflow-hidden"
          >
            <div className="border-b border-[var(--border-hairline)] p-2">
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('tasksModule.pickers.searchAgent')}
                className="w-full bg-transparent px-1.5 py-1 text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>

            <div className="max-h-56 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
              >
                <span className="flex items-center gap-2">
                  <UserRound className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>{t('tasksModule.pickers.unassigned')}</span>
                </span>
                {value === null && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)]" />}
              </button>

              {filtered.map((agent) => {
                const selected = agent.id === value;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => {
                      onChange(agent.id);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                        style={{ backgroundColor: agent.color }}
                        aria-hidden="true"
                      >
                        {agent.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate">{agent.name}</span>
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 text-[var(--ink-primary)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
