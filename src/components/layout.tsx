import { StrictMode, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "../styles/index.css";
import { Header } from "./header.tsx";

/** `bleed`: the page fills the window and the header floats over it. */
export function Layout({ children, bleed = false }: { children: ReactNode; bleed?: boolean }) {
  return bleed ? (
    <div className="relative min-h-dvh">
      <div className="absolute inset-x-0 top-0 z-10">
        <Header sound />
      </div>
      <main>{children}</main>
    </div>
  ) : (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}

/** Mount a page into #root inside the shared layout; a prerendered page is hydrated. */
export function mount(page: ReactNode, { bleed = false } = {}) {
  const root = document.getElementById("root")!;
  const app = (
    <StrictMode>
      <Layout bleed={bleed}>{page}</Layout>
    </StrictMode>
  );
  if (root.hasChildNodes()) hydrateRoot(root, app);
  else createRoot(root).render(app);
}
