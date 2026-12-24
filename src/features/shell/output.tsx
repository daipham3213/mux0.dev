import { type ReactNode, useEffect, useRef } from "react";
import type { SnekGameElement } from "snek-wasm";
import type {} from "snek-wasm/react";
import type { Block, Row } from "./commands.ts";
import { unwrap } from "./markdown.ts";
import { Neofetch } from "./neofetch.tsx";

type Run = (line: string) => void;

const linkClass = "text-accent underline-offset-4 hover:underline";
// Hover is an inverse block, like a selected cell on a terminal.
const runClass = "-mx-1 px-1 text-fg hover:bg-fg hover:text-bg";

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
export function inline(text: string): ReactNode[] {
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
      {unwrap(body).map((line, i) => {
        const h = /^(#+) (.*)/.exec(line);
        const item = /^\s*[-*] /.test(line);
        return (
          // list items get a hanging indent so wrapped lines align after "- "
          <div key={i} className={item ? "pl-[2ch] -indent-[2ch]" : undefined}>
            {h ? (
              <>
                <span className="text-fg-3">{h[1]} </span>
                <span className="text-fg">{inline(h[2])}</span>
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

const fold = "@max-2xl:flex @max-2xl:flex-wrap @max-2xl:pb-2";

/** Names stay on one line; so does the last column of a wide row. Middle columns wrap. */
function cellClass(j: number, n: number) {
  if (j === 0) return "whitespace-nowrap";
  if (n < 3) return "";
  if (j === n - 1) return "whitespace-nowrap @max-2xl:ml-auto";
  return "@max-2xl:order-last @max-2xl:w-full @max-2xl:pl-[2ch]";
}

function Table({ rows, onRun }: { rows: Row[]; onRun: Run }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <tbody>
          {rows.map((row, i) => (
            // on a narrow screen a wide row folds: name and last column, then the middle below
            <tr key={i} className={row.cells.length > 2 ? fold : undefined}>
              {row.cells.map((cell, j) => (
                <td
                  key={j}
                  className={`pr-6 align-top last:pr-0 ${cellClass(j, row.cells.length)}`}
                >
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

/** The game, focused. Its module (wasm inlined) loads on first use, in its own chunk. */
function Snek() {
  const ref = useRef<SnekGameElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.focus();
    void import("snek-wasm");
    // the board only takes up room once the wasm compiles: bring all of it into view then
    const ro = new ResizeObserver(() => {
      if (!el.offsetHeight) return;
      el.scrollIntoView({ block: "nearest" });
      ro.disconnect();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <snek-game
      ref={ref}
      theme="pixel"
      storage-key="mux0-snek"
      tabIndex={0}
      aria-label="Snake game"
      className="block w-[32ch] max-w-full"
      onKeyDown={(e) => e.key === "Escape" && document.getElementById("prompt")?.focus()}
    />
  );
}

export function Output({ block, onRun }: { block: Block; onRun: Run }) {
  switch (block.kind) {
    case "text": {
      const tone =
        block.tone === "error" ? "text-err" : block.tone === "muted" ? "text-fg-3" : "text-fg";
      // not <pre>: it would reset the font to the page default, JetBrains Mono
      return <div className={`whitespace-pre-wrap ${tone}`}>{block.text}</div>;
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
        // the chips wrap as their own block, so a second row lines up with the first chip
        <div className="flex flex-col gap-2 pt-2 @md:flex-row @md:items-baseline @md:gap-[2ch]">
          <span className="shrink-0 text-fg-3">Type help, or try</span>
          <div className="flex flex-wrap gap-2">
            {block.commands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onRun(cmd)}
                className="border border-line bg-raised px-[1ch] py-0.5 text-fg hover:bg-fg hover:text-bg"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      );
    case "neofetch":
      return <Neofetch />;
    case "snek":
      return <Snek />;
  }
}
