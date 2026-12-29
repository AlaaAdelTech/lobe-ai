import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConversationTitle,
  computeTaskStats,
  filterLibraryItems,
  filterSkills,
  filterTasks,
  generateContextualReply,
  getArabicGreeting,
  nextTaskStatus,
  searchWorkspace,
} from './workspaceLogic';
import {
  DEFAULT_AGENTS,
  DEFAULT_LIBRARY,
  DEFAULT_MODELS,
  DEFAULT_SKILLS,
  DEFAULT_TASKS,
} from '../data/seedData';

test('getArabicGreeting returns morning or evening greeting accurately', () => {
  assert.equal(getArabicGreeting(8), 'صباح الخير');
  assert.equal(getArabicGreeting(11), 'صباح الخير');
  assert.equal(getArabicGreeting(12), 'مساء الخير');
  assert.equal(getArabicGreeting(21), 'مساء الخير');
  assert.equal(getArabicGreeting(2), 'مساء الخير');
});

test('buildConversationTitle trims and truncates long prompts', () => {
  assert.equal(buildConversationTitle('   '), 'محادثة جديدة');
  assert.equal(buildConversationTitle('بناء واجهة عربية'), 'بناء واجهة عربية');
  const long = 'هذا عنوان طويل جداً لمحادثة جديدة يجب اختصاره بشكل أنيق وواضح داخل الشريط';
  const title = buildConversationTitle(long);
  assert.ok(title.endsWith('…'));
  assert.ok(title.length <= 43);
});

test('computeTaskStats summarizes counts and completion rate', () => {
  const stats = computeTaskStats(DEFAULT_TASKS);
  assert.equal(stats.total, 4);
  assert.equal(stats.done, 1);
  assert.equal(stats.inProgress, 2);
  assert.equal(stats.pending, 1);
  assert.equal(stats.goals, 2);
  assert.equal(stats.completionRate, 25);
});

test('filterTasks handles status filters and Arabic search queries', () => {
  assert.equal(filterTasks(DEFAULT_TASKS, 'done', '').length, 1);
  assert.equal(filterTasks(DEFAULT_TASKS, 'active', '').length, 3);
  assert.equal(filterTasks(DEFAULT_TASKS, 'goals', '').length, 2);
  assert.equal(filterTasks(DEFAULT_TASKS, 'all', 'نظام التصميم').length, 1);
  assert.equal(nextTaskStatus('pending'), 'done');
  assert.equal(nextTaskStatus('done'), 'pending');
});

test('filterLibraryItems and filterSkills filter accurately', () => {
  assert.equal(filterLibraryItems(DEFAULT_LIBRARY, 'القوالب', '').length, 1);
  assert.equal(filterLibraryItems(DEFAULT_LIBRARY, 'الكل', 'TypeScript').length, 1);
  assert.equal(filterSkills(DEFAULT_SKILLS, '', true).length, 3);
  assert.equal(filterSkills(DEFAULT_SKILLS, 'مراجع', false).length, 1);
});

test('searchWorkspace finds matching items across entities', () => {
  const result = searchWorkspace('Zinok', {
    conversations: [],
    tasks: DEFAULT_TASKS,
    library: DEFAULT_LIBRARY,
    agents: DEFAULT_AGENTS,
  });
  assert.equal(result.agents.length, 1);
  assert.equal(result.agents[0].id, 'axoz');
});

test('generateContextualReply includes model, agent, and code block when requested', () => {
  const reply = generateContextualReply({
    prompt: 'أنشئ مكوّن React بسيط',
    agent: DEFAULT_AGENTS[0],
    model: DEFAULT_MODELS[1],
    folderName: 'المشروع الرئيسي',
    targetLabel: 'هذا الكمبيوتر',
    activeSkills: ['مراجع الشيفرة'],
  });
  assert.ok(reply.includes('Zinok'));
  assert.ok(reply.includes('GLM-5.2'));
  assert.ok(reply.includes('```tsx'));
});
