/**
 * Join soft-wrapped Markdown lines so the screen, not the source, decides
 * where text wraps. A line continues the previous one unless either is blank
 * or it starts a heading or a list item.
 */
export function unwrap(body: string): string[] {
  const out: string[] = [];
  for (const line of body.split("\n")) {
    const prev = out.at(-1);
    const starts = /^\s*(#+ |[-*] |\d+\. )/.test(line);
    if (prev && prev.trim() && line.trim() && !starts && !prev.startsWith("#")) {
      out[out.length - 1] = `${prev} ${line.trim()}`;
    } else out.push(line);
  }
  return out;
}
