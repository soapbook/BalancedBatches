import { element } from "./dom.ts";
import type { Notify } from "./types.ts";

export const themeKey = "cosmetics-research-theme";
type ThemePreference = "auto" | "light" | "dark";
const preferenceFor = (value: unknown): ThemePreference =>
  value === "light" || value === "dark" ? value : "auto";

export function initTheme(notify: Notify) {
  const select = element<HTMLSelectElement>("theme-preference");
  const browser = window.matchMedia("(prefers-color-scheme: dark)");
  let preference: ThemePreference = "auto";
  try {
    preference = preferenceFor(localStorage.getItem(themeKey));
  } catch {
    // Theme switching still works when browser storage is unavailable.
  }
  function apply() {
    document.documentElement.dataset.theme =
      preference === "auto" ? (browser.matches ? "dark" : "light") : preference;
    select.value = preference;
    const toolbar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (toolbar)
      toolbar.content = getComputedStyle(document.documentElement)
        .getPropertyValue("--sidebar-bg")
        .trim();
  }
  select.addEventListener("change", () => {
    preference = preferenceFor(select.value);
    apply();
    try {
      localStorage.setItem(themeKey, preference);
    } catch {
      notify("Theme changed for this visit; the browser could not save your preference.");
    }
  });
  browser.addEventListener("change", () => {
    if (preference === "auto") apply();
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== themeKey && event.key !== null) return;
    try {
      if (event.storageArea !== localStorage) return;
    } catch {
      // Storage access can be disabled after this page is opened.
      return;
    }
    preference = preferenceFor(event.newValue);
    apply();
  });
  apply();
}
