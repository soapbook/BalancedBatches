import { element, errorMessage } from "./dom.ts";
import { readWorkspace, workspaceKey } from "./library-model.ts";
import { onWorkspaceChange } from "./workspace.ts";
import { findSavedWork, workKinds, recentTools, rememberTool, toolName } from "./home-model.ts";
import { readTabState, writeTabState, tabStorage, tabStateKey } from "./tab-state.ts";
import type { Notify } from "./types.ts";

const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

export function initHome({
  openStudy,
  notify,
}: {
  openStudy: (id: string) => void;
  notify: Notify;
}) {
  const storage = tabStorage(),
    recentKey = tabStateKey("recent-tools"),
    filterKey = tabStateKey("home-filters");
  let recent = readTabState(storage, recentKey, [] as string[], recentTools),
    limit = 8;
  const filters = readTabState(storage, filterKey, { query: "", kind: "all" }, (value) => {
    const filter = value as { query?: unknown; kind?: unknown } | null;
    return filter &&
      typeof filter.query === "string" &&
      filter.query.length <= 500 &&
      typeof filter.kind === "string" &&
      ["all", ...Object.keys(workKinds)].includes(filter.kind)
      ? { query: filter.query, kind: filter.kind }
      : null;
  });
  const search = element<HTMLInputElement>("home-search"),
    kind = element<HTMLSelectElement>("home-kind");
  search.value = filters.query;
  kind.value = filters.kind;
  function renderSaved() {
    const more = element<HTMLButtonElement>("home-more");
    try {
      const workspace = readWorkspace(localStorage.getItem(workspaceKey));
      const total = workspace.formulas.length + workspace.records.length + workspace.studies.length;
      const entries = findSavedWork(workspace, search.value, kind.value),
        shown = entries.slice(0, limit);
      element("home-error").hidden = true;
      element("home-filters").hidden = total === 0;
      element("home-count").textContent = total
        ? `${entries.length} ${entries.length === 1 ? "entry" : "entries"}${shown.length < entries.length ? ` · showing ${shown.length}` : ""} · alphabetical`
        : "";
      more.hidden = shown.length >= entries.length;
      element("home-results").innerHTML = shown.length
        ? `<ul class="home-work-list">${shown
            .map((entry) => {
              const content = `<span class="home-work-kind">${workKinds[entry.kind]}</span><strong>${esc(entry.title)}</strong><span class="caption">${esc(entry.detail)}</span>`;
              return `<li>${entry.href ? `<a href="${esc(entry.href)}" data-home-result>${content}</a>` : `<button type="button" data-home-study="${esc(entry.id)}" data-home-result>${content}</button>`}</li>`;
            })
            .join("")}</ul>`
        : total
          ? `<div class="home-empty"><h3>No saved work matches</h3><p>Try another word or show all entry types.</p><button class="button" id="home-clear">Clear search and filters</button></div>`
          : `<div class="home-empty empty-folder"><h3>No saved work yet</h3><p>Your saved formulas, batch records, and comparisons will appear here.</p><a href="#library/files"><svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>Import a backup</a></div>`;
      element("home-results")
        .querySelectorAll<HTMLButtonElement>("[data-home-study]")
        .forEach((button) =>
          button.addEventListener("click", () => {
            try {
              openStudy(button.dataset.homeStudy!);
            } catch (error) {
              notify(errorMessage(error), { persistent: true });
            }
          }),
        );
      document.getElementById("home-clear")?.addEventListener("click", () => {
        search.value = "";
        kind.value = "all";
        filterChanged();
        search.focus({ preventScroll: true });
      });
    } catch (error) {
      element("home-results").replaceChildren();
      element("home-count").textContent = "";
      element("home-filters").hidden = false;
      more.hidden = true;
      element("home-error").textContent = "Saved work could not be read: " + errorMessage(error);
      element("home-error").hidden = false;
    }
  }
  function filterChanged() {
    limit = 8;
    writeTabState(storage, filterKey, { query: search.value, kind: kind.value });
    renderSaved();
  }
  search.addEventListener("input", filterChanged);
  kind.addEventListener("change", filterChanged);
  element("home-more").addEventListener("click", () => {
    const previous = limit;
    limit += 8;
    renderSaved();
    element("home-results")
      .querySelectorAll<HTMLElement>("[data-home-result]")
      [previous]?.focus({ preventScroll: true });
  });
  function renderRecent() {
    recent = rememberTool(recent, location.hash);
    writeTabState(storage, recentKey, recent);
    element("home-recent").hidden = !recent.length;
    element("home-recent-links").innerHTML = recent
      .map((path) => `<a href="#${path}">${esc(toolName(path)!)}</a>`)
      .join("");
  }
  onWorkspaceChange(renderSaved);
  window.addEventListener("hashchange", renderRecent);
  renderSaved();
  renderRecent();
}
