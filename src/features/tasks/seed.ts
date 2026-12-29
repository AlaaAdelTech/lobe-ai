/**
 * @file src/features/tasks/seed.ts
 * @description Clean, neutral default state and Goal template definitions for Axoz.
 * Contains zero personal or copied demo data from reference screenshots.
 */

import type { GoalTemplateExample, TasksModuleState } from './types';
import { DEFAULT_TASK_DISPLAY_OPTIONS } from './tasksLogic';

/**
 * Clickable Goal templates shown on the empty Goals state.
 */
export const GOAL_TEMPLATE_EXAMPLES: readonly GoalTemplateExample[] = [
  {
    id: 'tpl-cleanup',
    categoryKey: 'goals.examples.cleanup.category',
    promptKey: 'goals.examples.cleanup.prompt',
    titleKey: 'goals.examples.cleanup.title',
    criterionTitleKey: 'goals.examples.cleanup.criterionTitle',
    criterionJudgeKey: 'goals.examples.cleanup.criterionJudge',
    icon: 'list',
  },
  {
    id: 'tpl-recurring',
    categoryKey: 'goals.examples.recurring.category',
    promptKey: 'goals.examples.recurring.prompt',
    titleKey: 'goals.examples.recurring.title',
    criterionTitleKey: 'goals.examples.recurring.criterionTitle',
    criterionJudgeKey: 'goals.examples.recurring.criterionJudge',
    icon: 'calendar',
  },
  {
    id: 'tpl-target',
    categoryKey: 'goals.examples.target.category',
    promptKey: 'goals.examples.target.prompt',
    titleKey: 'goals.examples.target.title',
    criterionTitleKey: 'goals.examples.target.criterionTitle',
    criterionJudgeKey: 'goals.examples.target.criterionJudge',
    icon: 'layers',
  },
] as const;

/**
 * Clean initial state for the Tasks & Goals module.
 * Goals and Scheduled start empty to faithfully match the onboarding states.
 */
export function createInitialTasksModuleState(): TasksModuleState {
  return {
    workTasks: [],
    taskLabels: [],
    goals: [],
    scheduledTasks: [],
    nextTaskNumber: 1,
    taskAgentTopics: [],
    activeTaskAgentTopicId: null,
    taskDisplayOptions: { ...DEFAULT_TASK_DISPLAY_OPTIONS },
  };
}
