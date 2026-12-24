import { type KeyboardEvent, type MouseEvent, useEffect, useRef, useState } from "react";
import { type Ctx, type Result, fromHash, run } from "./commands.ts";
import { beep, click } from "../sound.ts";
import { complete } from "./complete.ts";
import { root } from "./content.ts";
import { display } from "./fs.ts";
import { Output } from "./output.tsx";

/** `ms` is absent for a line cancelled with ^C: nothing ran, so no exit line. */
type Entry = { id: number; cwd: string; input?: string; result: Result; ms?: number };

const WELCOME_CHIPS = ["about", "projects", "experience", "contact", "snek", "help"];
let nextId = 0;

/** Run a line and time it: the `exit 0 · 0.3 ms` line is a real measurement. */
function timed(line: string, ctx: Ctx): { result: Result; ms: number } {
  const start = performance.now();
  const result = run(line, ctx);
  return { result, ms: performance.now() - start };
}

function welcome(): Entry {
  const { result, ms } = timed("neofetch", { root, cwd: "", history: [] });
  result.blocks.push({
    kind: "chips",
    commands: WELCOME_CHIPS,
  });
  return { id: nextId++, cwd: "", result, ms };
}

/** The command in the link the visitor followed (`/#projects/vpnaas`), already run. */
function linked(): Entry[] {
  const input = fromHash(location.hash);
  if (!input) return [];
  const { result, ms } = timed(input, { root, cwd: "", history: [input] });
  return [{ id: nextId++, cwd: "", input, result, ms }];
}

function Prompt({ cwd }: { cwd: string }) {
  return (
    <span className="mr-[1ch] shrink-0">
      <span className="text-fg-2">dai@mux0</span>
      <span className="text-fg-3">:</span>
      <span className="text-fg">{display(cwd)}</span>
      <span className="text-accent">$</span>
    </span>
  );
}

export function Terminal() {
  const [entries, setEntries] = useState<Entry[]>(() => [welcome(), ...linked()]);
  const [cwd, setCwd] = useState("");
  const [history, setHistory] = useState<string[]>(() => {
    const line = fromHash(location.hash);
    return line ? [line] : [];
  });
  const [input, setInput] = useState("");
  // where the block caret sits: the input's own caret, read after every change or move
  const [caret, setCaret] = useState(0);
  const [focused, setFocused] = useState(true);
  const [options, setOptions] = useState<string[]>([]);
  const historyIndex = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [entries, options]);

  // history recall and completion set the value from code, which moves the caret to the end
  useEffect(() => {
    setCaret(inputRef.current?.selectionStart ?? input.length);
  }, [input]);

  const reset = () => {
    setInput("");
    setOptions([]);
    historyIndex.current = null;
  };

  const exec = (line: string) => {
    const nextHistory = line.trim() ? [...history, line.trim()] : history;
    const { result, ms } = timed(line, { root, cwd, history: nextHistory });
    setHistory(nextHistory);
    reset();
    if (result.exit !== 0) beep();
    dispatchEvent(new Event("mux0:traffic"));
    if (result.clear) return setEntries([]);
    setEntries((e) => [...e, { id: nextId++, cwd, input: line, result, ms }]);
    if (result.cwd !== undefined) setCwd(result.cwd);
    if (result.open?.startsWith("http")) window.open(result.open, "_blank", "noopener");
    else if (result.open) location.href = result.open;
    if (result.navigate) location.href = result.navigate;
    inputRef.current?.focus();
  };

  // a link pasted into an open tab only changes the hash; no deps, so `exec` is never stale
  useEffect(() => {
    const onHash = () => {
      const line = fromHash(location.hash);
      if (line) exec(line);
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  });

  const recall = (step: -1 | 1) => {
    if (!history.length) return;
    const i = Math.min(
      history.length,
      Math.max(0, (historyIndex.current ?? history.length) + step),
    );
    historyIndex.current = i;
    setInput(history[i] ?? "");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!e.repeat) click();
    if (e.key === "Enter") exec(input);
    else if (e.key === "Tab") {
      e.preventDefault();
      const r = complete(input, { root, cwd, history });
      setInput(r.line);
      setOptions(r.options);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      recall(-1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      recall(1);
    } else if (e.ctrlKey && e.key === "l") {
      e.preventDefault();
      setEntries([]);
    } else if (e.ctrlKey && e.key === "c") {
      if (window.getSelection()?.toString()) return; // let copy work
      setEntries((es) => [
        ...es,
        { id: nextId++, cwd, input: `${input}^C`, result: { blocks: [], exit: 130 } },
      ]);
      reset();
    }
  };

  // Clicking the terminal focuses the prompt, unless the visitor is selecting text or playing.
  const focusPrompt = (e: MouseEvent) => {
    if ((e.target as Element).closest("snek-game")) return;
    if (!window.getSelection()?.toString()) inputRef.current?.focus();
  };

  return (
    <div className="max-w-[88ch]" onMouseUp={focusPrompt}>
      <div role="log" aria-live="polite" aria-label="Terminal output">
        {entries.map((entry) => (
          <section key={entry.id} className="mb-4">
            {entry.input !== undefined && (
              <p className="whitespace-pre-wrap">
                <Prompt cwd={entry.cwd} />
                <span className="text-fg">{entry.input}</span>
              </p>
            )}
            <div className="space-y-1">
              {entry.result.blocks.map((block, i) => (
                <Output key={i} block={block} onRun={exec} />
              ))}
            </div>
            {entry.ms !== undefined && (
              <p className="text-right text-fg-3">
                exit {entry.result.exit} · {Math.max(entry.ms, 0.1).toFixed(1)} ms
              </p>
            )}
          </section>
        ))}
      </div>

      <label className="flex items-baseline">
        <Prompt cwd={cwd} />
        <span className="sr-only">Command</span>
        {/* A block caret in every browser: the text and caret drawn here are a copy;
            the real input lies on top, transparent, and keeps focus, typing and selection.
            ponytail: the copy doesn't scroll, so past the line's width the block stops at
            the edge; commands are short */}
        <span className="relative min-w-0 flex-1 max-sm:text-base">
          <span aria-hidden className="block overflow-hidden whitespace-pre text-fg">
            {input.slice(0, caret)}
            <span className={focused ? "term__caret" : undefined}>{input[caret] ?? " "}</span>
            {input.slice(caret + 1)}
          </span>
          <input
            ref={inputRef}
            id="prompt"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setOptions([]);
            }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? input.length)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={onKeyDown}
            autoFocus
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            className="absolute inset-0 size-full bg-transparent text-transparent caret-transparent outline-none"
          />
        </span>
      </label>
      {options.length > 0 && <p className="text-fg-3">{options.join("  ")}</p>}
      <div ref={endRef} />
    </div>
  );
}
