/**
 * @file src/features/marketplace/types.ts
 * @description Shared domain types for the Zinok Marketplace feature module.
 */

export type MarketSidebarTab =
  | 'apps'
  | 'skills'
  | 'agents'
  | 'mcp'
  | 'connected'
  | 'integrations';

export type MarketAgentFilter = 'all' | 'verified' | 'public';

export type McpTransportType = 'http' | 'stdio';

export type McpAuthType = 'none' | 'api_key' | 'oauth';

export interface MarketAppCategory {
  id: string;
  labelEn: string;
  labelAr: string;
  totalCount: number;
}

export interface MarketAppItem {
  id: string;
  name: string;
  categoryId: string;
  descriptionEn: string;
  descriptionAr: string;
  iconBg: string;
  iconFg: string;
  iconGlyph: string;
  envPrefix: string;
  docsUrl: string;
  configured: boolean;
}

export interface MarketMcpCategory {
  id: string;
  labelEn: string;
  labelAr: string;
  totalCountLabel: string;
}

export interface MarketMcpServerItem {
  id: string;
  identifier: string;
  name: string;
  categoryId: string;
  descriptionEn: string;
  descriptionAr: string;
  iconBg: string;
  iconFg: string;
  iconGlyph: string;
  endpointUrl: string;
  author: string;
}

export interface MarketSkillCategory {
  id: string;
  labelEn: string;
  labelAr: string;
  totalCount: number;
}

export interface MarketSkillCatalogItem {
  id: string;
  name: string;
  categoryId: string;
  descriptionEn: string;
  descriptionAr: string;
  promptTemplate: string;
  iconBg: string;
  iconFg: string;
  iconGlyph: string;
}

export interface InstalledMcpServer {
  id: string;
  identifier: string;
  name: string;
  url: string;
  transport: McpTransportType;
  authType: McpAuthType;
  apiKeyHeader?: string;
  description: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  iconGlyph?: string;
  iconBg?: string;
  enabled: boolean;
  source: 'catalog' | 'custom';
  addedAt: string;
}

export interface CustomMcpDraft {
  identifier: string;
  name: string;
  url: string;
  transport: McpTransportType;
  authType: McpAuthType;
  apiKeyHeader?: string;
  apiKeyValue?: string;
  description?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  iconGlyph?: string;
  iconBg?: string;
  source?: 'catalog' | 'custom';
}
