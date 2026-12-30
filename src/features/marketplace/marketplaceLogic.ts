/**
 * @file src/features/marketplace/marketplaceLogic.ts
 * @description Pure validation, JSON config parsing, and filtering helpers for the Marketplace module.
 */

import type { MarketplaceAgent } from '../../types/workspace';
import type {
  CustomMcpDraft,
  MarketAgentFilter,
  MarketAppCategory,
  MarketAppItem,
  MarketMcpCategory,
  MarketMcpServerItem,
  MarketSkillCatalogItem,
  MarketSkillCategory,
  McpAuthType,
} from './types';

export interface ValidationResult {
  valid: boolean;
  errorCode?:
    | 'empty'
    | 'invalid_format'
    | 'too_short'
    | 'too_long'
    | 'invalid_protocol';
  warningCode?: 'sse_not_supported';
}

export interface ParsedMcpConfigResult {
  ok: boolean;
  servers?: CustomMcpDraft[];
  errorCode?: 'empty' | 'invalid_json' | 'no_servers' | 'invalid_server_entry';
  detail?: string;
}

const IDENTIFIER_PATTERN = /^[a-zA-Z0-9_-]+$/;

/**
 * Validates a custom MCP server identifier (letters, numbers, hyphens, underscores).
 */
export function validateMcpIdentifier(raw: string): ValidationResult {
  const value = raw.trim();
  if (!value) return { valid: false, errorCode: 'empty' };
  if (value.length < 2) return { valid: false, errorCode: 'too_short' };
  if (value.length > 64) return { valid: false, errorCode: 'too_long' };
  if (!IDENTIFIER_PATTERN.test(value)) return { valid: false, errorCode: 'invalid_format' };
  return { valid: true };
}

/**
 * Validates a Streamable HTTP endpoint URL for a custom MCP connector.
 */
export function validateMcpEndpointUrl(raw: string): ValidationResult {
  const value = raw.trim();
  if (!value) return { valid: false, errorCode: 'empty' };

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { valid: false, errorCode: 'invalid_format' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, errorCode: 'invalid_protocol' };
  }

  const lowerPath = parsed.pathname.toLowerCase();
  if (lowerPath === '/sse' || lowerPath.endsWith('/sse')) {
    return { valid: true, warningCode: 'sse_not_supported' };
  }

  return { valid: true };
}

/**
 * Normalizes an identifier derived from arbitrary text (used as a fallback when importing JSON).
 */
export function sanitizeMcpIdentifier(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || 'custom-mcp';
}

function normalizeAuthType(value: unknown): McpAuthType {
  if (value === 'api_key' || value === 'apiKey' || value === 'bearer') return 'api_key';
  if (value === 'oauth' || value === 'OAuth') return 'oauth';
  return 'none';
}

function extractHeaders(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === 'string' && k.trim()) {
      out[k.trim()] = v;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Parses an MCP JSON config snippet into normalized custom server drafts.
 * Supports both `{ mcpServers: { [id]: { url, ... } } }` and single-server objects.
 */
export function parseMcpJsonConfig(rawJson: string): ParsedMcpConfigResult {
  const trimmed = rawJson.trim();
  if (!trimmed) return { ok: false, errorCode: 'empty' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, errorCode: 'invalid_json' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errorCode: 'no_servers' };
  }

  const record = parsed as Record<string, unknown>;
  const servers: CustomMcpDraft[] = [];

  if (record.mcpServers && typeof record.mcpServers === 'object' && !Array.isArray(record.mcpServers)) {
    const map = record.mcpServers as Record<string, unknown>;
    for (const [key, entry] of Object.entries(map)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return { ok: false, errorCode: 'invalid_server_entry', detail: key };
      }
      const cfg = entry as Record<string, unknown>;
      const rawUrl = typeof cfg.url === 'string' ? cfg.url : typeof cfg.endpoint === 'string' ? cfg.endpoint : '';
      const id = sanitizeMcpIdentifier(typeof cfg.identifier === 'string' ? cfg.identifier : key);
      const urlCheck = validateMcpEndpointUrl(rawUrl);
      if (!urlCheck.valid) {
        return { ok: false, errorCode: 'invalid_server_entry', detail: key };
      }
      servers.push({
        identifier: id,
        name: typeof cfg.name === 'string' && cfg.name.trim() ? cfg.name.trim() : key,
        url: rawUrl.trim(),
        transport: 'http',
        authType: normalizeAuthType(cfg.authType ?? cfg.auth),
        description: typeof cfg.description === 'string' ? cfg.description.trim() : '',
        headers: extractHeaders(cfg.headers),
        source: 'custom',
      });
    }
  } else if (typeof record.url === 'string' || typeof record.endpoint === 'string') {
    const rawUrl = typeof record.url === 'string' ? record.url : (record.endpoint as string);
    const urlCheck = validateMcpEndpointUrl(rawUrl);
    if (!urlCheck.valid) {
      return { ok: false, errorCode: 'invalid_server_entry', detail: 'url' };
    }
    const rawId =
      typeof record.identifier === 'string'
        ? record.identifier
        : typeof record.name === 'string'
          ? record.name
          : 'custom-mcp';
    const id = sanitizeMcpIdentifier(rawId);
    servers.push({
      identifier: id,
      name: typeof record.name === 'string' && record.name.trim() ? record.name.trim() : id,
      url: rawUrl.trim(),
      transport: 'http',
      authType: normalizeAuthType(record.authType ?? record.auth),
      description: typeof record.description === 'string' ? record.description.trim() : '',
      headers: extractHeaders(record.headers),
      source: 'custom',
    });
  } else {
    return { ok: false, errorCode: 'no_servers' };
  }

  if (servers.length === 0) {
    return { ok: false, errorCode: 'no_servers' };
  }

  return { ok: true, servers };
}

/**
 * Groups and filters Marketplace apps by search query across English and Arabic metadata.
 */
export function filterAppsByCategory(
  apps: MarketAppItem[],
  categories: MarketAppCategory[],
  query: string
): Array<{ category: MarketAppCategory; items: MarketAppItem[] }> {
  const q = query.trim().toLowerCase();
  return categories
    .map((category) => {
      const items = apps.filter((app) => {
        if (app.categoryId !== category.id) return false;
        if (!q) return true;
        return (
          app.name.toLowerCase().includes(q) ||
          app.descriptionEn.toLowerCase().includes(q) ||
          app.descriptionAr.toLowerCase().includes(q) ||
          category.labelEn.toLowerCase().includes(q) ||
          category.labelAr.toLowerCase().includes(q)
        );
      });
      return { category, items };
    })
    .filter((group) => group.items.length > 0);
}

/**
 * Groups and filters Marketplace MCP servers by search query.
 */
export function filterMcpByCategory(
  servers: MarketMcpServerItem[],
  categories: MarketMcpCategory[],
  query: string
): Array<{ category: MarketMcpCategory; items: MarketMcpServerItem[] }> {
  const q = query.trim().toLowerCase();
  return categories
    .map((category) => {
      const items = servers.filter((srv) => {
        if (srv.categoryId !== category.id) return false;
        if (!q) return true;
        return (
          srv.name.toLowerCase().includes(q) ||
          srv.identifier.toLowerCase().includes(q) ||
          srv.descriptionEn.toLowerCase().includes(q) ||
          srv.descriptionAr.toLowerCase().includes(q) ||
          srv.author.toLowerCase().includes(q) ||
          category.labelEn.toLowerCase().includes(q) ||
          category.labelAr.toLowerCase().includes(q)
        );
      });
      return { category, items };
    })
    .filter((group) => group.items.length > 0);
}

/**
 * Groups and filters Marketplace skill catalog items by search query.
 */
export function filterMarketSkillsByCategory(
  skills: MarketSkillCatalogItem[],
  categories: MarketSkillCategory[],
  query: string
): Array<{ category: MarketSkillCategory; items: MarketSkillCatalogItem[] }> {
  const q = query.trim().toLowerCase();
  return categories
    .map((category) => {
      const items = skills.filter((item) => {
        if (item.categoryId !== category.id) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.descriptionEn.toLowerCase().includes(q) ||
          item.descriptionAr.toLowerCase().includes(q) ||
          category.labelEn.toLowerCase().includes(q) ||
          category.labelAr.toLowerCase().includes(q)
        );
      });
      return { category, items };
    })
    .filter((group) => group.items.length > 0);
}

/**
 * Filters Marketplace agents by badge tab (`all` / `verified` / `public`) and search query.
 */
export function filterMarketAgentsByBadge(
  agents: MarketplaceAgent[],
  badge: MarketAgentFilter,
  query: string
): MarketplaceAgent[] {
  const q = query.trim().toLowerCase();
  return agents.filter((agent) => {
    if (badge === 'verified' && !agent.featured) return false;
    if (!q) return true;
    return (
      agent.name.toLowerCase().includes(q) ||
      agent.description.toLowerCase().includes(q) ||
      agent.category.toLowerCase().includes(q) ||
      agent.author.toLowerCase().includes(q)
    );
  });
}

/**
 * Returns the expected environment variable names required to enable OAuth for a Marketplace app.
 */
export function buildAppEnvVarNames(envPrefix: string): string[] {
  const clean = envPrefix.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_') || 'APP';
  return [`${clean}_CLIENT_ID`, `${clean}_CLIENT_SECRET`];
}

/**
 * Parses custom HTTP headers entered as `Key: Value` lines.
 */
export function parseHeaderLines(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    if (key) {
      result[key] = val;
    }
  }
  return result;
}
