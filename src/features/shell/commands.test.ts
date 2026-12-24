import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { type Ctx, fromHash, run } from "./commands.ts";
import { buildTree } from "./fs.ts";

const root = buildTree({
  "about.md": "# About\nhello",
  "skills.md": "python",
  "contact.md": "---\ngithub: https://github.com/x\nnote: not a link\n---\nreach me",
  "experience/fpt.md": "---\nperiod: 2022–now\norg: FPT\ntitle: Engineer\n---\nfpt body",
  "projects/vpnaas.md": "---\nsummary: IPsec VPN\nperiod: 2023–\n---\nvpn body",
  "writing/su.md": "---\ntitle: Story\nurl: https://su.test/a\nopen: superuser\n---\narticle",
});
const ctx = (cwd = ""): Ctx => ({ root, cwd, history: ["ls", "help"] });
const sh = (line: string, cwd = "") => run(line, ctx(cwd));

describe("utilities read the same files as the shell", () => {
  it.each([
    ["about", "cat ~/about.md"],
    ["skills", "cat skills.md"],
    ["contact", "cat contact.md"],
    ["projects vpnaas", "cat projects/vpnaas.md"],
    ["experience fpt", "cat experience/fpt.md"],
    ["work fpt", "cat experience/fpt.md"],
  ])("%s == %s", (utility, shell) => {
    expect(sh(utility)).toEqual(sh(shell));
  });

  it("works from any cwd", () => {
    expect(sh("about", "projects")).toEqual(sh("cat ~/about.md"));
  });

  it("projects lists a clickable table from frontmatter", () => {
    expect(sh("projects").blocks[0]).toEqual({
      kind: "table",
      rows: [{ cells: ["vpnaas", "IPsec VPN", "2023–"], run: "projects vpnaas" }],
    });
  });

  it("unknown entry fails with a hint", () => {
    expect(sh("projects nope")).toMatchObject({
      exit: 1,
      blocks: [{ text: "projects: nope: not found. Try projects" }],
    });
  });

  it("man dai == resume, and covers every file", () => {
    const r = sh("man dai");
    expect(r).toEqual(sh("resume"));
    expect(r.blocks.map((b) => (b.kind === "md" ? b.body : ""))).toEqual([
      "# About\nhello",
      "fpt body",
      "vpn body",
      "python",
      "article",
      "reach me",
    ]);
  });
});

describe("shell", () => {
  it("cd changes cwd, rejects files and missing paths", () => {
    expect(sh("cd projects").cwd).toBe("projects");
    expect(sh("cd", "projects").cwd).toBe("");
    expect(sh("cd about.md")).toMatchObject({
      exit: 1,
      blocks: [{ text: "cd: about.md: Not a directory" }],
    });
    expect(sh("cd nope").exit).toBe(1);
  });

  it("cat reports dirs and missing files, keeps going", () => {
    const r = sh("cat projects nope about.md");
    expect(r.exit).toBe(1);
    expect(r.blocks).toEqual([
      { kind: "text", text: "cat: projects: Is a directory", tone: "error" },
      { kind: "text", text: "cat: nope: No such file or directory", tone: "error" },
      { kind: "md", body: "# About\nhello" },
    ]);
  });

  it("ls short and long", () => {
    expect(sh("ls").blocks[0]).toMatchObject({ kind: "names" });
    expect(sh("ls -la projects").blocks[0]).toEqual({
      kind: "table",
      rows: [{ cells: ["vpnaas.md", "IPsec VPN"], run: "cat ~/projects/vpnaas.md" }],
    });
    expect(sh("ls nope").exit).toBe(2);
  });

  it("pwd shows the real-looking path", () => {
    expect(sh("pwd", "projects").blocks[0]).toEqual({ kind: "text", text: "/home/dai/projects" });
  });

  it("open uses contact links and file urls", () => {
    expect(sh("open github").open).toBe("https://github.com/x");
    expect(sh("open superuser").open).toBe("https://su.test/a");
    expect(sh("open note").exit).toBe(1);
  });

  it("unknown command is 127 with a hint", () => {
    expect(sh("rm -rf /")).toMatchObject({
      exit: 127,
      blocks: [{ text: "bash: rm: command not found. Try help" }],
    });
  });

  it("empty line does nothing", () => {
    expect(sh("   ")).toEqual({ blocks: [], exit: 0 });
  });
});

describe("sound", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is on by default, and on/off are remembered", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });
    expect(sh("sound").blocks).toEqual([{ kind: "text", text: "sound on" }]);
    expect(sh("sound off").blocks).toEqual([{ kind: "text", text: "sound off" }]);
    expect(store.get("sound")).toBe("off");
    expect(sh("sound").blocks).toEqual([{ kind: "text", text: "sound off" }]);
    expect(sh("sound on").blocks).toEqual([{ kind: "text", text: "sound on" }]);
    expect(sh("sound loud").exit).toBe(2);
  });
});

describe("theme", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("follows the OS until a choice is saved, and auto clears it", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const text = (line: string) => sh(line).blocks;
    expect(text("theme")).toEqual([{ kind: "text", text: "theme auto (dark)" }]);
    expect(text("theme light")).toEqual([{ kind: "text", text: "theme light" }]);
    expect(store.get("theme")).toBe("light");
    expect(text("theme auto")).toEqual([{ kind: "text", text: "theme auto (dark)" }]);
    expect(store.has("theme")).toBe(false);
    expect(sh("theme blue").exit).toBe(2);
  });
});

describe("snek", () => {
  it.each(["snek", "snake"])("%s opens the game", (cmd) => {
    const r = sh(cmd);
    expect(r.exit).toBe(0);
    expect(r.blocks[0]).toEqual({ kind: "snek" });
  });

  it.each(["snek -h", "snek --help", "snake --help"])("%s prints help, no game", (line) => {
    const r = sh(line);
    expect(r.exit).toBe(0);
    expect(r.blocks.some((b) => b.kind === "snek")).toBe(false);
    expect(r.blocks[0]).toMatchObject({
      kind: "text",
      text: expect.stringContaining("usage: snek"),
    });
  });

  it.each(["help snek", "help snake"])("%s == snek --help", (line) => {
    expect(sh(line)).toEqual(sh("snek --help"));
  });

  it("rejects unknown options", () => {
    expect(sh("snek --fast").exit).toBe(2);
  });
});

describe("grep", () => {
  const files = buildTree({
    "about.md": "I run Kubernetes\nclusters and C++ (sometimes)",
    "projects/a.md": "- see [the kubernetes repo](https://x.test/secret)\n- other",
  });
  const grep = (line: string) => run(line, { root: files, cwd: "projects", history: [] });

  it("finds any case in every file, grouped by file", () => {
    expect(grep("grep KUBERNETES")).toEqual({
      exit: 0,
      blocks: [
        {
          kind: "names",
          items: [{ label: "~/projects/a.md", run: "cat ~/projects/a.md" }],
        },
        { kind: "text", text: "- see the kubernetes repo" },
        { kind: "names", items: [{ label: "~/about.md", run: "cat ~/about.md" }] },
        { kind: "text", text: "I run Kubernetes clusters and C++ (sometimes)" },
      ],
    });
  });

  it.each(["grep kubernetes clusters", 'grep "kubernetes clusters"', "grep c++ (some"])(
    "%s matches a literal phrase, across wrapped lines",
    (line) => expect(grep(line).blocks).toHaveLength(2),
  );

  it("fails like grep: 1 for no match, 2 for bad usage", () => {
    expect(grep("grep secret").exit).toBe(1);
    expect(grep("grep").exit).toBe(2);
    expect(grep('grep ""').exit).toBe(2);
  });
});

describe("fromHash", () => {
  it.each([
    ["#projects/vpnaas", "projects vpnaas"],
    ["#projects/", "projects"],
    ["#about", "about"],
    ["", undefined],
    ["#", undefined],
    ["#open/github", undefined],
    ["#theme/dark", undefined],
    ["#constructor", undefined],
    ["#projects/%E0%A4%A", undefined],
  ])("%s -> %s", (hash, line) => expect(fromHash(hash)).toBe(line));
});
