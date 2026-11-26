import { initFilterChips } from "./filter-chips.ts";
import type { ResearchSource } from "./types.ts";
import { ingredientProfiles } from "./ingredient-data.ts";
import { element } from "./dom.ts";
import {
  indexSources,
  filterSources,
  sourceBrowseDefaults,
  parseSourceBrowseState,
  sourceKinds,
  parseSourceDisclosures,
} from "./source-model.ts";
import { readTabState, writeTabState, tabStorage, tabStateKey } from "./tab-state.ts";
import { scrollToSection } from "./navigation.ts";

interface SourcePosition {
  id: string;
  top: number;
}

const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );

export function initSourceBrowser(sources: ResearchSource[]) {
  const indexed = indexSources(sources);
  const storage = tabStorage(),
    key = tabStateKey("sources");
  const search = element<HTMLInputElement>("source-search");
  const ingredient = element<HTMLSelectElement>("source-ingredient");
  const kind = element<HTMLSelectElement>("source-kind"),
    list = element("source-list"),
    detailsKey = tabStateKey("source-details"),
    positionKey = tabStateKey("source-position");
  let position = readTabState<SourcePosition | null>(storage, positionKey, null, (value) => {
    const entry = value as Partial<SourcePosition> | null;
    return typeof entry?.id === "string" &&
      indexed.some((s) => s.id === entry.id) &&
      typeof entry.top === "number" &&
      Number.isFinite(entry.top) &&
      Math.abs(entry.top) <= 10_000
      ? { id: entry.id, top: entry.top }
      : null;
  });
  let linked: string | null = null;
  kind.innerHTML =
    '<option value="all">All document types</option>' +
    Object.entries(sourceKinds)
      .map(([id, label]) => `<option value="${id}">${esc(label)}</option>`)
      .join("");
  ingredient.innerHTML =
    '<option value="all">All ingredients &amp; general research</option>' +
    [...ingredientProfiles]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => `<option value="${p.id}">${esc(p.name)}</option>`)
      .join("");
  const remembered = readTabState(storage, key, sourceBrowseDefaults, parseSourceBrowseState);
  search.value = remembered.search;
  ingredient.value = remembered.ingredient;
  kind.value = remembered.kind;
  element("source-count").textContent = `${sources.length} REFERENCES`;
  list.innerHTML = indexed
    .map(
      (s) =>
        `<article class="panel source-card" id="source-${s.id}" tabindex="-1"><p class="caption source-reveal-note" hidden>Linked source · outside current filters</p><div class="source-card-top"><h2><a href="#sources/${s.id}">${esc(s.title)}</a></h2><span class="badge">${esc(s.type)}</span></div><p class="subtitle">${esc(s.subtitle)}</p><details data-source-detail="${s.id}:evidence"><summary>Evidence notes</summary><p class="limit">${esc(s.limit)}</p></details>${s.ingredients.length ? `<details class="source-ingredients" data-source-detail="${s.id}:ingredients"><summary>Cited in ingredient notes (${s.ingredients.length})</summary><div class="source-ingredient-links">${s.ingredients.map((p) => `<a href="#ingredients/${p.id}">${esc(p.name)}</a>`).join("")}</div></details>` : ""}<a href="${esc(s.url)}" target="_blank" rel="noopener" aria-label="Open original source: ${esc(s.title)} (new tab)">Open original source ↗</a></article>`,
    )
    .join("");
  const details = [...list.querySelectorAll<HTMLDetailsElement>("[data-source-detail]")],
    rememberedDetails = new Set(
      readTabState(storage, detailsKey, [] as string[], (value) =>
        parseSourceDisclosures(value, sources),
      ),
    );
  for (const detail of details) detail.open = rememberedDetails.has(detail.dataset.sourceDetail!);
  function persistDetails() {
    writeTabState(
      storage,
      detailsKey,
      details.filter((detail) => detail.open).map((detail) => detail.dataset.sourceDetail!),
    );
  }
  list.addEventListener("toggle", persistDetails, true);
  window.addEventListener("pagehide", persistDetails);
  // An offscreen card's estimated height can differ from its height after layout.
  function rememberPosition() {
    let anchor: SourcePosition | null = null;
    if (window.scrollY > 0) {
      for (const card of list.querySelectorAll<HTMLElement>(".source-card:not([hidden])")) {
        const { top, bottom } = card.getBoundingClientRect();
        if (top >= window.innerHeight) break;
        if (bottom > 0) {
          anchor = { id: card.id.slice("source-".length), top };
          break;
        }
      }
    }
    writeTabState(storage, positionKey, anchor);
  }
  window.addEventListener("pagehide", () => {
    if (!element("view-sources").hidden) rememberPosition();
  });
  const chips = document.createElement("div");
  chips.id = "source-active-filters";
  element("source-search-status").parentElement!.after(chips);
  const renderFilterChips = initFilterChips(
    chips,
    [
      { control: search, label: "Search", reset: "" },
      { control: ingredient, label: "Ingredient", reset: "all" },
      { control: kind, label: "Document", reset: "all" },
    ],
    filter,
  );
  function render() {
    renderFilterChips();
    const state = { search: search.value, ingredient: ingredient.value, kind: kind.value };
    const matches = new Set(filterSources(indexed, state).map((s) => s.id));
    const outsideFilters = linked !== null && !matches.has(linked);
    for (const s of indexed) {
      const card = element("source-" + s.id);
      card.hidden = !matches.has(s.id) && s.id !== linked;
      card.classList.toggle("is-linked", s.id === linked);
      card.querySelector<HTMLElement>(".source-reveal-note")!.hidden = !(
        outsideFilters && s.id === linked
      );
    }
    const shown = matches.size + (outsideFilters ? 1 : 0);
    element("source-search-status").textContent =
      `${shown} of ${sources.length} sources shown${outsideFilters ? " · includes linked source" : ""}`;
    element("source-empty").hidden = shown !== 0;
    element("source-linked").hidden = !outsideFilters;
    element<HTMLButtonElement>("source-reset").disabled =
      !state.search && state.ingredient === "all" && state.kind === "all";
    writeTabState(storage, key, state);
  }
  function endLinkedVisit() {
    linked = null;
    if (location.hash.startsWith("#sources/")) history.replaceState(null, "", "#sources");
  }
  function filter() {
    endLinkedVisit();
    render();
  }
  search.addEventListener("input", filter);
  ingredient.addEventListener("change", filter);
  kind.addEventListener("change", filter);
  element("source-return").addEventListener("click", () => {
    filter();
    search.focus();
  });
  element("source-reset").addEventListener("click", () => {
    search.value = "";
    ingredient.value = "all";
    kind.value = "all";
    filter();
    search.focus();
  });
  render();
  function focusSource(id?: string) {
    const savedPosition = position;
    position = null;
    const next = id && indexed.some((s) => s.id === id) ? id : null;
    if (linked !== next) {
      linked = next;
      render();
    }
    if (!linked) {
      if (!id && savedPosition) {
        const anchor = element("source-" + savedPosition.id);
        if (!anchor.hidden) {
          anchor.scrollIntoView({ block: "start", behavior: "instant" });
          window.scrollBy({ top: -savedPosition.top, behavior: "instant" });
        }
      }
      return;
    }
    const card = element("source-" + linked);
    card.querySelector<HTMLDetailsElement>("details")!.open = true;
    card.focus({ preventScroll: true });
    scrollToSection(card);
  }
  return { focusSource, rememberPosition };
}
