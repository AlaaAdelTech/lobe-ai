/**
 * @file src/features/marketplace/marketplaceLogic.test.ts
 * @description Unit tests for Marketplace MCP validators, JSON config parser, and catalog filters.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAppEnvVarNames,
  filterAppsByCategory,
  filterMarketAgentsByBadge,
  filterMarketSkillsByCategory,
  filterMcpByCategory,
  parseHeaderLines,
  parseMcpJsonConfig,
  sanitizeMcpIdentifier,
  validateMcpEndpointUrl,
  validateMcpIdentifier,
} from './marketplaceLogic';
import {
  MARKET_APPS,
  MARKET_APP_CATEGORIES,
  MARKET_MCP_CATEGORIES,
  MARKET_MCP_SERVERS,
  MARKET_SKILL_CATALOG,
  MARKET_SKILL_CATEGORIES,
} from './catalogData';
import type { MarketplaceAgent } from '../../types/workspace';

test('validateMcpIdentifier accepts valid slugs and rejects invalid ones', () => {
  assert.deepEqual(validateMcpIdentifier('my-mcp_server01'), { valid: true });
  assert.equal(validateMcpIdentifier('').errorCode, 'empty');
  assert.equal(validateMcpIdentifier('a').errorCode, 'too_short');
  assert.equal(validateMcpIdentifier('bad id!').errorCode, 'invalid_format');
  assert.equal(validateMcpIdentifier('x'.repeat(65)).errorCode, 'too_long');
});

test('validateMcpEndpointUrl validates http/https and flags /sse paths', () => {
  assert.deepEqual(validateMcpEndpointUrl('https://mcp.example.com/mcp'), { valid: true });
  assert.deepEqual(validateMcpEndpointUrl('http://localhost:8080/mcp'), { valid: true });
  assert.equal(validateMcpEndpointUrl('').errorCode, 'empty');
  assert.equal(validateMcpEndpointUrl('not-a-url').errorCode, 'invalid_format');
  assert.equal(validateMcpEndpointUrl('ftp://example.com/mcp').errorCode, 'invalid_protocol');
  const sseRes = validateMcpEndpointUrl('https://mcp.example.com/sse');
  assert.equal(sseRes.valid, true);
  assert.equal(sseRes.warningCode, 'sse_not_supported');
});

test('sanitizeMcpIdentifier normalizes spaces and punctuation', () => {
  assert.equal(sanitizeMcpIdentifier('My GitHub MCP!'), 'my-github-mcp');
  assert.equal(sanitizeMcpIdentifier('!!!'), 'custom-mcp');
});

test('parseMcpJsonConfig parses multi-server mcpServers object', () => {
  const raw = JSON.stringify({
    mcpServers: {
      'github-mcp': {
        name: 'GitHub MCP',
        url: 'https://mcp.example.com/github',
        authType: 'apiKey',
        description: 'Repos and PRs',
        headers: { 'X-Team': 'core' },
      },
      'docs-mcp': {
        endpoint: 'https://mcp.example.com/docs',
        auth: 'oauth',
      },
    },
  });
  const res = parseMcpJsonConfig(raw);
  assert.equal(res.ok, true);
  assert.equal(res.servers?.length, 2);
  assert.equal(res.servers?.[0].identifier, 'github-mcp');
  assert.equal(res.servers?.[0].authType, 'api_key');
  assert.deepEqual(res.servers?.[0].headers, { 'X-Team': 'core' });
  assert.equal(res.servers?.[1].authType, 'oauth');
  assert.equal(res.servers?.[1].name, 'docs-mcp');
});

test('parseMcpJsonConfig parses single-server JSON object', () => {
  const raw = JSON.stringify({
    name: 'Linear Bridge',
    url: 'https://linear-mcp.example.com/mcp',
    description: 'Issue tracker',
  });
  const res = parseMcpJsonConfig(raw);
  assert.equal(res.ok, true);
  assert.equal(res.servers?.length, 1);
  assert.equal(res.servers?.[0].identifier, 'linear-bridge');
  assert.equal(res.servers?.[0].authType, 'none');
});

test('parseMcpJsonConfig rejects empty, malformed, and missing-url payloads', () => {
  assert.equal(parseMcpJsonConfig('').errorCode, 'empty');
  assert.equal(parseMcpJsonConfig('{bad').errorCode, 'invalid_json');
  assert.equal(parseMcpJsonConfig('{"foo":"bar"}').errorCode, 'no_servers');
  assert.equal(
    parseMcpJsonConfig(JSON.stringify({ mcpServers: { broken: { name: 'No URL' } } })).errorCode,
    'invalid_server_entry'
  );
});

test('filterAppsByCategory filters across English and Arabic text', () => {
  const all = filterAppsByCategory(MARKET_APPS, MARKET_APP_CATEGORIES, '');
  assert.equal(all.length, 3);

  const linear = filterAppsByCategory(MARKET_APPS, MARKET_APP_CATEGORIES, 'linear');
  assert.equal(linear.length, 1);
  assert.equal(linear[0].items[0].id, 'linear');

  const arMatch = filterAppsByCategory(MARKET_APPS, MARKET_APP_CATEGORIES, 'واتساب');
  assert.equal(arMatch.length, 1);
  assert.ok(arMatch[0].items.some((a) => a.id === '2chat'));
});

test('filterMcpByCategory matches server names and authors', () => {
  const res = filterMcpByCategory(MARKET_MCP_SERVERS, MARKET_MCP_CATEGORIES, 'playwright');
  assert.equal(res.length, 1);
  assert.equal(res[0].items[0].identifier, 'playwright-mcp');

  const shop = filterMcpByCategory(MARKET_MCP_SERVERS, MARKET_MCP_CATEGORIES, 'shopify');
  assert.equal(shop.length, 1);
  assert.equal(shop[0].items[0].id, 'shopify-mcp');
});

test('filterMarketSkillsByCategory finds catalog skills by category or name', () => {
  const res = filterMarketSkillsByCategory(MARKET_SKILL_CATALOG, MARKET_SKILL_CATEGORIES, 'cloudflare');
  assert.equal(res.length, 1);
  assert.equal(res[0].items.length, 5);
});

test('filterMarketAgentsByBadge supports all, verified, and public filters', () => {
  const sample: MarketplaceAgent[] = [
    {
      id: 'a1',
      name: 'Code Pro',
      description: 'Writes TS',
      category: 'برمجة',
      author: 'Zinok',
      installs: '1.2k',
      color: 'blue',
      defaultModelId: 'gpt-4o',
      instructions: 'Write clean TypeScript',
      greetingHint: 'Ask about code',
      featured: true,
    },
    {
      id: 'a2',
      name: 'Writer',
      description: 'Drafts docs',
      category: 'كتابة',
      author: 'Community',
      installs: '400',
      color: 'orange',
      defaultModelId: 'gpt-4o',
      instructions: 'Draft clear documentation',
      greetingHint: 'Ask to write docs',
      featured: false,
    },
  ];
  assert.equal(filterMarketAgentsByBadge(sample, 'all', '').length, 2);
  assert.equal(filterMarketAgentsByBadge(sample, 'verified', '').length, 1);
  assert.equal(filterMarketAgentsByBadge(sample, 'public', 'writer').length, 1);
});

test('buildAppEnvVarNames and parseHeaderLines handle formatting', () => {
  assert.deepEqual(buildAppEnvVarNames('linear'), ['LINEAR_CLIENT_ID', 'LINEAR_CLIENT_SECRET']);
  assert.deepEqual(parseHeaderLines('Authorization: Bearer xyz\nX-Env: prod\ninvalid'), {
    Authorization: 'Bearer xyz',
    'X-Env': 'prod',
  });
});
