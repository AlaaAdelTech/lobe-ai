/**
 * @file src/features/tasks/components/GoalsTab.tsx
 * @description Goals tab featuring the faithful empty onboarding screen, Examples templates,
 * 2-step Goal Creation Wizard, nested Add Acceptance Criterion modal, and active Goals cards.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  HelpCircle,
  Layers,
  LayoutGrid,
  List,
  ListTodo,
  MoreHorizontal,
  Paperclip,
  PauseCircle,
  Pencil,
  Plus,
  RotateCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Agent, ChatAttachment } from '../../../types/workspace';
import { createId } from '../../../utils/workspaceLogic';
import { cn } from '../../../utils/cn';
import { GOAL_TEMPLATE_EXAMPLES } from '../seed';
import {
  computeGoalProgress,
  filterGoals,
  formatCompactRelativeTime,
  validateCriterionInput,
  validateGoalStepOne,
} from '../tasksLogic';
import type {
  AcceptanceCriterion,
  GoalItem,
  GoalStatusFilter,
  GoalTemplateExample,
  WorkTaskItem,
} from '../types';
import { AgentPicker } from './TaskPickers';
import { GoalTargetIcon } from './TaskIcons';

interface GoalsTabProps {
  goals: GoalItem[];
  workTasks?: WorkTaskItem[];
  agents: Agent[];
  isRtl: boolean;
  createTrigger?: number;
  onSelectGoal?: (goalId: string) => void;
  onCreateGoal: (payload: Omit<GoalItem, 'id' | 'key' | 'createdAt' | 'status' | 'completedRounds'>) => void;
  onUpdateGoalStatus?: (goalId: string, status: GoalItem['status']) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function GoalsTab({
  goals,
  workTasks = [],
  agents,
  isRtl,
  createTrigger = 0,
  onSelectGoal,
  onCreateGoal,
  onUpdateGoalStatus,
  onDeleteGoal,
}: GoalsTabProps) {
  const { t } = useTranslation();
  const locale: 'ar' | 'en' = isRtl ? 'ar' : 'en';

  // Overview filter & layout state
  const [goalSearch, setGoalSearch] = useState('');
  const [goalAgentFilter, setGoalAgentFilter] = useState<string>('all');
  const [goalStatusFilter, setGoalStatusFilter] = useState<GoalStatusFilter>('all');
  const [goalLayout, setGoalLayout] = useState<'list' | 'grid'>('list');
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [openGoalMenuId, setOpenGoalMenuId] = useState<string | null>(null);

  // Wizard modal state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [criteriaDraftFallback, setCriteriaDraftFallback] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  // Draft goal fields
  const [stepOneText, setStepOneText] = useState('');
  const [stepOneError, setStepOneError] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalContext, setGoalContext] = useState('');
  const [criteria, setCriteria] = useState<AcceptanceCriterion[]>([]);
  const [mainAgentId, setMainAgentId] = useState<string | null>(agents[0]?.id ?? null);
  const [roundBudget, setRoundBudget] = useState(8);
  const [costBudgetText, setCostBudgetText] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  // Nested acceptance criterion modal state
  const [criterionModalOpen, setCriterionModalOpen] = useState(false);
  const [editingCriterionId, setEditingCriterionId] = useState<string | null>(null);
  const [critTitle, setCritTitle] = useState('');
  const [critNotes, setCritNotes] = useState('');
  const [critCheckedBy, setCritCheckedBy] = useState<'agent' | 'user'>('agent');
  const [critJudgePrompt, setCritJudgePrompt] = useState('');
  const [critRequired, setCritRequired] = useState(true);
  const [critError, setCritError] = useState('');

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const lastTriggerRef = useRef(createTrigger);

  useEffect(() => {
    if (createTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = createTrigger;
      openBlankWizard();
    }
  });

  useEffect(() => {
    if (!agentMenuOpen && !openGoalMenuId) return;
    function onOutside(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-goal-popover]')) {
        setAgentMenuOpen(false);
        setOpenGoalMenuId(null);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [agentMenuOpen, openGoalMenuId]);

  const filteredGoals = useMemo(
    () =>
      filterGoals(goals, {
        query: goalSearch,
        agentId: goalAgentFilter,
        statusFilter: goalStatusFilter,
      }),
    [goals, goalSearch, goalAgentFilter, goalStatusFilter]
  );

  const openBlankWizard = () => {
    setStepOneText('');
    setStepOneError('');
    setGoalTitle('');
    setGoalContext('');
    setCriteria([
      {
        id: createId('crit'),
        title: t('goals.wizard.defaultCriterionTitle'),
        notes: '',
        checkedBy: 'agent',
        judgePrompt: '',
        required: true,
      },
    ]);
    setMainAgentId(null);
    setRoundBudget(8);
    setCostBudgetText('');
    setAttachments([]);
    setCriteriaDraftFallback(false);
    setStep(1);
    setWizardOpen(true);
  };

  const openFromTemplate = (tpl: GoalTemplateExample) => {
    const prompt = t(tpl.promptKey);
    const title = t(tpl.titleKey);
    setStepOneText(prompt);
    setStepOneError('');
    setGoalTitle(title);
    setGoalContext(prompt);
    setCriteria([
      {
        id: createId('crit'),
        title: t(tpl.criterionTitleKey),
        notes: '',
        checkedBy: 'agent',
        judgePrompt: t(tpl.criterionJudgeKey),
        required: true,
      },
    ]);
    setMainAgentId(null);
    setRoundBudget(8);
    setCostBudgetText('');
    setAttachments([]);
    setCriteriaDraftFallback(false);
    setStep(2);
    setWizardOpen(true);
  };

  const handleStepOneNext = () => {
    const validation = validateGoalStepOne(stepOneText);
    if (!validation.valid) {
      setStepOneError(t(validation.errorKey ?? 'goals.validation.goalRequired'));
      return;
    }
    const clean = stepOneText.trim();
    if (!goalTitle.trim()) {
      setGoalTitle(clean.length > 72 ? `${clean.slice(0, 72).trim()}…` : clean);
    }
    setGoalContext(clean);
    const defaultTitle = t('goals.wizard.defaultCriterionTitle');
    if (
      criteria.length === 0 ||
      (criteria.length === 1 && criteria[0]?.title === defaultTitle)
    ) {
      setCriteria([
        {
          id: criteria[0]?.id ?? createId('crit'),
          title: clean,
          notes: '',
          checkedBy: 'agent',
          judgePrompt: '',
          required: true,
        },
      ]);
    }
    setCriteriaDraftFallback(true);
    setStepOneError('');
    setStep(2);
  };

  const handleRegenerateCriteria = () => {
    const sourceText = goalContext.trim() || goalTitle.trim();
    if (!sourceText) return;
    setCriteria([
      {
        id: createId('crit'),
        title: sourceText,
        notes: '',
        checkedBy: 'agent',
        judgePrompt: '',
        required: true,
      },
    ]);
    setCriteriaDraftFallback(true);
  };

  const openAddCriterion = () => {
    setEditingCriterionId(null);
    setCritTitle('');
    setCritNotes('');
    setCritCheckedBy('agent');
    setCritJudgePrompt('');
    setCritRequired(true);
    setCritError('');
    setCriterionModalOpen(true);
  };

  const openEditCriterion = (item: AcceptanceCriterion) => {
    setEditingCriterionId(item.id);
    setCritTitle(item.title);
    setCritNotes(item.notes);
    setCritCheckedBy(item.checkedBy);
    setCritJudgePrompt(item.judgePrompt);
    setCritRequired(item.required);
    setCritError('');
    setCriterionModalOpen(true);
  };

  const saveCriterion = () => {
    const validation = validateCriterionInput({ title: critTitle });
    if (!validation.valid) {
      setCritError(t(validation.errorKey ?? 'goals.validation.criterionTitleRequired'));
      return;
    }

    if (editingCriterionId) {
      setCriteria((prev) =>
        prev.map((c) =>
          c.id === editingCriterionId
            ? {
                ...c,
                title: critTitle.trim(),
                notes: critNotes.trim(),
                checkedBy: critCheckedBy,
                judgePrompt: critJudgePrompt.trim(),
                required: critRequired,
              }
            : c
        )
      );
    } else {
      setCriteria((prev) => [
        ...prev,
        {
          id: createId('crit'),
          title: critTitle.trim(),
          notes: critNotes.trim(),
          checkedBy: critCheckedBy,
          judgePrompt: critJudgePrompt.trim(),
          required: critRequired,
        },
      ]);
    }
    setCriterionModalOpen(false);
  };

  const handleSubmitGoal = () => {
    const titleToUse = goalTitle.trim() || goalContext.trim();
    if (!titleToUse) return;
    const parsedCost = parseFloat(costBudgetText);
    onCreateGoal({
      title: titleToUse,
      context: goalContext.trim(),
      criteria,
      mainAgentId,
      executorAgentId: null,
      roundBudget: Math.max(1, Number.isFinite(roundBudget) ? roundBudget : 8),
      costBudget: Number.isFinite(parsedCost) && parsedCost > 0 ? parsedCost : null,
      attachments,
    });
    setWizardOpen(false);
  };

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setAttachments((prev) => [
      ...prev,
      ...files.map((file) => ({
        id: createId('att'),
        name: file.name,
        sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        kind: 'file' as const,
      })),
    ]);
    event.target.value = '';
  };

  const canCreateGoal = Boolean(goalTitle.trim() || goalContext.trim());

  const renderExampleIcon = (icon: GoalTemplateExample['icon']) => {
    if (icon === 'list') return <ListTodo className="h-4 w-4 text-[var(--ink-muted)]" />;
    if (icon === 'calendar') return <CalendarClock className="h-4 w-4 text-[var(--ink-muted)]" />;
    return <Layers className="h-4 w-4 text-[var(--ink-muted)]" />;
  };

  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-1 flex-col px-4 sm:px-6',
        goals.length === 0 ? 'max-w-[760px] py-8' : 'max-w-[1160px] py-6'
      )}
    >
      {goals.length === 0 ? (
        /* Empty onboarding screen for Goals */
        <div className="flex flex-1 flex-col items-center justify-center py-8">
          <div className="mb-3 flex h-12 w-12 items-center justify-center text-[var(--ink-muted)]">
            <GoalTargetIcon className="h-11 w-11" />
          </div>

          <h2 className="font-display text-center text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('goals.emptyTitle')}
          </h2>

          <p className="mt-2.5 max-w-[460px] text-center text-[13.5px] leading-6 text-[var(--ink-muted)]">
            {t('goals.emptyDescription')}
          </p>

          <button
            type="button"
            onClick={openBlankWizard}
            className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF6700] px-4 text-[13px] font-medium text-white shadow-sm transition hover:bg-[#e85d00]"
          >
            <Plus className="h-4 w-4" />
            <span>{t('goals.createFirst')}</span>
          </button>

          {/* Examples section */}
          <div className="mt-14 w-full">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
                {t('goals.examplesTitle')}
              </span>
              <button
                type="button"
                onClick={() => setHowItWorksOpen(true)}
                className="inline-flex items-center gap-1 text-[12px] text-[var(--ink-muted)] transition hover:text-[var(--ink-primary)]"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{t('goals.howItWorks')}</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {GOAL_TEMPLATE_EXAMPLES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => openFromTemplate(tpl)}
                  className="group flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 text-start transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] group-hover:bg-[var(--surface-hover)]">
                    {renderExampleIcon(tpl.icon)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11.5px] text-[var(--ink-muted)]">
                      {t(tpl.categoryKey)}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[12.5px] font-medium leading-5 text-[var(--ink-primary)]">
                      {t(tpl.promptKey)}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Good vs vague goal hint panel */}
            <div className="mt-3.5 space-y-2 rounded-xl bg-[var(--surface-subtle)] px-4 py-3 text-[12px] leading-5">
              <div className="flex items-start gap-2 text-[var(--ink-muted)]">
                <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                <span>{t('goals.badExample')}</span>
              </div>
              <div className="flex items-start gap-2 text-[var(--ink-primary)]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{t('goals.goodExample')}</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Active Goals Overview matching 1-overview.png */
        <div className="space-y-4">
          {/* Toolbar: Goal list (count) + Search + All agents + Status pills + List/Grid toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
                {isRtl ? 'قائمة الأهداف' : 'Goal list'}
              </h2>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--surface-subtle)] px-1.5 text-[12px] font-medium text-[var(--ink-muted)] tabular-nums">
                {filteredGoals.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2" data-goal-popover>
              {/* Search goals */}
              <div className="flex h-8 w-44 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-2.5 sm:w-48">
                <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  value={goalSearch}
                  onChange={(e) => setGoalSearch(e.target.value)}
                  placeholder={isRtl ? 'بحث في الأهداف' : 'Search goals'}
                  aria-label={isRtl ? 'بحث في الأهداف' : 'Search goals'}
                  className="w-full bg-transparent text-[12.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                {goalSearch && (
                  <button
                    type="button"
                    onClick={() => setGoalSearch('')}
                    aria-label={isRtl ? 'مسح البحث' : 'Clear goal search'}
                    className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* All agents dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAgentMenuOpen((v) => !v)}
                  aria-expanded={agentMenuOpen}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                >
                  <Users className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>
                    {goalAgentFilter === 'all'
                      ? isRtl
                        ? 'كل الوكلاء'
                        : 'All agents'
                      : agents.find((a) => a.id === goalAgentFilter)?.name ??
                        (isRtl ? 'كل الوكلاء' : 'All agents')}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                </button>

                {agentMenuOpen && (
                  <div className="popover-surface absolute end-0 top-full z-40 mt-1.5 w-48 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setGoalAgentFilter('all');
                        setAgentMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                    >
                      <span>{isRtl ? 'كل الوكلاء' : 'All agents'}</span>
                      {goalAgentFilter === 'all' && <Check className="h-3.5 w-3.5 text-[#FF6700]" />}
                    </button>
                    {agents.map((ag) => (
                      <button
                        key={ag.id}
                        type="button"
                        onClick={() => {
                          setGoalAgentFilter(ag.id);
                          setAgentMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                      >
                        <span className="truncate">{ag.name}</span>
                        {goalAgentFilter === ag.id && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#FF6700]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Status segmented filter pills */}
              <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 p-0.5">
                {(
                  [
                    { id: 'all', en: 'All', ar: 'الكل' },
                    { id: 'needs_you', en: 'Needs you', ar: 'ينتظرك' },
                    { id: 'in_progress', en: 'In progress', ar: 'قيد التنفيذ' },
                    { id: 'completed', en: 'Completed', ar: 'مكتملة' },
                    { id: 'archived', en: 'Archived', ar: 'مؤرشفة' },
                  ] as const
                ).map((pill) => {
                  const active = goalStatusFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setGoalStatusFilter(pill.id)}
                      className={cn(
                        'h-7 rounded-md px-2.5 text-[12px] font-medium transition whitespace-nowrap',
                        active
                          ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      )}
                    >
                      {isRtl ? pill.ar : pill.en}
                    </button>
                  );
                })}
              </div>

              {/* List / Grid layout toggle */}
              <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 p-0.5">
                <button
                  type="button"
                  onClick={() => setGoalLayout('list')}
                  aria-label={isRtl ? 'عرض القائمة' : 'List view'}
                  aria-pressed={goalLayout === 'list'}
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-md transition',
                    goalLayout === 'list'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setGoalLayout('grid')}
                  aria-label={isRtl ? 'عرض الشبكة' : 'Grid view'}
                  aria-pressed={goalLayout === 'grid'}
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-md transition',
                    goalLayout === 'grid'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Filtered Goal List / Grid */}
          {filteredGoals.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] px-6 py-12 text-center">
              <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                {isRtl ? 'لا توجد أهداف مطابقة للتصفية' : 'No goals match your filters'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setGoalSearch('');
                  setGoalAgentFilter('all');
                  setGoalStatusFilter('all');
                }}
                className="mt-2.5 text-[12.5px] font-medium text-[#FF6700] hover:underline"
              >
                {isRtl ? 'إعادة ضبط التصفية' : 'Reset filters'}
              </button>
            </div>
          ) : goalLayout === 'grid' ? (
            <div className="grid gap-3.5 md:grid-cols-2">
              {filteredGoals.map((goal) => {
                const progress = computeGoalProgress(goal, workTasks);
                const ageLabel = formatCompactRelativeTime(goal.createdAt, locale);
                return (
                  <article
                    key={goal.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {goal.status === 'completed' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : goal.status === 'paused' ? (
                            <PauseCircle className="h-4 w-4 shrink-0 text-blue-500" />
                          ) : goal.status === 'archived' ? (
                            <Archive className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                          ) : (
                            <CircleDashed className="h-4 w-4 shrink-0 text-amber-500" />
                          )}
                          {onSelectGoal ? (
                            <button
                              type="button"
                              onClick={() => onSelectGoal(goal.id)}
                              className="truncate text-start text-[14px] font-semibold text-[var(--ink-primary)] hover:underline"
                            >
                              {goal.title}
                            </button>
                          ) : (
                            <h3 className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
                              {goal.title}
                            </h3>
                          )}
                        </div>

                        <span className="shrink-0 text-[12px] text-[var(--ink-muted)] tabular-nums">
                          {ageLabel}
                        </span>
                      </div>

                      {goal.context && (
                        <p className="line-clamp-2 ps-6 text-[13px] text-[var(--ink-muted)]">
                          {goal.context}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 ps-6 pt-1">
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                        <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                          {isRtl
                            ? `${progress.done}/${progress.total} مهام منجزة`
                            : `${progress.done}/${progress.total} tasks done`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        aria-label={t('goals.card.deleteAria', { title: goal.title })}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
              {filteredGoals.map((goal) => {
                const progress = computeGoalProgress(goal, workTasks);
                const ageLabel = formatCompactRelativeTime(goal.createdAt, locale);
                const menuOpen = openGoalMenuId === goal.id;

                return (
                  <div
                    key={goal.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center sm:gap-6"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5">
                        {goal.status === 'completed' ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : goal.status === 'paused' ? (
                          <PauseCircle className="h-4 w-4 shrink-0 text-blue-500" />
                        ) : goal.status === 'archived' ? (
                          <Archive className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                        ) : (
                          <CircleDashed className="h-4 w-4 shrink-0 text-amber-500" />
                        )}
                        {onSelectGoal ? (
                          <button
                            type="button"
                            onClick={() => onSelectGoal(goal.id)}
                            className="truncate text-start text-[14px] font-semibold text-[var(--ink-primary)] hover:underline"
                          >
                            {goal.title}
                          </button>
                        ) : (
                          <h3 className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
                            {goal.title}
                          </h3>
                        )}
                      </div>

                      {goal.context && (
                        <p className="mt-1 truncate ps-[26px] text-[13px] text-[var(--ink-muted)]">
                          {goal.context}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-6 ps-[26px] sm:ps-0">
                      <div className="flex items-center gap-2.5">
                        <div className="h-1 w-20 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                        <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                          {isRtl
                            ? `${progress.done}/${progress.total} مهام منجزة`
                            : `${progress.done}/${progress.total} tasks done`}
                        </span>
                      </div>

                      <span className="w-8 text-end text-[12px] text-[var(--ink-muted)] tabular-nums">
                        {ageLabel}
                      </span>

                      <div className="relative" data-goal-popover>
                        <button
                          type="button"
                          onClick={() => setOpenGoalMenuId((curr) => (curr === goal.id ? null : goal.id))}
                          aria-label={isRtl ? 'إجراءات الهدف' : 'More goal actions'}
                          aria-expanded={menuOpen}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>

                        {menuOpen && (
                          <div
                            role="menu"
                            className="popover-surface absolute end-0 top-full z-40 mt-1 w-44 rounded-xl p-1"
                          >
                            {onUpdateGoalStatus && (
                              <>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    onUpdateGoalStatus(
                                      goal.id,
                                      goal.status === 'paused' ? 'active' : 'paused'
                                    );
                                    setOpenGoalMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                                >
                                  <PauseCircle className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                                  <span>
                                    {goal.status === 'paused'
                                      ? isRtl
                                        ? 'استئناف الهدف'
                                        : 'Resume goal'
                                      : isRtl
                                      ? 'إيقاف مؤقت'
                                      : 'Needs review'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    onUpdateGoalStatus(goal.id, 'completed');
                                    setOpenGoalMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                                  <span>{isRtl ? 'تعيين كمكتمل' : 'Mark completed'}</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    onUpdateGoalStatus(
                                      goal.id,
                                      goal.status === 'archived' ? 'active' : 'archived'
                                    );
                                    setOpenGoalMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                                >
                                  <Archive className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                                  <span>
                                    {goal.status === 'archived'
                                      ? isRtl
                                        ? 'استعادة'
                                        : 'Restore'
                                      : isRtl
                                      ? 'أرشفة'
                                      : 'Archive'}
                                  </span>
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                onDeleteGoal(goal.id);
                                setOpenGoalMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] text-rose-600 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>{isRtl ? 'حذف' : 'Delete'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* How It Works Modal */}
      <AnimatePresence>
        {howItWorksOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
            onClick={() => setHowItWorksOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="popover-surface w-full max-w-[440px] rounded-2xl p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[16px] font-semibold text-[var(--ink-primary)]">
                  {t('goals.howItWorks')}
                </h3>
                <button
                  type="button"
                  onClick={() => setHowItWorksOpen(false)}
                  aria-label={t('goals.close')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-[13.5px] leading-6 text-[var(--ink-secondary)]">
                {t('goals.howItWorksBody')}
              </p>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setHowItWorksOpen(false)}
                  className="h-8 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white hover:bg-[#e85d00]"
                >
                  {t('goals.close')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2-Step Goal Creation Wizard Modal */}
      <AnimatePresence>
        {wizardOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[1px]"
            onClick={() => setWizardOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="popover-surface flex max-h-[90vh] w-full max-w-[680px] flex-col rounded-2xl overflow-hidden"
            >
              {step === 1 ? (
                /* Step 1 of 2 — matching image_339c5a21.png */
                <>
                  <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-2">
                    <h2 className="font-display text-[19px] font-semibold text-[var(--ink-primary)]">
                      {t('goals.wizard.step1Title')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setWizardOpen(false)}
                      aria-label={t('goals.close')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 px-6 py-2">
                    <textarea
                      autoFocus
                      rows={7}
                      value={stepOneText}
                      onChange={(e) => {
                        setStepOneText(e.target.value);
                        if (stepOneError) setStepOneError('');
                      }}
                      placeholder={t('goals.wizard.step1Placeholder')}
                      className="w-full resize-none bg-transparent text-[14px] leading-6 text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                    />
                    {stepOneError && (
                      <p className="mt-1 text-[12px] text-rose-600">{stepOneError}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-6 py-3.5">
                    <span className="text-[12px] text-[var(--ink-muted)]">
                      {t('goals.wizard.step1Hint')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStepOneError('');
                          setCriteriaDraftFallback(false);
                          setStep(2);
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{t('goals.wizard.startBlank')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleStepOneNext}
                        className={cn(
                          'inline-flex h-8 items-center rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white transition',
                          stepOneText.trim() ? 'hover:bg-[#e85d00]' : 'opacity-65 hover:opacity-100'
                        )}
                      >
                        {t('goals.wizard.next')}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                /* Step 2 of 2 — matching image_385bb4a9.png */
                <>
                  <div className="flex items-center justify-between gap-3 px-6 pt-4 pb-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      aria-label={t('goals.wizard.backAria')}
                      className="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 text-[12.5px] text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <BackIcon className="h-3.5 w-3.5" />
                      <span>{t('goals.wizard.step2Label')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWizardOpen(false)}
                      aria-label={t('goals.close')}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto px-6 py-2 space-y-5">
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={goalTitle}
                        onChange={(e) => setGoalTitle(e.target.value)}
                        placeholder={t('goals.wizard.titlePlaceholder')}
                        className="w-full bg-transparent font-display text-[19px] font-semibold text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                      />
                      {criteriaDraftFallback && (
                        <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
                          <span className="text-amber-600 dark:text-amber-400">
                            {isRtl
                              ? 'تعذر صياغة معايير القبول، لذا تم استخدام هدفك كمعيار.'
                              : 'Could not draft acceptance criteria, so your goal was used as the criterion.'}
                          </span>
                          <button
                            type="button"
                            onClick={handleRegenerateCriteria}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                          >
                            <RotateCw className="h-3 w-3" />
                            <span>{isRtl ? 'إعادة التوليد' : 'Regenerate'}</span>
                          </button>
                        </div>
                      )}
                      <textarea
                        rows={2}
                        value={goalContext}
                        onChange={(e) => setGoalContext(e.target.value)}
                        placeholder={t('goals.wizard.contextPlaceholder')}
                        className="w-full resize-none bg-transparent text-[13.5px] leading-6 text-[var(--ink-secondary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                      />
                    </div>

                    {/* Acceptance criteria */}
                    <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-[var(--ink-secondary)]" />
                          <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                            {t('goals.wizard.criteriaTitle')}
                          </span>
                          <span className="text-[12px] text-[var(--ink-muted)]">
                            {t('goals.wizard.criteriaSubtitle')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={openAddCriterion}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t('goals.wizard.addCriterion')}</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {criteria.map((item, idx) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-2.5"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              <span className="font-mono text-[11.5px] font-medium text-[var(--ink-muted)] shrink-0">
                                C{idx + 1}
                              </span>
                              <span className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
                                {item.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {item.required && (
                                <span className="rounded bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                                  {t('goals.wizard.required')}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditCriterion(item)}
                                aria-label={t('goals.wizard.editCriterionAria')}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setCriteria((prev) => prev.filter((c) => c.id !== item.id))
                                }
                                aria-label={t('goals.wizard.deleteCriterionAria')}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Agents */}
                    <section className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                      <h3 className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {t('goals.wizard.agentsTitle')}
                      </h3>
                      <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1">
                        <span className="text-[12px] text-[var(--ink-muted)]">
                          {t('goals.wizard.planLabel')}
                        </span>
                        <AgentPicker
                          value={mainAgentId}
                          agents={agents}
                          onChange={setMainAgentId}
                          triggerLabel={t('goals.wizard.chooseMainAgent')}
                        />
                      </div>
                      <p className="text-[12px] text-[var(--ink-muted)]">
                        {t('goals.wizard.agentsHint')}
                      </p>
                    </section>

                    {/* Budget */}
                    <section className="space-y-3 border-t border-[var(--border-hairline)] pt-4 pb-2">
                      <h3 className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {t('goals.wizard.budgetTitle')}
                      </h3>

                      <div className="grid gap-3 sm:grid-cols-[120px_140px_1fr] sm:items-center">
                        <label className="text-[12.5px] text-[var(--ink-secondary)]">
                          {t('goals.wizard.roundBudget')}
                        </label>
                        <div className="flex h-8 items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5">
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={roundBudget}
                            onChange={(e) => setRoundBudget(Number(e.target.value) || 1)}
                            className="w-12 bg-transparent text-[13px] text-[var(--ink-primary)] tabular-nums focus:outline-none"
                          />
                          <span className="text-[12px] text-[var(--ink-muted)]">
                            {t('goals.wizard.roundsUnit')}
                          </span>
                        </div>
                        <span className="text-[12px] text-[var(--ink-muted)]">
                          {t('goals.wizard.roundBudgetHint')}
                        </span>

                        <label className="text-[12.5px] text-[var(--ink-secondary)]">
                          {t('goals.wizard.costBudget')}
                        </label>
                        <div className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5">
                          <span className="text-[12.5px] text-[var(--ink-muted)]">$</span>
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={costBudgetText}
                            onChange={(e) => setCostBudgetText(e.target.value)}
                            placeholder={t('goals.wizard.noCap')}
                            className="w-full bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] tabular-nums focus:outline-none"
                          />
                        </div>
                        <span className="text-[12px] text-[var(--ink-muted)]">
                          {t('goals.wizard.costBudgetHint')}
                        </span>
                      </div>
                    </section>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-6 py-3">
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={handleFiles}
                      />
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        aria-label={t('tasksModule.composer.addAttachment')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                      >
                        <Paperclip className="h-4 w-4" />
                      </button>
                      {attachments.length > 0 && (
                        <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                          {attachments.length}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!canCreateGoal}
                      onClick={handleSubmitGoal}
                      className={cn(
                        'inline-flex h-8 items-center rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white transition',
                        canCreateGoal ? 'hover:bg-[#e85d00]' : 'opacity-50 cursor-not-allowed'
                      )}
                    >
                      {t('goals.wizard.createGoal')}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nested Add/Edit Acceptance Criterion Modal — matching image_91ddf600.png */}
      <AnimatePresence>
        {criterionModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
            onClick={() => setCriterionModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="popover-surface w-full max-w-[490px] rounded-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 pt-4 pb-3">
                <h3 className="font-display text-[15.5px] font-semibold text-[var(--ink-primary)]">
                  {editingCriterionId
                    ? t('goals.criterionModal.titleEdit')
                    : t('goals.criterionModal.titleAdd')}
                </h3>
                <button
                  type="button"
                  onClick={() => setCriterionModalOpen(false)}
                  aria-label={t('goals.close')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 px-5 pb-4">
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    {t('goals.criterionModal.fieldTitle')}
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={critTitle}
                    onChange={(e) => {
                      setCritTitle(e.target.value);
                      if (critError) setCritError('');
                    }}
                    placeholder={t('goals.criterionModal.fieldTitlePlaceholder')}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                  />
                  {critError && <p className="mt-1 text-[12px] text-rose-600">{critError}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    {t('goals.criterionModal.fieldNotes')}
                  </label>
                  <textarea
                    rows={2}
                    value={critNotes}
                    onChange={(e) => setCritNotes(e.target.value)}
                    placeholder={t('goals.criterionModal.fieldNotesPlaceholder')}
                    className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    {t('goals.criterionModal.fieldCheckedBy')}
                  </label>
                  <select
                    value={critCheckedBy}
                    onChange={(e) => setCritCheckedBy(e.target.value as 'agent' | 'user')}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] focus:border-[#FF6700] focus:outline-none"
                  >
                    <option value="agent">{t('goals.criterionModal.checkerAgent')}</option>
                    <option value="user">{t('goals.criterionModal.checkerUser')}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    {t('goals.criterionModal.fieldJudgePrompt')}
                  </label>
                  <textarea
                    rows={3}
                    value={critJudgePrompt}
                    onChange={(e) => setCritJudgePrompt(e.target.value)}
                    placeholder={t('goals.criterionModal.fieldJudgePlaceholder')}
                    className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#FF6700] focus:outline-none"
                  />
                </div>

                {/* Required toggle switch */}
                <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-[var(--ink-primary)]">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={critRequired}
                    onClick={() => setCritRequired((v) => !v)}
                    className={cn(
                      'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                      critRequired ? 'bg-[#FF6700]' : 'bg-[var(--border-strong)]'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform',
                        critRequired
                          ? isRtl
                            ? '-translate-x-4.5'
                            : 'translate-x-4.5'
                          : isRtl
                          ? '-translate-x-0.5'
                          : 'translate-x-0.5'
                      )}
                    />
                  </button>
                  <span>{t('goals.criterionModal.requiredToggle')}</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] px-5 py-3">
                <button
                  type="button"
                  onClick={() => setCriterionModalOpen(false)}
                  className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 text-[12.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {t('goals.criterionModal.cancel')}
                </button>
                <button
                  type="button"
                  onClick={saveCriterion}
                  className="h-8 rounded-lg bg-[#FF6700] px-4 text-[12.5px] font-medium text-white transition hover:bg-[#e85d00]"
                >
                  {editingCriterionId
                    ? t('goals.criterionModal.save')
                    : t('goals.criterionModal.add')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
