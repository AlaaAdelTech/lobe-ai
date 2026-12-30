import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKILL_INSTALL_CATEGORIES,
  countSkillsForAgent,
  extractSkillDraftFromMarkdown,
  filterSkillCategories,
  filterSkillsByView,
  parseGithubRepoUrl,
  parseSkillFrontMatter,
  tryExtractSkillMarkdownFromBytes,
  validateSkillPackageFileName,
  validateSkillUrl,
} from './skillsLogic.ts';
import type { SkillItem } from '../../types/workspace.ts';

test('SKILL_INSTALL_CATEGORIES contains all 32 unique Marketplace categories', () => {
  assert.equal(SKILL_INSTALL_CATEGORIES.length, 32);
  const ids = new Set(SKILL_INSTALL_CATEGORIES.map((c) => c.id));
  assert.equal(ids.size, 32);
  assert.equal(SKILL_INSTALL_CATEGORIES[0].labelEn, 'Coding agents & IDEs');
  assert.equal(SKILL_INSTALL_CATEGORIES[31].labelEn, 'Moltbook');
});

test('parseSkillFrontMatter parses quoted, unquoted, CRLF, and colon values cleanly', () => {
  const md = [
    '---',
    'name: "PR Reviewer"',
    'description: Review pull requests: risks, tests, and diffs',
    "category: 'Git & GitHub'",
    '---',
    '',
    'Inspect the diff carefully and list concrete fixes.',
  ].join('\r\n');

  const parsed = parseSkillFrontMatter(md);
  assert.equal(parsed.name, 'PR Reviewer');
  assert.equal(parsed.description, 'Review pull requests: risks, tests, and diffs');
  assert.equal(parsed.category, 'Git & GitHub');
  assert.equal(parsed.body, 'Inspect the diff carefully and list concrete fixes.');

  const plain = parseSkillFrontMatter('Just plain instructions without YAML.');
  assert.equal(plain.name, undefined);
  assert.equal(plain.body, 'Just plain instructions without YAML.');
});

test('parseGithubRepoUrl parses root repos, .git suffix, tree/blob paths, and rejects invalid URLs', () => {
  const root = parseGithubRepoUrl('https://github.com/acme/agent-skills');
  assert.ok(root);
  assert.equal(root.owner, 'acme');
  assert.equal(root.repo, 'agent-skills');
  assert.deepEqual(root.rawSkillCandidates, [
    'https://raw.githubusercontent.com/acme/agent-skills/main/SKILL.md',
    'https://raw.githubusercontent.com/acme/agent-skills/master/SKILL.md',
  ]);

  const gitSuffix = parseGithubRepoUrl('https://github.com/acme/my-skill.git');
  assert.equal(gitSuffix?.repo, 'my-skill');

  const subTree = parseGithubRepoUrl('https://github.com/acme/skills/tree/dev/review');
  assert.equal(subTree?.branch, 'dev');
  assert.deepEqual(subTree?.rawSkillCandidates, [
    'https://raw.githubusercontent.com/acme/skills/dev/review/SKILL.md',
  ]);

  const directMd = parseGithubRepoUrl('https://github.com/acme/skills/blob/main/SKILL.md');
  assert.deepEqual(directMd?.rawSkillCandidates, [
    'https://raw.githubusercontent.com/acme/skills/main/SKILL.md',
  ]);

  assert.equal(parseGithubRepoUrl('https://gitlab.com/acme/skills'), null);
  assert.equal(parseGithubRepoUrl('https://github.com/only-owner'), null);
  assert.equal(parseGithubRepoUrl('not-a-url'), null);
});

test('validateSkillUrl accepts http/https only and rejects unsafe protocols', () => {
  assert.equal(validateSkillUrl('https://example.com/SKILL.md').valid, true);
  assert.equal(validateSkillUrl('http://localhost:8080/skill.zip').valid, true);
  assert.equal(validateSkillUrl('javascript:alert(1)').valid, false);
  assert.equal(validateSkillUrl('').valid, false);
  assert.equal(validateSkillUrl('/relative/SKILL.md').valid, false);
});

test('validateSkillPackageFileName accepts .zip, .skill, and .md only', () => {
  assert.deepEqual(validateSkillPackageFileName('writer.zip'), { valid: true, kind: 'archive' });
  assert.deepEqual(validateSkillPackageFileName('helper.SKILL'), { valid: true, kind: 'archive' });
  assert.deepEqual(validateSkillPackageFileName('SKILL.md'), { valid: true, kind: 'markdown' });
  assert.deepEqual(validateSkillPackageFileName('payload.exe'), { valid: false, kind: 'invalid' });
  assert.deepEqual(validateSkillPackageFileName(''), { valid: false, kind: 'invalid' });
});

test('extractSkillDraftFromMarkdown applies front matter with fallbacks', () => {
  const draft = extractSkillDraftFromMarkdown({
    rawMarkdown: '---\nname: SQL Tuner\ndescription: Optimize slow queries\n---\nAnalyze EXPLAIN plans.',
    fallbackName: 'fallback',
    fallbackDescription: 'fallback desc',
    defaultCategory: 'Data & analytics',
    source: 'link',
    sourceUrl: 'https://example.com/SKILL.md',
  });
  assert.equal(draft.name, 'SQL Tuner');
  assert.equal(draft.description, 'Optimize slow queries');
  assert.equal(draft.category, 'Data & analytics');
  assert.equal(draft.promptTemplate, 'Analyze EXPLAIN plans.');
  assert.equal(draft.source, 'link');
  assert.equal(draft.sourceUrl, 'https://example.com/SKILL.md');
  assert.equal(draft.enabled, true);
});

test('filterSkillCategories matches English and Arabic labels', () => {
  assert.equal(filterSkillCategories(SKILL_INSTALL_CATEGORIES, '').length, 32);
  assert.equal(filterSkillCategories(SKILL_INSTALL_CATEGORIES, 'devops').length, 1);
  assert.equal(filterSkillCategories(SKILL_INSTALL_CATEGORIES, 'المالية').length, 1);
  assert.equal(filterSkillCategories(SKILL_INSTALL_CATEGORIES, 'nonexistent-xyz').length, 0);
});

test('countSkillsForAgent and filterSkillsByView handle agent assignment accurately', () => {
  const sample: SkillItem[] = [
    {
      id: '1',
      name: 'Code Audit',
      description: 'Checks TS safety',
      category: 'برمجة',
      enabled: true,
      usageCount: 3,
      promptTemplate: 'Audit:',
      agentIds: ['zinok', 'researcher'],
    },
    {
      id: '2',
      name: 'Writer',
      description: 'Drafts posts',
      category: 'كتابة',
      enabled: false,
      usageCount: 0,
      promptTemplate: 'Write:',
      agentIds: ['zinok'],
    },
    {
      id: '3',
      name: 'Unassigned',
      description: 'General helper',
      category: 'إنتاجية',
      enabled: true,
      usageCount: 0,
      promptTemplate: 'Help:',
    },
  ];

  assert.equal(countSkillsForAgent(sample, 'zinok'), 2);
  assert.equal(countSkillsForAgent(sample, 'researcher'), 1);
  assert.equal(countSkillsForAgent(sample, 'helper'), 0);

  assert.equal(filterSkillsByView({ skills: sample, query: '', selectedAgentId: null }).length, 3);
  assert.equal(filterSkillsByView({ skills: sample, query: '', selectedAgentId: 'zinok' }).length, 2);
  assert.equal(filterSkillsByView({ skills: sample, query: '', selectedAgentId: 'helper' }).length, 0);
  assert.equal(filterSkillsByView({ skills: sample, query: 'ts safety', selectedAgentId: 'researcher' }).length, 1);
});

test('tryExtractSkillMarkdownFromBytes extracts YAML front matter from plain text and stored zip bytes', () => {
  const raw = '---\nname: Demo\ndescription: Hello world\n---\nBody text';
  const enc = new TextEncoder();
  assert.equal(tryExtractSkillMarkdownFromBytes(enc.encode(raw)), raw);

  const zipLike = enc.encode('PK\x03\x04header\x00' + raw + '\nPK\x03\x04next');
  assert.equal(tryExtractSkillMarkdownFromBytes(zipLike), raw);

  assert.equal(tryExtractSkillMarkdownFromBytes(enc.encode('binary garbage without frontmatter')), null);
});
