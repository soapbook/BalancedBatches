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
  element("view-home").innerHTML =
    `<div class="page-title"><div><h1>Workspace</h1><p>Find saved work or open a formulation tool.</p></div><a class="button" href="#library/files">Backup &amp; import</a></div>
    <section class="home-recent" id="home-recent" aria-labelledby="home-recent-title" hidden><h2 id="home-recent-title">Recent tools in this tab</h2><div class="button-row" id="home-recent-links"></div></section>
    <div class="home-layout"><section class="panel home-saved" aria-labelledby="home-saved-title"><h2 id="home-saved-title">Saved work</h2><div class="home-filters" id="home-filters"><label class="field">Find saved work<input id="home-search" type="search" maxlength="500" placeholder="Name, ingredient, or notes"></label><label class="field">Show<select id="home-kind"><option value="all">All saved work</option><option value="formula">Formulas</option><option value="batch">Batch records</option><option value="comparison">Comparisons</option></select></label></div><p class="caption" id="home-count" role="status"></p><div id="home-results"></div><button class="button" id="home-more" hidden>Show more</button><p id="home-error" class="error" role="status" hidden></p></section>
    <aside class="home-tools" aria-label="Formulation tools"><section class="panel home-tool-panel"><h2>Make and experiment</h2><a href="#start"><strong>First batch guide</strong><span>Preparation, making, and observations.</span></a><a href="#ingredients/workbench"><strong>Formula workbench</strong><span>Change ingredients and proportions.</span></a><a href="#scents"><strong>Scent studio</strong><span>Mix materials and size a scent trial.</span></a></section><section class="panel home-tool-panel"><h2>Recipes and materials</h2><div class="home-recipe-links"><a href="#compare">Deodorants</a><a href="#lotions">Lotions</a><a href="#balms">Balms &amp; butters</a></div><a href="#ingredients/library"><strong>Ingredient library</strong><span>Find materials, uses, and handling notes.</span></a><a href="#practice"><strong>Research &amp; practice</strong><span>Methods, evidence, and calculations.</span></a></section></aside></div>
    <p class="caption home-storage-note">Saved work stays in this browser. Drafts survive refresh in their current tab. Save or download drafts before closing a tab or switching site addresses. Workspace backups include saved entries. <a href="#library/files">Manage backups</a></p>`;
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
          : `<div class="home-empty"><h3>No saved work yet</h3><p>Use the <a href="#start">first batch guide</a> or <a href="#ingredients/workbench">formula workbench</a> to begin. Save formulas, batch records, and comparisons to find them here.</p><a href="#library/files">Import an existing workspace backup</a></div>`;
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
      .map((path) => `<a class="button" href="#${path}">${esc(toolName(path)!)}</a>`)
      .join("");
  }
  onWorkspaceChange(renderSaved);
  window.addEventListener("hashchange", renderRecent);
  renderSaved();
  renderRecent();
}
