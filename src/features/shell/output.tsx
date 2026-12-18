import type { ReactNode } from "react";
import type { Block, Row } from "./commands.ts";
import { Neofetch } from "./neofetch.tsx";

type Run = (line: string) => void;

const linkClass = "text-accent underline-offset-4 hover:underline";
const runClass = "text-fg transition-colors duration-150 ease-out hover:text-accent";

function Link({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http");
  return (
    <a href={href} className={linkClass} {...(external && { target: "_blank", rel: "noreferrer" })}>
      {children}
    </a>
  );
}

const INLINE = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;

/** Inline Markdown: links and `code` only. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    out.push(text.slice(last, m.index));
    out.push(
      m[1] ? (
        <Link key={m.index} href={m[2]}>
          {m[1]}
        </Link>
      ) : (
        <span key={m.index} className="text-fg">
          {m[3]}
        </span>
      ),
    );
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

/** `cat` output: the raw Markdown, with headings, links and code picked out. */
function Markdown({ body }: { body: string }) {
  return (
    <div className="whitespace-pre-wrap text-fg-2">
      {body.split("\n").map((line, i) => {
        const h = /^(#+) (.*)/.exec(line);
        return (
          <div key={i}>
            {h ? (
              <>
                <span className="text-fg-3">{h[1]} </span>
                <span className="font-medium text-fg">{inline(h[2])}</span>
              </>
            ) : line ? (
              inline(line)
            ) : (
              "\u00a0"
            )}
          </div>
        );
      })}
    </div>
  );
}

function FirstCell({ row, onRun }: { row: Row; onRun: Run }) {
  const label = row.cells[0];
  if (row.run)
    return (
      <button type="button" className={runClass} onClick={() => onRun(row.run!)}>
        {label}
      </button>
    );
  if (row.href) return <Link href={row.href}>{label}</Link>;
  return <span className="text-fg">{label}</span>;
}

function Table({ rows, onRun }: { rows: Row[]; onRun: Run }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => (
                <td key={j} className="pr-6 align-top whitespace-nowrap last:pr-0">
                  {j === 0 ? (
                    <FirstCell row={row} onRun={onRun} />
                  ) : (
                    <span className={j === 1 ? "text-fg-2" : "text-fg-3"}>{cell}</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Output({ block, onRun }: { block: Block; onRun: Run }) {
  switch (block.kind) {
    case "text": {
      const tone =
        block.tone === "error" ? "text-err" : block.tone === "muted" ? "text-fg-3" : "text-fg";
      return <pre className={`whitespace-pre-wrap ${tone}`}>{block.text}</pre>;
    }
    case "md":
      return <Markdown body={block.body} />;
    case "table":
      return <Table rows={block.rows} onRun={onRun} />;
    case "names":
      return (
        <div className="flex flex-wrap gap-x-6">
          {block.items.map((item) => (
            <button
              key={item.run}
              type="button"
              className={runClass}
              onClick={() => onRun(item.run)}
            >
              {item.label}
            </button>
          ))}
        </div>
      );
    case "chips":
      return (
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <span className="mr-2 text-fg-3">Type help, or try</span>
          {block.commands.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => onRun(cmd)}
              className="h-7 rounded-md border border-line bg-raised px-2 text-fg transition-colors duration-150 ease-out hover:bg-fg hover:text-bg"
            >
              {cmd}
            </button>
          ))}
        </div>
      );
    case "neofetch":
      return <Neofetch />;
  }
}
