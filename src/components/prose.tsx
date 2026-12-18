import type { ReactNode } from "react";
import { unwrap } from "../features/shell/markdown.ts";
import { inline } from "../features/shell/output.tsx";

const headings = [
  "text-2xl leading-8 font-medium text-fg",
  "mt-10 border-b border-line pb-2 font-medium text-fg",
  "mt-6 font-medium text-fg",
];

/** Markdown as a readable page: headings (shifted down `shift` levels), paragraphs, lists. */
export function Prose({ body, shift = 0 }: { body: string; shift?: number }) {
  const out: ReactNode[] = [];
  let items: ReactNode[] = [];
  const flush = () => {
    if (items.length)
      out.push(
        <ul key={out.length} className="mt-3 space-y-1">
          {items}
        </ul>,
      );
    items = [];
  };
  for (const line of unwrap(body)) {
    const h = /^(#+) (.*)/.exec(line);
    const li = /^\s*[-*] (.*)/.exec(line);
    if (li) {
      items.push(
        <li key={items.length} className="pl-[2ch] -indent-[2ch] text-fg-2">
          <span className="text-fg-3">- </span>
          {inline(li[1])}
        </li>,
      );
      continue;
    }
    flush();
    if (h) {
      const level = Math.min(h[1].length + shift, 3);
      const Tag = `h${level}` as "h1" | "h2" | "h3";
      out.push(
        <Tag key={out.length} className={headings[level - 1]}>
          {inline(h[2])}
        </Tag>,
      );
    } else if (line.trim()) {
      out.push(
        <p key={out.length} className="mt-3 text-fg-2">
          {inline(line)}
        </p>,
      );
    }
  }
  flush();
  return <>{out}</>;
}
