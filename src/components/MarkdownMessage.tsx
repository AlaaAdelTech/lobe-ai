import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

function renderInline(text: string, keyPrefix: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={key} className="font-semibold text-[var(--ink-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={key}
          dir="ltr"
          className="rounded bg-[var(--surface-active)] px-1.5 py-0.5 font-mono text-[12.5px] text-[var(--ink-primary)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      dir="ltr"
      className="my-3 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-left"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-3 py-1.5 text-[11.5px] text-[var(--ink-muted)]">
        <span className="font-mono">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-[var(--ink-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12.5px] leading-relaxed text-[var(--ink-primary)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/**
 * Safe React-based markdown renderer (no raw HTML injection).
 */
export function MarkdownMessage({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div dir="auto" className="space-y-2 text-[14.5px] leading-7 text-[var(--ink-primary)]">
      {segments.map((segment, sIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return <CodeBlock key={`code-${sIdx}`} lang={lang} code={code.trimEnd()} />;
        }

        const lines = segment.split('\n');
        return (
          <div key={`txt-${sIdx}`} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={`empty-${lIdx}`} className="h-1" />;

              if (trimmed.startsWith('> ')) {
                return (
                  <blockquote
                    key={`q-${lIdx}`}
                    className="rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2 text-[13.5px] text-[var(--ink-secondary)]"
                  >
                    {renderInline(trimmed.slice(2), `q-${sIdx}-${lIdx}`)}
                  </blockquote>
                );
              }

              if (/^\d+\.\s+/.test(trimmed)) {
                const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
                return (
                  <div key={`ol-${lIdx}`} className="flex items-start gap-2">
                    <span className="mt-0.5 font-mono text-[12.5px] font-medium text-[#FF6700] tabular-nums">
                      {match?.[1]}
                    </span>
                    <p className="flex-1">{renderInline(match?.[2] ?? '', `ol-${sIdx}-${lIdx}`)}</p>
                  </div>
                );
              }

              if (trimmed.startsWith('- ')) {
                return (
                  <div key={`ul-${lIdx}`} className="flex items-start gap-2">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink-muted)]" />
                    <p className="flex-1">{renderInline(trimmed.slice(2), `ul-${sIdx}-${lIdx}`)}</p>
                  </div>
                );
              }

              return <p key={`p-${lIdx}`}>{renderInline(trimmed, `p-${sIdx}-${lIdx}`)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
