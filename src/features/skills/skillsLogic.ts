/**
 * @file src/features/skills/skillsLogic.ts
 * @description Pure utilities for the Skills module: the 32 Marketplace skill categories,
 * YAML front-matter parsing for SKILL.md, GitHub/URL/file validators, and agent filtering/counting.
 */

import type { SkillItem } from '../../types/workspace';

export interface SkillCategoryDefinition {
  id: string;
  labelEn: string;
  labelAr: string;
}

/** Exact 32 skill categories matching the Install skills reference screen. */
export const SKILL_INSTALL_CATEGORIES: SkillCategoryDefinition[] = [
  { id: 'coding-agents-ides', labelEn: 'Coding agents & IDEs', labelAr: 'وكلاء البرمجة وبيئات التطوير' },
  { id: 'devops-cloud', labelEn: 'DevOps & cloud', labelAr: 'العمليات والسحابة' },
  { id: 'web-frontend', labelEn: 'Web & frontend development', labelAr: 'تطوير الويب والواجهات' },
  { id: 'cli-utilities', labelEn: 'CLI utilities', labelAr: 'أدوات سطر الأوامر' },
  { id: 'productivity-tasks', labelEn: 'Productivity & tasks', labelAr: 'الإنتاجية والمهام' },
  { id: 'ai-llms', labelEn: 'AI & LLMs', labelAr: 'الذكاء الاصطناعي والنماذج اللغوية' },
  { id: 'git-github', labelEn: 'Git & GitHub', labelAr: 'Git و GitHub' },
  { id: 'data-analytics', labelEn: 'Data & analytics', labelAr: 'البيانات والتحليلات' },
  { id: 'marketing-sales', labelEn: 'Marketing & sales', labelAr: 'التسويق والمبيعات' },
  { id: 'search-research', labelEn: 'Search & research', labelAr: 'البحث والاستقصاء' },
  { id: 'self-hosted-automation', labelEn: 'Self-hosted & automation', labelAr: 'الاستضافة الذاتية والأتمتة' },
  { id: 'a2a-protocols', labelEn: 'Agent-to-agent protocols', labelAr: 'بروتوكولات التواصل بين الوكلاء' },
  { id: 'finance', labelEn: 'Finance', labelAr: 'المالية' },
  { id: 'communication', labelEn: 'Communication', labelAr: 'التواصل' },
  { id: 'image-video-gen', labelEn: 'Image & video generation', labelAr: 'توليد الصور والفيديو' },
  { id: 'notes-pkm', labelEn: 'Notes & PKM', labelAr: 'الملاحظات وإدارة المعرفة' },
  { id: 'browser-automation', labelEn: 'Browser & automation', labelAr: 'المتصفح والأتمتة' },
  { id: 'ios-macos-dev', labelEn: 'iOS & macOS development', labelAr: 'تطوير iOS و macOS' },
  { id: 'security-passwords', labelEn: 'Security & passwords', labelAr: 'الأمان وكلمات المرور' },
  { id: 'gaming', labelEn: 'Gaming', labelAr: 'الألعاب' },
  { id: 'pdf-documents', labelEn: 'PDF & documents', labelAr: 'ملفات PDF والمستندات' },
  { id: 'personal-development', labelEn: 'Personal development', labelAr: 'التطوير الشخصي' },
  { id: 'shopping-ecommerce', labelEn: 'Shopping & e-commerce', labelAr: 'التسوق والتجارة الإلكترونية' },
  { id: 'health-fitness', labelEn: 'Health & fitness', labelAr: 'الصحة واللياقة' },
  { id: 'clawdbot-tools', labelEn: 'Clawdbot tools', labelAr: 'أدوات Clawdbot' },
  { id: 'speech-transcription', labelEn: 'Speech & transcription', labelAr: 'الصوت والتفريغ النصي' },
  { id: 'media-streaming', labelEn: 'Media & streaming', labelAr: 'الوسائط والبث' },
  { id: 'calendar-scheduling', labelEn: 'Calendar & scheduling', labelAr: 'التقويم والجدولة' },
  { id: 'smart-home-iot', labelEn: 'Smart home & IoT', labelAr: 'المنزل الذكي وإنترنت الأشياء' },
  { id: 'transportation', labelEn: 'Transportation', labelAr: 'النقل والمواصلات' },
  { id: 'apple-apps-services', labelEn: 'Apple apps & services', labelAr: 'تطبيقات وخدمات Apple' },
  { id: 'moltbook', labelEn: 'Moltbook', labelAr: 'Moltbook' },
];

export type SkillImportTab = 'github' | 'link' | 'file';

export interface ParsedSkillFrontMatter {
  name?: string;
  description?: string;
  category?: string;
  body: string;
}

/**
 * Parses YAML front matter (`--- ... ---`) from a SKILL.md document without external deps.
 */
export function parseSkillFrontMatter(rawText: string): ParsedSkillFrontMatter {
  const normalized = rawText.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { body: normalized.trim() };
  }

  const header = match[1];
  const body = match[2].trim();
  const result: ParsedSkillFrontMatter = { body };

  for (const line of header.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
    let value = trimmed.slice(colonIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).trim();
    }
    if (!value) continue;
    if (key === 'name') result.name = value;
    else if (key === 'description') result.description = value;
    else if (key === 'category') result.category = value;
  }

  return result;
}

export interface ParsedGithubRepo {
  owner: string;
  repo: string;
  branch?: string;
  subPath?: string;
  rawSkillCandidates: string[];
}

/**
 * Validates and extracts owner/repo metadata from a GitHub repository URL.
 */
export function parseGithubRepoUrl(input: string): ParsedGithubRepo | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (parsed.hostname.toLowerCase() !== 'github.com') return null;

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) return null;
  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');
  if (!owner || !repo) return null;

  let branch: string | undefined;
  let subPath: string | undefined;
  if ((segments[2] === 'tree' || segments[2] === 'blob') && segments[3]) {
    branch = segments[3];
    if (segments.length > 4) {
      subPath = segments.slice(4).join('/');
    }
  }

  const baseBranches = branch ? [branch] : ['main', 'master'];
  const rawSkillCandidates: string[] = [];
  for (const br of baseBranches) {
    if (subPath && /\.md$/i.test(subPath)) {
      rawSkillCandidates.push(`https://raw.githubusercontent.com/${owner}/${repo}/${br}/${subPath}`);
    } else if (subPath) {
      rawSkillCandidates.push(`https://raw.githubusercontent.com/${owner}/${repo}/${br}/${subPath}/SKILL.md`);
    } else {
      rawSkillCandidates.push(`https://raw.githubusercontent.com/${owner}/${repo}/${br}/SKILL.md`);
    }
  }

  return { owner, repo, branch, subPath, rawSkillCandidates };
}

/**
 * Validates that a direct skill URL uses http(s).
 */
export function validateSkillUrl(input: string): { valid: boolean; normalizedUrl: string } {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, normalizedUrl: '' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, normalizedUrl: '' };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, normalizedUrl: '' };
  }
}

/**
 * Validates local skill package file names (.zip, .skill, or SKILL.md / .md).
 */
export function validateSkillPackageFileName(fileName: string): {
  valid: boolean;
  kind: 'archive' | 'markdown' | 'invalid';
} {
  const lower = fileName.trim().toLowerCase();
  if (!lower) return { valid: false, kind: 'invalid' };
  if (lower.endsWith('.zip') || lower.endsWith('.skill')) {
    return { valid: true, kind: 'archive' };
  }
  if (lower.endsWith('.md')) {
    return { valid: true, kind: 'markdown' };
  }
  return { valid: false, kind: 'invalid' };
}

/**
 * Derives a clean SkillItem draft (without id/usageCount) from SKILL.md text.
 */
export function extractSkillDraftFromMarkdown(params: {
  rawMarkdown: string;
  fallbackName: string;
  fallbackDescription: string;
  defaultCategory: string;
  source: 'github' | 'link' | 'file';
  sourceUrl?: string;
}): Omit<SkillItem, 'id' | 'usageCount'> {
  const { rawMarkdown, fallbackName, fallbackDescription, defaultCategory, source, sourceUrl } = params;
  const parsed = parseSkillFrontMatter(rawMarkdown);
  const name = parsed.name?.trim() || fallbackName.trim();
  const description = parsed.description?.trim() || fallbackDescription.trim();
  const category = parsed.category?.trim() || defaultCategory;
  const promptTemplate = parsed.body.trim() || `${name}: ${description}`;

  return {
    name,
    description,
    category,
    promptTemplate,
    enabled: true,
    agentIds: [],
    source,
    sourceUrl,
  };
}

/**
 * Filters the 32 install categories cleanly by English or Arabic label.
 */
export function filterSkillCategories(
  categories: SkillCategoryDefinition[],
  query: string
): SkillCategoryDefinition[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return categories;
  return categories.filter(
    (cat) => cat.labelEn.toLowerCase().includes(needle) || cat.labelAr.toLowerCase().includes(needle)
  );
}

/**
 * Counts how many skills are explicitly assigned to the given agent.
 */
export function countSkillsForAgent(skills: SkillItem[], agentId: string): number {
  return skills.filter((skill) => Array.isArray(skill.agentIds) && skill.agentIds.includes(agentId)).length;
}

/**
 * Filters Skills Library entries by search text and optional agent assignment.
 */
export function filterSkillsByView(params: {
  skills: SkillItem[];
  query: string;
  selectedAgentId: string | null;
}): SkillItem[] {
  const { skills, query, selectedAgentId } = params;
  const needle = query.trim().toLowerCase();

  return skills.filter((skill) => {
    if (selectedAgentId) {
      const assigned = Array.isArray(skill.agentIds) && skill.agentIds.includes(selectedAgentId);
      if (!assigned) return false;
    }
    if (!needle) return true;
    return (
      skill.name.toLowerCase().includes(needle) ||
      skill.description.toLowerCase().includes(needle) ||
      skill.category.toLowerCase().includes(needle)
    );
  });
}

/**
 * Attempts to read a stored (uncompressed) SKILL.md entry from raw archive bytes without external deps.
 * Falls back to decoding plain UTF-8 text when the uploaded .skill file is actually markdown.
 */
export function tryExtractSkillMarkdownFromBytes(bytes: Uint8Array): string | null {
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const text = decoder.decode(bytes);
  // Plain markdown or .skill text file with YAML front matter
  if (text.trimStart().startsWith('---') && /name\s*:/i.test(text.slice(0, 600))) {
    return text.trim();
  }
  // Look for an embedded YAML front matter block containing name/description inside stored zip bytes
  const idx = text.indexOf('---\nname:');
  const idxCrlf = idx >= 0 ? idx : text.indexOf('---\r\nname:');
  if (idxCrlf >= 0) {
    const slice = text.slice(idxCrlf, idxCrlf + 8000);
    const endMarker = slice.indexOf('\nPK\x03\x04');
    const candidate = (endMarker > 0 ? slice.slice(0, endMarker) : slice).replace(/\u0000+$/g, '').trim();
    if (candidate.length > 10) return candidate;
  }
  return null;
}
