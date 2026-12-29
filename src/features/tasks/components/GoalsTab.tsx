/**
 * @file src/features/tasks/components/GoalsTab.tsx
 * @description Goals tab featuring the faithful empty onboarding screen, Examples templates,
 * 2-step Goal Creation Wizard, nested Add Acceptance Criterion modal, and active Goals cards.
 */

import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  HelpCircle,
  Infinity as InfinityIcon,
  Layers,
  ListTodo,
  Paperclip,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Agent, ChatAttachment } from '../../../types/workspace';
import { createId } from '../../../utils/workspaceLogic';
import { cn } from '../../../utils/cn';
import { GOAL_TEMPLATE_EXAMPLES } from '../seed';
import { validateCriterionInput, validateGoalStepOne } from '../tasksLogic';
import type { AcceptanceCriterion, GoalItem, GoalTemplateExample } from '../types';
import { AgentPicker } from './TaskPickers';

interface GoalsTabProps {
  goals: GoalItem[];
  agents: Agent[];
  isRtl: boolean;
  onCreateGoal: (payload: Omit<GoalItem, 'id' | 'key' | 'createdAt' | 'status' | 'completedRounds'>) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function GoalsTab({ goals, agents, isRtl, onCreateGoal, onDeleteGoal }: GoalsTabProps) {
  const { t } = useTranslation();

  // Wizard modal state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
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
    setStepOneError('');
    setStep(2);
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
    <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-4 py-8 sm:px-6">
      {goals.length === 0 ? (
        /* Exact empty onboarding screen matching image_3a04f4a2.png */
        <div className="flex flex-1 flex-col items-center justify-center py-8">
          <div className="mb-3 flex h-12 w-12 items-center justify-center text-[var(--ink-muted)]">
            <InfinityIcon className="h-11 w-11" strokeWidth={1.7} />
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
        /* Active Goals List */
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              {t('tasksModule.tabs.goals')} ({goals.length})
            </h2>
            <button
              type="button"
              onClick={openBlankWizard}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF6700] px-3.5 text-[12.5px] font-medium text-white transition hover:bg-[#e85d00]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t('goals.createNew')}</span>
            </button>
          </div>

          <div className="space-y-3">
            {goals.map((goal) => {
              const agent = agents.find((a) => a.id === goal.mainAgentId) ?? null;
              return (
                <div
                  key={goal.id}
                  className="group rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 transition hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                          {goal.key}
                        </span>
                        <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">
                          {goal.title}
                        </h3>
                        <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          {t('goals.card.statusActive')}
                        </span>
                      </div>
                      {goal.context && (
                        <p className="mt-1.5 line-clamp-2 text-[13px] text-[var(--ink-secondary)]">
                          {goal.context}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>{t('goals.card.criteriaCount', { count: goal.criteria.length })}</span>
                        </span>
                        <span className="tabular-nums">
                          {t('goals.card.rounds', { count: goal.roundBudget })}
                        </span>
                        <span className="tabular-nums">
                          {goal.costBudget ? `$${goal.costBudget}` : t('goals.card.noCap')}
                        </span>
                        {agent && <span>· {agent.name}</span>}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={t('goals.card.deleteAria', { title: goal.title })}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] opacity-0 transition hover:bg-rose-500/10 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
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
