import { describe, expect, it } from "vite-plus/test";
import { buildTree, list, lookup, parse, resolve } from "./fs.ts";

const root = buildTree({
  "about.md": "---\ntitle: About\n---\n# Hi\n",
  "projects/vpnaas.md": "---\nsummary: IPsec as a service\nurl: https://x.test/a:b\n---\nbody",
  "projects/kolla-otel.md": "plain body",
});

describe("parse", () => {
  it("splits frontmatter, keeps colons in values", () => {
    expect(parse("---\nurl: https://a.test/x\n---\nbody\n")).toEqual({
      meta: { url: "https://a.test/x" },
      body: "body",
    });
  });
  it("works without frontmatter", () => {
    expect(parse("just text")).toEqual({ meta: {}, body: "just text" });
  });
});

describe("resolve", () => {
  it.each([
    ["", "projects", "projects"],
    ["projects", "..", ""],
    ["projects", "../about.md", "about.md"],
    ["projects", "~", ""],
    ["projects", "~/about.md", "about.md"],
    ["projects", "/home/dai/about.md", "about.md"],
    ["projects", "/", ""],
    ["", "../../..", ""],
    ["", "./projects/", "projects"],
  ])("cwd=%j + %j → %j", (cwd, input, out) => {
    expect(resolve(cwd, input)).toBe(out);
  });
});

describe("tree", () => {
  it("looks up files and dirs", () => {
    expect(lookup(root, "projects/vpnaas.md")).toMatchObject({
      kind: "file",
      meta: { summary: "IPsec as a service" },
    });
    expect(lookup(root, "projects")?.kind).toBe("dir");
    expect(lookup(root, "nope")).toBeUndefined();
    expect(lookup(root, "about.md/x")).toBeUndefined();
  });
  it("lists dirs first, then by name", () => {
    expect(list(root).map((n) => n.name)).toEqual(["projects", "about.md"]);
  });
});
