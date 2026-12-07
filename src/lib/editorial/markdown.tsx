import React from "react";
import { toSlug } from "@/lib/utils/slug";

export interface TocHeading {
  id: string;
  level: number;
  text: string;
}

export function estimateReadingTimeMinutes(markdown: string): number {
  const words = markdown
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed)
  );
}

function renderInline(
  text: string,
  onFootnoteSelect?: (marker: string) => void
): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Matches footnote refs [^1], links [label](href), inline code `code`, **bold**, *italic*
  const pattern =
    /(\[\^([a-zA-Z0-9_-]+)\]|\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const key = `inline-${keyCounter++}`;
    if (match[2]) {
      const marker = match[2];
      tokens.push(
        <sup key={key} className="ml-0.5 font-mono text-[11px] text-accent">
          {onFootnoteSelect ? (
            <button
              type="button"
              onClick={() => onFootnoteSelect(marker)}
              className="hover:underline"
              aria-label={`Footnote ${marker}`}
            >
              [{marker}]
            </button>
          ) : (
            <a href={`#fn-${marker}`} className="hover:underline">
              [{marker}]
            </a>
          )}
        </sup>
      );
    } else if (match[3] && match[4]) {
      const label = match[3];
      const href = match[4];
      if (isSafeHref(href)) {
        tokens.push(
          <a
            key={key}
            href={href}
            target={/^https?:\/\//i.test(href) ? "_blank" : undefined}
            rel={/^https?:\/\//i.test(href) ? "noopener noreferrer" : undefined}
            className="underline decoration-ornament underline-offset-4 hover:text-accent"
          >
            {label}
          </a>
        );
      } else {
        tokens.push(label);
      }
    } else if (match[5]) {
      tokens.push(
        <code
          key={key}
          className="border border-rule-subtle bg-surface px-1.5 py-0.5 font-mono text-[0.88em] text-ink"
        >
          {match[5]}
        </code>
      );
    } else if (match[6]) {
      tokens.push(
        <strong key={key} className="font-semibold text-ink">
          {match[6]}
        </strong>
      );
    } else if (match[7]) {
      tokens.push(
        <em key={key} className="italic">
          {match[7]}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function renderScholarlyMarkdown(
  markdown: string,
  options?: { onFootnoteSelect?: (marker: string) => void }
): { nodes: React.ReactNode[]; headings: TocHeading[] } {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const nodes: React.ReactNode[] = [];
  const headings: TocHeading[] = [];
  const seenHeadingIds = new Map<string, number>();

  let i = 0;
  let blockKey = 0;

  const nextId = (text: string) => {
    const base = toSlug(text) || `section-${headings.length + 1}`;
    const count = seenHeadingIds.get(base) ?? 0;
    seenHeadingIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      nodes.push(
        <pre
          key={`block-${blockKey++}`}
          className="my-6 overflow-x-auto border border-rule bg-surface p-4 font-mono text-xs leading-relaxed text-ink"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      i++;
      nodes.push(
        <hr key={`block-${blockKey++}`} className="folio-rule my-10" />
      );
      continue;
    }

    // Headings (#, ##, ###, ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const id = nextId(text);
      headings.push({ id, level, text });

      const inline = renderInline(text, options?.onFootnoteSelect);
      if (level === 1) {
        nodes.push(
          <h2
            id={id}
            key={`block-${blockKey++}`}
            className="mt-10 mb-4 font-display text-3xl font-medium tracking-tight text-ink"
          >
            {inline}
          </h2>
        );
      } else if (level === 2) {
        nodes.push(
          <h2
            id={id}
            key={`block-${blockKey++}`}
            className="mt-9 mb-3 border-b border-rule-subtle pb-2 font-display text-2xl font-medium tracking-tight text-ink"
          >
            {inline}
          </h2>
        );
      } else {
        nodes.push(
          <h3
            id={id}
            key={`block-${blockKey++}`}
            className="mt-7 mb-2.5 font-display text-xl font-medium text-ink"
          >
            {inline}
          </h3>
        );
      }
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      nodes.push(
        <blockquote
          key={`block-${blockKey++}`}
          className="my-6 border-l-2 border-ornament bg-surface/60 py-3 pr-4 pl-5 font-serif italic leading-relaxed text-ink-secondary"
        >
          {renderInline(quoteLines.join(" "), options?.onFootnoteSelect)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      nodes.push(
        <ul
          key={`block-${blockKey++}`}
          className="my-5 list-disc space-y-2 pl-6 font-serif leading-relaxed text-ink"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, options?.onFootnoteSelect)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      nodes.push(
        <ol
          key={`block-${blockKey++}`}
          className="my-5 list-decimal space-y-2 pl-6 font-serif leading-relaxed text-ink"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, options?.onFootnoteSelect)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (consume until blank line or block starter)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith(">") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    nodes.push(
      <p
        key={`block-${blockKey++}`}
        className="my-5 font-serif leading-[1.78] text-ink"
      >
        {renderInline(paraLines.join(" "), options?.onFootnoteSelect)}
      </p>
    );
  }

  return { nodes, headings };
}
