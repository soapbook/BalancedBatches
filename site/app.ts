import { linkRecipeDetail, referenceComposition } from "./recipe-chart.ts";
import { initToolSwitcher } from "./tool-switcher.ts";
import { registerPageLifecycle } from "./page-lifecycle.ts";
import { workingDraft, persistDraft, draftFields, restoreDraftFields } from "./draft-state.ts";
import { initLibrary } from "./library.ts";
import { initStarter } from "./starter.ts";
import { initHome } from "./home.ts";
import { initTheme } from "./theme.ts";
import {
  centerWorkspaceNavigation,
  initScreenNavigation,
  initWorkspaceNavigation,
  scrollToSection,
  updateScreenNavigation,
} from "./navigation.ts";
import { workspaceRoute, canonicalWorkspaceHash, type WorkspaceRoute } from "./navigation-model.ts";
import { downloadName } from "./download-name.ts";
import type { Amounts, CsvRows, Formula, Notify } from "./types.ts";
import { element, required, errorMessage } from "./dom.ts";
import { ingredients, formulas, sources, audit, reviewDate } from "./data.ts";
import { defaults, normalize, recipeWeights, metrics, scale, experiment, spray } from "./model.ts";
import { cosmeticSources } from "./cosmetics-data.ts";
import { initCosmetics } from "./cosmetics.ts";
import { productionSources, deodorantFormula } from "./production-data.ts";
import { initPractice, initProduction } from "./production.ts";
import { scentSources } from "./scent-data.ts";
import { initScents } from "./scents.ts";
import { initRecipeFragrance } from "./recipe-fragrance.ts";
import type { RecipeFragranceChoice } from "./recipe-fragrance-model.ts";
import { methodsSources } from "./methods-data.ts";
import { initExperiments } from "./experiments.ts";
import { ingredientSources } from "./ingredient-data.ts";
import { initIngredients } from "./ingredients.ts";
import { initGlossary } from "./glossary.ts";
import { initSourceBrowser } from "./source-browser.ts";
import { encodeCsv } from "./csv.ts";
const allSources = [
  ...sources,
  ...cosmeticSources,
  ...productionSources,
  ...methodsSources,
  ...ingredientSources,
  ...scentSources,
];
const $ = element;
const source = (id: string) => allSources.find((s) => s.id === id);
const link = (id: string) => {
  const entry = required(source(id), `Unknown source ${id}`);
  return `<a href="#sources/${entry.id}">${entry.title}</a>`;
};
const fmt = (n: number | null | undefined, d = 1) =>
  typeof n === "number" && Number.isFinite(n)
    ? (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toFixed(d)
    : "—";
const pct = (n: number | null | undefined) => `${fmt(n)}%`;
const state = {
  selected: "balanced",
  preset: "balanced",
  factors: { ...defaults },
  oil: 5.5,
  mode: "composition",
  sort: "source" as "source" | "soda" | "powder",
  batch: 30,
  dirty: false,
  parts: normalize(recipeWeights("balanced")),
  variable: "soda",
  low: 0,
  high: 15,
};
let refreshDeodorantFragrance: (() => void) | undefined;
let validBatch: { p: Amounts; grams: Amounts } | null = null;
let validSeries: ReturnType<typeof experiment> | null = null;
function stack(p: Amounts, cls = "") {
  return `<div class="stack ${cls}" aria-hidden="true">${ingredients
    .filter((i) => p[i.id] > 0)
    .map(
      (i) =>
        `<span data-stack-ingredient="${i.id}" style="width:${p[i.id]}%;background:${i.color}" title="${i.name}: ${pct(p[i.id])}"></span>`,
    )
    .join("")}</div>`;
}
let spotlight: string | null = null;
function legend() {
  return ingredients
    .map(
      (i) =>
        `<button type="button" class="legend-choice" data-spotlight="${i.id}" aria-pressed="${spotlight === i.id}"><i class="dot" style="background:${i.color}"></i>${i.name}</button>`,
    )
    .join("");
}
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let toastPersistent = false;
let toastRoute = "";
let toastReturnFocus: HTMLElement | null = null;
function hideToast() {
  const focused = $("toast").contains(document.activeElement);
  clearTimeout(toastTimer);
  $("toast").hidden = true;
  $("toast-status").textContent = "";
  if (focused && toastReturnFocus?.isConnected) toastReturnFocus.focus({ preventScroll: true });
}
function scheduleToast() {
  clearTimeout(toastTimer);
  if (
    $("toast").hidden ||
    $("toast").matches(":hover") ||
    $("toast").contains(document.activeElement)
  )
    return;
  if (!toastPersistent) toastTimer = setTimeout(hideToast, 6000);
}
const notify: Notify = (message, { persistent = false } = {}) => {
  if (!$("toast").contains(document.activeElement))
    toastReturnFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  toastPersistent = persistent;
  toastRoute = location.hash;
  $("toast-message").textContent = message;
  $("toast-status").textContent = message;
  $("toast").hidden = false;
  $("toast").classList.toggle("persistent", persistent);
  scheduleToast();
};
initTheme(notify);
$("toast-dismiss").addEventListener("click", hideToast);
for (const event of ["pointerenter", "focusin"])
  $("toast").addEventListener(event, () => clearTimeout(toastTimer));
for (const event of ["pointerleave", "focusout"]) $("toast").addEventListener(event, scheduleToast);
$("toast").addEventListener("keydown", (event) => {
  if (event.key === "Escape") hideToast();
});
required(document.querySelector(".skip")).addEventListener("click", (event) => {
  event.preventDefault();
  $("main").focus({ preventScroll: true });
  $("main").scrollIntoView({ behavior: "instant", block: "start" });
});
function view() {
  const canonicalHash = canonicalWorkspaceHash(location.hash);
  if (canonicalHash !== location.hash) history.replaceState(null, "", canonicalHash);
  const current = workspaceRoute(location.hash);
  mountView[current]?.();
  const destination = $("view-" + current);
  document
    .querySelectorAll<HTMLElement>(".view")
    .forEach((v) => (v.hidden = v.id !== `view-${current}`));
  document.querySelectorAll<HTMLElement>(".sidebar nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.view === current);
    if (a.dataset.view === current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  updateScreenNavigation(destination);
  centerWorkspaceNavigation();
  const screenName = destination.querySelector<HTMLElement>(
    '.page-screens [aria-current="page"]',
  )?.textContent;
  document.title = `${screenName ? screenName + " · " : ""}${{ home: "Workspace", start: "First batch guide", compare: "Deodorant recipes", lab: "Deodorant calculator", lotions: "Lotion recipes", balms: "Balms and body butters", scents: "Scent studio", ingredients: "Ingredients & working formulas", library: "Formula library", production: "Batch records", experiments: "Batch comparisons", practice: "Research & practice", glossary: "Glossary", audit: "Deodorant findings", sources: "Sources" }[current]} · Balanced Batches`;
  return destination;
}
function focusResearchDetail() {
  const [route, id] = location.hash.slice(1).split("/");
  if (route === "glossary") glossary()(id);
  if (route === "sources") sourceBrowser().focusSource(id);
  if (route === "ingredients" && id) ingredientsUI().focusIngredient(id);
}
function weights(id: string) {
  return recipeWeights(id, state.factors, state.oil);
}
function renderChart() {
  const focusedFormula =
    document.activeElement instanceof HTMLElement
      ? document.activeElement.dataset.formula
      : undefined;
  const rows = [...formulas];
  const sort = state.sort;
  if (sort !== "source")
    rows.sort((a, b) => (metrics(weights(b.id))[sort] ?? 0) - (metrics(weights(a.id))[sort] ?? 0));
  const maxRatio = Math.max(1, ...rows.map((f) => metrics(weights(f.id)).sodaStarch || 0));
  const axisMax = Math.ceil(maxRatio * 2) / 2;
  $("chart").innerHTML =
    (state.mode === "composition"
      ? '<div class="chart-scale"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>'
      : `<div class="chart-scale"><span>0</span><span>${fmt(axisMax / 2)} : 1</span><span>${fmt(axisMax)} : 1</span></div>`) +
    rows
      .map((f) => {
        const p = normalize(weights(f.id)),
          m = metrics(p);
        const accessible = ingredients
          .filter((i) => p[i.id] > 0)
          .map((i) => `${i.name} ${pct(p[i.id])}`)
          .join(", ");
        return `<button class="chart-row ${state.selected === f.id ? "selected" : ""}" data-formula="${f.id}" aria-pressed="${state.selected === f.id}" aria-label="${f.number} ${f.short}. ${accessible}"><div class="row-title"><span><span class="row-number">${f.number}</span><strong>${f.short}</strong></span><span class="row-stat">${state.mode === "composition" ? `${pct(m.soda)} soda` : `${fmt(m.sodaStarch, 2)} : 1`}</span></div>${state.mode === "composition" ? stack(p) : `<div class="ratio-track" aria-hidden="true"><div class="ratio-fill" style="width:${((m.sodaStarch || 0) / axisMax) * 100}%"></div></div>`}</button>`;
      })
      .join("");
  linkRecipeDetail($("chart"), $("formula-detail"));
  $("legend").innerHTML =
    state.mode === "composition"
      ? legend()
      : '<span><i class="dot" style="background:#db8b27"></i>Baking soda mass per 1 part starch</span>';
  $("legend")
    .querySelectorAll<HTMLButtonElement>("[data-spotlight]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        spotlight =
          spotlight === button.dataset.spotlight ? null : required(button.dataset.spotlight);
        updateSpotlight();
      });
    });
  updateSpotlight();
  $("chart-note").textContent =
    state.mode === "composition"
      ? "Select a recipe for its quantities and method. Select an ingredient below to highlight its share."
      : "Starch includes arrowroot and cornstarch. Clay is excluded.";
  $("composition-button").setAttribute("aria-pressed", String(state.mode === "composition"));
  $("ratio-button").setAttribute("aria-pressed", String(state.mode === "ratio"));
  document.querySelectorAll<HTMLElement>("[data-formula]").forEach((b) =>
    b.addEventListener("click", () => {
      state.selected = required(b.dataset.formula);
      renderChart();
      renderDetail();
    }),
  );
  if (focusedFormula)
    $("chart")
      .querySelector<HTMLElement>(`[data-formula="${CSS.escape(focusedFormula)}"]`)
      ?.focus({ preventScroll: true });
}
function updateSpotlight() {
  $("chart")
    .querySelectorAll<HTMLElement>("[data-stack-ingredient]")
    .forEach((segment) => {
      segment.classList.toggle(
        "stack-muted",
        spotlight !== null && segment.dataset.stackIngredient !== spotlight,
      );
    });
  $("legend")
    .querySelectorAll<HTMLElement>("[data-spotlight]")
    .forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.spotlight === spotlight));
    });
}
function renderDetail() {
  const f = required(formulas.find((f) => f.id === state.selected)),
    amounts = weights(f.id),
    m = metrics(amounts);
  $("formula-detail").innerHTML = `<p class="eyebrow">Selected recipe · ${f.number}</p>
    <h2 id="formula-detail-title">${f.name}</h2>
    <p class="detail-format">${f.format}</p>
    <div class="detail-stat"><div><strong>${pct(m.soda)}</strong><span>baking soda</span></div><div><strong>${fmt(m.powderCarrier, 2)} : 1</strong><span>powder : oil + butter</span></div></div>
    ${referenceComposition(ingredients, normalize(amounts), "Estimated % by weight")}
    <button class="button primary" id="use-formula">Use this recipe</button>
    <p class="detail-note">${f.tradeoff}</p>
    <details class="reference-notes"><summary>Recipe notes and method</summary><p>${f.original}</p><p>${f.method}</p><p>${f.note}</p></details>
    <div class="detail-meta"><span>${f.rating}</span>${link(f.source)}</div>`;
  $("use-formula").addEventListener("click", () => {
    loadPreset(state.selected);
    location.hash = "lab";
  });
}
function renderFactors() {
  $("factors").innerHTML = ingredients
    .map(
      (i) =>
        `<div class="field"><label for="factor-${i.id}">${i.name} (g / tbsp)</label><input id="factor-${i.id}" type="number" min="0.1" max="50" step="any" value="${state.factors[i.id]}" data-factor="${i.id}" aria-describedby="factor-basis-${i.id}"><small id="factor-basis-${i.id}">${i.basis} ${i.source ? link(i.source) : ""}</small></div>`,
    )
    .join("");
  document.querySelectorAll<HTMLInputElement>("[data-factor]").forEach((input) =>
    input.addEventListener("change", () => {
      const n = input.valueAsNumber;
      if (!Number.isFinite(n) || n < 0.1 || n > 50) {
        input.value = String(state.factors[required(input.dataset.factor)]);
        notify("Enter a conversion between 0.1 and 50 g per tablespoon.", { persistent: true });
        return;
      }
      state.factors[required(input.dataset.factor)] = n;
      refreshPresets();
    }),
  );
}
function refreshPresets() {
  renderChart();
  renderDetail();
  if (!state.dirty) {
    state.parts = normalize(weights(state.preset));
    renderControls();
  }
  renderBatch();
}
$("show-assumptions").addEventListener("click", () => {
  const assumptions = $<HTMLDetailsElement>("assumptions");
  assumptions.open = true;
  required(assumptions.querySelector("summary")).focus({ preventScroll: true });
  scrollToSection(assumptions);
});
$("reset-factors").addEventListener("click", () => {
  state.factors = { ...defaults };
  state.oil = 5.5;
  $<HTMLInputElement>("oil-tbsp").value = String("5.5");
  renderFactors();
  refreshPresets();
  notify("Conversions reset.");
});
$("oil-tbsp").addEventListener("change", (e) => {
  state.oil = Number((e.currentTarget as HTMLInputElement).value);
  refreshPresets();
});
$("sort").addEventListener("change", (e) => {
  const sort = (e.currentTarget as HTMLSelectElement).value;
  if (sort !== "source" && sort !== "soda" && sort !== "powder") return;
  state.sort = sort;
  renderChart();
});
$("composition-button").addEventListener("click", () => {
  state.mode = "composition";
  renderChart();
});
$("ratio-button").addEventListener("click", () => {
  state.mode = "ratio";
  renderChart();
});
function renderSpray() {
  try {
    const s = spray(
      $<HTMLInputElement>("spray-abv").valueAsNumber,
      $<HTMLInputElement>("spray-volume").valueAsNumber,
      $<HTMLInputElement>("vinegar-acid").valueAsNumber,
    );
    $("spray-result").innerHTML =
      `<div><strong>${fmt(s.finalAbv)}%</strong><span>estimated final ABV</span></div><div><strong>${fmt(s.spirit)} + ${fmt(s.vinegar)} mL</strong><span>spirit + vinegar</span></div><div><strong>${fmt(s.acid, 2)}%</strong><span>nominal acetic-acid dilution</span></div><p>Two parts ${fmt($<HTMLInputElement>("spray-abv").valueAsNumber)}% ABV spirit plus one part vinegar gives approximately ${fmt(s.finalAbv)}% alcohol.</p>`;
  } catch {
    $("spray-result").innerHTML =
      '<p class="error">Enter 0–100% ABV, 5–500 mL, and 0–10% vinegar acidity.</p>';
  }
}
["spray-abv", "spray-volume", "vinegar-acid"].forEach((id) =>
  $(id).addEventListener("input", renderSpray),
);
function loadPreset(id: string) {
  state.preset = id;
  state.parts = normalize(weights(id));
  state.dirty = false;
  $<HTMLInputElement>("preset").value = String(id);
  renderControls();
  suggestLevels();
  renderBatch();
}
$("preset").innerHTML = formulas.map((f) => `<option value="${f.id}">${f.name}</option>`).join("");
$<HTMLInputElement>("preset").value = String(state.preset);
$("preset").addEventListener("change", (e) =>
  loadPreset((e.currentTarget as HTMLInputElement).value),
);
$("reset-lab").addEventListener("click", () => loadPreset(state.preset));
$("batch-size").addEventListener("input", (e) => {
  state.batch = (e.currentTarget as HTMLInputElement).valueAsNumber;
  renderBatch();
});
function renderControls() {
  $("ingredient-controls").innerHTML = ingredients
    .map(
      (i) =>
        `<div class="ingredient-control"><label for="parts-${i.id}"><span><i class="dot" style="background:${i.color}"></i>${i.name}</span><input id="parts-${i.id}" type="number" aria-label="${i.name} parts" min="0" max="100" step="any" value="${fmt(state.parts[i.id], 3)}" data-part="${i.id}"></label><input class="recipe-range" style="--range-fill:${state.parts[i.id]}%" type="range" aria-label="Adjust ${i.name} parts" min="0" max="100" step="0.1" value="${state.parts[i.id]}" data-range="${i.id}"></div>`,
    )
    .join("");
  document.querySelectorAll<HTMLInputElement>("[data-part],[data-range]").forEach((input) =>
    input.addEventListener("input", () => {
      const id = required(input.dataset.part || input.dataset.range);
      state.parts[id] = input.valueAsNumber;
      state.dirty = true;
      if (input.dataset.range) $<HTMLInputElement>(`parts-${id}`).value = String(input.value);
      else
        required(document.querySelector<HTMLInputElement>(`[data-range="${id}"]`)).value =
          Number.isFinite(input.valueAsNumber) ? input.value : "0";
      const range = required(document.querySelector<HTMLInputElement>(`[data-range="${id}"]`));
      range.style.setProperty("--range-fill", `${range.valueAsNumber}%`);
      renderBatch();
    }),
  );
}
function renderBatch() {
  validBatch = null;
  const table = $("batch-table");
  let status: string;
  try {
    const parts = Object.values(state.parts);
    if (parts.some((v) => !Number.isFinite(v) || v < 0 || v > 100))
      throw new Error("Enter ingredient parts between 0 and 100.");
    if (parts.every((v) => v === 0)) throw new Error("Set at least one ingredient above 0 parts.");
    const p = normalize(state.parts),
      grams = scale(state.parts, state.batch),
      m = metrics(p),
      reference = metrics(weights(state.preset));
    validBatch = { p, grams };
    const sodaDiff = m.soda - reference.soda;
    $("batch-result").innerHTML =
      `<p class="eyebrow">${state.dirty ? "CUSTOM FORMULA" : "SCALED REFERENCE"} / ${fmt(state.batch, 0)} G BATCH</p><h2>${state.dirty ? "Adjusted mixture" : required(formulas.find((f) => f.id === state.preset)).name}</h2>${stack(p)}<div class="legend">${ingredients
        .filter((i) => p[i.id] > 0)
        .map((i) => `<span><i class="dot" style="background:${i.color}"></i>${i.name}</span>`)
        .join(
          "",
        )}</div><div class="metric-grid"><div><strong>${pct(m.soda)}</strong><span>baking soda</span></div><div><strong>${m.sodaStarch === null ? "—" : `${fmt(m.sodaStarch, 2)} : 1`}</strong><span>soda : starch</span></div><div><strong>${m.powderCarrier === null ? "—" : `${fmt(m.powderCarrier, 2)} : 1`}</strong><span>powder : oil + butter</span></div></div><p class="comparison">${state.dirty ? `<strong>${sodaDiff >= 0 ? "+" : ""}${fmt(sodaDiff)} percentage points</strong> of soda vs. the reference.` : "Reference proportions unchanged."}</p>`;
    const ref = scale(weights(state.preset), state.batch);
    table.innerHTML = `<table><thead><tr><th scope="col">Ingredient</th><th scope="col" class="number">% by weight</th><th scope="col" class="number">Weight (g)</th><th scope="col" class="number">Change (g)</th></tr></thead><tbody>${ingredients
      .filter((i) => p[i.id] > 0 || ref[i.id] > 0)
      .map(
        (i) =>
          `<tr><th scope="row">${i.name}</th><td class="number">${pct(p[i.id])}</td><td class="number">${fmt(grams[i.id], 2)}</td><td class="number delta">${grams[i.id] - ref[i.id] >= 0 ? "+" : ""}${fmt(grams[i.id] - ref[i.id], 2)}</td></tr>`,
      )
      .join(
        "",
      )}</tbody><tfoot><tr><th scope="row">Total</th><td class="number">100.0%</td><td class="number">${fmt(state.batch, 2)}</td><td class="number">0.00</td></tr></tfoot></table>`;
    table.tabIndex = 0;
    status = `${fmt(state.batch, 2)} g batch. ${pct(m.soda)} baking soda by weight.`;
    $<HTMLInputElement>("export-lab").disabled = false;
    $<HTMLInputElement>("prepare-deodorant").disabled = false;
  } catch (e) {
    status = errorMessage(e);
    const error = document.createElement("p");
    error.className = "error";
    error.textContent = status;
    $("batch-result").replaceChildren(error);
    table.innerHTML = '<p class="caption">Correct the inputs to calculate a batch.</p>';
    table.removeAttribute("tabindex");
    $<HTMLInputElement>("export-lab").disabled = true;
    $<HTMLInputElement>("prepare-deodorant").disabled = true;
  }
  const announcement = $("batch-status");
  if (announcement.textContent !== status) announcement.textContent = status;
  refreshDeodorantFragrance?.();
  renderSeries();
}
function suggestLevels() {
  try {
    const p = normalize(state.parts),
      paired =
        state.variable === "soda"
          ? p.soda + p.arrowroot
          : state.variable === "wax"
            ? p.wax + p.coconut
            : p.shea + p.coconut;
    state.low = 0;
    state.high = Math.max(
      0,
      Math.min(
        state.variable === "soda" ? 15 : state.variable === "wax" ? 15 : 40,
        Math.floor(paired * 2) / 2,
      ),
    );
    $<HTMLInputElement>("level-low").value = String(state.low);
    $<HTMLInputElement>("level-high").value = String(state.high);
  } catch {}
}
function renderSeries() {
  validSeries = null;
  const pair =
    state.variable === "soda"
      ? ["soda", "arrowroot"]
      : state.variable === "wax"
        ? ["wax", "coconut"]
        : ["shea", "coconut"];
  const a = required(ingredients.find((i) => i.id === pair[0])),
    b = required(ingredients.find((i) => i.id === pair[1]));
  let max = 0;
  try {
    const p = normalize(state.parts);
    max = p[pair[0]] + p[pair[1]];
  } catch {}
  $<HTMLInputElement>("level-low").max = String(max);
  $<HTMLInputElement>("level-high").max = String(max);
  $("experiment-explanation").textContent =
    `${a.name} replaces ${b.name} by weight; other ingredients stay fixed. Together they make up ${fmt(max)}% of the batch.`;
  try {
    if (!validBatch) throw new Error("Correct the test formula first.");
    const series = experiment(state.parts, state.variable, state.low, state.high, state.batch);
    validSeries = series;
    $("series-result").innerHTML = `<div class="series-grid">${series
      .map(
        (s) =>
          `<article class="series-card"><div class="series-top"><span class="sample-letter">${s.label}</span><strong class="series-level">${pct(s.level)} ${a.name.toLowerCase()}</strong></div>${stack(s.percentages)}<table aria-label="Sample ${s.label} weights"><tbody>${ingredients
            .filter((i) => s.grams[i.id] > 0)
            .map(
              (i) =>
                `<tr><td><i class="dot" style="background:${i.color}"></i>${i.name}</td><td class="number">${fmt(s.grams[i.id], 2)} g</td></tr>`,
            )
            .join(
              "",
            )}</tbody><tfoot><tr><td>Batch total</td><td>${fmt(state.batch, 2)} g</td></tr></tfoot></table><p>${s.label === "B" ? "Midpoint" : "Selected " + (s.label === "A" ? "low" : "high") + " level"} · ${fmt((s.level * state.batch) / 100, 2)} g ${a.name.toLowerCase()}</p></article>`,
      )
      .join("")}</div>`;
    $<HTMLInputElement>("export-series").disabled = false;
  } catch (e) {
    $("series-result").innerHTML =
      `<p class="error">${errorMessage(e)} Keep both levels between 0 and ${fmt(max)}%, with low < high.</p>`;
    $<HTMLInputElement>("export-series").disabled = true;
  }
}
$("experiment-variable").addEventListener("change", (e) => {
  state.variable = (e.currentTarget as HTMLInputElement).value;
  suggestLevels();
  renderSeries();
});
$("level-low").addEventListener("input", (e) => {
  state.low = (e.currentTarget as HTMLInputElement).valueAsNumber;
  renderSeries();
});
$("level-high").addEventListener("input", (e) => {
  state.high = (e.currentTarget as HTMLInputElement).valueAsNumber;
  renderSeries();
});
function csvDownload(name: string, rows: CsvRows) {
  const csv = encodeCsv(rows);
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify("CSV downloaded.");
}
function assumptionRows() {
  const reference = required(formulas.find((f) => f.id === state.preset));
  return [
    [""],
    ["Conversion factors", "grams per US tablespoon; applied only to source spoon measures"],
    ...ingredients.map((i) => [i.name, state.factors[i.id], i.basis]),
    ...(state.preset === "classic" ? [["Classic coconut oil", state.oil, "US tablespoons"]] : []),
    ["Optional fragrance", "omitted"],
    ["Source quantities", reference.original],
    ["Preset notes", reference.note],
    ["Source method", reference.method],
    ["Reference", required(source(reference.source)).url],
    ["Review date", reviewDate],
    [
      "Interpretation",
      "Composition only; no validated safe dose, efficacy, melting point, or shelf life.",
    ],
  ];
}
$("export-lab").addEventListener("click", () => {
  if (!validBatch) return;
  csvDownload(
    downloadName(
      "deodorant-batch",
      [required(formulas.find((f) => f.id === state.preset)).name, `${state.batch}g`],
      "csv",
    ),
    [
      ["Reference recipe", state.preset],
      ["Batch size (g)", state.batch],
      ["Ingredient", "Mass %", "Grams"],
      ...ingredients.map((i) => [
        i.name,
        fmt(required(validBatch).p[i.id], 5),
        fmt(required(validBatch).grams[i.id], 5),
      ]),
      ...assumptionRows(),
    ],
  );
});
$("export-series").addEventListener("click", () => {
  if (!validSeries) return;
  csvDownload(
    downloadName(
      "deodorant-comparison",
      [required(formulas.find((f) => f.id === state.preset)).name, state.variable],
      "csv",
    ),
    [
      ["Variable", state.variable],
      ["Batch size per sample (g)", state.batch],
      ["Ingredient", "A grams", "B grams", "C grams"],
      ...ingredients.map((i) => [
        i.name,
        ...required(validSeries).map((s) => fmt(s.grams[i.id], 5)),
      ]),
      ["Target mass %", ...required(validSeries).map((s) => fmt(s.level, 5))],
      ...assumptionRows(),
    ],
  );
});
function renderEvidence() {
  const cards = [
    {
      tag: "HISTORICAL HUMAN REPORT",
      title: "Bicarbonate: historical uncontrolled user report",
      text: "Lamb’s 1946 report includes 63 self-reported users of bicarbonate: all reported deodorant benefit; five reported irritation. This provides ingredient-level human observations.",
      caveat:
        "Uncontrolled, historical, self-selected, and not these oil-based mixtures. The 5/63 count is not a modern irritation-risk estimate.",
      refs: ["lamb"],
    },
    {
      tag: "SUPPLIER-SPONSORED STUDY",
      title: "Magnesium blend: supplier-reported odor study",
      text: "ICL reports a 22-person odor test of a roll-on with 20% CareMag D, a magnesium hydroxide/carbonate blend. The supplier reports over 40% odor reduction after 24 hours.",
      caveat:
        "No full protocol, variability, or independent replication is supplied. This does not justify a 20% pure magnesium-hydroxide DIY cream or a one-for-one soda replacement.",
      refs: ["magnesium"],
    },
    {
      tag: "PRIMARY SKIN STUDY",
      title: "Skin pH: forearm measurements and relevance limits",
      text: "A 330-person forearm study measured a mean pH of 4.93 after 24 hours without washing or cosmetic use. Bicarbonate solutions are alkaline; ingredient loading does not translate directly into skin pH.",
      caveat:
        "Forearm results are not underarm results. Adding vinegar to an oil-based recipe to “balance pH” also adds water and changes chemistry and preservation requirements.",
      refs: ["skin-ph", "pubchem"],
    },
    {
      tag: "INDEPENDENT GUIDANCE",
      title: "Independent guidance: sweating and contamination",
      text: "AAD distinguishes odor control and moisture absorption from sweat reduction. FDA identifies water, raw materials, preservation, and handling as routes to cosmetic contamination.",
      caveat:
        "A mixture that feels comfortable may fail odor tests. A mixture that controls odor may irritate. Neither result proves storage stability.",
      refs: ["aad-deo", "fda-micro"],
    },
  ];
  $("evidence-cards").innerHTML = cards
    .map(
      (c) =>
        `<article class="panel evidence-card"><span class="badge">${c.tag}</span><h3>${c.title}</h3><p>${c.text}</p><p class="caveat">${c.caveat}</p><div class="audit-refs">${c.refs.map(link).join("")}</div></article>`,
    )
    .join("");
}
function renderAudit() {
  $("audit-review-date").textContent = `Evidence checked ${reviewDate}.`;
  $("audit-list").innerHTML = audit
    .map(
      (a) =>
        `<article class="panel audit-item"><div><span class="verdict ${a.verdict}">${a.verdict}</span></div><div><h3>${a.title}</h3><div class="audit-body"><p class="before"><span>Original claim</span>${a.before}</p><p>${a.after}</p></div><div class="audit-refs">${a.refs.map(link).join("")}</div></div></article>`,
    )
    .join("");
  renderEvidence();
}

const calculatorFields =
  "#preset, #batch-size, #experiment-variable, #level-low, #level-high, #oil-tbsp, #sort, #spray-abv, #spray-volume, #vinegar-acid, [data-factor], [data-part]";
const calculatorDraft = workingDraft("deodorant", {
  state,
  fields: {} as Record<string, string>,
});
Object.assign(state, calculatorDraft.state);
window.addEventListener("cosmetics-draft-storage-error", () => {
  notify(
    "This tab’s drafts could not be kept in browser storage. Save or download your work before refreshing.",
    { persistent: true },
  );
});
$("deodorant-recipe-count").textContent = String(formulas.length);
initScreenNavigation();
initToolSwitcher();
renderChart();
renderDetail();
renderFactors();
renderControls();
restoreDraftFields(document, calculatorDraft.fields);
renderSpray();
renderBatch();
persistDraft("deodorant", document.body, () => ({
  state,
  fields: draftFields(document, calculatorFields),
}));

/** Keep each tool and its draft mounted after its first visit or transfer. */
function mountOnce<T>(init: () => T) {
  let mounted: { value: T } | undefined;
  return () => (mounted ??= { value: init() }).value;
}

const shared = { link, source, csvDownload, notify };
const prepareBatch: ReturnType<typeof initProduction>["loadFormula"] = (...args) =>
  production().loadFormula(...args);
const prepareFragranceBatch = (formula: Formula, batch: number, choice: RecipeFragranceChoice) =>
  prepareBatch(formula, batch, {}, choice);
const planComparison: ReturnType<typeof initExperiments>["loadFormula"] = (...args) =>
  experiments().loadFormula(...args);
const saveFormula: ReturnType<typeof initLibrary>["captureFormula"] = (...args) =>
  library().captureFormula(...args);
const editFormula: ReturnType<typeof initIngredients>["loadFormula"] = (...args) =>
  ingredientsUI().loadFormula(...args);
const openStudy: ReturnType<typeof initExperiments>["openSavedStudy"] = (id) =>
  experiments().openSavedStudy(id);

const experiments = mountOnce(() => initExperiments({ ...shared, prepareBatch }));
const production = mountOnce(() =>
  initProduction({ ...shared, planExperiments: planComparison, saveFormula }),
);
const ingredientsUI = mountOnce(() =>
  initIngredients({ ...shared, prepareBatch, planComparison, saveFormula }),
);
const library = mountOnce(() =>
  initLibrary({
    ...shared,
    prepareBatch,
    planComparison,
    editFormula,
    openRecord: (id) => production().openRecord(id),
    openStudy,
  }),
);
const cosmetics = mountOnce(() =>
  initCosmetics({
    ...shared,
    sendToProduction: prepareBatch,
    prepareFragranceBatch,
    saveFormula,
    editFormula,
  }),
);
const glossary = mountOnce(initGlossary);
const sourceBrowser = mountOnce(() => initSourceBrowser(allSources));
const mountView: Partial<Record<WorkspaceRoute, () => unknown>> = {
  start: mountOnce(() =>
    initStarter({
      link,
      notify,
      openRecord: (record) => production().openWorkingCopy(record),
      saveFormula,
      planComparison,
    }),
  ),
  lotions: cosmetics,
  balms: cosmetics,
  scents: mountOnce(() => initScents({ csvDownload })),
  ingredients: ingredientsUI,
  library: () => library().selectFromHash(),
  production: () => production().selectFromHash(),
  experiments,
  practice: mountOnce(() => initPractice(link)),
  glossary,
  audit: mountOnce(renderAudit),
  sources: sourceBrowser,
};
initHome({ openStudy, notify });
initWorkspaceNavigation({
  showView: view,
  focusDetail: focusResearchDetail,
  onNavigate: () => {
    if (!$("view-sources").hidden && workspaceRoute(location.hash) !== "sources")
      sourceBrowser().rememberPosition();
    if (location.hash !== toastRoute) hideToast();
  },
});
$("prepare-deodorant").addEventListener("click", () => {
  if (!validBatch) {
    notify("Correct the deodorant formula before preparing a record.", { persistent: true });
    return;
  }
  prepareBatch(currentDeodorantFormula(), state.batch);
});
function currentDeodorantFormula() {
  const formula = deodorantFormula(
    state.preset,
    required(validBatch).p,
    state.dirty
      ? "Adjusted " + required(formulas.find((f) => f.id === state.preset)).name
      : undefined,
  );
  formula.method +=
    " Mass conversion basis (g per US tbsp): " +
    ingredients.map((i) => `${i.name} ${state.factors[i.id]}`).join("; ") +
    (state.preset === "classic" ? `. Classic coconut oil assumption: ${state.oil} tbsp.` : ".") +
    " Spoon-based source measures use these assumptions; explicitly weighed source measures do not.";
  return formula;
}
refreshDeodorantFragrance = initRecipeFragrance(
  $("deodorant-fragrance"),
  () => validBatch && { formula: currentDeodorantFormula(), batch: state.batch },
  prepareFragranceBatch,
  link,
);
// Browser tool support is optional. It uses the same calculations as the interface.
const context = (
  document as Document & {
    modelContext?: {
      registerTool: (
        tool: {
          name: string;
          title: string;
          description: string;
          inputSchema: unknown;
          annotations: unknown;
          execute: (input: unknown) => unknown;
        },
        options: { signal: AbortSignal },
      ) => unknown;
    };
  }
).modelContext;
if (context?.registerTool) {
  registerPageLifecycle(window, (signal) => {
    try {
      Promise.resolve(
        context.registerTool(
          {
            name: "calculate_deodorant_batch",
            title: "Calculate a deodorant batch",
            description:
              "Read ingredient weights for an existing fragrance-free reference recipe without changing the page. Does not predict safety or performance.",
            inputSchema: {
              type: "object",
              properties: {
                formulaId: { type: "string", enum: formulas.map((f) => f.id) },
                batchGrams: { type: "number", minimum: 5, maximum: 500 },
              },
              required: ["formulaId", "batchGrams"],
              additionalProperties: false,
            },
            annotations: { readOnlyHint: true, untrustedContentHint: false },
            execute(input: unknown) {
              if (
                !input ||
                typeof input !== "object" ||
                Object.keys(input).some((k) => !["formulaId", "batchGrams"].includes(k))
              )
                throw new Error("Invalid batch request");
              const request = input as Record<string, unknown>;
              if (typeof request.formulaId !== "string" || typeof request.batchGrams !== "number")
                throw new Error("Invalid batch request");
              const w = weights(request.formulaId);
              return {
                formulaId: request.formulaId,
                batchGrams: request.batchGrams,
                grams: scale(w, request.batchGrams),
                percentages: normalize(w),
                assumptions: { ...state.factors },
                performance: "unvalidated",
              };
            },
          },
          { signal },
        ),
      ).catch(() => {});
    } catch {}
  });
}
