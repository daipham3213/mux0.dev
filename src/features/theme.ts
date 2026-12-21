/*
 * Light or dark: the OS decides unless `theme dark|light` saved a choice.
 * public/theme.js applies it to <html data-theme> before the first paint and
 * re-applies on THEME_EVENT; this module only reads and saves the choice.
 */
import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";
const KEY = "theme";
export const THEME_EVENT = "mux0:theme";

/** The saved choice, or undefined for auto (follow the OS). */
export function savedTheme(): Theme | undefined {
  try {
    const t = localStorage.getItem(KEY);
    return t === "dark" || t === "light" ? t : undefined;
  } catch {
    return undefined;
  }
}

export function resolvedTheme(): Theme {
  const os = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  return savedTheme() ?? (os ? "dark" : "light");
}

/** Save a choice, or clear it with undefined (auto). */
export function setTheme(theme: Theme | undefined) {
  try {
    if (theme) localStorage.setItem(KEY, theme);
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: nothing to remember, the page keeps following the OS
  }
  if (typeof dispatchEvent === "function") dispatchEvent(new Event(THEME_EVENT));
}

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};

/** True while the page is dark, as theme.js applied it. */
export const useDark = () =>
  useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "dark");
