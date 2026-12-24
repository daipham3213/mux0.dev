import { setSound, soundOn } from "../sound.ts";
import { resolvedTheme, savedTheme, setTheme } from "../theme.ts";
import { type DirNode, type FileNode, HOME, display, list, lookup, resolve } from "./fs.ts";
import { unwrap } from "./markdown.ts";

export type Row = { cells: string[]; run?: string; href?: string };
export type Block =
  | { kind: "text"; text: string; tone?: "muted" | "error" }
  | { kind: "md"; body: string }
  | { kind: "table"; rows: Row[] }
  | { kind: "names"; items: { label: string; run: string }[] }
  | { kind: "chips"; commands: string[] }
  | { kind: "neofetch" }
  | { kind: "snek" };

export type Ctx = { root: DirNode; cwd: string; history: string[] };
export type Result = {
  blocks: Block[];
  exit: number;
  cwd?: string;
  clear?: boolean;
  open?: string;
  navigate?: string;
};
type Cmd = (args: string[], ctx: Ctx) => Result;

const ok = (...blocks: Block[]): Result => ({ blocks, exit: 0 });
const fail = (text: string, exit = 1): Result => ({
  blocks: [{ kind: "text", text, tone: "error" }],
  exit,
});
const muted = (text: string): Block => ({ kind: "text", text, tone: "muted" });
const slug = (f: FileNode) => f.name.replace(/\.md$/, "");

/** Files of a folder, by frontmatter `order` (missing = last), then name. */
export const filesIn = (root: DirNode, dir: string): FileNode[] => {
  const node = lookup(root, dir);
  const rank = (f: FileNode) => Number(f.meta.order ?? Infinity);
  return node?.kind === "dir"
    ? list(node)
        .filter((n): n is FileNode => n.kind === "file")
        .sort((a, b) => rank(a) - rank(b))
    : [];
};

/** Things `open` can open: link fields of contact.md, plus any file with `url` (key: `open` or slug). */
export function openTargets(root: DirNode): Map<string, string> {
  const targets = new Map<string, string>();
  const walk = (dir: DirNode) => {
    for (const n of list(dir)) {
      if (n.kind === "dir") walk(n);
      else if (n.name === "contact.md") {
        for (const [k, v] of Object.entries(n.meta))
          if (/^(https?|mailto):/.test(v)) targets.set(k, v);
      } else if (n.meta.url) targets.set(n.meta.open ?? slug(n), n.meta.url);
    }
  };
  walk(root);
  return targets;
}

// --- shell ---------------------------------------------------------------

const cat: Cmd = (args, ctx) => {
  if (!args.length) return fail("cat: missing file operand");
  const blocks: Block[] = [];
  let exit = 0;
  for (const arg of args) {
    const node = lookup(ctx.root, resolve(ctx.cwd, arg));
    const error = !node ? "No such file or directory" : node.kind === "dir" ? "Is a directory" : "";
    if (node?.kind === "file") blocks.push({ kind: "md", body: node.body });
    else {
      blocks.push({ kind: "text", text: `cat: ${arg}: ${error}`, tone: "error" });
      exit = 1;
    }
  }
  return { blocks, exit };
};

const ls: Cmd = (args, ctx) => {
  const long = args.some((a) => /^-\w*l/.test(a));
  const target = args.find((a) => !a.startsWith("-")) ?? ".";
  const node = lookup(ctx.root, resolve(ctx.cwd, target));
  if (!node) return fail(`ls: cannot access '${target}': No such file or directory`, 2);
  if (node.kind === "file") return ok({ kind: "text", text: node.name });
  const items = list(node).map((n) => ({
    label: n.kind === "dir" ? `${n.name}/` : n.name,
    run: `${n.kind === "dir" ? "ls" : "cat"} ${display(n.path)}`,
    summary:
      n.kind === "file" ? (n.meta.summary ?? n.meta.title ?? "") : `${n.children.size} items`,
  }));
  if (!items.length) return ok();
  return long
    ? ok({ kind: "table", rows: items.map((i) => ({ cells: [i.label, i.summary], run: i.run })) })
    : ok({ kind: "names", items });
};

const cd: Cmd = (args, ctx) => {
  const target = args[0] ?? "~";
  const path = resolve(ctx.cwd, target);
  const node = lookup(ctx.root, path);
  if (!node) return fail(`cd: ${target}: No such file or directory`);
  if (node.kind !== "dir") return fail(`cd: ${target}: Not a directory`);
  return { blocks: [], exit: 0, cwd: path };
};

const open: Cmd = (args, ctx) => {
  const targets = openTargets(ctx.root);
  const names = [...targets.keys()];
  if (!args.length)
    return ok({ kind: "names", items: names.map((n) => ({ label: n, run: `open ${n}` })) });
  const url = targets.get(args[0]);
  if (!url) return fail(`open: ${args[0]}: unknown target. Try ${names.join(", ")}`);
  return { blocks: [muted(`opening ${url}`)], exit: 0, open: url };
};

/** Every file under `dir`, folders first. */
const walk = (dir: DirNode): FileNode[] =>
  list(dir).flatMap((n) => (n.kind === "dir" ? walk(n) : [n]));

/** `grep <words>`: the words as one literal phrase, any case, in every file. */
const grep: Cmd = (args, ctx) => {
  const phrase = args.join(" ").replace(/^(["'])(.*)\1$/, "$2");
  if (!phrase.trim()) return fail("grep: usage: grep <words>", 2);
  const blocks = walk(ctx.root).flatMap((f): Block[] => {
    const hits = unwrap(f.body)
      .map((line) => line.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim())
      .filter((line) => line.toLowerCase().includes(phrase.toLowerCase()));
    const path = display(f.path);
    return hits.length
      ? [
          { kind: "names", items: [{ label: path, run: `cat ${path}` }] },
          { kind: "text", text: hits.join("\n") },
        ]
      : [];
  });
  return blocks.length ? ok(...blocks) : fail(`grep: no matches for "${phrase}"`);
};

const sound: Cmd = (args) => {
  const arg = args[0];
  if (arg !== undefined && arg !== "on" && arg !== "off")
    return fail("sound: usage: sound [on|off]", 2);
  if (arg) setSound(arg === "on");
  return ok({ kind: "text", text: `sound ${soundOn() ? "on" : "off"}` });
};

/** `theme` shows the theme; `theme dark|light` pins it, `theme auto` follows the OS again. */
const theme: Cmd = (args) => {
  const arg = args[0];
  if (arg !== undefined && arg !== "dark" && arg !== "light" && arg !== "auto")
    return fail("theme: usage: theme [dark|light|auto]", 2);
  if (arg) setTheme(arg === "auto" ? undefined : arg);
  const saved = savedTheme();
  return ok({ kind: "text", text: saved ? `theme ${saved}` : `theme auto (${resolvedTheme()})` });
};

const snek: Cmd = (args) => {
  if (args[0] === "-h" || args[0] === "--help")
    return ok(
      {
        kind: "text",
        text: "usage: snek [-h|--help]\nSnake, written in Rust and compiled to WebAssembly.",
      },
      {
        kind: "table",
        rows: [
          ["arrows, WASD", "steer"],
          ["swipe", "steer on a phone"],
          ["Space, tap", "play again after a game over"],
          ["Esc", "back to the prompt"],
        ].map((cells) => ({ cells })),
      },
      {
        kind: "md",
        body: "Best score is kept in this browser. Source: [github.com/daipham3213/snek](https://github.com/daipham3213/snek), MIT",
      },
    );
  if (args.length) return fail(`snek: ${args[0]}: unknown option. Try snek --help`, 2);
  return ok(
    { kind: "snek" },
    muted("arrows or WASD, swipe on a phone · Esc back to the prompt · snek --help"),
  );
};

// --- portfolio utilities ---------------------------------------------------

/** `<cmd>` lists the folder of the same name as a table; `<cmd> <name>` shows one file from it. */
const folder =
  (cmd: string, cells: (f: FileNode) => string[], linkOnly = false): Cmd =>
  (args, ctx) => {
    const files = filesIn(ctx.root, cmd);
    if (args.length) {
      const file = files.find((f) => slug(f) === args[0] || f.name === args[0]);
      return file
        ? ok({ kind: "md", body: file.body })
        : fail(`${cmd}: ${args[0]}: not found. Try ${cmd}`);
    }
    const rows = files.map((f) =>
      linkOnly
        ? { cells: cells(f), href: f.meta.url }
        : { cells: cells(f), run: `${cmd} ${slug(f)}` },
    );
    return linkOnly
      ? ok({ kind: "table", rows })
      : ok({ kind: "table", rows }, muted(`${cmd} <name> for details`));
  };

const file =
  (path: string): Cmd =>
  (_args, ctx) =>
    cat([`~/${path}`], ctx);

const experience = folder("experience", (f) => [
  f.meta.period ?? "",
  f.meta.org ?? "",
  f.meta.title ?? "",
]);

const resume: Cmd = (_args, ctx) => {
  const paths = [
    "about.md",
    ...["experience", "projects"].flatMap((d) => filesIn(ctx.root, d).map((f) => f.path)),
    "skills.md",
    ...["certs", "writing"].flatMap((d) => filesIn(ctx.root, d).map((f) => f.path)),
    "contact.md",
  ];
  return cat(
    paths.map((p) => `~/${p}`),
    ctx,
  );
};

/** `help snek` is `snek --help`; any other `help` lists everything. */
const help: Cmd = (args, ctx) =>
  args[0] === "snek" || args[0] === "snake"
    ? snek(["--help"], ctx)
    : ok(
        muted("portfolio"),
        {
          kind: "table",
          rows: [
            ["about", "who I am"],
            ["experience", "where I've worked"],
            ["projects", "what I've built"],
            ["skills", "what I work with"],
            ["writing", "articles"],
            ["certs", "certifications"],
            ["contact", "where to reach me"],
            ["resume", "everything at once (man dai)"],
          ].map(([cmd, what]) => ({ cells: [cmd, what], run: cmd })),
        },
        muted("shell"),
        {
          kind: "text",
          text: "ls [-l]  cd  cat  grep  pwd  open  history  clear  whoami  plain  sound  theme",
        },
        muted("games"),
        { kind: "table", rows: [{ cells: ["snek", "snake, in Rust and wasm"], run: "snek" }] },
      );

// --- registry --------------------------------------------------------------

const commands: Record<string, Cmd> = {
  help,
  about: file("about.md"),
  experience,
  work: experience,
  projects: folder("projects", (f) => [slug(f), f.meta.summary ?? "", f.meta.period ?? ""]),
  skills: file("skills.md"),
  writing: folder("writing", (f) => [f.meta.date ?? "", f.meta.title ?? slug(f)], true),
  certs: folder(
    "certs",
    (f) => [f.meta.title ?? slug(f), f.meta.name ?? "", f.meta.issuer ?? ""],
    true,
  ),
  contact: file("contact.md"),
  resume,
  man: (args, ctx) =>
    !args.length
      ? fail("What manual page do you want?")
      : args[0] === "dai"
        ? resume([], ctx)
        : fail(`No manual entry for ${args[0]}`, 16),
  neofetch: () => ok({ kind: "neofetch" }),
  ls,
  cd,
  cat,
  grep,
  pwd: (_args, ctx) => ok({ kind: "text", text: ctx.cwd ? `${HOME}/${ctx.cwd}` : HOME }),
  open,
  whoami: () => ok({ kind: "text", text: "dai" }),
  history: (_args, ctx) =>
    ok({
      kind: "text",
      text: ctx.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n"),
    }),
  clear: () => ({ blocks: [], exit: 0, clear: true }),
  plain: () => ({ blocks: [], exit: 0, navigate: "/plain" }),
  sound,
  theme,
  snek,
  snake: snek,
  sudo: () => fail("dai is not in the sudoers file. This incident will be reported"),
};

/** Names offered by tab completion (hidden: sudo). */
export const commandNames = Object.keys(commands).filter((n) => n !== "sudo");

/** Folder each utility reads, for completing `projects <name>`. */
export const utilityDirs: Record<string, string> = {
  experience: "experience",
  work: "experience",
  projects: "projects",
};

const linkable = new Set([
  "about",
  "experience",
  "projects",
  "skills",
  "writing",
  "certs",
  "contact",
  "resume",
]);

/** `#projects/vpnaas` → `projects vpnaas`. Portfolio commands only: a link can't run anything else. */
export function fromHash(hash: string): string | undefined {
  const [, name, arg] = /^#([a-z]+)(?:\/([\w.-]+))?\/?$/.exec(hash) ?? [];
  if (!linkable.has(name)) return undefined;
  return arg ? `${name} ${arg}` : name;
}

export function run(line: string, ctx: Ctx): Result {
  const [name, ...args] = line.trim().split(/\s+/);
  if (!name) return ok();
  const cmd = commands[name];
  return cmd ? cmd(args, ctx) : fail(`bash: ${name}: command not found. Try help`, 127);
}
