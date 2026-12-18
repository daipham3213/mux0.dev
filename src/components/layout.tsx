import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import { Header } from "./header.tsx";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}

/** Mount a page into #root inside the shared layout. */
export function mount(page: ReactNode) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Layout>{page}</Layout>
    </StrictMode>,
  );
}
