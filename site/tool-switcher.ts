import { element, required } from "./dom.ts";

/** Search the same destinations as the sidebar without disturbing any mounted drafts. */
export function initToolSwitcher() {
  const trigger = element<HTMLButtonElement>("tool-switcher-open");
  const dialog = element<HTMLDialogElement>("tool-switcher");
  const search = element<HTMLInputElement>("tool-search");
  const results = element("tool-results");
  const count = element("tool-result-count");
  const destinations = [...document.querySelectorAll<HTMLAnchorElement>(".sidebar nav a")].map(
    (link) => ({
      title: required(link.textContent).trim().replace(/\s+/g, " "),
      group: link.closest<HTMLElement>(".nav-group")?.dataset.navGroup ?? "",
      href: link.hash,
      icon: link.querySelector("svg")?.cloneNode(true),
    }),
  );
  let returnFocus: HTMLElement | null = null;
  function render() {
    const words = search.value.trim().toLowerCase().split(/\s+/);
    const matches = destinations.filter((item) =>
      words.every((word) => `${item.title} ${item.group}`.toLowerCase().includes(word)),
    );
    results.replaceChildren();
    for (const item of matches) {
      const link = document.createElement("a");
      link.href = item.href;
      link.className = "tool-result";
      if (item.icon) link.append(item.icon.cloneNode(true));
      const title = document.createElement("strong");
      title.textContent = item.title;
      const group = document.createElement("span");
      group.textContent = item.group;
      link.append(title, group);
      if (location.hash.split("/")[0] === item.href) link.setAttribute("aria-current", "page");
      link.addEventListener("click", () => dialog.close("navigate"));
      results.append(link);
    }
    count.textContent = matches.length
      ? `${matches.length} tools · Use Tab or arrow keys to explore`
      : "No matching tools. Try a product name or research topic.";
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
