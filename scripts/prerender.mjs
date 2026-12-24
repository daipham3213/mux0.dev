// Last step of `pnpm run build`: puts the CV into dist/plain.html, so it reads
// without JavaScript, and writes dist/cv.txt.
import { readFileSync, writeFileSync } from "node:fs";
import { cv, plain } from "../node_modules/.prerender/prerender.js";

const EMPTY = '<div id="root"></div>';
const html = readFileSync("dist/plain.html", "utf8");
if (!html.includes(EMPTY)) throw new Error(`prerender: no ${EMPTY} in dist/plain.html`);

writeFileSync(
  "dist/plain.html",
  html.replace(EMPTY, () => `<div id="root">${plain}</div>`),
);
writeFileSync("dist/cv.txt", cv);
