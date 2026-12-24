import { Prose } from "../components/prose.tsx";
import { filesIn } from "../features/shell/commands.ts";
import { root } from "../features/shell/content.ts";
import { lookup } from "../features/shell/fs.ts";

const body = (path: string) => {
  const node = lookup(root, path);
  return node?.kind === "file" ? node.body : "";
};

// The same files the shell reads, as an ordinary CV.
const sections: { title?: string; paths: string[] }[] = [
  { paths: ["about.md"] },
  { title: "Experience", paths: filesIn(root, "experience").map((f) => f.path) },
  { title: "Projects", paths: filesIn(root, "projects").map((f) => f.path) },
  { paths: ["skills.md"] },
  { title: "Certifications", paths: filesIn(root, "certs").map((f) => f.path) },
  { title: "Writing", paths: filesIn(root, "writing").map((f) => f.path) },
  { paths: ["contact.md"] },
];

/** Every body in page order, for cv.txt. */
export const bodies = sections.flatMap(({ paths }) => paths.map(body));

export const plainPage = (
  <article className="mx-auto max-w-[72ch] py-4 text-[15px] leading-6">
    {sections.map(({ title, paths }) => (
      <section key={title ?? paths[0]}>
        {title && <h2 className="mt-10 border-b border-line pb-2 font-medium text-fg">{title}</h2>}
        {paths.map((p) => (
          <Prose key={p} body={body(p)} shift={title ? 2 : p === "about.md" ? 0 : 1} />
        ))}
      </section>
    ))}
    <p className="mt-10 text-fg-3 print:hidden">
      Prefer typing?{" "}
      <a href="/" className="text-accent underline-offset-4 hover:underline">
        Open the shell
      </a>
    </p>
  </article>
);
