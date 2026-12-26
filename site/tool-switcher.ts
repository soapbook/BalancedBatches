import { element, required } from "./dom.ts";
import { navigationKey } from "./navigation-model.ts";
import { findTools } from "./tool-search.ts";

export function initToolSwitcher() {
  const trigger = element<HTMLButtonElement>("tool-switcher-open");
  const dialog = element<HTMLDialogElement>("tool-switcher");
  const search = element<HTMLInputElement>("tool-search");
  const results = element("tool-results");
  const count = element("tool-result-count");
  const sidebar = [...document.querySelectorAll<HTMLAnchorElement>(".sidebar nav a")];
  const destinations = sidebar.map((link) => ({
    path: link.hash.slice(1),
    title: required(link.textContent).trim().replace(/\s+/g, " "),
    group: link.closest<HTMLElement>(".nav-group")?.dataset.navGroup ?? "",
  }));
  let returnFocus: HTMLElement | null = null;
  function render() {
    const searching = search.value.trim() !== "";
    const current = navigationKey(location.hash);
    const matches = findTools(destinations, search.value);
    results.replaceChildren();
    let previousGroup = "";
    let shown = 0;
    for (const item of matches) {
      // Mounted screens can be unavailable (for example, results for an invalid plan).
      // Batch links also carry the current record ID once the editor has opened.
      const tab =
        item.target &&
        document.querySelector<HTMLAnchorElement>(
          `.screen-links a[data-screen-target="${item.target}"]`,
        );
      if (tab && tab.hidden) continue;
      if (!searching && previousGroup !== item.group) {
        const heading = document.createElement("h3");
        heading.textContent = item.group;
        results.append(heading);
        previousGroup = item.group;
      }
      const link = document.createElement("a");
      link.href = tab ? tab.hash : "#" + item.path;
      link.className = "tool-result";
      const route = item.path.split("/")[0];
      const icon = sidebar.find((node) => node.hash === "#" + route)?.querySelector("svg");
      if (icon) link.append(icon.cloneNode(true));
      const title = document.createElement("strong");
      title.textContent = item.title;
      link.append(title);
      if (searching) {
        const group = document.createElement("span");
        group.textContent = item.group;
        link.append(group);
      }
      if (current === navigationKey(item.path)) link.setAttribute("aria-current", "page");
      else if (!item.target && current.split("/")[0] === route)
        link.setAttribute("aria-current", "location");
      link.addEventListener("click", () => dialog.close("navigate"));
      results.append(link);
      shown++;
    }
    results.scrollTop = 0;
    count.textContent = shown
      ? searching
        ? `${shown} ${shown === 1 ? "result" : "results"}`
        : "Try “weigh”, “workbench” or “backup”."
      : "No matching tools. Try a shorter name or a task like weighing.";
  }
  function open() {
    if (dialog.open) return;
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    search.value = "";
    render();
    dialog.showModal();
    search.focus();
  }
  trigger.addEventListener("click", open);
  element("tool-switcher-close").addEventListener("click", () => dialog.close());
  search.addEventListener("input", render);
  dialog.addEventListener("close", () => {
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  dialog.addEventListener("keydown", (event) => {
    const links = [...results.querySelectorAll<HTMLAnchorElement>("a")];
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!links.length) return;
      const next =
        event.key === "ArrowDown"
          ? (index + 1) % links.length
          : index <= 0
            ? links.length - 1
            : index - 1;
      links[next]?.focus();
    } else if (event.key === "Enter" && event.target === search) {
      event.preventDefault();
      links[0]?.click();
    }
  });
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !event.altKey) {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else if (!document.querySelector("dialog[open]")) open();
    }
  });
}
