import { type Ctx, commandNames, openTargets, utilityDirs } from "./commands.ts";
import { list, lookup, resolve } from "./fs.ts";

const pathCommands = new Set(["ls", "cd", "cat"]);

function candidates(name: string, word: string, ctx: Ctx): string[] {
  if (pathCommands.has(name)) {
    const cut = word.lastIndexOf("/") + 1;
    const dirPart = word.slice(0, cut);
    const dir = lookup(ctx.root, resolve(ctx.cwd, dirPart || "."));
    if (dir?.kind !== "dir") return [];
    return list(dir)
      .filter((n) => name !== "cd" || n.kind === "dir")
      .map((n) => dirPart + n.name + (n.kind === "dir" ? "/" : ""));
  }
  const dir = utilityDirs[name];
  if (dir) {
    const node = lookup(ctx.root, dir);
    return node?.kind === "dir" ? list(node).map((n) => n.name.replace(/\.md$/, "")) : [];
  }
  if (name === "open") return [...openTargets(ctx.root).keys()];
  if (name === "man") return ["dai"];
  if (name === "sound") return ["on", "off"];
  if (name === "theme") return ["auto", "dark", "light"];
  return [];
}

const commonPrefix = (words: string[]) =>
  words.reduce((acc, w) => {
    let i = 0;
    while (i < acc.length && acc[i] === w[i]) i++;
    return acc.slice(0, i);
  });

/**
 * Tab completion. One match completes it (plus a space unless it is a dir);
 * several matches extend to their common prefix and are returned as options.
 */
export function complete(line: string, ctx: Ctx): { line: string; options: string[] } {
  const firstSpace = line.search(/\s/);
  const isCommand = firstSpace < 0;
  const cut = isCommand ? 0 : line.lastIndexOf(" ") + 1;
  const head = line.slice(0, cut);
  const word = line.slice(cut);
  const pool = isCommand ? commandNames : candidates(line.slice(0, firstSpace), word, ctx);
  const matches = pool.filter((c) => c.startsWith(word));
  if (!matches.length) return { line, options: [] };
  if (matches.length === 1) {
    const m = matches[0];
    return { line: head + m + (m.endsWith("/") ? "" : " "), options: [] };
  }
  return { line: head + commonPrefix(matches), options: matches };
}
