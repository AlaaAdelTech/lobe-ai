/**
 * @file src/features/marketplace/components/AddCustomMcpModal.tsx
 * @description Modal for adding a custom Streamable HTTP MCP server or importing an mcpServers JSON config.
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Radio,
  Terminal,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  parseHeaderLines,
  parseMcpJsonConfig,
  validateMcpEndpointUrl,
  validateMcpIdentifier,
} from '../marketplaceLogic';
import type { CustomMcpDraft, McpAuthType } from '../types';
import { cn } from '../../../utils/cn';

interface AddCustomMcpModalProps {
  open: boolean;
  existingIdentifiers: string[];
  onClose: () => void;
  onAddServers: (drafts: CustomMcpDraft[]) => void;
}

export function AddCustomMcpModal({
  open,
  existingIdentifiers,
  onClose,
  onAddServers,
}: AddCustomMcpModalProps) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  const [mode, setMode] = useState<'form' | 'json'>('form');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [url, setUrl] = useState('');
  const [authType, setAuthType] = useState<McpAuthType>('none');
  const [apiKeyHeader, setApiKeyHeader] = useState('Authorization');
  const [apiKeyValue, setApiKeyValue] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [headersRaw, setHeadersRaw] = useState('');
  const [timeoutMs, setTimeoutMs] = useState('30000');

  const [jsonRaw, setJsonRaw] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'cors'>('idle');

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setWarningMsg(null);
    setTestState('idle');
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const lowerExisting = new Set(existingIdentifiers.map((id) => id.toLowerCase()));

  function resetAndClose() {
    setMode('form');
    setName('');
    setIdentifier('');
    setUrl('');
    setAuthType('none');
    setApiKeyHeader('Authorization');
    setApiKeyValue('');
    setAdvancedOpen(false);
    setDescription('');
    setHeadersRaw('');
    setTimeoutMs('30000');
    setJsonRaw('');
    setErrorMsg(null);
    setWarningMsg(null);
    setTestState('idle');
    onClose();
  }

  async function handleTestConnection() {
    setErrorMsg(null);
    setWarningMsg(null);
    const check = validateMcpEndpointUrl(url);
    if (!check.valid) {
      setErrorMsg(
        check.errorCode === 'empty'
          ? t('marketModule.addMcpModal.errUrlEmpty')
          : t('marketModule.addMcpModal.errUrlFormat')
      );
      return;
    }
    if (check.warningCode === 'sse_not_supported') {
      setWarningMsg(t('marketModule.addMcpModal.warnSse'));
    }

    setTestState('testing');
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      await fetch(url.trim(), {
        method: 'HEAD',
        mode: 'no-cors',
        signal: controller.signal,
      });
      clearTimeout(timer);
      setTestState('ok');
    } catch {
      setTestState('cors');
    }
  }

  function handleSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setWarningMsg(null);

    const idCheck = validateMcpIdentifier(identifier);
    if (!idCheck.valid) {
      const msg =
        idCheck.errorCode === 'empty'
          ? t('marketModule.addMcpModal.errIdEmpty')
          : idCheck.errorCode === 'too_short' || idCheck.errorCode === 'too_long'
            ? t('marketModule.addMcpModal.errIdLength')
            : t('marketModule.addMcpModal.errIdFormat');
      setErrorMsg(msg);
      return;
    }

    if (lowerExisting.has(identifier.trim().toLowerCase())) {
      setErrorMsg(t('marketModule.addMcpModal.errDuplicate'));
      return;
    }

    const urlCheck = validateMcpEndpointUrl(url);
    if (!urlCheck.valid) {
      setErrorMsg(
        urlCheck.errorCode === 'empty'
          ? t('marketModule.addMcpModal.errUrlEmpty')
          : t('marketModule.addMcpModal.errUrlFormat')
      );
      return;
    }
    if (urlCheck.warningCode === 'sse_not_supported') {
      setWarningMsg(t('marketModule.addMcpModal.warnSse'));
    }

    const parsedTimeout = Number.parseInt(timeoutMs, 10);
    const parsedHeaders = parseHeaderLines(headersRaw);
    if (authType === 'api_key' && apiKeyValue.trim()) {
      parsedHeaders[apiKeyHeader.trim() || 'Authorization'] = apiKeyValue.trim();
    }

    onAddServers([
      {
        identifier: identifier.trim(),
        name: name.trim() || identifier.trim(),
        url: url.trim(),
        transport: 'http',
        authType,
        apiKeyHeader: authType === 'api_key' ? apiKeyHeader.trim() || 'Authorization' : undefined,
        description: description.trim(),
        headers: Object.keys(parsedHeaders).length > 0 ? parsedHeaders : undefined,
        timeoutMs: Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 30000,
        source: 'custom',
      },
    ]);
    resetAndClose();
  }

  function handleSubmitJson(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const res = parseMcpJsonConfig(jsonRaw);
    if (!res.ok || !res.servers) {
      setErrorMsg(t('marketModule.addMcpModal.jsonParseError'));
      return;
    }
    onAddServers(res.servers);
    resetAndClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-mcp-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
      onClick={resetAndClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="flex max-h-[90vh] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-4 pb-2.5">
          <h2
            id="add-mcp-modal-title"
            className="font-display text-[16px] font-semibold text-[var(--ink-primary)]"
          >
            {t('marketModule.addMcpModal.title')}
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label={t('marketModule.common.close')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode toggle button (matches reference full-width dashed bar) */}
        <div className="px-6 pb-3">
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setWarningMsg(null);
              setMode((m) => (m === 'form' ? 'json' : 'form'));
            }}
            className="flex h-9 w-full items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            {mode === 'form'
              ? t('marketModule.addMcpModal.importJsonToggle')
              : t('marketModule.addMcpModal.backToForm')}
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 pb-4">
          {errorMsg && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/8 px-3.5 py-2.5 text-[12.5px] text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {warningMsg && (
            <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[12.5px] text-amber-800 dark:text-amber-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{warningMsg}</span>
            </div>
          )}

          {mode === 'json' ? (
            <form id="mcp-json-form" onSubmit={handleSubmitJson} className="space-y-3">
              <p className="text-[12.5px] text-[var(--ink-secondary)]">
                {t('marketModule.addMcpModal.jsonHint')}
              </p>
              <textarea
                dir="ltr"
                value={jsonRaw}
                onChange={(e) => setJsonRaw(e.target.value)}
                rows={10}
                placeholder={t('marketModule.addMcpModal.jsonPlaceholder')}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 font-mono text-[12.5px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
              />
            </form>
          ) : (
            <form id="mcp-custom-form" onSubmit={handleSubmitForm} className="space-y-3.5">
              {/* MCP Type */}
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)]">
                  <span>{t('marketModule.addMcpModal.mcpTypeLabel')}</span>
                  <span className="text-rose-500">*</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="relative rounded-xl border-[1.5px] border-[var(--ink-primary)] bg-[var(--surface-card)] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Radio className="h-4 w-4 text-[var(--ink-primary)]" strokeWidth={1.9} />
                        <div>
                          <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                            {t('marketModule.addMcpModal.httpTitle')}
                          </div>
                          <div className="text-[11.5px] text-[var(--ink-muted)]">
                            {t('marketModule.addMcpModal.httpSubtitle')}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--ink-primary)] text-[var(--surface-card)]">
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      </span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-[12px] text-[var(--ink-secondary)]">
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{t('marketModule.addMcpModal.httpBullet1')}</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{t('marketModule.addMcpModal.httpBullet2')}</span>
                      </li>
                    </ul>
                  </div>

                  <div
                    aria-disabled="true"
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 p-3.5 opacity-70"
                  >
                    <div className="flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.8} />
                      <div>
                        <div className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                          {t('marketModule.addMcpModal.stdioTitle')}
                        </div>
                        <div className="text-[11.5px] text-[var(--ink-muted)]">
                          {t('marketModule.addMcpModal.stdioSubtitle')}
                        </div>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-[12px] text-[var(--ink-muted)]">
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500/70" />
                        <span>{t('marketModule.addMcpModal.stdioBullet1')}</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500/70" />
                        <span>{t('marketModule.addMcpModal.stdioBullet2')}</span>
                      </li>
                    </ul>
                    <div className="mt-3 text-[11.5px] font-medium text-amber-600 dark:text-amber-400">
                      {t('marketModule.addMcpModal.stdioDesktopOnly')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Display name */}
              <div>
                <label
                  htmlFor="mcp-display-name"
                  className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-primary)]"
                >
                  <span>{t('marketModule.addMcpModal.displayName')}</span>
                  <code className="rounded bg-[var(--surface-sidebar)] px-1.5 py-0.5 font-mono text-[11px] font-normal text-[var(--ink-secondary)]">
                    name
                  </code>
                </label>
                <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                  {t('marketModule.addMcpModal.displayNameHint')}
                </p>
                <input
                  id="mcp-display-name"
                  type="text"
                  dir="auto"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('marketModule.addMcpModal.displayNamePlaceholder')}
                  className="mt-2 h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>

              {/* Identifier */}
              <div>
                <label
                  htmlFor="mcp-identifier"
                  className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-primary)]"
                >
                  <span>{t('marketModule.addMcpModal.identifier')}</span>
                  <span className="text-rose-500">*</span>
                  <code className="rounded bg-[var(--surface-sidebar)] px-1.5 py-0.5 font-mono text-[11px] font-normal text-[var(--ink-secondary)]">
                    identifier
                  </code>
                </label>
                <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                  {t('marketModule.addMcpModal.identifierHint')}
                </p>
                <input
                  id="mcp-identifier"
                  type="text"
                  dir="ltr"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t('marketModule.addMcpModal.identifierPlaceholder')}
                  className="mt-2 h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>

              {/* Endpoint URL */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="mcp-url"
                    className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-primary)]"
                  >
                    <span>{t('marketModule.addMcpModal.endpointUrl')}</span>
                    <span className="text-rose-500">*</span>
                    <code className="rounded bg-[var(--surface-sidebar)] px-1.5 py-0.5 font-mono text-[11px] font-normal text-[var(--ink-secondary)]">
                      url
                    </code>
                  </label>
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testState === 'testing'}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    {testState === 'testing' && <Loader2 className="h-3 w-3 animate-spin" />}
                    <span>
                      {testState === 'testing'
                        ? t('marketModule.addMcpModal.testing')
                        : t('marketModule.addMcpModal.testConnection')}
                    </span>
                  </button>
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                  {t('marketModule.addMcpModal.endpointUrlHint')}
                </p>
                <input
                  id="mcp-url"
                  type="url"
                  dir="ltr"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setTestState('idle');
                  }}
                  placeholder={t('marketModule.addMcpModal.endpointUrlPlaceholder')}
                  className="mt-2 h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                />
                {testState === 'ok' && (
                  <p className="mt-1.5 text-[12px] text-emerald-600 dark:text-emerald-400">
                    {t('marketModule.addMcpModal.testOk')}
                  </p>
                )}
                {testState === 'cors' && (
                  <p className="mt-1.5 text-[12px] text-amber-700 dark:text-amber-400">
                    {t('marketModule.addMcpModal.testCors')}
                  </p>
                )}
              </div>

              {/* Auth Type */}
              <div>
                <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  {t('marketModule.addMcpModal.authType')}
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
                  {t('marketModule.addMcpModal.authTypeHint')}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-5">
                  {(
                    [
                      { value: 'none', label: t('marketModule.addMcpModal.authNone') },
                      { value: 'api_key', label: t('marketModule.addMcpModal.authApiKey') },
                      { value: 'oauth', label: t('marketModule.addMcpModal.authOauth') },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.value}
                      className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[var(--ink-primary)]"
                    >
                      <input
                        type="radio"
                        name="mcp-auth-type"
                        checked={authType === opt.value}
                        onChange={() => setAuthType(opt.value)}
                        className="h-4 w-4 accent-[var(--ink-primary)]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                {authType === 'api_key' && (
                  <div className="mt-3 grid gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3.5 sm:grid-cols-2">
                    <div>
                      <label className="text-[12px] font-medium text-[var(--ink-secondary)]">
                        {t('marketModule.addMcpModal.apiKeyHeaderLabel')}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={apiKeyHeader}
                        onChange={(e) => setApiKeyHeader(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 font-mono text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[12px] font-medium text-[var(--ink-secondary)]">
                        {t('marketModule.addMcpModal.apiKeyValueLabel')}
                      </label>
                      <input
                        type="password"
                        dir="ltr"
                        value={apiKeyValue}
                        onChange={(e) => setApiKeyValue(e.target.value)}
                        placeholder={t('marketModule.addMcpModal.apiKeyValuePlaceholder')}
                        className="mt-1 h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 font-mono text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Advanced section */}
              <div>
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  aria-expanded={advancedOpen}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)]"
                >
                  {advancedOpen ? (
                    <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" />
                  ) : (
                    <ChevronRight className={cn('h-4 w-4 text-[var(--ink-muted)]', isRtl && 'rotate-180')} />
                  )}
                  <span>{t('marketModule.addMcpModal.advanced')}</span>
                </button>

                {advancedOpen && (
                  <div className="mt-3 space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4">
                    <div>
                      <label className="text-[12px] font-medium text-[var(--ink-secondary)]">
                        {t('marketModule.addMcpModal.descriptionLabel')}
                      </label>
                      <input
                        type="text"
                        dir="auto"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder={t('marketModule.addMcpModal.descriptionPlaceholder')}
                        className="mt-1 h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[12px] font-medium text-[var(--ink-secondary)]">
                        {t('marketModule.addMcpModal.headersLabel')}
                      </label>
                      <textarea
                        dir="ltr"
                        rows={2}
                        value={headersRaw}
                        onChange={(e) => setHeadersRaw(e.target.value)}
                        placeholder={t('marketModule.addMcpModal.headersPlaceholder')}
                        className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 font-mono text-[12px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[12px] font-medium text-[var(--ink-secondary)]">
                        {t('marketModule.addMcpModal.timeoutLabel')}
                      </label>
                      <input
                        type="number"
                        min={1000}
                        step={1000}
                        dir="ltr"
                        value={timeoutMs}
                        onChange={(e) => setTimeoutMs(e.target.value)}
                        className="mt-1 h-9 w-36 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 font-mono text-[12.5px] text-[var(--ink-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] px-6 py-3.5">
          <button
            type="button"
            onClick={resetAndClose}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[13px] font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-hover)]"
          >
            {t('marketModule.common.cancel')}
          </button>
          <button
            type="submit"
            form={mode === 'json' ? 'mcp-json-form' : 'mcp-custom-form'}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--ink-primary)] px-5 text-[13px] font-medium text-[var(--surface-card)] transition hover:opacity-90"
          >
            {mode === 'json'
              ? t('marketModule.addMcpModal.importJsonSubmit')
              : t('marketModule.addMcpModal.submit')}
          </button>
        </div>
      </div>
    </div>
  );
}
