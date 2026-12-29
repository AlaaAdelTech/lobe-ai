import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAgentsFromTemplates,
  buildPersonalizedGreeting,
  cycleThemeMode,
  getNextStep,
  getPrevStep,
  normalizeDisplayName,
  parseOnboardingQueryFlags,
  rankAgentTemplates,
  resolveEffectiveLocale,
  resolveEffectiveTheme,
  toggleSelection,
  validateDisplayName,
} from './onboardingLogic';
import { ONBOARDING_AGENT_TEMPLATES } from './data';
import type { Agent } from '../../types/workspace';

test('step navigation moves cleanly forward and clamps at boundaries', () => {
  assert.equal(getPrevStep('welcome'), 'welcome');
  assert.equal(getNextStep('welcome'), 'language');
  assert.equal(getNextStep('language'), 'name');
  assert.equal(getNextStep('name'), 'interests');
  assert.equal(getNextStep('interests'), 'templates');
  assert.equal(getNextStep('templates'), 'templates');
  assert.equal(getPrevStep('templates'), 'interests');
});

test('locale resolution respects explicit preference and browser fallback', () => {
  assert.equal(resolveEffectiveLocale('ar', 'en-US'), 'ar');
  assert.equal(resolveEffectiveLocale('en', 'ar-EG'), 'en');
  assert.equal(resolveEffectiveLocale('auto', 'en-GB'), 'en');
  assert.equal(resolveEffectiveLocale('auto', 'ar-SA'), 'ar');
  assert.equal(resolveEffectiveLocale('auto', 'fr-FR'), 'ar');
});

test('theme cycling and resolution work deterministically', () => {
  assert.equal(cycleThemeMode('system'), 'light');
  assert.equal(cycleThemeMode('light'), 'dark');
  assert.equal(cycleThemeMode('dark'), 'system');
  assert.equal(resolveEffectiveTheme('system', true), 'dark');
  assert.equal(resolveEffectiveTheme('system', false), 'light');
  assert.equal(resolveEffectiveTheme('light', true), 'light');
  assert.equal(resolveEffectiveTheme('dark', false), 'dark');
});

test('display name normalization and validation reject empty and oversized names', () => {
  assert.equal(normalizeDisplayName('  علاء   عادل  '), 'علاء عادل');
  assert.deepEqual(validateDisplayName('   '), { valid: false, normalized: '' });
  assert.deepEqual(validateDisplayName('Alaa'), { valid: true, normalized: 'Alaa' });
  assert.equal(validateDisplayName('a'.repeat(61)).valid, false);
});

test('toggleSelection adds and removes items immutably', () => {
  const initial = ['design', 'programming'];
  assert.deepEqual(toggleSelection(initial, 'marketing'), ['design', 'programming', 'marketing']);
  assert.deepEqual(toggleSelection(initial, 'design'), ['programming']);
  assert.deepEqual(initial, ['design', 'programming']);
});

test('rankAgentTemplates prioritizes templates matching chosen interests', () => {
  const ranked = rankAgentTemplates(ONBOARDING_AGENT_TEMPLATES, ['programming', 'design']);
  assert.equal(ranked[0].template.id, 'tpl-frontend-architect');
  assert.equal(ranked[0].matchCount, 2);
  assert.equal(ranked[0].recommended, true);
  assert.equal(ranked[ranked.length - 1].recommended, false);
});

test('buildAgentsFromTemplates creates localized agents without duplicating existing ones', () => {
  const existing: Agent[] = [
    {
      id: 'axoz',
      name: 'Zinok',
      role: 'General',
      instructions: 'help',
      color: '#FF6700',
      defaultModelId: 'deepseek-v4.1-flash:free',
      greetingHint: 'Hi',
      isDefault: true,
    },
    {
      id: 'agent-tpl-frontend-architect',
      name: 'UI Architect',
      role: 'Engineering',
      instructions: 'build',
      color: '#2563EB',
      defaultModelId: 'Kimi K2.7 Code',
      greetingHint: 'Hello',
      fromMarketId: 'tpl-frontend-architect',
    },
  ];

  const added = buildAgentsFromTemplates(
    ONBOARDING_AGENT_TEMPLATES,
    ['tpl-frontend-architect', 'tpl-research-analyst'],
    existing,
    'en'
  );
  assert.equal(added.length, 1);
  assert.equal(added[0].name, 'Research Analyst');
  assert.equal(added[0].fromMarketId, 'tpl-research-analyst');
});

test('buildPersonalizedGreeting formats Arabic and English greetings properly', () => {
  assert.equal(buildPersonalizedGreeting(9, 'علاء', 'ar'), 'صباح الخير، علاء.');
  assert.equal(buildPersonalizedGreeting(19, 'علاء', 'ar'), 'مساء الخير، علاء.');
  assert.equal(buildPersonalizedGreeting(19, 'مستخدم مساحة العمل', 'ar'), 'مساء الخير');
  assert.equal(buildPersonalizedGreeting(9, 'Alaa', 'en'), 'Good morning, Alaa.');
  assert.equal(buildPersonalizedGreeting(20, 'Alaa', 'en'), 'Good evening, Alaa.');
  assert.equal(buildPersonalizedGreeting(14, '', 'en'), 'Good afternoon.');
});

test('parseOnboardingQueryFlags detects autostart and onboarding flags', () => {
  assert.deepEqual(parseOnboardingQueryFlags('?autostart=1'), {
    forceAutostart: true,
    forceOnboarding: false,
  });
  assert.deepEqual(parseOnboardingQueryFlags('?onboarding=1'), {
    forceAutostart: false,
    forceOnboarding: true,
  });
  assert.deepEqual(parseOnboardingQueryFlags(''), {
    forceAutostart: false,
    forceOnboarding: false,
  });
});
