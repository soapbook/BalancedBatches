import { element } from "./dom.ts";
import { scentPresetReviewDate, scentPresets } from "./scent-preset-data.ts";
import { filterScentPresets, scentPresetSources } from "./scent-preset-model.ts";
import type { ScentPreset } from "./scent-preset-data.ts";
import { readTabState, writeTabState, tabStateKey, tabStorage } from "./tab-state.ts";

const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const kindLabel = (preset: ScentPreset) =>
  preset.kind === "recipe" ? "Published recipe ratio" : "Project comparison";

export function scentPresetLibrary() {
  return `<details class="panel scent-presets" id="scent-presets">
    <summary><strong>Preset library</strong><span class="caption">${scentPresets.length} examples · Preview a starting blend</span></summary>
    <div class="scent-preset-browser">
      <div class="scent-preset-browse">
        <label class="field">Search presets or materials<input id="scent-preset-search" type="search" placeholder="e.g. citrus, lavender, comparison" maxlength="300" aria-controls="scent-preset-list"></label>
        <div class="scent-preset-search-status"><p class="caption" id="scent-preset-count" role="status"></p><button class="text-button" id="scent-preset-reset" hidden>Clear search</button></div>
        <div class="scent-preset-list" id="scent-preset-list" role="group" aria-label="Example presets"></div>
      </div>
      <section class="scent-preset-preview" id="scent-preset-preview" aria-labelledby="scent-preset-title" hidden>
        <p class="caption" id="scent-preset-kind"></p><h2 id="scent-preset-title"></h2><p id="scent-preset-description"></p>
        <dl id="scent-preset-materials" class="scent-preset-materials" aria-label="Preset blend shares by weight"></dl>
        <details class="scent-preset-basis"><summary>Recipe basis and sources</summary><p id="scent-preset-basis"></p><p id="scent-preset-note"></p><ul id="scent-preset-sources"></ul><p class="caption">Sources checked ${scentPresetReviewDate}. <a href="#practice/scents">Formulation reference</a></p></details>
        <p class="caption">Loads the blend, trial name and source notes. Keeps batch size and product use; clears concentration. Undo preset restores your previous entries.</p>
        <button class="button primary" id="scent-preset-load">Use this blend</button>
      </section>
      <p class="scent-preset-empty" id="scent-preset-empty" hidden>No presets match. Try a material name or clear the search.</p>
    </div>
  </details>`;
}

export function initScentPresets(onLoad: (preset: ScentPreset) => void) {
  const library = element<HTMLDetailsElement>("scent-presets");
  const search = element<HTMLInputElement>("scent-preset-search");
  const list = element("scent-preset-list");
  const preview = element("scent-preset-preview");
  const basis = preview.querySelector<HTMLDetailsElement>("details")!;
  const storage = tabStorage(),
    key = tabStateKey("scent-presets");
  const remembered = readTabState(
    storage,
    key,
    { search: "", selected: scentPresets[0].id, open: false, basisOpen: false },
    (value) => {
      const state = value as {
        search: string;
        selected: string;
        open: boolean;
        basisOpen: boolean;
      } | null;
      if (
        !state ||
        typeof state.search !== "string" ||
        state.search.length > 300 ||
        !scentPresets.some((preset) => preset.id === state.selected) ||
        typeof state.open !== "boolean" ||
        typeof state.basisOpen !== "boolean"
      )
        return null;
      return {
        search: state.search,
        selected: state.selected,
        open: state.open,
        basisOpen: state.basisOpen,
      };
    },
  );
  search.value = remembered.search;
  library.open = remembered.open;
  basis.open = remembered.basisOpen;
  let selectedId = remembered.selected;
  let selected: ScentPreset | undefined;

  function persist() {
    writeTabState(storage, key, {
      search: search.value,
      selected: selectedId,
      open: library.open,
      basisOpen: basis.open,
    });
  }

  function revealSelected() {
    const choice = list.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!choice || !list.clientHeight) return;
    const bounds = list.getBoundingClientRect(),
      item = choice.getBoundingClientRect();
    if (item.top < bounds.top + 4) list.scrollTop += item.top - bounds.top - 4;
    else if (item.bottom > bounds.bottom - 4) list.scrollTop += item.bottom - bounds.bottom + 4;
  }
  const scheduleReveal = () => requestAnimationFrame(revealSelected);

  function render() {
    const matches = filterScentPresets(search.value);
    selected = matches.find((preset) => preset.id === selectedId) ?? matches[0];
    if (selected && selected.id !== selectedId) {
      selectedId = selected.id;
      basis.open = false;
    }
    element("scent-preset-count").textContent =
      `${matches.length} of ${scentPresets.length} presets`;
    element("scent-preset-reset").hidden = !search.value;
    list.innerHTML = matches
      .map(
        (preset) =>
          `<button class="scent-preset-choice" data-scent-preset="${preset.id}" aria-pressed="${preset.id === selected?.id}" aria-controls="scent-preset-preview"><strong>${esc(preset.name)}</strong><span>${kindLabel(preset)} · ${preset.materials.length} materials</span></button>`,
      )
      .join("");
    preview.hidden = !selected;
    element("scent-preset-empty").hidden = !!selected;
    persist();
    scheduleReveal();
    if (!selected) return;
    element("scent-preset-kind").textContent = kindLabel(selected);
    element("scent-preset-title").textContent = selected.name;
    element("scent-preset-description").textContent = selected.description;
    const total = selected.materials.reduce((sum, material) => sum + material.parts, 0);
    element("scent-preset-materials").innerHTML = selected.materials
      .map(
        ({ name, parts }) =>
          `<div><dt>${esc(name)}</dt><dd>${Number(((parts / total) * 100).toFixed(2))}%<span class="caption">${parts} ${parts === 1 ? "part" : "parts"}</span></dd></div>`,
      )
      .join("");
    element("scent-preset-basis").textContent = selected.basis;
    element("scent-preset-note").textContent = selected.note;
    element("scent-preset-sources").innerHTML = scentPresetSources(selected)
      .map(
        (source) =>
          `<li><a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.title)}</a></li>`,
      )
      .join("");
  }

  search.addEventListener("input", render);
  element("scent-preset-reset").addEventListener("click", () => {
    search.value = "";
    render();
    search.focus();
  });
  list.addEventListener("click", (event) => {
    const button =
      event.target instanceof HTMLElement
        ? event.target.closest<HTMLButtonElement>("[data-scent-preset]")
        : null;
    if (!button) return;
    if (selectedId !== button.dataset.scentPreset) basis.open = false;
    selectedId = button.dataset.scentPreset!;
    render();
    list
      .querySelector<HTMLButtonElement>(`[data-scent-preset="${selectedId}"]`)!
      .focus({ preventScroll: true });
  });
  element("scent-preset-load").addEventListener("click", () => {
    if (!selected) return;
    library.open = false;
    persist();
    onLoad(selected);
  });
  library.addEventListener("toggle", () => {
    persist();
    scheduleReveal();
  });
  basis.addEventListener("toggle", persist);
  window.addEventListener("resize", scheduleReveal);
  window.addEventListener("hashchange", scheduleReveal);
  render();
}
