import { initFilterChips } from "./filter-chips.ts";
import { element } from "./dom.ts";
import {
  glossary,
  glossaryCategories,
  findGlossaryEntries,
  glossaryBrowseDefaults,
  parseGlossaryBrowseState,
  type GlossaryTermId,
} from "./glossary-data.ts";
import { scrollToSection } from "./navigation.ts";
import { readTabState, writeTabState, tabStorage, tabStateKey } from "./tab-state.ts";

export function initGlossary() {
  const root = element("view-glossary");
  root.innerHTML = `<div class="page-title"><div><p class="eyebrow">RESEARCH TERMS</p><h1>Glossary</h1><p>Plain-language definitions for recipes, batch records, and comparisons.</p></div><a class="button" href="#practice">Research &amp; practice</a></div>
    <section class="panel production-panel glossary-controls" aria-label="Find a term"><div class="production-grid two"><label class="field">Search terms<input id="glossary-search" type="search" maxlength="300" placeholder="Try parts, pH, or SD" aria-controls="glossary-list"></label><label class="field">Topic<select id="glossary-category" aria-controls="glossary-list"><option value="all">All topics</option>${glossaryCategories.map((category) => `<option>${category}</option>`).join("")}</select></label></div><div class="glossary-search-status"><p id="glossary-count" class="caption" role="status"></p><button id="glossary-clear" class="text-button" hidden>Clear filters</button></div></section>
    <div id="glossary-active-filters"></div>
    <div id="glossary-linked" class="reference-linked" hidden><p>A linked term is shown outside your current filters.</p><button class="button" id="glossary-return">Return to filtered results</button></div>
    <div id="glossary-list" class="panel glossary-list"></div>`;
  const search = element<HTMLInputElement>("glossary-search");
  const category = element<HTMLSelectElement>("glossary-category");
  const storage = tabStorage(),
    key = tabStateKey("glossary"),
    remembered = readTabState(storage, key, glossaryBrowseDefaults, parseGlossaryBrowseState);
  let linked: GlossaryTermId | null = null;
  search.value = remembered.search;
  category.value = remembered.category;
  const renderFilterChips = initFilterChips(
    element("glossary-active-filters"),
    [
      { control: search, label: "Search", reset: "" },
      { control: category, label: "Topic", reset: "all" },
    ],
    filter,
  );
  function render() {
    renderFilterChips();
    const matches = findGlossaryEntries(search.value, category.value),
      target = glossary.find((entry) => entry.id === linked),
      outsideFilters = target && !matches.some((entry) => entry.id === linked),
      entries = outsideFilters ? [target, ...matches] : matches;
    element("glossary-count").textContent =
      `${entries.length} of ${glossary.length} terms${outsideFilters ? " · includes linked term" : ""}`;
    element("glossary-linked").hidden = !outsideFilters;
    element("glossary-clear").hidden = !search.value && category.value === "all";
    element("glossary-list").innerHTML = entries.length
      ? entries
          .map(
            (entry) =>
              `<article class="glossary-entry ${entry.id === linked ? "is-linked" : ""}" id="glossary-${entry.id}" tabindex="-1">${outsideFilters && entry.id === linked ? '<p class="caption">Linked term · outside current filters</p>' : ""}<span class="glossary-topic">${entry.category}</span><h2><a href="#glossary/${entry.id}">${entry.term}</a></h2><p>${entry.definition}</p>${"example" in entry ? `<p class="glossary-example">${entry.example}</p>` : ""}${"research" in entry ? `<a class="glossary-research" href="${entry.research}">Research notes ↗</a>` : ""}</article>`,
          )
          .join("")
      : '<div class="glossary-empty"><h2>No matching terms</h2><p>Try a shorter search or another topic.</p></div>';
    writeTabState(storage, key, { search: search.value, category: category.value });
  }
  function filter() {
    linked = null;
    if (location.hash.startsWith("#glossary/")) history.replaceState(null, "", "#glossary");
    render();
  }
  search.addEventListener("input", filter);
  category.addEventListener("change", filter);
  element("glossary-clear").addEventListener("click", () => {
    search.value = "";
    category.value = "all";
    filter();
    search.focus();
  });
  element("glossary-return").addEventListener("click", () => {
    filter();
    search.focus();
  });
  render();
  return function focusTerm(id?: string) {
    linked = glossary.find((entry) => entry.id === id)?.id ?? null;
    render();
    if (!linked) return;
    const target = element(`glossary-${linked}`);
    target.focus({ preventScroll: true });
    scrollToSection(target);
  };
}
