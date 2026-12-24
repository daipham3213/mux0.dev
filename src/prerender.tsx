// Bundled for node by the build; scripts/prerender.mjs writes what it exports into dist/.
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { Layout } from "./components/layout.tsx";
import { cvText } from "./features/cv-text.ts";
import { bodies, plainPage } from "./pages/plain-page.tsx";

/** The inside of #root on /plain; must match what `mount` renders there. */
export const plain = renderToString(
  <StrictMode>
    <Layout>{plainPage}</Layout>
  </StrictMode>,
);

export const cv = cvText(bodies);
