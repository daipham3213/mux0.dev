// Virtual filesystem: one Markdown file per path, rooted at the home directory.

export type Meta = Record<string, string>;
export type FileNode = { kind: "file"; name: string; path: string; meta: Meta; body: string };
export type DirNode = { kind: "dir"; name: string; path: string; children: Map<string, Node> };
export type Node = FileNode | DirNode;

export const HOME = "/home/dai";

/** Split `---` frontmatter (flat `key: value` lines only) from the body. */
export function parse(raw: string): { meta: Meta; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(raw);
  if (!match) return { meta: {}, body: raw.trim() };
  const meta: Meta = {};
  for (const line of match[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: raw.slice(match[0].length).trim() };
}

/** Build the tree from `{ "projects/vpnaas.md": raw }`. */
export function buildTree(files: Record<string, string>): DirNode {
  const root: DirNode = { kind: "dir", name: "~", path: "", children: new Map() };
  for (const [path, raw] of Object.entries(files)) {
    const parts = path.split("/");
    let dir = root;
    for (const part of parts.slice(0, -1)) {
      let next = dir.children.get(part);
      if (!next) {
        next = { kind: "dir", name: part, path: join(dir.path, part), children: new Map() };
        dir.children.set(part, next);
      }
      if (next.kind !== "dir") throw new Error(`${path}: ${part} is a file`);
      dir = next;
    }
    const name = parts.at(-1)!;
    dir.children.set(name, { kind: "file", name, path, ...parse(raw) });
  }
  return root;
}

const join = (a: string, b: string) => (a ? `${a}/${b}` : b);

/**
 * Resolve `input` against `cwd` to a home-relative path ("" is home).
 * `~`, `/` and `/home/dai` all mean home; `..` never climbs above it.
 */
export function resolve(cwd: string, input: string): string {
  let rest = input.trim();
  let parts = cwd ? cwd.split("/") : [];
  if (rest === "~" || rest.startsWith("~/")) {
    parts = [];
    rest = rest.slice(1);
  }
  if (rest.startsWith(HOME)) rest = rest.slice(HOME.length);
  if (rest.startsWith("/")) parts = [];
  for (const seg of rest.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  return parts.join("/");
}

export function lookup(root: DirNode, path: string): Node | undefined {
  let node: Node = root;
  for (const seg of path ? path.split("/") : []) {
    if (node.kind !== "dir") return undefined;
    const next: Node | undefined = node.children.get(seg);
    if (!next) return undefined;
    node = next;
  }
  return node;
}

/** Display form of a home-relative path: `~`, `~/projects`. */
export const display = (path: string) => (path ? `~/${path}` : "~");

/** Children sorted dirs first, then by name. */
export function list(dir: DirNode): Node[] {
  return [...dir.children.values()].sort(
    (a, b) => Number(b.kind === "dir") - Number(a.kind === "dir") || a.name.localeCompare(b.name),
  );
}
