import { describe, expect, it } from "vite-plus/test";
import { openTargets, run } from "./commands.ts";
import { root } from "./content.ts";
import { uptime } from "./neofetch.tsx";

const sh = (line: string) => run(line, { root, cwd: "", history: [] });

describe("real content", () => {
  it.each([
    "about",
    "experience",
    "projects",
    "skills",
    "writing",
    "certs",
    "contact",
    "resume",
    "help",
    "ls -l",
  ])("%s runs cleanly", (line) => {
    expect(sh(line).exit).toBe(0);
  });

  it("every utility row opens something that exists", () => {
    for (const cmd of ["experience", "projects"]) {
      const table = sh(cmd).blocks[0];
      if (table.kind !== "table") throw new Error(`${cmd} is not a table`);
      for (const row of table.rows) expect(sh(row.run!).exit, row.run).toBe(0);
    }
  });

  it("lists by order: newest role, owned services first", () => {
    const first = (cmd: string) => {
      const b = sh(cmd).blocks[0];
      return b.kind === "table" ? b.rows[0].cells[0] : "";
    };
    expect(first("experience")).toBe("2022–now");
    expect(first("projects")).toBe("vpnaas");
  });

  it("open has the contact and article targets", () => {
    expect([...openTargets(root).keys()]).toEqual(
      expect.arrayContaining(["github", "linkedin", "launchpad", "opendev", "mail", "superuser"]),
    );
  });

  it("uptime counts from Aug 2022", () => {
    expect(uptime(new Date(2026, 11, 18))).toBe("4y 4m");
    expect(uptime(new Date(2022, 7, 1))).toBe("0y 0m");
  });
});
