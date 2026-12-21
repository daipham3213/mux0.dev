// Sets <html data-theme> before the first paint, so a dark page never flashes light:
// the choice saved by the `theme` command, else the OS. Kept in step with OS changes,
// the `theme` command (mux0:theme) and other tabs (storage). A file, not an inline
// script, so the CSP keeps script-src 'self'.
(() => {
  const os = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let saved = null;
    try {
      saved = localStorage.getItem("theme");
    } catch {}
    const theme = saved === "dark" || saved === "light" ? saved : os.matches ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.dataset.light ??= meta.content;
      meta.content = (theme === "dark" && meta.dataset.dark) || meta.dataset.light;
    }
  };
  apply();
  os.addEventListener("change", apply);
  addEventListener("mux0:theme", apply);
  addEventListener("storage", apply);
})();
