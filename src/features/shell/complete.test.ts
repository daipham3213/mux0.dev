import { describe, expect, it } from "vite-plus/test";
import type { Ctx } from "./commands.ts";
import { complete } from "./complete.ts";
import { buildTree } from "./fs.ts";

const root = buildTree({
  "about.md": "",
  "contact.md": "---\ngithub: https://g.test\n---\n",
  "projects/vpnaas.md": "",
  "projects/vpc-peering.md": "",
  "projects/kolla-otel.md": "",
});
const ctx: Ctx = { root, cwd: "", history: [] };
const tab = (line: string, cwd = "") => complete(line, { ...ctx, cwd });

describe("complete", () => {
  it("completes a unique command with a space", () => {
    expect(tab("proj")).toEqual({ line: "projects ", options: [] });
  });

  it("extends ambiguous commands to the common prefix", () => {
    const r = tab("c");
    expect(r.line).toBe("c");
    expect(r.options).toEqual(expect.arrayContaining(["cat", "cd", "certs", "clear", "contact"]));
  });

  it("completes dirs with a slash and no space", () => {
    expect(tab("cat pro")).toEqual({ line: "cat projects/", options: [] });
  });

  it("completes inside a dir, keeping the typed dir part", () => {
    expect(tab("cat projects/k")).toEqual({ line: "cat projects/kolla-otel.md ", options: [] });
    expect(tab("cat projects/vp")).toEqual({
      line: "cat projects/vp",
      options: ["projects/vpc-peering.md", "projects/vpnaas.md"],
    });
  });

  it("is relative to cwd", () => {
    expect(tab("cat ../ab", "projects")).toEqual({ line: "cat ../about.md ", options: [] });
  });

  it("cd only offers dirs", () => {
    expect(tab("cd ")).toEqual({ line: "cd projects/", options: [] });
  });

  it("completes utility names and open targets", () => {
    expect(tab("projects vpn")).toEqual({ line: "projects vpnaas ", options: [] });
    expect(tab("open g")).toEqual({ line: "open github ", options: [] });
  });

  it("leaves the line alone when nothing matches", () => {
    expect(tab("cat zzz")).toEqual({ line: "cat zzz", options: [] });
  });
});
