import { buildTree } from "./fs.ts";

// Every Markdown file under src/content becomes a file in the home directory.
const raw = import.meta.glob<string>("../../content/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

export const root = buildTree(
  Object.fromEntries(
    Object.entries(raw).map(([path, text]) => [path.replace("../../content/", ""), text]),
  ),
);
