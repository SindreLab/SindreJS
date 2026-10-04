"use client";

import { isValidElement, useState, type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Untrusted Markdown is rendered as React elements; raw HTML is not enabled. */
export function MarkdownView({ source, className }: { source: string; className?: string }) {
  return <div className={className}>
    <Markdown remarkPlugins={[remarkGfm]} components={{
      pre({ children }) {
        if (!isValidElement<{ className?: string; children?: ReactNode }>(children)) return <pre>{children}</pre>;
        const language = children.props.className?.replace(/^language-/, "");
        return <CodeBlock code={String(children.props.children ?? "").replace(/\n$/, "")} language={language} />;
      },
    }}>{source}</Markdown>
  </div>;
}

export function CodeBlock({ code, language, className, copyLabel = "复制代码" }: {
  code: string; language?: string; className?: string; copyLabel?: string;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
  }
  return <div className={className}>
    <div>{language && <span>{language}</span>}<button type="button" onClick={copy} aria-label={copyLabel}>
      {copied ? "已复制" : copyLabel}
    </button></div>
    <pre><code>{code}</code></pre>
  </div>;
}

export function EmptyState({ title, description, action, className }: {
  title: string; description?: string; action?: ReactNode; className?: string;
}) {
  return <div className={className} role="status">
    <strong>{title}</strong>
    {description && <p>{description}</p>}
    {action}
  </div>;
}
