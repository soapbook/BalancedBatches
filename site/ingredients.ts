import { initWorkbenchExploration } from "./workbench-exploration.ts";
import { initFilterChips } from "./filter-chips.ts";
import { ingredientSquares, initIngredientSquares } from "./starter-graphics.ts";
import {
  workbenchDraftShape,
  restoreWorkbenchBook,
  newWorkbenchDraft,
  openWorkbenchDraft,
  closeWorkbenchDraft,
  reopenWorkbenchDraft,
  type WorkbenchDraft,
  type WorkbenchBook,
} from "./workbench-model.ts";
import {
  workingDraft,
  persistDraft,
  queueDraftSave,
  draftFields,
  restoreDraftFields,
} from "./draft-state.ts";
import { glossaryLink } from "./glossary-data.ts";
import type { Formula, FormulaItem, SharedViewOptions, Notify } from "./types.ts";
import { element, required, errorMessage } from "./dom.ts";
import {
  ingredientProfiles,
  ingredientProfile,
  originLabels,
  processLabels,
  type IngredientProfile,
} from "./ingredient-data.ts";
import {
  balanceFormula,
  filterIngredients,
  ingredientTypeGroups,
  ingredientType,
  ingredientSearchMatch,
  catalogItem,
  formulaProfile,
  ingredientAdvice,
} from "./ingredient-model.ts";
import { ingredientGoals, ingredientUses } from "./ingredient-uses.ts";
import { ingredientGuidance, ingredientChecks } from "./ingredient-guidance.ts";
import { referenceFormulas } from "./production-data.ts";
import { scrollToSection, screenNavigation, openScreen, revealScreen } from "./navigation.ts";
import { downloadName } from "./download-name.ts";
import { comparisonDefaults } from "./methods-model.ts";
import { requiresExplicitDose } from "./formula-roles.ts";
import { ingredientBrowseDefaults, parseIngredientBrowseState } from "./ingredient-browse.ts";
import { readTabState, writeTabState, tabStorage, tabStateKey } from "./tab-state.ts";

const esc = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
const $ = element;
const clone = <T>(v: T): T => structuredClone(v);
const format = (n: number) => Number(n.toPrecision(7)).toString();
const originColors = {
  natural: "#279d96",
  derived: "#9272c6",
  synthetic: "#428dc6",
  petroleum: "#be7b30",
  mixed: "#c96398",
  unknown: "#a1a4b7",
};

export function profileMarkup(items: FormulaItem[]) {
  const profile = formulaProfile(items);
  const originRows = Object.entries(profile.origins).filter(([, v]) => v > 0);
  return `<div class="origin-breakdown"><div><h3>Material origin · share by weight</h3><div class="stack" aria-hidden="true">${originRows.map(([k, v]) => `<span style="width:${v}%;background:${originColors[k as keyof typeof originColors]}"></span>`).join("")}</div><ul class="profile-shares">${originRows.map(([k, v]) => `<li><span><span class="dot" style="background:${originColors[k as keyof typeof originColors]}"></span>${originLabels[k as keyof typeof originLabels]}</span><strong>${format(v)}%</strong></li>`).join("")}</ul></div><div><h3>Estimated processing · share by weight</h3><ul class="profile-shares">${Object.entries(
    profile.processes,
  )
    .filter(([, v]) => v > 0)
    .map(
      ([k, v]) =>
        `<li><span>${processLabels[k as keyof typeof processLabels]}</span><strong>${format(v)}%</strong></li>`,
    )
    .join(
      "",
    )}</ul></div></div><p class="caption">Shares describe supplied ingredients, with unconfirmed portions shown separately. <a href="#practice/ingredients">About these estimates</a>.</p>`;
}

export function initIngredients({
  link,
  source,
  csvDownload,
  notify,
  prepareBatch,
  planComparison,
  saveFormula,
}: SharedViewOptions & {
  notify: Notify;
  saveFormula: (formula: Formula, batch: number, balanceId: string) => void;
  prepareBatch: (formula: Formula, batch: number) => void;
  planComparison: (formula: Formula, batch: number, balanceId: string) => void;
}) {
  const refs = referenceFormulas();
  let starting = clone(required(refs.find((f) => f.key === "balm-wax4")));
  let draft = clone(starting);
  let balanceId = "oil";
  let batch = 30;
  let valid: Formula | null = null;
  let serial = 0;
  let book: WorkbenchBook = { active: "", drafts: new Map(), closed: null };
  const fields =
    "#workbench-name, #workbench-category, #workbench-batch, #workbench-method, #workbench-reference, #workbench-add-ingredient";
  const selected = new Set<string>();
  const openNotes = new Map<string, Set<string>>();
  const storage = tabStorage(),
    browseKey = tabStateKey("ingredients");
  const remembered = readTabState(
    storage,
    browseKey,
    ingredientBrowseDefaults,
    parseIngredientBrowseState,
  );
  for (const id of remembered.selected) selected.add(id);
  const options = (value: string | null) =>
    `${value === null ? '<option value="">Unclassified material</option>' : ""}${ingredientProfiles.map((p) => `<option value="${p.id}" ${p.id === value ? "selected" : ""}>${esc(p.name)}</option>`).join("")}`;

  $("view-ingredients").innerHTML =
    `<div class="page-title"><div><p class="eyebrow">INGREDIENTS / FORMULATION</p><h1>Ingredients &amp; working formulas</h1><p>Compare ingredients and build recipes by weight.</p></div></div>${screenNavigation(
      "Ingredient screens",
      [
        ["ingredient-library", "Ingredient library"],
        ["ingredient-comparison", "Side-by-side"],
        ["ingredient-workbench", "Formula workbench"],
      ],
    )}
    <section class="panel production-panel page-section" id="ingredient-library"><div class="panel-heading"><h2>Ingredient library</h2><span class="badge">${ingredientProfiles.length} MATERIALS</span></div><p class="caption">Natural-focused choices, comparators, and materials with unconfirmed origin. <a href="#practice/ingredients">How we describe origin and processing</a>.</p><div class="ingredient-filters"><label class="field">Search ingredients<input type="search" id="ingredient-search" maxlength="300" placeholder="Try glide, allergy, or stock strength"></label><label class="field">Show<select id="ingredient-scope"><option value="focus">Natural-focused materials</option><option value="all">All materials</option><option value="comparators">Other / unconfirmed origin</option></select></label></div><details class="ingredient-filter-options" id="ingredient-refine"><summary>Refine results<span class="caption" id="ingredient-filter-count"></span></summary><div class="ingredient-filters"><label class="field">Product type<select id="ingredient-category"><option value="all">All product types</option><option value="deodorant">Deodorant</option><option value="lotion">Lotion</option><option value="balm">Balm / butter</option></select></label><label class="field">Material type<select id="ingredient-type"><option value="all">All material types</option>${Object.entries(
      ingredientTypeGroups,
    )
      .map(([id, group]) => `<option value="${id}">${esc(group.label)}</option>`)
      .join(
        "",
      )}</select></label><label class="field">Oil comparison goal<select id="ingredient-goal"><option value="all">Any goal</option><option value="oils">Oils, butters &amp; comparators</option>${Object.entries(
      ingredientGoals,
    )
      .map(([id, label]) => `<option value="${id}">${esc(label)}</option>`)
      .join(
        "",
      )}</select></label><label class="field">Things to check<select id="ingredient-check"><option value="all">All considerations</option>${Object.entries(
      ingredientChecks,
    )
      .map(([id, label]) => `<option value="${id}">${esc(label)}</option>`)
      .join(
        "",
      )}</select></label></div></details><details class="reference-notes ingredient-reading-notes"><summary>How to read these notes</summary><p>These are reasons to reconsider an ingredient for a particular person, recipe, or process. Each note identifies a study, supplier condition, recipe observation, our formulation inference, or a gap in the evidence. The glossary explains ${glossaryLink("contact-allergy", "contact allergy")}, ${glossaryLink("material-grade", "material grades")}, and ${glossaryLink("comedogenicity", "comedogenicity")}.</p><p>We don’t assign overall safety ratings or “pore-clogging scores”: a finished formula can behave differently from an ingredient tested alone.</p><div class="audit-refs">${link("finished-comedogenicity")}</div><p>Keep supplier specifications, lots, storage instructions, and stock strengths with your batch notes. An ingredient specification or an in-range dose does not establish the finished product’s shelf life.</p><div class="audit-refs">${link("fda-gmp")}${link("fda-shelf")}</div></details><div class="ingredient-results-bar"><p class="caption" id="ingredient-count" aria-live="polite"></p><button class="button" id="ingredient-reset-filters">Reset filters</button></div><p class="caption ingredient-outside" id="ingredient-outside" hidden><span id="ingredient-outside-count"></span> <button class="text-button" id="ingredient-show-matches">Show all search matches</button></p><div id="ingredient-active-filters"></div><div id="ingredient-selection" class="ingredient-selection" hidden></div><div id="ingredient-cards" class="ingredient-cards"></div></section>
    <section class="panel production-panel page-section" id="ingredient-comparison"><div class="panel-heading"><h2>Side-by-side comparison</h2><button class="button" id="ingredient-clear">Clear selection</button></div><p class="caption">Choose up to three ingredients in the library. Selections stay here when you change filters.</p><label class="field ingredient-comparison-topic">Compare<select id="ingredient-comparison-topic"><option value="uses">Uses &amp; batch ideas</option><option value="handling">Choosing &amp; handling</option><option value="origin">Origin &amp; processing</option><option value="all">All details</option></select></label><div id="ingredient-compare-result"></div></section>
    <section class="panel production-panel page-section" id="ingredient-workbench"><div class="panel-heading"><h2>Formula workbench</h2><button class="button" id="workbench-copy">New copy</button></div><div class="production-grid two" id="workbench-drafts" hidden><label class="field">Working draft<select id="workbench-draft"></select></label><div class="button-row workbench-draft-actions"><button class="button" id="workbench-close" title="Keep at least one draft open">Close draft</button><button class="text-button" id="workbench-reopen" hidden>Undo close</button></div></div><p class="caption">Working drafts stay in this tab through refresh. Save to the formula library to keep them after closing the tab and share them with other tabs.</p><p class="caption">Start with a recipe, then change ingredients. New additions start at 0%; choose an amount using the ingredient’s research notes.</p><div class="production-grid two"><label class="field">Recipe to load<select id="workbench-reference">${refs.map((f) => `<option value="${f.key}" ${f.key === starting.key ? "selected" : ""}>${f.category} · ${esc(f.name)}</option>`).join("")}</select></label><div class="workbench-load"><button class="button" id="workbench-load">Load recipe</button><p class="caption">Opens a new draft and keeps your current work.</p></div></div><p class="caption" id="workbench-source"></p><div class="production-grid three"><label class="field">Formula name<input id="workbench-name" maxlength="300" required></label><label class="field">Product type<select id="workbench-category"><option value="deodorant">Deodorant</option><option value="lotion">Lotion</option><option value="balm">Balm / butter</option></select></label><label class="field">Batch size (g)<input id="workbench-batch" type="number" min="5" max="5000" step="any" value="30" required></label></div><section id="workbench-explore" class="workbench-explore" aria-label="Explore formula proportions"></section><div id="workbench-composition" class="workbench-composition" hidden></div><div id="workbench-rows"></div><div class="workbench-add"><label class="field">Add an ingredient<select id="workbench-add-ingredient">${options("jojoba")}</select></label><button class="button" id="workbench-add">Add ingredient</button></div><p id="workbench-error" class="error" role="status" hidden></p><div id="workbench-profile"></div><div id="workbench-advice"></div><label class="field">Method and notes<textarea id="workbench-method" rows="3" maxlength="4000" placeholder="Describe how to add, heat, mix, and cool the ingredients, and what you want to compare."></textarea></label><details class="reference-notes"><summary>Starting recipe’s method</summary><p class="caption" id="workbench-start-method"></p></details><div class="button-row workbench-actions"><button class="button primary" id="workbench-prepare">Prepare batch record</button><button class="button" id="workbench-compare">Plan batch comparison</button><button class="button" id="workbench-save">Save to formula library</button><button class="button" id="workbench-csv">Download formula CSV</button></div></section>`;

  const syncExploration = initWorkbenchExploration(
    $("workbench-explore"),
    () => ({ formula: valid, working: draft, starting, balanceId, batch, draftId: book.active }),
    (formula) => {
      draft = clone(formula);
      for (const item of draft.items) {
        const input = $("workbench-rows").querySelector<HTMLInputElement>(
          `[data-workbench-percent="${item.id}"]`,
        );
        if (input) input.value = String(item.percent);
      }
      update();
      queueDraftSave();
    },
  );
  const refreshComposition = initIngredientSquares($("ingredient-workbench"));
  let compositionKey = "";

  const browseFields = ["search", "scope", "category", "type", "goal", "check"] as const;
  for (const field of browseFields)
    $<HTMLInputElement | HTMLSelectElement>("ingredient-" + field).value = remembered[field];
  $<HTMLSelectElement>("ingredient-comparison-topic").value = remembered.topic;
  $<HTMLDetailsElement>("ingredient-refine").open = remembered.refined;
  function saveBrowseState() {
    writeTabState(storage, browseKey, {
      ...Object.fromEntries(
        browseFields.map((field) => [
          field,
          $<HTMLInputElement | HTMLSelectElement>("ingredient-" + field).value,
        ]),
      ),
      topic: $<HTMLSelectElement>("ingredient-comparison-topic").value,
      selected: [...selected],
      refined: $<HTMLDetailsElement>("ingredient-refine").open,
    });
  }
  $("ingredient-refine").addEventListener("toggle", saveBrowseState);
  const renderFilterChips = initFilterChips(
    $("ingredient-active-filters"),
    [
      { control: $<HTMLInputElement>("ingredient-search"), label: "Search", reset: "" },
      ...[
        ["scope", "Show", "all"],
        ["category", "Product", "all"],
        ["type", "Material", "all"],
        ["goal", "Purpose", "all"],
        ["check", "Check", "all"],
      ].map(([id, label, reset]) => ({
        control: $<HTMLSelectElement>("ingredient-" + id),
        label: label!,
        reset: reset!,
      })),
    ],
    renderLibrary,
  );

  function concernMarkup(p: IngredientProfile) {
    return `<ul class="ingredient-concerns">${required(ingredientGuidance[p.id])
      .concerns.map(
        (c) =>
          `<li><p><strong>${esc(c.when)}</strong><br>${esc(c.reason)}</p><p class="caption">${esc(ingredientChecks[c.topic])} · ${esc(c.basis)}</p><div class="audit-refs">${c.refs.map(link).join("")}</div></li>`,
      )
      .join("")}</ul>`;
  }

  function renderSelection() {
    const profiles = [...selected].map((id) => required(ingredientProfile(id)));
    $("ingredient-selection").hidden = !profiles.length;
    $("ingredient-selection").innerHTML =
      `<div class="ingredient-selection-heading"><strong>Comparison</strong><span class="caption">${profiles.length} of 3 selected</span></div><div class="ingredient-selected-list" role="group" aria-label="Selected ingredients">${Array.from(
        { length: 3 },
        (_, index) => {
          const p = profiles[index];
          return p
            ? `<button class="ingredient-selected" data-selection-remove="${p.id}" aria-label="Remove ${esc(p.name)} from comparison"><span class="selection-number" aria-hidden="true">${index + 1}</span><span>${esc(p.name)}</span><span aria-hidden="true">×</span></button>`
            : `<span class="ingredient-selection-slot" aria-hidden="true">${index + 1}<span>Add an ingredient</span></span>`;
        },
      ).join(
        "",
      )}</div><button class="button" data-selection-review>Review comparison (${profiles.length})</button>`;
    $("ingredient-cards")
      .querySelectorAll<HTMLElement>("[data-ingredient-card]")
      .forEach((card) => {
        card.classList.toggle("is-selected", selected.has(required(card.dataset.ingredientCard)));
      });
    $<HTMLButtonElement>("ingredient-clear").disabled = !profiles.length;
    $<HTMLSelectElement>("ingredient-comparison-topic").disabled = !profiles.length;
    const shortcut = document.querySelector<HTMLAnchorElement>(
      '#view-ingredients a[data-screen-target="ingredient-comparison"]',
    );
    if (shortcut)
      shortcut.textContent = profiles.length ? `Side-by-side (${profiles.length})` : "Side-by-side";
  }
  function resetFilters(keepSearch = false) {
    if (!keepSearch) $<HTMLInputElement>("ingredient-search").value = "";
    $<HTMLSelectElement>("ingredient-scope").value = keepSearch ? "all" : "focus";
    for (const id of [
      "ingredient-category",
      "ingredient-type",
      "ingredient-goal",
      "ingredient-check",
    ])
      $<HTMLSelectElement>(id).value = "all";
    renderLibrary();
    $("ingredient-search").focus({ preventScroll: true });
  }
  function removeSelection(id: string, fromLibrary: boolean) {
    const index = [...selected].indexOf(id);
    selected.delete(id);
    renderLibrary();
    renderComparison();
    if (fromLibrary) {
      const buttons =
        $("ingredient-selection").querySelectorAll<HTMLElement>("[data-selection-remove]");
      (buttons[Math.min(index, buttons.length - 1)] ?? $("ingredient-search")).focus({
        preventScroll: true,
      });
    } else {
      const target = selected.size ? $("ingredient-clear") : $("ingredient-comparison");
      if (!selected.size) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }
  function renderLibrary() {
    saveBrowseState();
    renderFilterChips();
    $("ingredient-cards")
      .querySelectorAll<HTMLElement>("[data-ingredient-card]")
      .forEach((card) => {
        openNotes.set(
          required(card.dataset.ingredientCard),
          new Set(
            [...card.querySelectorAll<HTMLDetailsElement>("details[open]")].map((detail) =>
              required(detail.dataset.ingredientDetail),
            ),
          ),
        );
      });
    const search = $<HTMLInputElement>("ingredient-search").value.trim().toLowerCase();
    const scope = $<HTMLSelectElement>("ingredient-scope").value;
    const category = $<HTMLSelectElement>("ingredient-category").value;
    const profiles = filterIngredients({
      search,
      scope,
      category,
      goal: $<HTMLSelectElement>("ingredient-goal").value,
      check: $<HTMLSelectElement>("ingredient-check").value,
      type: $<HTMLSelectElement>("ingredient-type").value,
    });
    $("ingredient-count").textContent =
      `${profiles.length} of ${ingredientProfiles.length} materials shown`;
    const advanced = [
      "ingredient-category",
      "ingredient-type",
      "ingredient-goal",
      "ingredient-check",
    ].filter((id) => $<HTMLSelectElement>(id).value !== "all").length;
    $("ingredient-filter-count").textContent = advanced ? ` · ${advanced} active` : "";
    $<HTMLButtonElement>("ingredient-reset-filters").disabled =
      !search && scope === "focus" && !advanced;
    const outside = search
      ? filterIngredients({ search, scope: "all" }).length - profiles.length
      : 0;
    $("ingredient-outside").hidden = outside <= 0;
    $("ingredient-outside-count").textContent =
      `${outside} more ${outside === 1 ? "match is" : "matches are"} hidden by filters.`;
    renderSelection();
    $("ingredient-cards").innerHTML = profiles.length
      ? profiles
          .map((p) => {
            const use = ingredientUses[p.id];
            const guidance = required(ingredientGuidance[p.id]);
            const match = ingredientSearchMatch(p, search);
            const kind = ingredientType(p);
            const typeLabel = kind ? ingredientTypeGroups[kind].label : p.role;
            const typeMarkup =
              kind === "antioxidants"
                ? glossaryLink("antioxidant", typeLabel)
                : kind === "chelators"
                  ? glossaryLink("chelator", typeLabel)
                  : esc(typeLabel);
            const details = (id: string) =>
              `data-ingredient-detail="${id}" ${openNotes.get(p.id)?.has(id) ? "open" : ""}`;
            const commonUses = use
              ? `<ul class="ingredient-use-list">${use.cases.map((c) => `<li><strong>${esc(c.name)}</strong><span>${esc(c.reason)}</span></li>`).join("")}</ul>`
              : `<p class="ingredient-use-summary">${esc(guidance.purpose)}</p>`;
            const evidence = use
              ? `<div class="ingredient-evidence">${use.evidence.map((e) => `<div><p><strong>${esc(e.kind)}.</strong> ${esc(e.finding)}</p><div class="audit-refs">${e.refs.map(link).join("")}</div></div>`).join("")}</div>`
              : `<div class="audit-refs">${[...new Set([...p.refs, ...guidance.refs])].map(link).join("")}</div>`;
            return `<article class="ingredient-card ${selected.has(p.id) ? "is-selected" : ""}" data-ingredient-card="${p.id}"><div class="ingredient-card-title"><h3>${esc(p.name)}</h3></div><p class="caption ingredient-inci">${esc(p.inci)}</p><div class="ingredient-card-meta"><span class="origin-tag origin-${p.origin}">${originLabels[p.origin]}</span><span class="caption ingredient-type">${typeMarkup}</span></div>${commonUses}${match ? `<button class="ingredient-match" data-ingredient-match="${match.detail}" ${openNotes.get(p.id)?.has(match.detail) ? "hidden" : ""}><strong>Matches in ${esc(match.label)}</strong><span>${esc(match.text)}</span></button>` : ""}<details ${details("concerns")}><summary>When to choose something else</summary>${concernMarkup(p)}</details><details ${details("mixing")}><summary>Mixing &amp; buying</summary><dl><dt>How to mix</dt><dd>${esc(guidance.mixing)}</dd><dt>What to check when buying</dt><dd>${esc(guidance.buying)}</dd></dl><div class="audit-refs">${guidance.refs.map(link).join("")}</div></details><details ${details("research")}><summary>Research &amp; a batch to try</summary>${evidence}<p><strong>Try a small batch:</strong> ${esc(use?.trial ?? p.study)}</p><p class="caption"><strong>Working notes:</strong> ${esc(p.use)}</p></details><details ${details("origin")}><summary>Origin &amp; processing</summary><dl><dt>Feedstock</dt><dd>${esc(p.feedstock)}</dd><dt>Estimated processing</dt><dd>${processLabels[p.processing]}</dd><dt>Route</dt><dd>${esc(p.route)}</dd></dl><p class="caption">${esc(p.basis)}</p><div class="audit-refs">${p.refs.map(link).join("") || '<span class="caption">Confirm the route with your supplier.</span>'}</div></details><div class="ingredient-card-actions"><label><input type="checkbox" data-ingredient-compare="${p.id}" ${selected.has(p.id) ? "checked" : ""}> Compare <span class="sr-only">${esc(p.name)}</span></label><button class="button" data-ingredient-add="${p.id}">Add to formula<span class="sr-only"> · ${esc(p.name)}</span></button></div></article>`;
          })
          .join("")
      : "<p>No ingredients match these filters. Try fewer search words or reset the filters.</p>";
    $("ingredient-cards")
      .querySelectorAll<HTMLInputElement>("[data-ingredient-compare]")
      .forEach((input) =>
        input.addEventListener("change", () => {
          const id = required(input.dataset.ingredientCompare);
          if (input.checked && selected.size >= 3) {
            input.checked = false;
            notify("Choose up to three ingredients; deselect one to make room.");
            return;
          }
          if (input.checked) selected.add(id);
          else selected.delete(id);
          renderSelection();
          renderComparison();
        }),
      );
    $("ingredient-cards")
      .querySelectorAll<HTMLButtonElement>("[data-ingredient-match]")
      .forEach((button) =>
        button.addEventListener("click", () => {
          const detail = required(
            button
              .closest("article")
              ?.querySelector<HTMLDetailsElement>(
                `details[data-ingredient-detail="${button.dataset.ingredientMatch}"]`,
              ),
          );
          detail.open = true;
          detail.querySelector<HTMLElement>("summary")?.focus();
        }),
      );
    $("ingredient-cards")
      .querySelectorAll<HTMLButtonElement>("[data-ingredient-add]")
      .forEach((button) =>
        button.addEventListener("click", () =>
          addIngredient(required(button.dataset.ingredientAdd)),
        ),
      );
  }
  function renderComparison() {
    saveBrowseState();
    const profiles = [...selected].map((id) => required(ingredientProfile(id)));
    if (!profiles.length) {
      $("ingredient-compare-result").innerHTML =
        '<div class="ingredient-comparison-empty"><p>Select materials in the library to compare them here.</p><button class="button" id="ingredient-example">Try an oil comparison</button><p class="caption">Jojoba, squalane, and dimethicone</p></div>';
      $("ingredient-example").addEventListener("click", () => {
        for (const id of ["jojoba", "squalane", "dimethicone"]) selected.add(id);
        renderLibrary();
        renderComparison();
        $("ingredient-comparison-topic").focus({ preventScroll: true });
      });
      return;
    }
    const rows: ["uses" | "handling" | "origin", string, (p: IngredientProfile) => string][] = [
      [
        "uses",
        "Common uses & why",
        (p) =>
          ingredientUses[p.id]?.cases
            .map((c) => `<p><strong>${esc(c.name)}</strong><br>${esc(c.reason)}</p>`)
            .join("") ?? esc(required(ingredientGuidance[p.id]).purpose),
      ],
      [
        "uses",
        "Evidence",
        (p) =>
          ingredientUses[p.id]?.evidence
            .map(
              (e) =>
                `<p><strong>${esc(e.kind)}.</strong> ${esc(e.finding)}</p><div class="audit-refs">${e.refs.map(link).join("")}</div>`,
            )
            .join("") ||
          [...new Set([...p.refs, ...required(ingredientGuidance[p.id]).refs])]
            .map(link)
            .join("<br>") ||
          "No reference linked yet",
      ],
      ["uses", "A batch to try", (p) => esc(ingredientUses[p.id]?.trial ?? p.study)],
      ["handling", "When to choose something else", concernMarkup],
      ["handling", "How to mix", (p) => esc(required(ingredientGuidance[p.id]).mixing)],
      [
        "handling",
        "What to check when buying",
        (p) =>
          `${esc(required(ingredientGuidance[p.id]).buying)}<div class="audit-refs">${required(ingredientGuidance[p.id]).refs.map(link).join("")}</div>`,
      ],
      ["uses", "Working notes", (p) => esc(p.use)],
      ["origin", "INCI", (p) => esc(p.inci)],
      ["origin", "Origin", (p) => originLabels[p.origin]],
      ["origin", "Feedstock", (p) => esc(p.feedstock)],
      ["origin", "Estimated processing", (p) => processLabels[p.processing]],
      [
        "origin",
        "Route and evidence",
        (p) =>
          `${esc(p.route)}<p class="caption">${esc(p.basis)}</p>${p.refs.map(link).join("<br>")}`,
      ],
    ];
    const topic = $<HTMLSelectElement>("ingredient-comparison-topic").value;
    const visibleRows = rows.filter(([group]) => topic === "all" || group === topic);
    $("ingredient-compare-result").innerHTML =
      `<div class="production-table-scroll ingredient-compare-scroll" tabindex="0" role="region" aria-label="Selected ingredient comparison"><table class="ingredient-compare-table" data-count="${profiles.length}"><caption class="sr-only">${esc($<HTMLSelectElement>("ingredient-comparison-topic").selectedOptions[0].textContent)} · selected ingredients</caption><thead><tr><th scope="col">Property</th>${profiles.map((p) => `<th scope="col">${esc(p.name)}<button class="comparison-remove" data-compare-remove="${p.id}" aria-label="Remove ${esc(p.name)} from comparison">Remove</button></th>`).join("")}</tr></thead><tbody>${visibleRows.map(([, label, value]) => `<tr><th scope="row">${label}</th>${profiles.map((p) => `<td>${value(p)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    $("ingredient-compare-result")
      .querySelectorAll<HTMLButtonElement>("[data-compare-remove]")
      .forEach((button) =>
        button.addEventListener("click", () => {
          removeSelection(required(button.dataset.compareRemove), false);
        }),
      );
  }
  function renderRows() {
    $("workbench-rows").innerHTML =
      draft.items
        .map(
          (i) =>
            `<div class="workbench-row" data-workbench-row="${i.id}" data-ratio-row data-ratio-ingredient="${i.id}"><label class="field"><span><i class="dot" style="background:${esc(i.color ?? "currentColor")}"></i>Ingredient</span><select data-workbench-identity="${i.id}" aria-label="${esc(i.name)} ingredient">${options(i.catalogId)}</select></label><label class="field">% by weight<input type="number" min="0" max="100" step="any" required data-workbench-percent="${i.id}" aria-label="${esc(i.name)} percent by weight" value="${Number.isFinite(i.percent) ? String(i.percent) : ""}" ${i.id === balanceId ? 'readonly aria-describedby="workbench-balance-note"' : ""}></label><div class="workbench-mass"><span>Target (g)</span><strong data-workbench-grams="${i.id}">—</strong></div><label class="workbench-balance"><input type="radio" name="workbench-balance" value="${i.id}" ${i.id === balanceId ? "checked" : ""} ${requiresExplicitDose(i) ? 'disabled title="This material needs an explicit dose"' : ""}>Balance<span class="sr-only"> with ${esc(i.name)}</span></label><button class="button workbench-remove" data-workbench-remove="${i.id}" aria-label="Remove ${esc(i.name)} from formula" ${i.id === balanceId ? 'disabled title="Choose another balancing ingredient before removing this one"' : ""}>Remove</button></div>`,
        )
        .join("") +
      `<p class="caption" id="workbench-balance-note">${glossaryLink("balance", "Balance")} fills the remaining percentage; other amounts stay as entered.</p>`;
    $("workbench-rows")
      .querySelectorAll<HTMLInputElement>("[data-workbench-percent]")
      .forEach((input) =>
        input.addEventListener("input", () => {
          required(draft.items.find((i) => i.id === input.dataset.workbenchPercent)).percent =
            input.valueAsNumber;
          update();
        }),
      );
    $("workbench-rows")
      .querySelectorAll<HTMLSelectElement>("[data-workbench-identity]")
      .forEach((input) =>
        input.addEventListener("change", () => {
          const item = required(draft.items.find((i) => i.id === input.dataset.workbenchIdentity));
          if (!input.value) return;
          const replacement = catalogItem(input.value, item.id, item.percent);
          if (item.id === balanceId && requiresExplicitDose(replacement)) {
            input.value = item.catalogId ?? "";
            notify(
              "Choose another balancing ingredient before replacing this one with a fixed-dose material.",
            );
            return;
          }
          const oilRoles = ["Oil", "Liquid oil", "carrier", "oil"];
          if (
            replacement.role === item.role ||
            (oilRoles.includes(replacement.role) && oilRoles.includes(item.role))
          )
            replacement.phase = item.phase;
          Object.assign(item, replacement);
          renderRows();
          update();
          $("workbench-rows")
            .querySelector<HTMLElement>(`[data-workbench-identity="${item.id}"]`)
            ?.focus({ preventScroll: true });
        }),
      );
    $("workbench-rows")
      .querySelectorAll<HTMLInputElement>("[name='workbench-balance']")
      .forEach((input) =>
        input.addEventListener("change", () => {
          balanceId = input.value;
          renderRows();
          update();
          $("workbench-rows")
            .querySelector<HTMLElement>(`input[name='workbench-balance'][value="${balanceId}"]`)
            ?.focus({ preventScroll: true });
        }),
      );
    $("workbench-rows")
      .querySelectorAll<HTMLButtonElement>("[data-workbench-remove]")
      .forEach((button) =>
        button.addEventListener("click", () => {
          const index = draft.items.findIndex((i) => i.id === button.dataset.workbenchRemove);
          draft.items.splice(index, 1);
          renderRows();
          update();
          $("workbench-rows")
            .querySelectorAll<HTMLElement>("[data-workbench-identity]")
            [Math.min(index, draft.items.length - 1)]?.focus({ preventScroll: true });
        }),
      );
  }
  function captureWorkbench(): WorkbenchDraft {
    return clone({
      starting,
      draft,
      balanceId,
      batch,
      serial,
      fields: draftFields($("ingredient-workbench"), fields),
    });
  }
  function renderWorkingDrafts() {
    if (!book.active) return;
    book.drafts.set(book.active, captureWorkbench());
    $("workbench-drafts").hidden = book.drafts.size < 2 && book.closed === null;
    $<HTMLSelectElement>("workbench-draft").innerHTML = [...book.drafts]
      .map(([id, state]) => {
        const name = state.fields["workbench-name"]?.trim() || "Unnamed formula";
        const mass = Number(state.fields["workbench-batch"]);
        const label = `${name} · ${Number.isFinite(mass) && mass >= 5 && mass <= 5000 ? `${mass} g` : "Check batch size"}`;
        return `<option value="${esc(id)}" ${id === book.active ? "selected" : ""}>${esc(label)}</option>`;
      })
      .join("");
    $<HTMLButtonElement>("workbench-close").disabled = book.drafts.size < 2;
    $("workbench-close").title =
      book.drafts.size < 2 ? "Keep at least one draft open" : "Close this working draft";
    $("workbench-reopen").hidden = book.closed === null;
  }
  function renderStartingRecipe() {
    $("workbench-source").innerHTML = starting.libraryRef
      ? `Based on saved formula: ${esc(starting.name)}${source(starting.source) ? ` · ${link(starting.source)}` : ""}`
      : `Starting recipe: ${source(starting.source) ? link(starting.source) : esc(starting.name)}`;
    $("workbench-start-method").textContent = starting.method;
  }
  function restoreWorkbench(state: WorkbenchDraft) {
    ({ starting, draft, balanceId, batch, serial } = clone(state));
    restoreDraftFields($("ingredient-workbench"), state.fields);
    renderStartingRecipe();
    renderRows();
    update();
  }
  function update() {
    valid = null;
    let compare = false;
    try {
      const name = $<HTMLInputElement>("workbench-name").value.trim();
      if (!name) throw new Error("Name the working formula.");
      batch = $<HTMLInputElement>("workbench-batch").valueAsNumber;
      if (!Number.isFinite(batch) || batch < 5 || batch > 5000)
        throw new Error("Enter a batch mass between 5 and 5,000 g.");
      const method = $<HTMLTextAreaElement>("workbench-method").value;
      valid = balanceFormula(
        {
          ...draft,
          key: "working-formula",
          name,
          method,
          category: $<HTMLSelectElement>("workbench-category").value as Formula["category"],
        },
        balanceId,
      );
      draft = { ...valid, items: valid.items.map((i) => ({ ...i })) };
      for (const i of valid.items) {
        const input = $("workbench-rows").querySelector<HTMLInputElement>(
          `[data-workbench-percent="${i.id}"]`,
        );
        if (i.id === balanceId && input) input.value = String(i.percent);
        required(
          $("workbench-rows").querySelector<HTMLElement>(`[data-workbench-grams="${i.id}"]`),
        ).textContent = format((batch * i.percent) / 100);
      }
      const key = JSON.stringify([batch, valid.items]);
      if (key !== compositionKey) {
        $("workbench-composition").innerHTML = ingredientSquares(valid.items, batch);
        compositionKey = key;
      }
      $("workbench-composition").hidden = false;
      refreshComposition();
      $("workbench-error").hidden = true;
      $("workbench-profile").innerHTML =
        `<details class="reference-notes"><summary>Ingredient origins and processing</summary>${profileMarkup(valid.items)}</details>`;
      const advice = ingredientAdvice(valid);
      $("workbench-advice").innerHTML = advice.length
        ? `<div class="workbench-review"><h3>Questions to resolve for this mixture</h3><ul>${advice.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>`
        : "";
      try {
        comparisonDefaults(valid, balanceId);
        compare = true;
      } catch {
        /* A one-material formula has no substitution comparison. */
      }
    } catch (error) {
      $("workbench-composition").hidden = true;
      $("workbench-error").textContent = errorMessage(error);
      $("workbench-error").hidden = false;
      $("workbench-profile").innerHTML = "";
      $("workbench-advice").innerHTML = "";
      $("workbench-rows")
        .querySelectorAll<HTMLElement>("[data-workbench-grams]")
        .forEach((el) => (el.textContent = "—"));
    }
    $<HTMLButtonElement>("workbench-prepare").disabled = !valid;
    $<HTMLButtonElement>("workbench-compare").disabled = !valid || !compare;
    $<HTMLButtonElement>("workbench-csv").disabled = !valid;
    $<HTMLButtonElement>("workbench-save").disabled = !valid;
    syncExploration();
    renderWorkingDrafts();
  }
  function loadReference(keepCurrent = false) {
    if (keepCurrent) newWorkbenchDraft(book, captureWorkbench());
    const batchInput = $<HTMLInputElement>("workbench-batch");
    if (
      !Number.isFinite(batchInput.valueAsNumber) ||
      batchInput.valueAsNumber < 5 ||
      batchInput.valueAsNumber > 5000
    )
      batchInput.value = "30";
    starting = clone(
      required(refs.find((f) => f.key === $<HTMLSelectElement>("workbench-reference").value)),
    );
    draft = clone(starting);
    balanceId =
      draft.items.find((i) => i.id === (draft.category === "lotion" ? "water" : draft.replacement))
        ?.id ?? draft.items[0].id;
    $<HTMLInputElement>("workbench-name").value = `${starting.name} · working formula`;
    $<HTMLSelectElement>("workbench-category").value = starting.category;
    $<HTMLTextAreaElement>("workbench-method").value = starting.method;
    renderStartingRecipe();
    renderRows();
    update();
  }
  function focusWorkbenchIngredient(id: string) {
    const input = $("workbench-rows").querySelector<HTMLInputElement>(
      `[data-workbench-percent="${id}"]`,
    );
    if (!input) return;
    revealScreen(input);
    input.focus({ preventScroll: true });
    scrollToSection(input);
  }
  function addIngredient(catalogId: string) {
    const existing = draft.items.find((i) => i.catalogId === catalogId);
    if (existing) {
      focusWorkbenchIngredient(existing.id);
      notify(
        existing.id === balanceId
          ? "This ingredient is already in the formula and currently supplies the balance."
          : "This ingredient is already in the formula; edit its percentage.",
      );
      return;
    }
    if (draft.items.length >= 40) {
      notify("The formula supports up to 40 ingredient entries.");
      return;
    }
    let id: string;
    do {
      id = `material-${++serial}`;
    } while (draft.items.some((i) => i.id === id));
    const addition = catalogItem(catalogId, id);
    if (
      draft.category === "lotion" &&
      ["Oil", "Butter", "Wax", "Fatty thickener", "Emulsifier", "Semi-solid emollient"].includes(
        addition.role,
      )
    )
      addition.phase = "Heated oil";
    draft.items.push(addition);
    renderRows();
    update();
    focusWorkbenchIngredient(id);
    notify("Ingredient added at 0%. Enter the percentage you intend to study.");
  }
  for (const id of [
    "ingredient-search",
    "ingredient-scope",
    "ingredient-category",
    "ingredient-goal",
    "ingredient-check",
    "ingredient-type",
  ])
    $(id).addEventListener(id === "ingredient-search" ? "input" : "change", renderLibrary);
  $("ingredient-cards").addEventListener(
    "toggle",
    (event) => {
      if (!(event.target instanceof HTMLDetailsElement)) return;
      const detail = event.target;
      const match = detail
        .closest("article")
        ?.querySelector<HTMLElement>(
          `[data-ingredient-match="${detail.dataset.ingredientDetail}"]`,
        );
      if (match) match.hidden = detail.open;
    },
    true,
  );
  $("ingredient-reset-filters").addEventListener("click", () => resetFilters());
  $("ingredient-show-matches").addEventListener("click", () => resetFilters(true));
  $("ingredient-comparison-topic").addEventListener("change", renderComparison);
  $("ingredient-selection").addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const remove = event.target.closest<HTMLButtonElement>("[data-selection-remove]");
    if (remove) removeSelection(required(remove.dataset.selectionRemove), true);
    else if (event.target.closest("[data-selection-review]"))
      document
        .querySelector<HTMLAnchorElement>(
          '#view-ingredients a[data-screen-target="ingredient-comparison"]',
        )
        ?.click();
  });
  $("ingredient-clear").addEventListener("click", () => {
    selected.clear();
    renderLibrary();
    renderComparison();
    $("ingredient-comparison").tabIndex = -1;
    $("ingredient-comparison").focus({ preventScroll: true });
  });
  $("workbench-load").addEventListener("click", () => {
    loadReference(true);
    notify("Recipe opened in a new working draft. Earlier drafts are available above.");
  });
  $("workbench-draft").addEventListener("change", () => {
    const next = openWorkbenchDraft(
      book,
      $<HTMLSelectElement>("workbench-draft").value,
      captureWorkbench(),
    );
    if (next) restoreWorkbench(next);
    $("workbench-draft").focus({ preventScroll: true });
  });
  $("workbench-copy").addEventListener("click", () => {
    const current = captureWorkbench(),
      copy = clone(current);
    const name = copy.fields["workbench-name"];
    if (name.trim()) copy.fields["workbench-name"] = name.slice(0, 293) + " · copy";
    newWorkbenchDraft(book, current, copy);
    restoreWorkbench(copy);
    $("workbench-name").focus({ preventScroll: true });
    notify("Working copy opened. The earlier draft is still available.");
  });
  $("workbench-close").addEventListener("click", () => {
    const next = closeWorkbenchDraft(book, captureWorkbench());
    if (!next) return;
    restoreWorkbench(next);
    $("workbench-reopen").focus({ preventScroll: true });
    notify("Draft closed. Undo close restores it.");
  });
  $("workbench-reopen").addEventListener("click", () => {
    const next = reopenWorkbenchDraft(book, captureWorkbench());
    if (!next) return;
    restoreWorkbench(next);
    $("workbench-draft").focus({ preventScroll: true });
  });
  $("workbench-add").addEventListener("click", () =>
    addIngredient($<HTMLSelectElement>("workbench-add-ingredient").value),
  );
  for (const id of ["workbench-name", "workbench-category", "workbench-batch", "workbench-method"])
    $(id).addEventListener("input", update);
  $("workbench-prepare").addEventListener("click", () => {
    if (valid) prepareBatch(clone(valid), batch);
  });
  $("workbench-compare").addEventListener("click", () => {
    if (!valid) return;
    planComparison(clone(valid), Math.min(500, batch), balanceId);
    if (batch > 500)
      notify(
        "Comparison opened at 500 g per test batch. Your working formula keeps its original batch size.",
      );
  });
  $("workbench-save").addEventListener("click", () => {
    if (valid) saveFormula(clone(valid), batch, balanceId);
  });
  $("workbench-csv").addEventListener("click", () => {
    if (!valid) return;
    csvDownload(downloadName("working-formula", [valid.name], "csv"), [
      ["Working formula", valid.name],
      ["Category", valid.category],
      ["Batch mass g", batch],
      ["Balancing ingredient ID", balanceId],
      ["Starting recipe", source(starting.source)?.url ?? starting.source],
      ["Proposed / reference method", valid.method],
      [
        "Ingredient",
        "Catalog ID",
        "INCI",
        "Role",
        "Phase",
        "Mass %",
        "Target g",
        "Origin",
        "Feedstock",
        "Estimated processing",
        "Route",
        "Evidence basis",
        "Sources",
      ],
      ...valid.items.map((i) => {
        const p = ingredientProfile(i.catalogId);
        return [
          i.name,
          i.catalogId,
          p?.inci ?? "Unclassified",
          i.role,
          i.phase,
          i.percent,
          (i.percent * batch) / 100,
          originLabels[p?.origin ?? "unknown"],
          p?.feedstock ?? "Unknown",
          processLabels[p?.processing ?? "unknown"],
          p?.route ?? "Unknown",
          p?.basis ?? "Unclassified",
          p?.refs.map((id) => source(id)?.url ?? id).join("; ") ?? "",
        ];
      }),
      [
        "Classification basis",
        "Research categories for whole supplied materials; not certification, an ISO natural-origin index, or an environmental score.",
      ],
    ]);
    notify("Working formula CSV downloaded.");
  });
  renderLibrary();
  renderComparison();
  loadReference();
  const restored = workingDraft(
    "workbench",
    {
      starting,
      draft,
      balanceId,
      batch,
      serial,
      fields: draftFields($("ingredient-workbench"), fields),
      book: null as WorkbenchBook | null,
    },
    workbenchDraftShape,
  );
  book = restoreWorkbenchBook(restored.book, restored);
  restoreWorkbench(restored);
  persistDraft("workbench", $("ingredient-workbench"), () => {
    const current = captureWorkbench();
    book.drafts.set(book.active, current);
    return { ...current, book };
  });
  function loadFormula(formula: Formula, mass: number, balancer: string) {
    newWorkbenchDraft(book, captureWorkbench());
    starting = clone(formula);
    draft = clone(formula);
    batch = mass;
    balanceId = balancer;
    $<HTMLInputElement>("workbench-name").value = formula.name;
    $<HTMLSelectElement>("workbench-category").value = formula.category;
    $<HTMLInputElement>("workbench-batch").value = String(mass);
    $<HTMLTextAreaElement>("workbench-method").value = formula.method;
    renderStartingRecipe();
    renderRows();
    update();
    openScreen("ingredient-workbench");
    queueDraftSave();
  }
  function focusIngredient(id: string) {
    const p = ingredientProfile(id);
    if (!p) return;
    $<HTMLInputElement>("ingredient-search").value = p.name;
    $<HTMLSelectElement>("ingredient-scope").value = "all";
    for (const field of ["category", "type", "goal", "check"])
      $<HTMLSelectElement>("ingredient-" + field).value = "all";
    renderLibrary();
    const card = required(
      $("ingredient-cards").querySelector<HTMLElement>(`[data-ingredient-card="${p.id}"]`),
    );
    required(card.querySelector<HTMLDetailsElement>('[data-ingredient-detail="research"]')).open =
      true;
    const heading = required(card.querySelector<HTMLElement>("h3"));
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    scrollToSection(card);
  }
  return { loadFormula, focusIngredient };
}
