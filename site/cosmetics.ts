import { linkRecipeDetail, referenceComposition } from "./recipe-chart.ts";
import { workingDraft, persistDraft, draftDictionary } from "./draft-state.ts";
import { glossaryLink } from "./glossary-data.ts";
import { screenNavigation } from "./navigation.ts";
import { downloadName } from "./download-name.ts";
import type { Amounts, CosmeticPreset, Ingredient, SharedViewOptions, Formula } from "./types.ts";
import { element, required, errorMessage } from "./dom.ts";
import { formulationNotes } from "./production-model.ts";
import { cosmeticFormula } from "./production-data.ts";
import { initRecipeFragrance } from "./recipe-fragrance.ts";
import type { RecipeFragranceChoice } from "./recipe-fragrance-model.ts";
import { lotions, balms, balmIngredients, lotionEvidence, balmEvidence } from "./cosmetics-data.ts";
import {
  lotionPercentages,
  balmPercentages,
  scalePercentages,
  comparisonSeries,
  lotionRatios,
  balmRatios,
  recipeAdjustmentRange,
} from "./cosmetics-model.ts";
import type { RecipeAdjustment } from "./cosmetics-model.ts";

const $ = element;
const fmt = (n: number | null | undefined, d = 1) =>
  typeof n === "number" && Number.isFinite(n)
    ? (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d)
    : "—";
const escape = (value: unknown) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
const stack = (p: Amounts, items: Ingredient[]) =>
  `<div class="stack" aria-hidden="true">${items
    .filter((i) => p[i.id] > 0)
    .map(
      (i) =>
        `<span data-composition-key="${i.color}" style="width:${p[i.id]}%;background:${i.color}"></span>`,
    )
    .join("")}</div>`;
const legend = (items: Pick<Ingredient, "name" | "color">[]) =>
  `<div class="legend">${items.map((i) => `<button type="button" class="legend-choice" data-composition-choice="${i.color}" aria-pressed="false"><i class="dot" style="background:${i.color}"></i>${i.name}</button>`).join("")}</div>`;
const weightTable = (p: Amounts, grams: Amounts, items: Ingredient[], phase = false) =>
  `<div class="cosmetic-table-scroll"><table><caption class="skip">Ingredient percentages and calculated batch weights${phase ? " by processing phase" : ""}</caption><thead><tr><th>Ingredient${phase ? " / phase" : ""}</th><th class="number">Weight %</th><th class="number">Grams</th></tr></thead><tbody>${items
    .filter((i) => p[i.id] > 0)
    .map(
      (i) =>
        `<tr><td><i class="dot" style="background:${i.color}"></i>${i.name}${phase ? `<small>${i.phase}</small>` : ""}</td><td class="number">${fmt(p[i.id], 2)}%</td><td class="number">${fmt(grams[i.id], 3)} g</td></tr>`,
    )
    .join(
      "",
    )}</tbody><tfoot><tr><td>Total</td><td class="number">100.00%</td><td class="number">${fmt(
    Object.values(grams).reduce((a, b) => a + b, 0),
    3,
  )} g</td></tr></tfoot></table></div>`;

export function initCosmetics({
  link,
  source,
  csvDownload,
  sendToProduction,
  prepareFragranceBatch,
  saveFormula,
  editFormula,
}: SharedViewOptions & {
  sendToProduction: (formula: Formula, batch: number) => void;
  prepareFragranceBatch: (formula: Formula, batch: number, choice: RecipeFragranceChoice) => void;
  saveFormula: (formula: Formula, batch: number, balanceId: string) => void;
  editFormula: (formula: Formula, batch: number, balanceId: string) => void;
}) {
  initCategory("lotions");
  initCategory("balms");
  function initCategory(kind: "lotions" | "balms") {
    const lotion = kind === "lotions";
    const refs = lotion ? lotions : balms;
    const evidence = lotion ? lotionEvidence : balmEvidence;
    const prefix = lotion ? "lotion" : "balm";
    const id = (name: string) => `${prefix}-${name}`;
    const el = <T extends HTMLElement = HTMLElement>(name: string) => $<T>(id(name));
    const state = {
      reference: refs[lotion ? 0 : 1].id,
      batch: 30,
      oil: lotion ? 10 : 80,
      glycerin: 5,
      wax: 20,
      butter: 0,
      variable: lotion ? "oil" : "wax",
      low: lotion ? 5 : 10,
      high: lotion ? 15 : 25,
      mode: "composition",
      valid: null as { p: Amounts; grams: Amounts } | null,
      series: null as ReturnType<typeof comparisonSeries> | null,
      key: null as string | null,
      records: new Map<string, Record<string, string>>(),
    };
    type RecipeInputs = Pick<
      typeof state,
      "batch" | "oil" | "glycerin" | "wax" | "butter" | "variable" | "low" | "high"
    >;
    const recipes = new Map<string, RecipeInputs>();
    const recipeInputs = (): RecipeInputs => ({
      batch: state.batch,
      oil: state.oil,
      glycerin: state.glycerin,
      wax: state.wax,
      butter: state.butter,
      variable: state.variable,
      low: state.low,
      high: state.high,
    });
    const draftKey = kind + "-examples";
    const restored = workingDraft(
      draftKey,
      {
        inputs: recipeInputs(),
        reference: state.reference,
        mode: state.mode,
        records: state.records,
        recipes,
      },
      {
        inputs: recipeInputs(),
        reference: state.reference,
        mode: state.mode,
        records: new Map([["comparison", draftDictionary("")]]),
        recipes: new Map([["recipe", recipeInputs()]]),
      },
    );
    if (refs.some((ref) => ref.id === restored.reference)) {
      Object.assign(state, restored.inputs, {
        reference: restored.reference,
        mode: restored.mode,
        records: restored.records,
      });
      for (const [key, inputs] of restored.recipes) recipes.set(key, inputs);
    }
    for (const [key, record] of state.records)
      if (!Object.values(record).some((value) => value !== "")) state.records.delete(key);
    const reference = () => required(refs.find((r) => r.id === state.reference));
    const itemsFor = (r: CosmeticPreset) => r.ingredients || balmIngredients;
    const items = () => itemsFor(reference());
    const pFor = (r: CosmeticPreset): Amounts =>
      lotion
        ? Object.fromEntries(required(r.ingredients).map((i) => [i.id, required(i.percent)]))
        : { ...r.percentages };
    const pCurrent = () =>
      lotion
        ? lotionPercentages(reference(), state.oil, state.glycerin)
        : balmPercentages(state.wax, state.butter);
    const variables = () =>
      (lotion
        ? items().filter((i) => ["oil", "glycerin"].includes(i.id))
        : items().filter((i) => ["wax", "butter"].includes(i.id))
      ).map((i) => [
        i.id,
        i.name +
          " replaces " +
          (lotion ? "water" : required(items().find((i) => i.id === "oil")).name.toLowerCase()),
      ]);
    const input = (name: string, label: string, value: number, max = 100) =>
      `<label class="field"><span id="${id(name + "-label")}">${label}</span><input id="${id(name)}" type="number" min="0" max="${max}" step="any" value="${value}"></label>`;
    const adjustments: RecipeAdjustment[] = lotion ? ["oil", "glycerin"] : ["wax", "butter"];
    const adjustment = (name: "batch" | RecipeAdjustment, label: string) =>
      `<div class="recipe-adjustment"><div class="recipe-adjustment-heading"><label id="${id(name + "-label")}" for="${id(name)}">${label}</label><input id="${id(name)}" type="number" min="${name === "batch" ? 5 : 0}" max="${name === "batch" ? 500 : 100}" step="any" inputmode="decimal" aria-describedby="${id(name + "-range-help")}"></div><input class="recipe-range" id="${id(name + "-range")}" type="range" min="${name === "batch" ? 5 : 0}" max="${name === "batch" ? 500 : 100}" step="${name === "batch" ? 1 : 0.1}" aria-labelledby="${id(name + "-label")}" aria-describedby="${id(name + "-range-help")}"><p class="caption" id="${id(name + "-range-help")}"></p>${name === "batch" ? `<div class="recipe-batch-presets" role="group" aria-label="${prefix} batch sizes">${[10, 30, 60, 100].map((grams) => `<button class="button" data-${prefix}-batch="${grams}" aria-pressed="false">${grams} g</button>`).join("")}</div>` : ""}</div>`;
    const protocols = lotion
      ? [
          "Keep materials, containers, mixing, heating, and cooling the same. Follow the recipe’s method for replacing evaporated water.",
          "Check pH, spread, and separation at 24 hours and 7 days. Keep the applied amount, surface, load, timing, and temperature consistent.",
          "Record how you measured each result. Texture checks and preservation tests answer different questions.",
        ]
      : [
          "Keep ingredient types and lots, containers, fill weights, melting, cooling, and whipping the same.",
          "Check at 24 hours and 7 days. Compare spread, grit, and oil release using equal portions, the same surface, load, timing, and temperature.",
          "Make a fresh A/B/C set on another day using the same method.",
        ];
    $(`view-${kind}`).innerHTML = `
      <div class="page-title">
        <div>
          <h1>${lotion ? "Lotion recipes" : "Balms and body butters"}</h1>
          <p class="recipe-context">Working recipe: <strong id="${id("context")}"></strong> · <a href="#${kind}/calculator">Change recipe or size</a></p>
        </div>
        <div class="button-row"><button class="button primary" id="${id("prepare")}">Open base batch record</button><button class="button" id="${id("export-batch")}">Download base batch CSV</button></div>
      </div>
      ${screenNavigation(`${lotion ? "Lotion" : "Balm"} screens`, [
        [id("recipes"), "Recipes"],
        [id("calculator"), "Calculator"],
        [id("comparison"), "Comparison"],
        [id("observation-panel"), "Observations"],
        [id("evidence"), "Findings"],
      ])}
      <div class="compare-layout page-section" id="${id("recipes")}"><div class="panel cosmetic-chart"><div class="panel-heading"><h2>${lotion ? "Reference recipes" : "Recipes and material comparisons"}</h2><span class="badge">% BY WEIGHT</span></div><div class="chart-toolbar"><div class="segmented" aria-label="${prefix} chart"><button id="${id("composition")}" aria-pressed="true">Composition</button><button id="${id("ratios")}" aria-pressed="false">${lotion ? "Emulsifier : oil" : "Wax : oil"}</button></div></div><div id="${id("chart")}"></div><div id="${id("legend")}"></div><p class="caption">Charts show the starting recipes. The calculator keeps your changes in this tab through refresh. Choose Reset reference to restore the original proportions.</p></div><aside class="panel detail-panel" id="${id("reference-detail")}" aria-labelledby="${id("reference-title")}" aria-live="polite"></aside></div>
      <div class="section-title page-section" id="${id("calculator")}"><p class="eyebrow">BATCH CALCULATOR</p><h2>${lotion ? "Scale or adjust a lotion" : "Scale or adjust a balm"}</h2></div>
      <div class="cosmetic-lab"><div class="panel cosmetic-controls"><div class="panel-heading"><h3>Recipe settings</h3><button class="text-button" id="${id("reset")}">Reset reference</button></div><label class="field">Reference ${prefix}<select id="${id("preset")}">${refs.map((r) => `<option value="${r.id}">${r.name}</option>`).join("")}</select></label>${adjustment("batch", "Batch size (g)")}<div class="cosmetic-percent-inputs">${adjustments.map((name) => adjustment(name, name + " (% by weight)")).join("")}</div><p class="caption">${lotion ? "Oil and glycerin replace water. Other ingredient percentages stay fixed." : "Wax and butter replace oil."}</p><div class="fixed-ingredients" id="${id("fixed")}"></div></div><div class="panel cosmetic-output"><div id="${id("batch-summary")}" aria-live="polite"></div><div id="${id("weights")}"></div><p class="caption">Shown to 0.001 g; check your scale in the batch record.</p><div class="button-row recipe-actions"><button class="button" id="${id("save-formula")}">Save to Formula library</button><button class="button" id="${id("edit-formula")}">Edit in workbench</button></div><section class="recipe-fragrance" id="${id("fragrance")}"></section></div></div>
      <div class="panel experiment-panel page-section" id="${id("comparison")}"><div class="panel-heading"><div><p class="eyebrow">COMPARISON / A, B, C</p><h2>${lotion ? "Compare three lotion proportions" : "Compare three balm proportions"}</h2></div><button class="button primary" id="${id("export-series")}">Download comparison CSV</button></div><div class="experiment-controls"><label class="field">Ingredient to change<select id="${id("variable")}">${variables()
        .map(([key, label]) => `<option value="${key}">${label}</option>`)
        .join(
          "",
        )}</select></label>${input("low", "Low amount (% by weight)", state.low)}${input("high", "High amount (% by weight)", state.high)}</div><p class="caption cosmetic-explanation" id="${id("explanation")}"></p><div id="${id("series")}" aria-live="polite"></div><ul class="comparison-steps">${protocols.map((text) => `<li>${text}</li>`).join("")}</ul></div>
      <div class="panel observation-panel page-section" id="${id("observation-panel")}"><div class="panel-heading"><h2>Observations</h2><span class="badge">A, B, C</span></div><p class="caption">Notes stay in this tab through refresh. Download a CSV to keep a copy. For saved plans and repeated batches, use <a href="#experiments">Batch comparisons</a>.</p><div id="${id("observations")}"></div></div>
      <div class="section-title page-section" id="${id("evidence")}" tabindex="-1"><p class="eyebrow">RESEARCH</p><h2>Research findings</h2></div><div class="evidence-grid">${evidence.map((c) => `<article class="panel evidence-card"><span class="badge">${c.tag}</span><h3>${c.title}</h3><p>${c.finding}</p><p class="caveat">${c.limit}</p><div class="audit-refs">${c.refs.map(link).join("")}</div></article>`).join("")}</div>
    `;
    let spotlight: string | null = null;
    function updateSpotlight() {
      el("chart")
        .querySelectorAll<HTMLElement>("[data-composition-key]")
        .forEach((segment) => {
          segment.classList.toggle(
            "stack-muted",
            spotlight !== null && segment.dataset.compositionKey !== spotlight,
          );
        });
      el("legend")
        .querySelectorAll<HTMLButtonElement>("[data-composition-choice]")
        .forEach((button) => {
          button.setAttribute(
            "aria-pressed",
            String(button.dataset.compositionChoice === spotlight),
          );
        });
    }
    function renderChart() {
      const focusedReference =
        document.activeElement instanceof HTMLElement
          ? document.activeElement.dataset[`${prefix}Reference`]
          : undefined;
      const ratioFor = (r: CosmeticPreset) => {
        const p = pFor(r);
        return lotion ? lotionRatios(p, itemsFor(r)).emulsifierOil : balmRatios(p).waxOil;
      };
      const max =
        Math.max(
          0,
          ...refs
            .map((r) => ratioFor(r))
            .filter((v): v is number => typeof v === "number" && Number.isFinite(v)),
        ) || 1;
      el("chart").innerHTML =
        `<div class="chart-scale"><span>0${state.mode === "composition" ? "%" : ""}</span><span>${state.mode === "composition" ? "50%" : fmt(max / 2, 2)}</span><span>${state.mode === "composition" ? "100%" : fmt(max, 2)}</span></div>` +
        refs
          .map((r) => {
            const p = pFor(r),
              ingredientList = itemsFor(r),
              ratio = ratioFor(r);
            const accessible = ingredientList
              .filter((i) => p[i.id] > 0)
              .map((i) => `${i.name} ${fmt(p[i.id], 2)} percent`)
              .join(", ");
            const ratioLabel =
              ratio === null
                ? "No wax ratio"
                : lotion
                  ? `${fmt(ratio, 2)} : 1`
                  : `1 : ${fmt(ratio, 2)}`;
            return `<button class="chart-row ${state.reference === r.id ? "selected" : ""}" data-${prefix}-reference="${r.id}" aria-pressed="${state.reference === r.id}" aria-label="${escape(r.name + ". " + accessible)}"><div class="row-title"><strong>${r.name}</strong><span class="row-stat">${state.mode === "composition" ? `${fmt(p[lotion ? "oil" : "wax"])}% ${lotion ? "carrier oil" : "wax"}` : ratioLabel}</span></div>${state.mode === "composition" ? stack(p, ingredientList) : `<div class="ratio-track" aria-hidden="true"><div class="ratio-fill" style="width:${ratio === null ? 0 : (ratio / max) * 100}%"></div></div>`}</button>`;
          })
          .join("");
      linkRecipeDetail(el("chart"), el("reference-detail"));
      el("legend").innerHTML =
        state.mode === "composition"
          ? `<p class="caption legend-hint">Select an ingredient to highlight its share.</p>${legend(
              [
                ...(lotion
                  ? [
                      { name: "Water", color: "#589acb" },
                      { name: "Glycerin", color: "#279d96" },
                    ]
                  : []),
                { name: "Named oil", color: "#e2a143" },
                { name: "Butter", color: "#e4cc9d" },
                ...(lotion
                  ? [
                      { name: "Emulsifier", color: "#a181cc" },
                      { name: "Fatty thickener", color: "#be7b30" },
                      { name: "Preservative blend", color: "#c96398" },
                      { name: "Stock solution", color: "#a1a4b7" },
                    ]
                  : [{ name: "Wax", color: "#be7b30" }]),
              ],
            )}`
          : `<p class="caption ratio-denominator">${lotion ? "Emulsifier per gram of liquid oil; butter and thickener excluded." : "Liquid oil per gram of wax; butter excluded. No ratio is shown without wax."}</p>`;
      el("legend")
        .querySelectorAll<HTMLButtonElement>("[data-composition-choice]")
        .forEach((button) => {
          button.addEventListener("click", () => {
            spotlight =
              spotlight === button.dataset.compositionChoice
                ? null
                : required(button.dataset.compositionChoice);
            updateSpotlight();
          });
        });
      updateSpotlight();
      el("composition").setAttribute("aria-pressed", String(state.mode === "composition"));
      el("ratios").setAttribute("aria-pressed", String(state.mode === "ratio"));
      $(`view-${kind}`)
        .querySelectorAll<HTMLElement>(`[data-${prefix}-reference]`)
        .forEach((button) =>
          button.addEventListener("click", () =>
            loadReference(required(button.dataset[`${prefix}Reference`])),
          ),
        );
      if (focusedReference)
        el("chart")
          .querySelector<HTMLElement>(
            `[data-${prefix}-reference="${CSS.escape(focusedReference)}"]`,
          )
          ?.focus({ preventScroll: true });
    }
    function loadReference(key: string, reset = false) {
      recipes.set(state.reference, {
        batch: state.batch,
        oil: state.oil,
        glycerin: state.glycerin,
        wax: state.wax,
        butter: state.butter,
        variable: state.variable,
        low: state.low,
        high: state.high,
      });
      state.reference = key;
      const remembered = reset ? undefined : recipes.get(key);
      if (remembered) Object.assign(state, remembered);
      else {
        const p = pFor(reference());
        if (lotion) {
          state.oil = p.oil;
          state.glycerin = p.glycerin ?? 0;
        } else {
          state.wax = p.wax;
          state.butter = p.butter;
          if (p.wax === 0) state.variable = "butter";
        }
        if (!variables().some(([id]) => id === state.variable)) state.variable = variables()[0][0];
        suggestLevels();
      }
      for (const name of lotion
        ? (["batch", "oil", "glycerin", "low", "high"] as const)
        : (["batch", "wax", "butter", "low", "high"] as const))
        el<HTMLInputElement>(name).value = Number.isFinite(state[name]) ? String(state[name]) : "";
      el<HTMLInputElement>("preset").value = String(key);
      renderChart();
      renderReference();
      renderBatch();
    }
    function renderReference() {
      const r = reference(),
        basis = r.basis || (lotion ? "Published recipe" : "Material comparison");
      el("reference-detail").innerHTML = `<p class="eyebrow">${escape(basis)}</p>
        <h2 id="${id("reference-title")}">${escape(r.name)}</h2>
        <p class="detail-note">${escape(lotion ? r.summary : r.observation)}</p>
        ${referenceComposition(itemsFor(r), pFor(r), "Reference % by weight")}
        <a class="button primary" href="#${kind}/calculator">Open calculator</a>
        <details class="reference-notes"><summary>Recipe notes and method${r.adaptation ? " · adapted" : ""}</summary>${r.adaptation ? `<p>${escape(r.adaptation)}</p>` : ""}${r.original ? `<p>${escape(r.original)}</p>` : ""}${r.process ? `<p>${escape(r.process)}</p>` : ""}<p>${escape(r.constraints || "Oil, wax grade, temperature, and cooling procedure can change the result.")}</p></details><div class="audit-refs">${link(r.source)}</div>`;
      el("variable").innerHTML = variables()
        .map(([key, label]) => `<option value="${key}">${escape(label)}</option>`)
        .join("");
      el<HTMLInputElement>("variable").value = String(state.variable);
      if (lotion) {
        const hasGlycerin = items().some((i) => i.id === "glycerin");
        el<HTMLInputElement>("glycerin").disabled = !hasGlycerin;
        el("oil-label").textContent =
          required(items().find((i) => i.id === "oil")).name + " (% by weight)";
        el("glycerin-label").textContent = hasGlycerin
          ? "Glycerin (% by weight)"
          : "No glycerin in this preset";
        el("fixed").innerHTML = `<h3>Fixed recipe ingredients</h3>${required(r.ingredients)
          .filter((i) => !["water", "oil", "glycerin"].includes(i.id))
          .map((i) => `<p><span>${escape(i.name)}</span><strong>${fmt(i.percent, 2)}%</strong></p>`)
          .join("")}`;
      } else {
        el("wax-label").textContent =
          required(items().find((i) => i.id === "wax")).name + " (% by weight)";
        el("butter-label").textContent =
          required(items().find((i) => i.id === "butter")).name + " (% by weight)";
        el("fixed").innerHTML = `<h3>Recipe ingredients</h3>${items()
          .map(
            (i) =>
              `<p><span>${escape(i.name)}</span><strong>${fmt(required(r.percentages)[i.id], 2)}% in recipe</strong></p>`,
          )
          .join("")}`;
      }
    }
    function limitation(p: Amounts) {
      if (lotion && state.reference === "scg" && lotionRatios(p).heatedOil > 25 + 1e-8)
        return "This mixture exceeds the source’s 25% heated-oil-phase limit for Ritamulse SCG. Choose a lower oil level to use this planner.";
      if (lotion && p.oil === 0)
        return "Choose a positive oil percentage for this lotion comparison.";
      return null;
    }
    function renderBatch() {
      state.valid = null;
      syncRanges();
      try {
        const p = pCurrent(),
          grams = scalePercentages(p, state.batch),
          warning = limitation(p);
        if (warning) throw new Error(warning);
        state.valid = { p, grams };
        const original = pFor(reference()),
          changed = Object.keys(p).some((key) => Math.abs(p[key] - original[key]) > 1e-8);
        el("context").textContent =
          `${reference().name}${changed ? " (adjusted)" : ""} · ${fmt(state.batch)} g per batch`;
        const ratios = lotion ? lotionRatios(p, items()) : balmRatios(p);
        el("batch-summary").innerHTML =
          `<p class="eyebrow">${changed ? "ADJUSTED RECIPE" : reference().adaptation ? "ADAPTED RECIPE" : "SCALED RECIPE"} / ${fmt(state.batch)} G</p><h2>${changed ? "Adjusted " + prefix + " mixture" : reference().name}</h2>${stack(p, items())}<div class="cosmetic-metrics">${"emulsifierOil" in ratios ? `<div><strong>${fmt(p.water)}%</strong><span>distilled water</span></div><div><strong>${fmt(ratios.emulsifierOil, 2)} : 1</strong><span>emulsifier : liquid oil</span></div><div><strong>${fmt(ratios.emulsifierPhase)}%</strong><span>emulsifier in heated oil phase</span></div>` : `<div><strong>${fmt(p.wax)}%</strong><span>beeswax</span></div><div><strong>${ratios.waxOil === null ? "—" : `1 : ${fmt(ratios.waxOil, 2)}`}</strong><span>wax : liquid oil</span></div><div><strong>${fmt(p.butter)}%</strong><span>${escape(required(items().find((i) => i.id === "butter")).name)}</span></div>`}</div><p class="caption">${lotion ? glossaryLink("phase", "About phases") : glossaryLink("ratio", "About ratios")} · <a href="#practice/calculations">Calculation notes</a></p>`;
        el("batch-summary").insertAdjacentHTML(
          "beforeend",
          formulationNotes({ source: reference().source, items: items() }, p)
            .map((note) => `<p class="note">${escape(note)}</p>`)
            .join(""),
        );
        el("weights").innerHTML = weightTable(p, grams, items(), lotion);
        el<HTMLInputElement>("export-batch").disabled = false;
        el<HTMLInputElement>("prepare").disabled = false;
      } catch (e) {
        el("context").textContent = reference().name + " · Check calculator settings";
        el("batch-summary").innerHTML = `<p class="error">${escape(errorMessage(e))}</p>`;
        el("weights").innerHTML = "";
        el<HTMLInputElement>("export-batch").disabled = true;
        el<HTMLInputElement>("prepare").disabled = true;
      }
      for (const name of ["save-formula", "edit-formula"])
        el<HTMLButtonElement>(name).disabled = !state.valid;
      refreshFragrance();
      renderSeries();
    }
    function syncRanges() {
      for (const name of ["batch", ...adjustments] as const) {
        const range = el<HTMLInputElement>(name + "-range");
        const other =
          name === "oil"
            ? state.glycerin
            : name === "glycerin"
              ? state.oil
              : name === "wax"
                ? state.butter
                : state.wax;
        const bounds =
          name === "batch" ? { min: 5, max: 500 } : recipeAdjustmentRange(reference(), name, other);
        range.disabled = !bounds || el<HTMLInputElement>(name).disabled;
        range.min = String(bounds?.min ?? 0);
        range.max = String(bounds?.max ?? 100);
        range.value = String(Number.isFinite(state[name]) ? state[name] : (bounds?.min ?? 0));
        range.style.setProperty(
          "--range-fill",
          `${bounds && bounds.max > bounds.min ? ((range.valueAsNumber - bounds.min) / (bounds.max - bounds.min)) * 100 : 0}%`,
        );
        range.setAttribute(
          "aria-valuetext",
          `${range.value} ${name === "batch" ? "grams" : "percent by weight"}`,
        );
        el(name + "-range-help").textContent =
          name === "glycerin" && el<HTMLInputElement>(name).disabled
            ? "This recipe has no glycerin."
            : bounds
              ? `Slider: ${bounds.min}–${bounds.max}${name === "batch" ? " g" : "% by weight"}.`
              : "Correct the other ingredient amount to use this slider.";
      }
      $(`view-${kind}`)
        .querySelectorAll<HTMLButtonElement>(`[data-${prefix}-batch]`)
        .forEach((button) =>
          button.setAttribute(
            "aria-pressed",
            String(Number(button.dataset[`${prefix}Batch`]) === state.batch),
          ),
        );
    }
    function suggestLevels() {
      if (lotion) {
        state.low = state.variable === "oil" ? Math.max(1, state.oil - 5) : 2;
        state.high = state.variable === "oil" ? state.oil + 5 : 10;
      } else {
        const current = state.variable === "wax" ? state.wax : state.butter;
        state.low = Math.max(0, current - 5);
        state.high = Math.min(100, current + 5);
      }
      el<HTMLInputElement>("low").value = String(state.low);
      el<HTMLInputElement>("high").value = String(state.high);
    }
    function renderSeries() {
      state.series = null;
      state.key = null;
      const replacement = lotion ? "water" : "oil",
        target = required(items().find((i) => i.id === state.variable)).name,
        replaced = required(items().find((i) => i.id === replacement)).name;
      el("explanation").textContent =
        `${target} replaces ${replaced.toLowerCase()} by weight. B is halfway between A and C; batch size and other ingredients stay fixed.`;
      try {
        if (!state.valid) throw new Error("Correct the batch inputs first.");
        const series = comparisonSeries(
          required(state.valid).p,
          state.variable,
          replacement,
          state.low,
          state.high,
          state.batch,
        );
        for (const sample of series) {
          const warning = limitation(sample.percentages);
          if (warning) throw new Error(`Sample ${sample.label}: ${warning}`);
        }
        state.series = series;
        state.key = JSON.stringify([
          state.reference,
          required(state.valid).p,
          state.batch,
          state.variable,
          state.low,
          state.high,
        ]);
        el("series").innerHTML = `<div class="series-grid">${series
          .map(
            (s) =>
              `<article class="series-card"><div class="series-top"><span class="sample-letter">${s.label}</span><strong class="series-level">${fmt(s.level)}% ${state.variable}</strong></div>${stack(s.percentages, items())}${formulationNotes(
                { source: reference().source, items: items() },
                s.percentages,
              )
                .map((note) => `<p class="caption">${escape(note)}</p>`)
                .join(
                  "",
                )}${weightTable(s.percentages, s.grams, items())}<button class="button" data-${prefix}-sample="${s.label}">Open sample ${s.label} batch</button></article>`,
          )
          .join("")}</div>`;
        el("series")
          .querySelectorAll<HTMLButtonElement>(`[data-${prefix}-sample]`)
          .forEach((button) =>
            button.addEventListener("click", () => {
              const sample = required(
                series.find((s) => s.label === button.dataset[`${prefix}Sample`]),
              );
              const formula = cosmeticFormula(reference(), prefix, sample.percentages);
              formula.name += ` · sample ${sample.label} (${fmt(sample.level, 2)}% ${target})`;
              formula.method += ` Comparison sample ${sample.label}: ${target} replaces ${replaced.toLowerCase()} by weight; other ingredient percentages remain fixed.`;
              sendToProduction(formula, state.batch);
            }),
          );
        el<HTMLInputElement>("export-series").disabled = false;
      } catch (e) {
        el("series").innerHTML = `<p class="error">${escape(errorMessage(e))}</p>`;
        el<HTMLInputElement>("export-series").disabled = true;
      }
      renderObservations();
    }
    function renderObservations() {
      if (!state.key) {
        el("observations").innerHTML =
          '<p class="caption">A valid three-level experiment is needed to record observations.</p>';
        return;
      }
      const recordKey = state.key;
      const record = state.records.get(recordKey) ?? {};
      const field = (key: string, label: string, tag = "input") =>
        `<label class="field">${label}${tag === "textarea" ? `<textarea aria-label="${escape(label)}" rows="2" data-record="${key}">${escape(record[key] || "")}</textarea>` : `<input aria-label="${escape(label)}" type="text" data-record="${key}" value="${escape(record[key] || "")}">`}</label>`;
      el("observations").innerHTML =
        `<div class="observation-conditions">${field("run", "Run ID / date")}${field("conditions", "Materials, equipment, temperature, and method", "textarea")}</div><div class="observation-grid">${required(
          state.series,
        )
          .map(
            (s) =>
              `<div class="sample-observation"><h3>Sample ${s.label} · ${fmt(s.level)}% ${state.variable}</h3>${field(s.label + "-code", `Sample ${s.label} random code`)}${field(s.label + "-mass", `Sample ${s.label} actual total mass (g)`)}${field(s.label + "-24h", `Sample ${s.label} observations at 24 hours`, "textarea")}${field(s.label + "-7d", `Sample ${s.label} observations at 7 days`, "textarea")}</div>`,
          )
          .join("")}</div>`;
      el("observations")
        .querySelectorAll<HTMLInputElement>("[data-record]")
        .forEach((input) =>
          input.addEventListener("input", () => {
            record[required(input.dataset.record)] = input.value;
            if (Object.values(record).some((value) => value !== ""))
              state.records.set(recordKey, record);
            else state.records.delete(recordKey);
          }),
        );
    }
    function metadata() {
      const r = reference();
      return [
        ["Reference", r.name],
        ["Source", required(source(r.source)).url],
        ["Review date", "2026-10-07"],
        ["Preset basis", r.basis || (lotion ? "Published recipe" : "Material comparison")],
        ["Source quantities", r.original || "See linked reference"],
        ...(r.adaptation ? [["Preset adaptation", r.adaptation]] : []),
        [
          "Interpretation",
          "Composition and material experiment only; no validated preservation, shelf life, skin benefit, or tolerance.",
        ],
        ["Method", cosmeticFormula(r, prefix).method],
        [
          "Mass balance",
          lotion
            ? "Water makes up the remainder. Named source fixed ingredients retain their concentrations."
            : "Named oil makes up the remainder. Selected wax and butter identities are retained.",
        ],
      ];
    }
    function currentFormula() {
      const changed = Object.keys(required(state.valid).p).some(
        (key) => Math.abs(required(state.valid).p[key] - pFor(reference())[key]) > 1e-8,
      );
      const formula = cosmeticFormula(reference(), prefix, required(state.valid).p);
      if (changed) formula.name = "Adjusted " + formula.name;
      return formula;
    }
    const refreshFragrance = initRecipeFragrance(
      el("fragrance"),
      () => state.valid && { formula: currentFormula(), batch: state.batch },
      prepareFragranceBatch,
      link,
    );
    el("prepare").addEventListener("click", () => {
      if (state.valid) sendToProduction(currentFormula(), state.batch);
    });
    el("save-formula").addEventListener("click", () => {
      if (state.valid) saveFormula(currentFormula(), state.batch, lotion ? "water" : "oil");
    });
    el("edit-formula").addEventListener("click", () => {
      if (state.valid) editFormula(currentFormula(), state.batch, lotion ? "water" : "oil");
    });
    el("export-batch").addEventListener("click", () => {
      if (!state.valid) return;
      csvDownload(downloadName(prefix + "-batch", [reference().name, `${state.batch}g`], "csv"), [
        ["Category", prefix],
        ["Batch size (g)", state.batch],
        ["Ingredient", "Phase", "Mass %", "Calculated grams"],
        ...items().map((i) => [
          i.name,
          i.phase,
          fmt(required(state.valid).p[i.id], 5),
          fmt(required(state.valid).grams[i.id], 5),
        ]),
        ...metadata(),
      ]);
    });
    el("export-series").addEventListener("click", () => {
      if (!state.series) return;
      const record = state.records.get(required(state.key)) || {};
      csvDownload(
        downloadName(
          prefix + "-comparison",
          [record.run || reference().name, state.variable],
          "csv",
        ),
        [
          ["Variable", state.variable],
          ["Replacement", lotion ? "water" : "oil"],
          ["Batch size per sample (g)", state.batch],
          ["Ingredient", "A grams", "B grams", "C grams"],
          ...items().map((i) => [
            i.name,
            ...required(state.series).map((s) => fmt(s.grams[i.id], 5)),
          ]),
          ["Target mass %", ...required(state.series).map((s) => fmt(s.level, 5))],
          ...metadata(),
          ["Run ID / date", record.run || ""],
          ["Conditions", record.conditions || ""],
          ["Observation", "A", "B", "C"],
          ...["code", "mass", "24h", "7d"].map((key) => [
            {
              code: "Random sample code",
              mass: "Actual total mass (g)",
              "24h": "24-hour observations",
              "7d": "7-day observations",
            }[key],
            ...required(state.series).map((s) => record[s.label + "-" + key] || ""),
          ]),
        ],
      );
    });
    el("reset").addEventListener("click", () => loadReference(state.reference, true));
    el("preset").addEventListener("change", (e) =>
      loadReference((e.currentTarget as HTMLInputElement).value),
    );
    for (const key of ["batch", ...adjustments] as const) {
      el(key).addEventListener("input", (e) => {
        state[key] = (e.currentTarget as HTMLInputElement).valueAsNumber;
        renderBatch();
      });
      el(key + "-range").addEventListener("input", (e) => {
        state[key] = (e.currentTarget as HTMLInputElement).valueAsNumber;
        el<HTMLInputElement>(key).value = String(state[key]);
        renderBatch();
      });
    }
    $(`view-${kind}`)
      .querySelectorAll<HTMLButtonElement>(`[data-${prefix}-batch]`)
      .forEach((button) =>
        button.addEventListener("click", () => {
          state.batch = Number(button.dataset[`${prefix}Batch`]);
          el<HTMLInputElement>("batch").value = String(state.batch);
          renderBatch();
        }),
      );
    el("variable").addEventListener("change", (e) => {
      state.variable = (e.currentTarget as HTMLInputElement).value;
      suggestLevels();
      renderSeries();
    });
    for (const key of ["low", "high"] as const)
      el(key).addEventListener("input", (e) => {
        state[key] = (e.currentTarget as HTMLInputElement).valueAsNumber;
        renderSeries();
      });
    el("composition").addEventListener("click", () => {
      state.mode = "composition";
      renderChart();
    });
    el("ratios").addEventListener("click", () => {
      state.mode = "ratio";
      renderChart();
    });
    for (const key of lotion
      ? (["batch", "oil", "glycerin", "low", "high"] as const)
      : (["batch", "wax", "butter", "low", "high"] as const))
      el<HTMLInputElement>(key).value = Number.isFinite(state[key]) ? String(state[key]) : "";
    el<HTMLInputElement>("preset").value = String(state.reference);
    renderChart();
    renderReference();
    renderBatch();
    persistDraft(draftKey, $(`view-${kind}`), () => ({
      inputs: recipeInputs(),
      reference: state.reference,
      mode: state.mode,
      records: state.records,
      recipes,
    }));
  }
}
