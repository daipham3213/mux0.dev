/** Markdown bodies as one plain-text CV: links are written out, the rest is readable as it is. */
export const cvText = (bodies: string[]) =>
  `${bodies
    .join("\n\n")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text: string, url: string) =>
      url.replace(/^(https?:\/\/(www\.)?|mailto:)/, "") === text ? url : `${text} <${url}>`,
    )
    .replace(/mailto:/g, "")}\n`;
