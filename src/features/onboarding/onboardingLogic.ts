import type { Agent } from '../../types/workspace';
import { ONBOARDING_STEPS } from './data';
import type {
  EffectiveLocale,
  InterestId,
  LanguagePreference,
  OnboardingAgentTemplate,
  OnboardingStep,
  ThemeMode,
} from './types';

export function resolveEffectiveLocale(
  preference: LanguagePreference,
  browserLanguage?: string
): EffectiveLocale {
  if (preference === 'ar' || preference === 'en') return preference;
  const lang = (browserLanguage ?? '').toLowerCase();
  if (lang.startsWith('en')) return 'en';
  return 'ar';
}

export function resolveEffectiveTheme(
  mode: ThemeMode,
  prefersDark: boolean
): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  return prefersDark ? 'dark' : 'light';
}

export function cycleThemeMode(current: ThemeMode): ThemeMode {
  if (current === 'system') return 'light';
  if (current === 'light') return 'dark';
  return 'system';
}

export function getStepIndex(step: OnboardingStep): number {
  return ONBOARDING_STEPS.indexOf(step);
}

export function getNextStep(step: OnboardingStep): OnboardingStep {
  const idx = getStepIndex(step);
  if (idx < 0 || idx >= ONBOARDING_STEPS.length - 1) return ONBOARDING_STEPS[ONBOARDING_STEPS.length - 1];
  return ONBOARDING_STEPS[idx + 1];
}

export function getPrevStep(step: OnboardingStep): OnboardingStep {
  const idx = getStepIndex(step);
  if (idx <= 0) return ONBOARDING_STEPS[0];
  return ONBOARDING_STEPS[idx - 1];
}

export function normalizeDisplayName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function validateDisplayName(raw: string): { valid: boolean; normalized: string } {
  const normalized = normalizeDisplayName(raw);
  return {
    valid: normalized.length >= 1 && normalized.length <= 60,
    normalized,
  };
}

export function toggleSelection<T extends string>(list: readonly T[], item: T): T[] {
  if (list.includes(item)) {
    return list.filter((entry) => entry !== item);
  }
  return [...list, item];
}

export interface RankedTemplate {
  template: OnboardingAgentTemplate;
  matchCount: number;
  recommended: boolean;
}

export function rankAgentTemplates(
  templates: readonly OnboardingAgentTemplate[],
  selectedInterests: readonly InterestId[]
): RankedTemplate[] {
  const interestSet = new Set(selectedInterests);
  return templates
    .map((template) => {
      const matchCount = template.interests.reduce(
        (count, interest) => count + (interestSet.has(interest) ? 1 : 0),
        0
      );
      return {
        template,
        matchCount,
        recommended: matchCount > 0,
      };
    })
    .sort((a, b) => b.matchCount - a.matchCount);
}

export function buildAgentsFromTemplates(
  templates: readonly OnboardingAgentTemplate[],
  selectedIds: readonly string[],
  existingAgents: readonly Agent[],
  locale: EffectiveLocale
): Agent[] {
  const existingTemplateIds = new Set(
    existingAgents.map((agent) => agent.fromMarketId).filter(Boolean)
  );
  const picked = new Set(selectedIds);
  const additions: Agent[] = [];

  for (const tpl of templates) {
    if (!picked.has(tpl.id) || existingTemplateIds.has(tpl.id)) continue;
    additions.push({
      id: `agent-${tpl.id}`,
      name: tpl.name[locale],
      role: tpl.role[locale],
      instructions: tpl.instructions[locale],
      color: tpl.color,
      defaultModelId: tpl.defaultModelId,
      greetingHint: tpl.greetingHint[locale],
      fromMarketId: tpl.id,
    });
  }

  return additions;
}

export function buildPersonalizedGreeting(
  hour: number,
  displayName: string,
  locale: EffectiveLocale
): string {
  const cleanName = normalizeDisplayName(displayName);
  const isGenericArabic = cleanName === 'مستخدم مساحة العمل';
  const hasPersonalName = cleanName.length > 0 && !isGenericArabic;

  if (locale === 'en') {
    const base = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 18 ? 'Good afternoon' : 'Good evening';
    return hasPersonalName ? `${base}, ${cleanName}.` : `${base}.`;
  }

  const base = hour >= 5 && hour < 12 ? 'صباح الخير' : 'مساء الخير';
  return hasPersonalName ? `${base}، ${cleanName}.` : base;
}

export function parseOnboardingQueryFlags(search: string): {
  forceAutostart: boolean;
  forceOnboarding: boolean;
} {
  const params = new URLSearchParams(search);
  return {
    forceAutostart: params.get('autostart') === '1',
    forceOnboarding: params.get('onboarding') === '1',
  };
}
