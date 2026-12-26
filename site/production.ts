import { recordDraftShape } from "./draft-shapes.ts";
import { workingDraft, persistDraft, queueDraftSave, draftNullable } from "./draft-state.ts";
import { workspaceKey, readWorkspace, recordArchive, same } from "./library-model.ts";
import {
  formulaChoices,
  onWorkspaceChange,
  workspaceChanged,
  libraryBasis,
  libraryHref,
  savedFormulaPlan,
} from "./workspace.ts";
import { profileMarkup } from "./ingredients.ts";
import { ingredientAdvice } from "./ingredient-model.ts";
import {
  screenNavigation,
  openScreen,
  revealScreen,
  updateScreenNavigation,
} from "./navigation.ts";
import { batchSummary } from "./batch-summary.ts";
import { weighingProgress } from "./weighing-model.ts";
import { readTabState, writeTabState, tabStorage, tabStateKey } from "./tab-state.ts";
import { navigationKey, productionRecordId } from "./navigation-model.ts";
import { glossaryLink } from "./glossary-data.ts";
import { downloadName } from "./download-name.ts";
import { scentReference } from "./scent-reference.ts";
import type { RecipeFragranceChoice } from "./recipe-fragrance-model.ts";
import type {
  BatchRecord,
  BatchSettings,
  Archive,
  FormulaItem,
  Formula,
  Fill,
  Notify,
  SharedViewOptions,
} from "./types.ts";
import { element, required, errorMessage, optionalNumber } from "./dom.ts";
import { batchExportRows, noteLabels, recordNoteLabel } from "./record-export.ts";
import { initPurchasePrices } from "./purchase-price-ui.ts";
import { purchaseNoteKey } from "./purchase-price.ts";
import { processMassLabels, processMasses, readProcessMass } from "./record-fields.ts";
import { useCategories, practiceFindings } from "./production-data.ts";
import { methodsFindings } from "./methods-data.ts";
import { actualComposition, preservativeCheck, summaryNumber } from "./methods-model.ts";
import {
  newRecord,
  nextBatchRecord,
  validateRecord,
  planBatch,
  fragranceFormula,
  isFragranceCarrier,
  fragranceTrials,
  weighingRows,
  checkFragrance,
  checkActualFragrance,
  formulationNotes,
  costEstimate,
  fillSummary,
  waterTopUp,
} from "./production-model.ts";
import {
  readArchive,
  saveArchive,
  restoreArchive,
  removeSavedRecord,
  withStorageLock,
} from "./storage.ts";

const $ = element;
const esc = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
const fmt = (n: number | null | undefined, d = 2) =>
  typeof n === "number" && Number.isFinite(n) ? n.toFixed(d) : "—";
const cash = (n: number | null | undefined) =>
  typeof n === "number" && Number.isFinite(n) ? "$" + n.toFixed(2) : "—";
const clone = <T>(value: T): T => structuredClone(value);
const storageKey = workspaceKey;
interface Draft {
  record: BatchRecord;
  dirty: boolean;
  savedVersion: BatchRecord | null;
}

export function initProduction({
  link,
  source,
  csvDownload,
  notify,
  planExperiments,
  saveFormula,
}: SharedViewOptions & {
  notify: Notify;
  saveFormula: (formula: Formula, batch: number, balanceId: string) => void;
  planExperiments: (formula: Formula, batch: number) => void;
}) {
  let refs = formulaChoices();
  const saved = new Map<string, BatchRecord>(),
    drafts = new Map<string, Draft>();
  const browser = { query: "", filter: "all", order: "date" };
  const viewKey = tabStateKey("production-weighing-view");
  const weighingView = readTabState(
    tabStorage(),
    viewKey,
    { details: false, scale: false },
    (value) => {
      const view = value as { details?: unknown; scale?: unknown } | null;
      return view && typeof view.details === "boolean" && typeof view.scale === "boolean"
        ? { details: view.details, scale: view.scale }
        : null;
    },
  );
  let purchaseHelper: ReturnType<typeof initPurchasePrices> | null = null;
  let record = newRecord(required(refs.find((f) => f.key === "balm-wax4"))),
    dirty = true,
    savedVersion: BatchRecord | null = null,
    valid: {
      plan: ReturnType<typeof planBatch>;
      items: ReturnType<typeof fragranceFormula>;
      rows: ReturnType<typeof weighingRows<FormulaItem>>;
    } | null = null,
    storageError = "",
    saving = false,
    removedFills: { index: number; fill: Fill }[] = [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const archive = recordArchive(readWorkspace(raw));
      for (const entry of archive.records) saved.set(entry.id, clone(entry));
      if (archive.active && saved.has(archive.active)) {
        record = clone(required(saved.get(archive.active)));
        savedVersion = clone(record);
        dirty = false;
      }
    }
  } catch (e) {
    storageError =
      "Saved records could not be read. Export a backup before replacing browser storage. " +
      errorMessage(e);
  }
  function field(
    key: keyof BatchSettings,
    label: string,
    min = 0,
    max = 10000,
    step: string | number = "any",
  ) {
    const optional = ["minimumWeight", "pHValue", "preservativeTemperature"].includes(key);
    return `<label class="field">${label}<input type="number" aria-label="${esc(label)}" ${optional ? "" : "required"} id="production-${key}" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${record.settings[key] ?? ""}"></label>`;
  }
  function categorySelect(value: string, attrs: string, blank = false) {
    return `<select ${attrs}>${blank ? '<option value="">Not documented</option>' : ""}${useCategories.map((c) => `<option value="${c.id}" ${c.id === value ? "selected" : ""}>${c.name}</option>`).join("")}</select>`;
  }
  function note(key: string, large = false) {
    const label = esc(recordNoteLabel(key, record));
    return `<label class="field">${label}${large ? `<textarea aria-label="${label}" rows="2" data-note="${esc(key)}" maxlength="10000">${esc(record.notes[key])}</textarea>` : `<input aria-label="${label}" type="${key === "date" ? "date" : "text"}" ${Object.hasOwn(processMassLabels, key) ? 'inputmode="decimal" aria-describedby="production-process-result"' : ""} data-note="${esc(key)}" value="${esc(record.notes[key])}" maxlength="10000">`}</label>`;
  }
  function additionalNotes() {
    const keys = Object.keys(record.notes).filter((key) => !Object.hasOwn(noteLabels, key));
    return keys.length
      ? `<h3>Additional notes</h3><div class="production-grid two">${keys.map((key) => note(key, true)).join("")}</div>`
      : "";
  }
  function material(id: string) {
    return record.materials[id] || (record.materials[id] = { lot: "", actual: null, price: null });
  }
  function materialName(id: string) {
    return (
      record.formula.items.find((i) => i.id === id)?.name ||
      record.oils.find((i) => i.id === id)?.name ||
      "Recorded material " + id
    );
  }
  function outsideRows() {
    const ids = new Set(required(valid).rows.map((i) => i.id));
    return Object.entries(record.materials).filter(
      ([id, m]) => !ids.has(id) && (m.actual !== null || m.price !== null || m.lot.trim() !== ""),
    );
  }
  function remember() {
    drafts.set(record.id, { record: clone(record), dirty, savedVersion: clone(savedVersion) });
  }
  function status() {
    $("production-save-status").textContent = dirty ? "Unsaved record" : "Saved on this browser";
    $("production-save-status").className = "badge " + (dirty ? "" : "saved");
    $("production-storage-message").textContent = storageError;
    const conflict = savedVersion !== null && !same(savedVersion, saved.get(record.id));
    $("production-conflict").hidden = !conflict;
    $("production-conflict-message").textContent = saved.has(record.id)
      ? "The saved record changed in another tab. Your entries are still here."
      : "The saved record was removed in another tab. Your entries are still here.";
    $("production-resolve-conflict").textContent = saved.has(record.id)
      ? "Keep draft & open saved copy"
      : "Keep as a new record";
    $<HTMLButtonElement>("production-resolve-conflict").disabled = saving;
    $<HTMLInputElement>("production-archive").disabled = saved.size === 0 && !storageError;
    $<HTMLButtonElement>("production-remove").disabled = !saved.has(record.id) || saving;
    $<HTMLButtonElement>("production-save").disabled = !valid || saving;
  }
  function options() {
    const all = new Map<string, Draft>(
      [...saved].map(([id, r]) => [id, { record: r, dirty: false, savedVersion: r }]),
    );
    for (const [id, r] of drafts) all.set(id, r);
    all.set(record.id, { record, dirty, savedVersion });
    overview();
    const query = $<HTMLInputElement>("production-batch-search").value.trim().toLowerCase();
    const filter = $<HTMLSelectElement>("production-batch-filter").value;
    const order = $<HTMLSelectElement>("production-batch-sort").value;
    const entries = [...all].reverse().filter(([id, entry]) => {
      if (filter === "saved" && !saved.has(id)) return false;
      if (filter === "drafts" && !entry.dirty) return false;
      return [
        entry.record.notes.batchId,
        entry.record.formula.name,
        entry.record.notes.date,
        entry.record.notes.operator,
        entry.record.notes.observations,
      ].some((value) => value?.toLowerCase().includes(query));
    });
    if (order === "date")
      entries.sort((a, b) => b[1].record.notes.date.localeCompare(a[1].record.notes.date));
    else if (order === "name")
      entries.sort((a, b) =>
        (a[1].record.notes.batchId || a[1].record.formula.name).localeCompare(
          b[1].record.notes.batchId || b[1].record.formula.name,
        ),
      );
    const total = `${all.size} ${all.size === 1 ? "batch" : "batches"}`;
    $("production-batch-count").textContent =
      entries.length === all.size ? total : `${entries.length} of ${total}`;
    $("production-current-name").textContent = record.notes.batchId || "Untitled batch";
    $("production-current-formula").textContent =
      `${record.formula.name} · ${record.notes.date || "No date"}`;
    $("production-batch-list").innerHTML = entries.length
      ? entries
          .map(([id, entry]) => {
            const r = entry.record;
            let grams: string;
            try {
              grams = `${fmt(planBatch(r.settings).batch)} g planned`;
            } catch {
              grams = "Batch plan needs attention";
            }
            const measured = Object.values(r.materials).filter(
              (material) => material.actual !== null,
            ).length;
            const state = entry.dirty ? (saved.has(id) ? "Unsaved changes" : "Draft") : "Saved";
            return `<article class="record-card ${id === record.id ? "current" : ""}">
              <div class="record-description">
                <div class="record-status"><span class="badge ${entry.dirty ? "" : "saved"}">${state}</span>${id === record.id ? '<span class="caption">Currently open</span>' : ""}</div>
                <h3>${esc(r.notes.batchId || "Untitled batch")}</h3>
                <p>${esc(r.formula.name)}</p>
                ${r.notes.observations ? `<p class="caption batch-preview">${esc(r.notes.observations)}</p>` : ""}
              </div>
              <dl class="record-card-details">
                <div><dt>Date</dt><dd>${esc(r.notes.date || "Not entered")}</dd></div>
                <div><dt>Batch</dt><dd>${grams}</dd></div>
                <div><dt>Weights</dt><dd>${measured} recorded</dd></div>
              </dl>
              <button class="button" data-open-batch="${esc(id)}" aria-label="Open record: ${esc(r.notes.batchId || r.formula.name)}">Open record →</button>
            </article>`;
          })
          .join("")
      : '<div class="empty-state"><p>No batches match these filters.</p><button class="button" data-clear-batches>Clear filters</button></div>';
  }

  function refreshSaved(archive: Archive) {
    saved.clear();
    for (const entry of archive.records) saved.set(entry.id, clone(entry));
  }
  function batchHref(path: string) {
    return `#${path}/${record.id}`;
  }
  function recordLinks() {
    $<HTMLAnchorElement>("production-browser-files").href = batchHref("production/files");
    const nav = required($("view-production").querySelector<HTMLElement>(".page-screens"));
    const select = required(nav.querySelector<HTMLSelectElement>("select"));
    for (const link of nav.querySelectorAll<HTMLAnchorElement>("a[data-screen-target]")) {
      const path = navigationKey(link.hash);
      if (path === "production/batches") continue;
      const option = [...select.options].find((item) => item.value === link.hash);
      link.hash = batchHref(path);
      if (option) option.value = link.hash;
    }
  }
  function overview() {
    const summary = batchSummary(record),
      weights = summary.ingredients.value?.weights;
    const metric = (title: string, value: string, detail: string, path: string) =>
      `<a class="panel batch-metric" href="${batchHref(path)}"><span>${title}</span><strong>${value}</strong><small>${detail} →</small></a>`;
    const weightsDetail = !weights
      ? "Review ingredients"
      : weights.unplanned.length
        ? "Includes ingredients outside this plan"
        : weights.complete
          ? "All ingredient weights entered"
          : weights.missing === 0 && weights.mass === 0
            ? "All weights are zero; check entries"
            : `${weights.known} of ${weights.known + weights.missing} weights entered`;
    const filled = summary.fills.value;
    const metrics = [
      metric(
        "Planned starting batch",
        summary.plan.value ? `${fmt(summary.plan.value.batch)} g` : "Needs attention",
        summary.plan.value ? `${record.settings.units} containers planned` : "Review batch size",
        "production/plan",
      ),
      metric(
        "Weighed ingredients",
        weights && (weights.known || weights.unplanned.length)
          ? `${fmt(weights.mass)} g`
          : summary.ingredients.error
            ? "Needs attention"
            : "Not entered",
        weightsDetail,
        "production/weighing",
      ),
      metric(
        "Recovered batch",
        summary.recovered.value !== null
          ? `${fmt(summary.recovered.value)} g`
          : summary.recovered.error
            ? "Needs attention"
            : "Not entered",
        "After making, before filling",
        "production/process",
      ),
      metric(
        "Filled containers",
        filled ? `${filled.nets.length}` : "Needs attention",
        filled?.nets.length
          ? `${fmt(filled.total)} g total net fill`
          : "Enter tare and gross weights",
        "production/process",
      ),
    ].join("");
    const rows = summary.ingredients.value?.rows;
    const table = rows
      ? `<div class="production-table-scroll" role="region" aria-label="Planned and recorded ingredients" tabindex="0"><table><thead><tr><th>Ingredient</th><th class="number">Planned %</th><th class="number">Target (g)</th><th class="number">Weighed (g)</th><th class="number">Weighed %</th><th>Supplier / lot</th></tr></thead><tbody>${rows.map((row) => `<tr><th scope="row">${esc(row.name)}</th><td class="number">${fmt(row.percent, 4)}</td><td class="number">${fmt(row.target, 4)}</td><td class="number">${row.actual === null ? "Not entered" : fmt(row.actual, 4)}</td><td class="number">${fmt(row.actualPercent, 4)}</td><td>${esc(row.lot || "Not entered")}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="error">${esc(summary.ingredients.error)}</p>`;
    const unplanned = weights?.unplanned.length
      ? `<p class="note">Also recorded outside this plan: ${weights.unplanned.map((row) => `${esc(materialName(row.id))} (${fmt(row.actual)} g)`).join(", ")}. <a href="${batchHref("production/weighing")}">Review weights</a>.</p>`
      : "";
    const notes = Object.entries(record.notes).filter(
      ([key, value]) =>
        !["batchId", "date", "bulkYield", "observations"].includes(key) && value.trim(),
    );
    $("production-overview").innerHTML =
      `<div class="section-title"><h2>Batch overview</h2><a class="button" href="${batchHref("production/plan")}">Edit batch plan</a></div><div class="batch-summary-metrics">${metrics}</div>
      <section class="panel production-panel"><div class="panel-heading"><h3>Observations</h3><a href="${batchHref("production/process")}">${record.notes.observations?.trim() ? "Edit notes" : "Add notes"} →</a></div><p class="batch-note-text">${esc(record.notes.observations?.trim() || "No observations recorded yet.")}</p>${notes.length ? `<details><summary>More recorded notes (${notes.length})</summary><dl class="batch-notes">${notes.map(([key, value]) => `<div><dt>${esc(recordNoteLabel(key, record))}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></details>` : ""}</section>
      <section class="panel production-panel"><div class="panel-heading"><h3>Ingredients in this batch</h3><a href="${batchHref("production/weighing")}">Enter weights →</a></div>${summary.plan.error ? `<p class="error">${esc(summary.plan.error)}</p>` : ""}${table}${unplanned}<p class="caption">${weights?.complete ? "Weighed percentages use all entered ingredient weights, before processing losses." : "Weighed percentages appear once all planned ingredients have weights and no extra ingredients remain."}</p></section>
      ${summary.recovered.error || summary.fills.error ? `<p class="error">${esc(summary.recovered.error || summary.fills.error)} <a href="${batchHref("production/process")}">Review making notes and fills</a>.</p>` : ""}`;
  }
  function validateWorkingRecord(value = record) {
    try {
      return validateRecord(value);
    } catch (error) {
      const input = [
        ...$("view-production").querySelectorAll<HTMLElement>(
          "input:invalid, textarea:invalid, select:invalid",
        ),
      ].find((candidate) => !candidate.closest("#production-purchase-helper"));
      if (input) {
        revealScreen(input);
        for (let parent = input.parentElement; parent; parent = parent.parentElement)
          if (parent instanceof HTMLDetailsElement) parent.open = true;
        input.focus({ preventScroll: true });
        input.scrollIntoView({ block: "center", behavior: "instant" });
      }
      throw error;
    }
  }
  function render() {
    purchaseHelper?.remember();
    purchaseHelper = null;
    refs = formulaChoices();
    removedFills = [];
    const knownRef = refs.find(
      (f) =>
        (f.key === record.formula.key || f.key === record.formula.libraryRef?.versionId) &&
        JSON.stringify(f.items) === JSON.stringify(record.formula.items),
    );
    $("view-production").innerHTML = `
      <div class="page-title production-records">
        <div class="record-heading">
          <div class="record-status"><a href="#production/batches">← All batches</a><span class="badge" id="production-save-status"></span></div>
          <h1><span class="batch-index-heading">Batch records</span><span id="production-current-name"></span></h1>
          <p class="batch-index-heading">Plan quantities, record actual weights, and track costs and yield.</p>
          <p id="production-current-formula"></p>
        </div>
        <div class="button-row">
          <button class="button primary" id="production-save">Save record</button>
          <details class="record-actions">
            <summary>More actions</summary>
            <div class="record-actions-menu">
              <div class="button-row"><button class="button" id="production-new">New record</button><button class="button" id="production-copy">Copy record</button><button class="button" id="production-remove">Remove saved copy</button></div>
              <p class="caption">New record clears measurements and lots. Copy record keeps all entries.</p>
            </div>
          </details>
        </div>
      </div>
      ${screenNavigation("Batch record screens", [
        ["production-batches", "All batches"],
        ["production-overview", "Overview"],
        ["production-recipe", "Batch plan"],
        ["production-weigh", "Weigh ingredients"],
        ["production-fragrance", "Fragrance"],
        ["production-costs", "Costs"],
        ["production-process", "Making notes & fills"],
        ["production-files", "Files"],
      ])}
      <p class="error" id="production-storage-message" role="status"></p><div id="production-conflict" class="note draft-conflict" role="status" hidden><p id="production-conflict-message"></p><button class="button" id="production-resolve-conflict"></button></div><div id="production-calculation-error" class="note" role="status" hidden><p id="production-calculation-message"></p><button class="button" id="production-review-inputs">Review inputs</button></div>
      <section class="panel production-panel" id="production-batches">
        <div class="panel-heading">
          <div class="batch-list-heading"><h2>Your batches</h2><span class="caption" id="production-batch-count" role="status"></span></div>
          <div class="button-row"><button class="button primary" id="production-browser-new">New batch</button><a class="button" id="production-browser-files" href="${batchHref("production/files")}">Import or download</a></div>
        </div>
        <div class="production-grid three">
          <label class="field">Search batches<input type="search" id="production-batch-search" placeholder="Name, recipe, date, or notes" maxlength="300"></label>
          <label class="field">Show<select id="production-batch-filter"><option value="all">Saved and drafts</option><option value="saved">Saved batches</option><option value="drafts">Unsaved drafts and changes</option></select></label>
          <label class="field">Sort<select id="production-batch-sort"><option value="date">Newest batch date</option><option value="opened">Most recently started</option><option value="name">Batch name</option></select></label>
        </div>
        <div class="batch-list" id="production-batch-list"></div>
        <p class="caption">Drafts stay in this tab through refresh. Save records to share them with other tabs and include them in backups.</p>
      </section>
      <section id="production-overview" aria-label="Batch overview"></section>
      <div class="panel production-panel production-reference page-section" id="production-recipe"><div class="panel-heading"><h2>Recipe and batch details</h2><div class="button-row"><button class="button" id="production-library">Save base formula</button><button class="button" id="production-experiment">Plan a comparison</button><a href="#practice">Research &amp; practice ↗</a></div></div><div class="production-grid two"><label class="field">Load a formula<select aria-label="Load a formula" id="production-reference"><option value="">${knownRef ? "Choose a new reference" : "Current transferred / imported formula"}</option>${refs.map((f) => `<option value="${f.key}" ${knownRef?.key === f.key ? "selected" : ""}>${f.category} · ${esc(f.choiceLabel ?? f.name)}</option>`).join("")}</select></label><div><p class="production-formula-name">${esc(record.formula.name)}</p>${record.formula.libraryRef ? `<p class="caption"><a href="${libraryHref(record.formula)}">${esc(libraryBasis(record.formula))}</a></p>` : ""}<p class="caption">${source(record.formula.source) ? link(record.formula.source) : "Working formula"}</p></div></div><div class="production-grid four">${["batchId", "version", "date", "operator"].map((k) => note(k)).join("")}</div><details class="reference-notes"><summary>Recipe notes and method</summary><p class="caption" id="production-provenance">${esc(record.formula.method)}</p></details><details id="production-origin"><summary>Ingredient origin and processing</summary><div id="production-origin-result"></div></details></div>
      <div class="panel production-panel" id="production-plan" data-page-section><div class="panel-heading"><h2>Batch size and filling plan</h2><span class="badge">BATCH PLAN</span></div><div class="production-grid three">${field("units", "Planned containers", 1, 1000, 1)}${field("fill", "Product per container (g)", 0.1, 5000)}${field("extra", "Extra fill per container (g)", 0, 1000)}${field("retain", "Sample to keep (g)", 0, 10000)}${field("loss", "Expected loss when transferring (%)", 0, 90)}</div><div class="production-budget" id="production-budget" aria-live="polite"></div><p class="caption">Includes fills, kept samples, and expected losses. <a href="#practice/calculations">Calculation notes</a>.</p></div>
      <div class="panel production-panel" id="production-weigh" data-page-section>
        <div class="weighing-progress">
          <div><h2>Weigh ingredients</h2><p id="production-weighing-progress" class="caption" role="status"></p></div>
          <button class="button" id="production-next-weight">Next missing weight</button>
        </div>
        <div class="weighing-track" id="production-weighing-track" role="progressbar" aria-label="Ingredient weights entered" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"><span></span></div>
        <div class="weighing-tools">
          <details class="reference-notes weighing-scale-settings" id="production-scale-settings" ${weighingView.scale ? "open" : ""}>
            <summary>Scale settings <span id="production-scale-step"></span></summary>
            <div class="production-grid two">${field("resolution", "Smallest scale display step (g)", 0.0001, 10)}${field("tolerance", "Rounding limit (%)", 0.01, 100)}${field("minimumWeight", "Documented minimum weight (g) · optional", 0.0001, 5000)}${note("scaleMinimumDocument")}</div>
            <p id="production-scale-summary" class="caption"></p>
          </details>
          <label class="weighing-details-toggle"><input id="production-weighing-details" type="checkbox" ${weighingView.details ? "checked" : ""}>Show calculation details</label>
        </div>
        <div id="production-formulation-notes" class="note"></div><div id="production-weights"></div><div id="production-outside-weights"></div><div id="production-actual" aria-live="polite"></div><p class="caption">For flagged amounts, use a suitable scale or a larger batch. ${glossaryLink("rounding-bound", "About rounding")} · <a href="#practice/calculations">Weighing calculations</a>.</p></div>
      <div class="panel production-panel" id="production-material-window" data-page-section ${record.formula.category === "lotion" ? "" : "hidden"}><div class="panel-heading"><h2>Preservative checks</h2><span class="badge">DOSE / pH / TEMPERATURE</span></div><p class="caption">Check the exact preservative blend against supplier and recipe guidance. Matching ranges does not establish preservation. <a href="#practice/production">Testing notes</a>.</p><div class="production-grid three">${field("pHValue", "Measured pH", 0, 14)}${field("preservativeTemperature", "Preservative addition temperature (°C)", -20, 150)}${note("preservativeDocument")}</div><div id="production-material-check" aria-live="polite"></div></div>
      <details class="panel production-details" id="production-fragrance" data-page-section>
        <summary><span>Fragrance variation</span><span class="caption">Concentrations and supplier limits</span></summary>
        <div class="details-body">
          <p>Fragrance oil or essential oil replaces an equal weight of carrier oil. Record the exact material and use category. <a href="#practice/scents">Fragrance and skin guidance</a> · <a href="#scents/planner">Plan a blend in Scent studio</a>.</p>
          <div class="production-grid three">${field("eo", "Total added fragrance (% of finished batch)", 0, 100)}
            <label class="field">Replaces carrier oil<select aria-label="Replaces carrier oil" id="production-replacement">${record.formula.items
              .filter(isFragranceCarrier)
              .map(
                (i) =>
                  `<option value="${i.id}" ${i.id === record.replacement ? "selected" : ""}>${esc(i.name)}</option>`,
              )
              .join("")}</select></label>
            <label class="field">Intended use${categorySelect(record.category, 'id="production-category" aria-label="Intended use"')}</label>
          </div>
          <div class="production-oils">${record.oils
            .map(
              (o, n) => `<div class="production-oil"><h3>Fragrance material ${n + 1}</h3>
            <div class="production-grid two">
              <label class="field">Material ${n + 1} identity<input data-oil="${n}" data-key="name" value="${esc(o.name)}" maxlength="2000"></label>
              <label class="field">Material ${n + 1} share of blend (%)<input data-oil="${n}" data-key="share" type="number" min="0" max="100" step="any" value="${o.share}"></label>
              <label class="field">Material ${n + 1} documented maximum in finished product (%)<input data-oil="${n}" data-key="limit" type="number" min="0" max="100" step="any" value="${o.limit ?? ""}"></label>
              <label class="field">Material ${n + 1} document use category${categorySelect(o.docCategory, `aria-label="Material ${n + 1} document use category" data-oil="${n}" data-key="docCategory"`, true)}</label>
              <label class="field full">Material ${n + 1} document reference / amendment / revision<input data-oil="${n}" data-key="document" value="${esc(o.document)}" maxlength="2000"></label></div></div>`,
            )
            .join("")}</div>
          <details class="production-constituents"><summary>Restricted constituents (when applicable)</summary>
            <p class="caption">Use supplier analysis for these lots, or documented upper estimates. Blank means unknown; enter 0 only with evidence. ${glossaryLink("constituent", "About constituents")}. These rows cover the entered fragrance materials.</p>
            ${record.constituents.map((c, n) => `<div class="production-oil"><div class="production-grid three"><label class="field">Constituent ${n + 1} name<input data-constituent="${n}" data-key="name" value="${esc(c.name)}" maxlength="2000"></label>${record.oils.map((o, k) => `<label class="field">Constituent ${n + 1} in material ${k + 1} (% of supplied material)<input data-constituent="${n}" data-fraction="${o.id}" type="number" min="0" max="100" step="any" value="${c.fractions[o.id] ?? ""}"></label>`).join("")}<label class="field">Constituent ${n + 1} finished-product limit (%)<input data-constituent="${n}" data-key="limit" type="number" min="0" max="100" step="any" value="${c.limit ?? ""}"></label><label class="field">Constituent ${n + 1} document category${categorySelect(c.docCategory, `aria-label="Constituent ${n + 1} document category" data-constituent="${n}" data-key="docCategory"`, true)}</label><label class="field full">Constituent ${n + 1} document / analysis reference<input data-constituent="${n}" data-key="document" value="${esc(c.document)}" maxlength="2000"></label></div></div>`).join("")}</details>
          <div id="production-fragrance-trials"></div>
          <div id="production-fragrance-check" aria-live="polite"></div>
          <p class="caption">Check the exact blend and other formula ingredients for contributions to restricted constituents. Individual limits for the materials alone can miss shared restrictions. ${glossaryLink("ifra", "About IFRA categories")}.</p>
        </div>
      </details>
      <details class="panel production-details" id="production-costs" data-page-section><summary><span>Cost worksheet</span><span class="caption">USD · planned ingredients, packaging, and labor</span></summary><div class="details-body"><p class="caption">Enter ingredient prices per kilogram, including delivery. Blank means unknown; 0 means free or excluded.</p><div id="production-ingredient-costs"></div><div id="production-purchase-helper"></div><div class="production-grid four">${field("packaging", "Packaging cost per container ($)", 0, 1e9)}${field("minutes", "Hands-on labor (minutes)", 0, 1e9)}${field("hourly", "Labor rate ($ / hour)", 0, 1e9)}${field("overhead", "Other batch costs ($)", 0, 1e9)}</div><div id="production-cost-result" aria-live="polite"></div><p class="caption">Add testing, rejects, and selling fees under Other batch costs. The total is divided by planned containers.</p></div></details>
      <details class="panel production-details" id="production-process" data-page-section><summary><span>Process notes</span><span class="caption">Equipment, temperatures, and observations</span></summary><div class="details-body"><div class="production-grid two">${["methodVersion", "equipment", "cleaning", "mixing", "temperatures", "cooling", "pH", "pHMethod", "packagingLot", "retainedSample", "oilStorage", "policy", "assessment", "observations", "comparisonProtocol"].map((k) => note(k, true)).join("")}</div>${additionalNotes()}<p class="caption">Record changes to the method. For evaporated water, weigh the same container before and after heating, with no additions between readings.</p><div class="production-grid four">${["waterBefore", "waterAfter", "waterAdded", "bulkYield"].map((k) => note(k)).join("")}</div><div id="production-process-result" aria-live="polite"></div><p class="caption"><a href="#practice/production">Production and testing research</a>.</p></div></details>
      <details class="panel production-details" id="production-fills" data-page-section><summary><span>Measured container fills</span><span class="caption">Empty and filled container weights</span></summary><div class="details-body"><p class="caption">Enter empty and filled weights; amounts below your target are flagged. ${glossaryLink("tare", "About net weight")}.</p><div id="production-fill-rows"></div><div class="button-row"><button class="button" id="production-add-fill">Add container reading</button><button class="button" id="production-undo-fill" hidden>Undo last removal</button></div><div id="production-fill-result" aria-live="polite"></div></div></details>
      <div class="panel production-panel production-export page-section" id="production-files"><div class="panel-heading"><h2>Downloads and import</h2><span class="badge">FILES</span></div><div class="button-row"><button class="button" id="production-archive">Download all saved records</button><button class="button" id="production-export-json">Download batch JSON</button><button class="button" id="production-export-csv">Download weighing CSV</button><button class="button" id="production-print">Print batch record</button><label class="button file-button">Import record JSON<input id="production-import" type="file" accept=".json,application/json"></label><label class="button file-button">Restore saved archive<input id="production-restore" type="file" accept=".json,application/json"></label></div><p class="caption">${glossaryLink("json", "JSON")} keeps the full record; ${glossaryLink("csv", "CSV")} opens in a spreadsheet. Import makes an unsaved copy. Restoring an archive adds saved records and checks for conflicts.</p></div><div id="production-print-record" class="print-only"></div>`;
    queueDraftSave();
    bind();
    recordLinks();
    options();
    status();
    updateScreenNavigation($("view-production"));
    renderFills();
    calculate();
    purchaseHelper = initPurchasePrices({
      draftKey: record.id,
      getItems: () => valid?.items ?? [...record.formula.items, ...record.oils],
      getPrevious: (id) => record.notes[purchaseNoteKey(id)] ?? "",
      apply: (id, price, purchaseNote) => {
        if (!valid?.items.some((item) => item.id === id))
          throw new Error("Choose an ingredient in this record.");
        material(id).price = price;
        record.notes[purchaseNoteKey(id)] = purchaseNote;
        const input = required(
          $("production-ingredient-costs").querySelector<HTMLInputElement>(
            `[data-material="${CSS.escape(id)}"][data-key="price"]`,
          ),
        );
        input.value = String(price);
        input.setCustomValidity("");
        update();
        costResult();
      },
    });
  }
  function update() {
    dirty = true;
    status();
    options();
  }
  function bind() {
    const root = $("view-production");
    $("production-weighing-details").addEventListener("change", (event) => {
      weighingView.details = (event.currentTarget as HTMLInputElement).checked;
      $("production-weights")
        .querySelector(".weighing-scroll")
        ?.classList.toggle("show-details", weighingView.details);
      writeTabState(tabStorage(), viewKey, weighingView);
    });
    $("production-scale-settings").addEventListener("toggle", (event) => {
      weighingView.scale = (event.currentTarget as HTMLDetailsElement).open;
      writeTabState(tabStorage(), viewKey, weighingView);
    });
    $("production-next-weight").addEventListener("click", () => {
      if (!valid) return;
      const next = weighingProgress(valid.rows, record.materials).next;
      if (!next) return;
      const input = $("production-weights").querySelector<HTMLInputElement>(
        `[data-material="${CSS.escape(next)}"][data-key="actual"]`,
      );
      input?.focus({ preventScroll: true });
      input?.select();
      input?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    $("production-resolve-conflict").addEventListener("click", () => {
      try {
        refreshSaved(recordArchive(readWorkspace(localStorage.getItem(storageKey))));
        const latest = saved.get(record.id);
        if (!savedVersion || same(savedVersion, latest)) {
          status();
          return;
        }
        const copy = clone(record);
        copy.id = newRecord(record.formula).id;
        drafts.delete(record.id);
        drafts.set(copy.id, { record: copy, dirty: true, savedVersion: null });
        record = clone(latest ?? copy);
        savedVersion = clone(latest ?? null);
        dirty = !latest;
        render();
        openScreen("production-overview");
        notify(
          latest
            ? "Saved copy opened. Your earlier entries are kept as a separate unsaved batch."
            : "Your entries are kept as a new record. Save it when ready.",
        );
      } catch (error) {
        notify(errorMessage(error), { persistent: true });
      }
    });
    root.querySelectorAll<HTMLInputElement>("[data-setting]").forEach((e) =>
      e.addEventListener("input", () => {
        const key = required(e.dataset.setting) as keyof BatchSettings;
        if (key === "minimumWeight" || key === "pHValue" || key === "preservativeTemperature")
          record.settings[key] = optionalNumber(e);
        else record.settings[key] = e.valueAsNumber;
        update();
        calculate();
      }),
    );
    root.querySelectorAll<HTMLInputElement>("[data-note]").forEach((e) =>
      e.addEventListener("input", () => {
        record.notes[required(e.dataset.note)] = e.value;
        update();
        processResult();
        materialWindowResult();
        scaleResult();
      }),
    );
    root.querySelectorAll<HTMLInputElement>("[data-oil],[data-constituent]").forEach((e) =>
      e.addEventListener("input", () => {
        const c =
          e.dataset.oil !== undefined
            ? record.oils[+e.dataset.oil]
            : record.constituents[+required(e.dataset.constituent)];
        const key = required(e.dataset.key);
        if (e.dataset.fraction && "fractions" in c)
          c.fractions[e.dataset.fraction] = optionalNumber(e);
        else if (key === "limit") c.limit = optionalNumber(e);
        else if (key === "share" && "share" in c) c.share = e.valueAsNumber;
        else if (key === "name" || key === "document" || key === "docCategory") c[key] = e.value;
        update();
        calculate();
      }),
    );
    $("production-replacement").addEventListener("change", (e) => {
      record.replacement = (e.currentTarget as HTMLInputElement).value;
      update();
      calculate();
    });
    $("production-category").addEventListener("change", (e) => {
      record.category = (e.currentTarget as HTMLInputElement).value;
      update();
      calculate();
    });
    $("production-fragrance-trials").addEventListener("click", (event) => {
      const button =
        event.target instanceof Element
          ? event.target.closest<HTMLButtonElement>("button[data-fragrance-trial]")
          : null;
      if (!button || button.disabled) return;
      const input = $<HTMLInputElement>("production-eo");
      input.value = required(button.dataset.fragranceTrial);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
    $("production-reference").addEventListener("change", (e) => {
      const f = refs.find((f) => f.key === (e.currentTarget as HTMLInputElement).value);
      if (f) {
        loadFormula(f, savedFormulaPlan(f)?.batch);
        $("production-reference").focus({ preventScroll: true });
      }
    });
    for (const [id, key] of [
      ["production-batch-search", "query"],
      ["production-batch-filter", "filter"],
      ["production-batch-sort", "order"],
    ] as const) {
      const input = $<HTMLInputElement | HTMLSelectElement>(id);
      input.value = browser[key];
      input.addEventListener("input", () => {
        browser[key] = input.value;
        options();
      });
    }
    $("production-batch-list").addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("[data-clear-batches]")) {
        browser.query = "";
        browser.filter = "all";
        $<HTMLInputElement>("production-batch-search").value = "";
        $<HTMLSelectElement>("production-batch-filter").value = "all";
        options();
        $("production-batch-search").focus({ preventScroll: true });
        return;
      }
      const id = event.target.closest<HTMLElement>("[data-open-batch]")?.dataset.openBatch;
      if (id) openRecord(id);
    });
    $("production-review-inputs").addEventListener("click", () => {
      const input = [
        ...$("view-production").querySelectorAll<HTMLElement>(
          "input:invalid, textarea:invalid, select:invalid",
        ),
      ].find((el) => !el.closest("#production-purchase-helper"));
      if (input) {
        revealScreen(input);
        for (let parent = input.parentElement; parent; parent = parent.parentElement)
          if (parent instanceof HTMLDetailsElement) parent.open = true;
        input.focus({ preventScroll: true });
        input.scrollIntoView({ block: "center", behavior: "instant" });
      } else openScreen("production-recipe");
    });
    $("production-browser-new").addEventListener("click", () => $("production-new").click());
    $("production-library").addEventListener("click", () => {
      const balance =
        record.formula.category === "lotion" && record.formula.items.some((i) => i.id === "water")
          ? "water"
          : record.formula.replacement;
      saveFormula(clone(record.formula), valid ? Math.min(5000, valid.plan.batch) : 30, balance);
    });
    $("production-experiment").addEventListener("click", () => {
      if (valid) {
        const formula = {
          ...record.formula,
          items: record.formula.items.map((i) => ({
            ...i,
            percent: required(valid).items.find((r) => r.id === i.id)?.percent || 0,
          })),
        };
        if (record.settings.eo > 0) {
          notify(
            "Use a fragrance-free base for repeated ingredient comparisons; fragrance variations remain in the batch record.",
          );
          return;
        }
        planExperiments(
          formula,
          required(valid).plan.batch <= 500 ? required(valid).plan.batch : 30,
        );
      }
    });
    $("production-new").addEventListener("click", () => {
      remember();
      record = nextBatchRecord(record);
      savedVersion = null;
      dirty = true;
      render();
      openScreen("production-recipe");
      $("view-production")
        .querySelector<HTMLInputElement>("[data-note='batchId']")
        ?.focus({ preventScroll: true });
      notify(
        "New record opened with the same batch setup. Measurements and material lots are blank.",
      );
    });
    $("production-copy").addEventListener("click", () => {
      remember();
      record = clone(record);
      record.id = newRecord(record.formula).id;
      savedVersion = null;
      dirty = true;
      render();
      openScreen("production-recipe");
      $("view-production")
        .querySelector<HTMLInputElement>("[data-note='batchId']")
        ?.focus({ preventScroll: true });
      notify("Record copied with its measurements.");
    });
    $("production-remove").addEventListener("click", async () => {
      const previous = savedVersion;
      if (!previous) return;
      try {
        saving = true;
        status();
        const next = await withStorageLock(storageKey, () =>
          removeSavedRecord(localStorage, storageKey, previous),
        );
        refreshSaved(next);
        workspaceChanged();
        const working =
          record.id === previous.id ? record : (drafts.get(previous.id)?.record ?? previous);
        const copy = clone(working);
        copy.id = newRecord(copy.formula).id;
        drafts.delete(previous.id);
        drafts.set(copy.id, { record: copy, dirty: true, savedVersion: null });
        if (record.id === previous.id) {
          record = copy;
          dirty = true;
          savedVersion = null;
          recordLinks();
          if (productionRecordId(location.hash) === previous.id)
            history.replaceState(null, "", batchHref(navigationKey(location.hash)));
        }
        options();
        notify("Saved copy removed. Its working draft remains available.");
      } catch (error) {
        notify("Saved copy was not removed: " + errorMessage(error), { persistent: true });
      } finally {
        saving = false;
        status();
      }
    });
    $("production-archive").addEventListener("click", () => {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw === null) throw new Error("No saved archive exists.");
        download(
          downloadName("saved-batch-archive", [new Date().toISOString().slice(0, 10)], "json"),
          storageError ? raw : JSON.stringify(recordArchive(readWorkspace(raw)), null, 2),
          "application/json",
        );
        notify("Saved archive downloaded. Use Restore saved archive to load it.");
      } catch (e) {
        notify("Archive backup failed: " + errorMessage(e), { persistent: true });
      }
    });
    $("production-save").addEventListener("click", async () => {
      try {
        if (storageError)
          throw new Error(
            "Existing storage could not be read; export this record as JSON instead.",
          );
        const snapshot = clone(record);
        const expected = clone(savedVersion);
        validateWorkingRecord(snapshot);
        saving = true;
        status();
        const next = await withStorageLock(storageKey, () =>
          saveArchive(localStorage, storageKey, snapshot, expected),
        );
        refreshSaved(next);
        workspaceChanged();
        if (record.id === snapshot.id) {
          savedVersion = clone(snapshot);
          if (JSON.stringify(record) === JSON.stringify(snapshot)) dirty = false;
        }
        const draft = drafts.get(snapshot.id);
        drafts.set(snapshot.id, {
          record: clone(draft?.record ?? snapshot),
          dirty: draft ? JSON.stringify(draft.record) !== JSON.stringify(snapshot) : false,
          savedVersion: clone(snapshot),
        });
        remember();
        options();
        status();
        notify("Batch record saved on this browser.");
      } catch (e) {
        notify("Record was not saved: " + errorMessage(e), { persistent: true });
      } finally {
        saving = false;
        status();
      }
    });
    $("production-export-json").addEventListener("click", () => {
      try {
        validateWorkingRecord();
        download(recordFilename("json"), JSON.stringify(record, null, 2), "application/json");
        notify("Batch JSON downloaded.");
      } catch (e) {
        notify("Correct the record before export: " + errorMessage(e), { persistent: true });
      }
    });
    $("production-export-csv").addEventListener("click", () => {
      try {
        validateWorkingRecord();
        csvDownload(recordFilename("csv"), exportRows());
      } catch (e) {
        notify("Correct the record before export: " + errorMessage(e), { persistent: true });
      }
    });
    $("production-print").addEventListener("click", () => {
      try {
        validateWorkingRecord();
        $("production-print-record").innerHTML = `<table><tbody>${exportRows()
          .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`;
        window.print();
      } catch (e) {
        notify("Correct the record before printing: " + errorMessage(e), { persistent: true });
      }
    });
    $("production-import").addEventListener("change", async (e) => {
      const input = e.currentTarget as HTMLInputElement;
      try {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 1024 * 1024) throw new Error("File exceeds the 1 MB record limit.");
        const imported = validateRecord(JSON.parse(await file.text()));
        remember();
        record = clone(imported);
        record.id = newRecord(imported.formula).id;
        savedVersion = null;
        dirty = true;
        render();
        openScreen("production-recipe");
        notify("Record imported as a new unsaved working copy.");
      } catch (error) {
        notify("Import rejected; working record kept: " + errorMessage(error), {
          persistent: true,
        });
        input.value = "";
      }
    });
    $("production-restore").addEventListener("change", async (e) => {
      const input = e.currentTarget as HTMLInputElement;
      try {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) throw new Error("Archive exceeds 10 MB.");
        const text = await file.text();
        const count = readArchive(text).records.length;
        const next = await withStorageLock(storageKey, () =>
          restoreArchive(localStorage, storageKey, text),
        );
        refreshSaved(next);
        workspaceChanged();
        options();
        status();
        notify(`Archive restored: ${count} records. Working draft kept.`);
      } catch (error) {
        notify("Archive was not restored: " + errorMessage(error), { persistent: true });
      } finally {
        input.value = "";
      }
    });
    $("production-add-fill").addEventListener("click", () => {
      if (record.fills.length >= 1000) return;
      record.fills.push({ tare: null, gross: null });
      update();
      renderFills();
      focusFill(record.fills.length - 1);
    });
    $("production-undo-fill").addEventListener("click", () => {
      if (record.fills.length >= 1000) return;
      const removed = removedFills.pop();
      if (!removed) return;
      const index = Math.min(removed.index, record.fills.length);
      record.fills.splice(index, 0, removed.fill);
      update();
      renderFills();
      focusFill(index);
    });
  }
  function calculate() {
    valid = null;
    $("production-calculation-error").hidden = true;
    $("production-scale-step").textContent = Number.isFinite(record.settings.resolution)
      ? `${summaryNumber(record.settings.resolution)} g steps`
      : "Check scale step";
    try {
      const plan = planBatch(record.settings),
        items = fragranceFormula(
          record.formula,
          record.settings.eo,
          record.oils,
          record.replacement,
        ),
        rows = weighingRows(
          items,
          plan.batch,
          record.settings.resolution,
          record.settings.tolerance,
          record.settings.minimumWeight,
        );
      valid = { plan, items, rows };
      $("production-origin-result").innerHTML = profileMarkup(items);
      const notes = [...formulationNotes(record.formula), ...ingredientAdvice(record.formula)];
      $("production-formulation-notes").hidden = notes.length === 0;
      $("production-formulation-notes").textContent = notes.join(" ");
      $("production-budget").innerHTML =
        `<div class="production-metrics"><div><strong>${fmt(plan.batch)} g</strong><span>starting batch</span></div><div><strong>${fmt(plan.packed)} g</strong><span>product to pack</span></div><div><strong>${fmt(plan.retained)} g</strong><span>sample to keep</span></div><div><strong>${fmt(plan.lost)} g</strong><span>expected loss</span></div></div><div class="stack" aria-hidden="true"><span style="width:${(plan.packed / plan.batch) * 100}%;background:#9272c6"></span><span style="width:${(plan.retained / plan.batch) * 100}%;background:#279d96"></span><span style="width:${(plan.lost / plan.batch) * 100}%;background:#db8b27"></span></div><div class="legend"><span><i class="dot" style="background:#9272c6"></i>Packed</span><span><i class="dot" style="background:#279d96"></i>Retained</span><span><i class="dot" style="background:#db8b27"></i>Transfer loss</span></div>`;
      $("production-weights").innerHTML =
        `<div class="production-table-scroll weighing-scroll ${weighingView.details ? "show-details" : ""}" tabindex="0" role="region" aria-label="Ingredient weighing sheet"><table class="ingredient-sheet"><thead><tr><th>Ingredient / phase</th><th class="number">Scale target (g)</th><th>Actual (g)</th><th>Supplier / lot</th><th class="number" data-weighing-detail>% by weight</th><th class="number" data-weighing-detail>Unrounded target (g)</th><th data-weighing-detail>${glossaryLink("rounding-bound", "Rounding bound")}</th></tr></thead><tbody>${rows
          .map((i) => {
            const m = material(i.id);
            const flags = [
              ...(i.flag
                ? [
                    i.rounded === 0
                      ? "Rounds to zero · check scale or batch size"
                      : "Over rounding limit · check scale or batch size",
                  ]
                : []),
              ...(i.minimumWeightFlag ? ["Below documented minimum weight"] : []),
            ];
            return `<tr>
              <th scope="row">${esc(i.name)}<small>${esc(i.phase)}</small></th>
              <td data-label="Scale target (g)" class="number target-weight">${summaryNumber(i.rounded, [i.target])}${flags.map((flag) => `<small>${flag}</small>`).join("")}</td>
              <td data-label="Actual (g)"><input aria-label="${esc(i.name)} actual grams" type="number" inputmode="decimal" min="0" max="10000" step="any" data-material="${i.id}" data-key="actual" value="${m.actual ?? ""}"></td>
              <td data-label="Supplier / lot" class="material-lot"><input aria-label="${esc(i.name)} supplier and lot" data-material="${i.id}" data-key="lot" value="${esc(m.lot)}" maxlength="2000"></td>
              <td data-label="% by weight" class="number" data-weighing-detail>${summaryNumber(i.percent)}</td>
              <td data-label="Unrounded target (g)" class="number" data-weighing-detail>${summaryNumber(i.target, [i.rounded])}</td>
              <td data-label="Rounding bound" class="${i.flag || i.minimumWeightFlag ? "error" : ""}" data-weighing-detail>${i.bound < 0.01 ? "&lt;0.01%" : fmt(i.bound, 2) + "%"}${i.flag ? "<small>Over limit or rounds to zero</small>" : "<small>Within rounding limit</small>"}</td>
            </tr>`;
          })
          .join("")}</tbody><tfoot><tr>
              <th scope="row">Batch totals</th>
              <td data-label="Scale targets (g)" class="number">${summaryNumber(rows.reduce((a, i) => a + i.rounded, 0))}</td>
              <td data-label="Recorded (g)" id="production-actual-total"></td>
              <td>${rows.length} ingredients</td>
              <td data-weighing-detail data-label="% by weight" class="number">100</td>
              <td data-label="Unrounded targets (g)" data-weighing-detail class="number">${summaryNumber(plan.batch)}</td>
              <td data-weighing-detail>${rows.filter((i) => i.flag).length} rounding flags · ${rows.filter((i) => i.minimumWeightFlag).length} below entered minimum</td>
            </tr></tfoot></table></div><p class="caption">Weigh each ingredient separately against its target. Press Enter for the next reading or Shift+Enter to go back.</p>`;
      $("production-ingredient-costs").innerHTML =
        `<div class="production-table-scroll" role="region" tabindex="0" aria-label="Ingredient prices"><table class="ingredient-cost-sheet"><thead><tr><th>Ingredient</th><th class="number">Planned weight (g)</th><th>Price ($ / kg)</th><th class="number">Planned cost ($)</th></tr></thead><tbody>${rows.map((i) => `<tr><th scope="row">${esc(i.name)}</th><td data-label="Planned weight (g)" class="number">${summaryNumber(i.target)}</td><td data-label="Price ($ / kg)"><input type="number" min="0" max="1000000000" step="any" inputmode="decimal" aria-label="${esc(i.name)} cost per kilogram" data-material="${i.id}" data-key="price" value="${material(i.id).price ?? ""}"></td><td class="number" data-label="Planned cost ($)" data-cost-line="${i.id}"></td></tr>`).join("")}</tbody></table></div>`;
      renderOutside();
      $("view-production")
        .querySelectorAll<HTMLInputElement>("[data-material]")
        .forEach((e) => {
          const value = material(required(e.dataset.material))[
            e.dataset.key as "actual" | "price" | "lot"
          ];
          if (typeof value === "number" && !Number.isFinite(value))
            e.setCustomValidity("Enter a valid number or clear this entry.");
          e.addEventListener("input", () => {
            const row = material(required(e.dataset.material));
            const key = required(e.dataset.key);
            if (key === "lot") row.lot = e.value;
            else if (key === "actual" || key === "price") row[key] = optionalNumber(e);
            e.setCustomValidity("");
            update();
            actualResult();
            costResult();
            materialWindowResult();
            fragranceResult();
            renderFragranceTrials();
          });
        });
      $("view-production")
        .querySelectorAll<HTMLInputElement>("[data-material][data-key='actual']")
        .forEach((input) =>
          input.addEventListener("keydown", (event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (!input.reportValidity()) return;
            const inputs = [
              ...$("view-production").querySelectorAll<HTMLInputElement>(
                "[data-material][data-key='actual']",
              ),
            ];
            const next = inputs[inputs.indexOf(input) + (event.shiftKey ? -1 : 1)];
            if (next) {
              next.focus();
              next.select();
            }
          }),
        );
      fragranceResult();
      actualResult();
      costResult();
      processResult();
      fillResult();
      materialWindowResult();
      scaleResult();
    } catch (e) {
      $("production-calculation-error").hidden = false;
      $("production-calculation-message").textContent = errorMessage(e);
      $("production-budget").innerHTML = `<p class="error">${esc(errorMessage(e))}</p>`;
      for (const id of [
        "weights",
        "outside-weights",
        "formulation-notes",
        "actual",
        "fragrance-check",
        "cost-result",
        "process-result",
        "material-check",
        "scale-summary",
        "ingredient-costs",
      ])
        $("production-" + id).innerHTML = "";
      $("production-weights").innerHTML =
        '<p class="caption">Correct the formula or planning inputs to calculate a weighing sheet.</p>';
      $("production-ingredient-costs").innerHTML =
        '<p class="caption">Correct the formula or planning inputs to calculate ingredient costs.</p>';
    }
    renderFragranceTrials();
    weighingStatus();
    purchaseHelper?.refresh();
    fillResult();
    for (const id of ["save", "export-json", "export-csv", "print", "experiment"])
      $<HTMLInputElement>("production-" + id).disabled = !valid || (id === "save" && saving);
  }
  function renderFragranceTrials() {
    const target = $("production-fragrance-trials");
    try {
      const { batch } = planBatch(record.settings);
      const rows = fragranceTrials(record, batch);
      target.innerHTML = rows
        ? `<h3>Compare low fragrance levels</h3>
          <p>Make a separate control with no added scent. To plan a scented sample, enter one documented fragrance oil at 100% blend share. Compare equal amounts off skin at the same age. Review any scale warning before weighing and leave room below the documented maximum for weighing variation. These levels are for comparing scent strength. Skin tolerance depends on the person and the finished product. <a href="#practice/scents">Read the evidence</a>.</p>
          <div class="production-table-scroll" tabindex="0" role="region" aria-label="Fragrance comparison levels">
            <table><caption>Fragrance targets for ${summaryNumber(batch)} g of starting batch</caption>
              <thead><tr><th scope="col">Fragrance by weight</th><th scope="col">Grams</th><th scope="col">Use in this batch plan</th></tr></thead>
              <tbody>${rows
                .map(
                  (
                    row,
                  ) => `<tr><th scope="row">${row.percent === 0 ? "0% · control" : row.percent + "%"}</th>
                <td>${summaryNumber(row.grams)}</td><td>
                  ${row.canApply ? `<button type="button" class="button" data-fragrance-trial="${row.percent}">Use ${row.percent}%</button>` : esc(row.status)}
                  ${row.scaleNote ? `<div class="caption">${esc(row.scaleNote)}</div>` : ""}
                </td></tr>`,
                )
                .join("")}</tbody>
            </table>
          </div>`
        : "";
    } catch (error) {
      target.innerHTML = `<p class="caption">Fragrance comparison levels are unavailable. ${esc(errorMessage(error))}</p>`;
    }
  }
  function fragranceTable(result: ReturnType<typeof checkFragrance>) {
    return `<div class="production-table-scroll"><table><thead><tr><th>Fragrance material / entered constituent</th><th>Concentration (%)</th><th>Entered limit (%)</th><th>Document check</th></tr></thead><tbody>${[...result.oils, ...result.constituents].map((r) => `<tr><td>${esc(r.name)}</td><td>${r.percent === null ? "Unknown" : fmt(r.percent, 5)}</td><td>${r.limit === null ? "Not entered" : fmt(r.limit, 5)}</td><td class="${r.over ? "error" : ""}">${r.assessed ? (r.over ? "Exceeds entered limit" : "Within entered limit") : r.reason || (!r.known ? "Composition missing" : "Document / category incomplete")}</td></tr>`).join("")}</tbody></table></div>`;
  }
  function fragranceResult() {
    if (!valid) return;
    try {
      const result = checkFragrance(
          record.settings.eo,
          record.oils,
          record.constituents,
          record.category,
        ),
        composition = actualComposition(required(valid).rows, record.materials),
        actual = checkActualFragrance(
          composition,
          record.oils,
          record.constituents,
          record.category,
        );
      let html = "<h3>Planned fragrance additions</h3>";
      html +=
        record.settings.eo === 0
          ? '<p class="caption">No fragrance added to the plan.</p>'
          : fragranceTable(result) +
            `<p class="caption">${result.knownCeiling === null ? "Enter supplier limits to calculate a maximum for this blend." : `Ceiling from entered limits: ${fmt(result.knownCeiling, 5)}% total fragrance at the planned blend shares.`} ${result.complete ? "The entered rows have matching documents." : "Some rows need limits or matching documents."}</p>`;
      html += "<h3>Actual weighed-input additions</h3>";
      html += !actual
        ? '<p class="caption">Enter all ingredient weights to calculate actual concentrations.</p>'
        : actual.total === 0
          ? '<p class="caption">No fragrance mass recorded.</p>'
          : `<p class="caption">Total entered fragrance: ${fmt(actual.total, 5)}% of all weighed inputs. Actual blend shares are recalculated from the recorded fragrance masses.</p>` +
            fragranceTable(actual);
      $("production-fragrance-check").innerHTML =
        html +
        '<p class="caption">Actual concentrations use weighed inputs before evaporation and transfer losses. Supplier-limit checks cover only the entered fragrance materials and constituents.</p>';
    } catch (e) {
      $("production-fragrance-check").innerHTML = `<p class="error">${esc(errorMessage(e))}</p>`;
    }
  }
  function renderOutside() {
    const rows = outsideRows();
    $("production-outside-weights").innerHTML = rows.length
      ? `<p id="production-outside-message" class="error">Recorded materials outside the current plan. Edit their values or restore the relevant formula. Positive outside-plan mass keeps actual concentration checks unresolved.</p><div class="production-table-scroll"><table class="ingredient-sheet outside-sheet"><thead><tr><th>Recorded material</th><th>Supplier / lot</th><th>Actual (g)</th><th>Cost ($ / kg)</th></tr></thead><tbody>${rows.map(([id, m]) => `<tr><td>${esc(materialName(id))}</td><td data-label="Supplier / lot" class="material-lot"><input aria-label="${esc(materialName(id))} supplier and lot" data-material="${id}" data-key="lot" value="${esc(m.lot)}" maxlength="2000"></td><td data-label="Actual (g)"><input aria-label="${esc(materialName(id))} actual grams" type="number" min="0" max="10000" step="any" data-material="${id}" data-key="actual" value="${m.actual ?? ""}"></td><td data-label="Cost ($ / kg)"><input aria-label="${esc(materialName(id))} cost per kilogram" type="number" min="0" max="1000000000" step="any" data-material="${id}" data-key="price" value="${m.price ?? ""}"></td></tr>`).join("")}</tbody></table></div>`
      : "";
  }
  function actualResult() {
    if (!valid) return;
    weighingStatus();
    try {
      const actual = actualComposition(required(valid).rows, record.materials);
      $("production-actual-total").textContent = actual.unplanned.length
        ? "Review extra weights"
        : actual.known
          ? summaryNumber(actual.mass)
          : "Not entered";
      const outside = document.getElementById("production-outside-message");
      if (outside) {
        outside.className = actual.unplanned.length ? "error" : "caption";
        outside.textContent = actual.unplanned.length
          ? "Positive recorded mass remains outside the current plan. Restore the relevant formula or correct these entries."
          : "No positive recorded mass remains outside the current plan.";
      }
      $("production-actual").innerHTML =
        actual.known || actual.unplanned.length
          ? `<div class="note">${actual.complete ? `Actual input mass: ${fmt(actual.mass)} g · difference from planned bulk: ${fmt(actual.mass - required(valid).plan.batch)} g.` : `${actual.known} of ${required(valid).rows.length} planned weights recorded · ${fmt(actual.mass)} g total recorded mass.`} ${actual.unplanned.length ? `<p class="error">${actual.unplanned.map((i) => esc(materialName(i.id)) + ": " + fmt(i.actual) + " g").join(" · ")} outside the current plan. Actual concentration checks are unresolved.</p>` : ""}${
              actual.complete
                ? `<div class="production-actual-fractions">${required(valid)
                    .rows.map(
                      (i) =>
                        `<span>${esc(i.name)}: ${fmt(required(actual.percentages)[i.id], 4)}%</span>`,
                    )
                    .join("")}</div>`
                : ""
            }<span class="caption">Percentages use weighed inputs before evaporation and transfer losses.</span></div>`
          : "";
    } catch (e) {
      $("production-actual-total").textContent = "Check entries";
      $("production-actual").innerHTML = `<p class="error">${esc(errorMessage(e))}</p>`;
    }
  }
  function weighingStatus() {
    const button = $<HTMLButtonElement>("production-next-weight");
    button.disabled = !valid;
    const track = $("production-weighing-track");
    track.hidden = !valid;
    if (!valid) {
      $("production-weighing-progress").textContent =
        "Weights are retained. Review the batch inputs to continue weighing.";
      return;
    }
    const progress = weighingProgress(valid.rows, record.materials);
    track.setAttribute("aria-valuemax", String(progress.total || 1));
    track.setAttribute("aria-valuenow", String(progress.entered));
    track.setAttribute(
      "aria-valuetext",
      `${progress.entered} of ${progress.total} weights entered`,
    );
    required(track.querySelector<HTMLElement>("span")).style.width =
      `${progress.total ? (progress.entered / progress.total) * 100 : 0}%`;
    $("production-weights")
      .querySelectorAll<HTMLInputElement>('[data-key="actual"]')
      .forEach((input) => {
        const id = required(input.dataset.material);
        const row = required(input.closest("tr"));
        row.classList.toggle(
          "weight-entered",
          !progress.missing.includes(id) && !progress.invalid.includes(id),
        );
        row.classList.toggle("weight-invalid", progress.invalid.includes(id));
      });
    const message = `${progress.entered} of ${progress.total} weights entered${progress.invalid.length ? ` · ${progress.invalid.length} ${progress.invalid.length === 1 ? "needs" : "need"} correction` : ""}`;
    if ($("production-weighing-progress").textContent !== message)
      $("production-weighing-progress").textContent = message;
    button.disabled = progress.next === null;
    button.textContent = progress.invalid.length
      ? "Correct weight"
      : progress.next === null
        ? "All weights entered"
        : "Next missing weight";
  }
  function scaleResult() {
    if (!valid) return;
    const rounding = Math.max(5, ...required(valid).rows.map((i) => i.minimumBatch)),
      net =
        record.settings.minimumWeight === null
          ? null
          : Math.max(...required(valid).rows.map((i) => required(i.netMinimumBatch)));
    $("production-scale-summary").textContent =
      `Smallest batch for your rounding limit: ${fmt(rounding)} g.${net === null ? "" : ` For your documented minimum weight: ${fmt(net)} g.${record.notes.scaleMinimumDocument?.trim() ? "" : " No minimum-weight document recorded."}`} ${Math.max(rounding, net || 0) > 5000 ? "This exceeds the planner’s 5,000 g limit." : ""}`;
  }
  function materialWindowResult() {
    if (!valid) return;
    try {
      const actual = actualComposition(required(valid).rows, record.materials),
        check = preservativeCheck(
          record.formula,
          Object.fromEntries(required(valid).items.map((i) => [i.id, i.percent])),
          actual.percentages,
          record.settings,
          record.notes.preservativeDocument || "",
        );
      if (!check.profile) {
        $("production-material-check").innerHTML =
          '<p class="caption">No single supported preservative blend is active in this formula. The reference-window check is unresolved; review the chosen system and current supplier data.</p>';
        return;
      }
      const p = check.profile;
      $("production-material-check").innerHTML =
        `<p class="caption"><strong>${esc(p.name)}</strong> · supplied-blend use ${p.min}–${p.max}% · ${p.pHMin === null ? "pH window unresolved" : `pH ${p.pHMin}–${p.pHMax}`}. ${link(p.doseSource)}${p.temperatureSource ? " · author method: " + link(p.temperatureSource) : " · addition-temperature guidance unavailable."}</p><div class="production-table-scroll"><table><thead><tr><th>Check</th><th>Entered / calculated value</th><th>Reference comparison</th></tr></thead><tbody>${check.rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.value === null ? "Not recorded" : fmt(r.value, 4) + " " + r.unit}</td><td class="${/Above|Below reference/.test(r.status) ? "error" : ""}">${esc(r.status)}</td></tr>`).join("")}</tbody></table></div><p class="caption">${record.formula.source === "lotion-scg" ? "See the linked reference for its pH measurement method. " : ""}${check.documented ? "Supplier document reference recorded." : "Confirm the supplier grade, lot, and document revision."} Actual dose uses all complete weighed-input masses before processing losses. ${p.temperatureMax !== null ? "The author adds this blend below " + p.temperatureMax + "°C." : ""}</p>`;
    } catch (e) {
      $("production-material-check").innerHTML = `<p class="error">${esc(errorMessage(e))}</p>`;
    }
  }
  function costResult() {
    if (!valid) return;
    for (const row of valid.rows) {
      const cell = $("production-ingredient-costs").querySelector<HTMLElement>(
        `[data-cost-line="${CSS.escape(row.id)}"]`,
      );
      const price = material(row.id).price;
      if (cell)
        cell.textContent = price === null ? "Not entered" : cash((row.target * price) / 1000);
    }
    try {
      const cost = costEstimate(
        required(valid).rows,
        Object.fromEntries(required(valid).rows.map((i) => [i.id, material(i.id).price])),
        record.settings,
      );
      $("production-cost-result").innerHTML =
        `<div class="production-metrics"><div><strong>${cash(cost.total)}</strong><span>${cost.complete ? "planned batch cost" : "known batch subtotal"}</span></div><div><strong>${cash(cost.perUnit)}</strong><span>${cost.complete ? "planned cost / unit" : "known subtotal / planned unit"}</span></div><div><strong>${cost.known} / ${cost.lines}</strong><span>ingredient prices entered</span></div></div><p class="caption">Ingredients ${cash(cost.ingredients)} · packaging ${cash(cost.pack)} · labor ${cash(cost.labor)} · other ${cash(cost.overhead)}. ${cost.complete ? "Review which non-ingredient expenses were included." : "Missing ingredient prices are excluded, so these are incomplete costs."}</p>`;
    } catch (e) {
      $("production-cost-result").innerHTML = `<p class="error">${esc(errorMessage(e))}</p>`;
    }
  }
  function processResult() {
    if (!$("production-process-result")) return;
    let text = "";
    const errors: string[] = [];
    for (const [key, label] of Object.entries(processMassLabels)) {
      const input = $("view-production").querySelector<HTMLInputElement>(`[data-note='${key}']`);
      try {
        readProcessMass(record.notes[key], label);
        input?.setCustomValidity("");
        input?.removeAttribute("aria-invalid");
      } catch (error) {
        const message = errorMessage(error);
        errors.push(message);
        input?.setCustomValidity(message);
        input?.setAttribute("aria-invalid", "true");
      }
    }
    if (errors.length) {
      $("production-process-result").innerHTML = errors
        .map((message) => `<p class="error">${esc(message)}</p>`)
        .join("");
      return;
    }
    const masses = processMasses(record.notes),
      before = masses.waterBefore,
      after = masses.waterAfter;
    if (before !== null && after !== null) {
      try {
        const difference = waterTopUp(before, after);
        text += `<p>Water-phase mass difference: <strong>${fmt(difference)} g</strong>. Verify that only water evaporated, using the same container and no intervening additions.</p>`;
        if (masses.waterAdded !== null)
          text += `<p>Replacement water added: ${fmt(masses.waterAdded)} g · difference from estimated water loss: ${fmt(masses.waterAdded - difference)} g.</p>`;
      } catch (e) {
        text += `<p class="error">${esc(errorMessage(e))}</p>`;
      }
    }
    if (masses.bulkYield !== null && valid)
      text += `<p>Recovered bulk: ${fmt(masses.bulkYield)} g · ${fmt((masses.bulkYield / valid.plan.batch) * 100)}% of planned starting mass. Record retained samples and residue separately.</p>`;
    $("production-process-result").innerHTML = text;
  }
  function renderFills() {
    $("production-fill-rows").innerHTML = record.fills.length
      ? `<div class="production-table-scroll"><table class="fills-table"><thead><tr><th>Container</th><th>Tare (g)</th><th>Gross (g)</th><th>Net (g)</th><th>Actions</th></tr></thead><tbody>${record.fills.map((f, n) => `<tr><th scope="row">${n + 1}</th>${(["tare", "gross"] as const).map((k) => `<td data-label="${k === "tare" ? "Tare (g)" : "Gross (g)"}"><input aria-label="Container ${n + 1} ${k} grams" data-fill="${n}" data-key="${k}" type="number" min="0" max="${k === "tare" ? 10000 : 15000}" step="any" value="${f[k] ?? ""}"></td>`).join("")}<td data-label="Net (g)"><span id="production-net-${n}">—</span></td><td><button class="button" data-remove-fill="${n}" aria-label="Remove container ${n + 1} reading">Remove</button></td></tr>`).join("")}</tbody></table></div>`
      : "";
    $("production-fill-rows")
      .querySelectorAll<HTMLInputElement>("[data-fill]")
      .forEach((e) =>
        e.addEventListener("input", () => {
          record.fills[+required(e.dataset.fill)][required(e.dataset.key) as "tare" | "gross"] =
            optionalNumber(e);
          update();
          fillResult();
        }),
      );
    $("production-fill-rows")
      .querySelectorAll<HTMLButtonElement>("[data-remove-fill]")
      .forEach((button) =>
        button.addEventListener("click", () => {
          const index = Number(button.dataset.removeFill);
          const [fill] = record.fills.splice(index, 1);
          removedFills.push({ index, fill });
          update();
          renderFills();
          if (record.fills.length) focusFill(Math.min(index, record.fills.length - 1));
          else $("production-undo-fill").focus({ preventScroll: true });
        }),
      );
    $<HTMLButtonElement>("production-add-fill").disabled = record.fills.length >= 1000;
    $<HTMLButtonElement>("production-undo-fill").hidden = !removedFills.length;
    $<HTMLButtonElement>("production-undo-fill").disabled = record.fills.length >= 1000;
    fillResult();
  }
  function focusFill(index: number) {
    $("production-fill-rows")
      .querySelector<HTMLInputElement>(`[data-fill="${index}"][data-key="tare"]`)
      ?.focus();
  }
  function fillResult() {
    try {
      record.fills.forEach((_, n) => ($("production-net-" + n).textContent = "—"));
      const f = fillSummary(record.fills, record.settings.fill);
      record.fills.forEach((r, n) => {
        const cell = $("production-net-" + n);
        if (cell)
          cell.textContent = r.tare !== null && r.gross !== null ? fmt(r.gross - r.tare) : "—";
      });
      $("production-fill-result").innerHTML = f.nets.length
        ? `<p class="${f.below ? "error" : "caption"}">${f.nets.length} complete ${f.nets.length === 1 ? "reading" : "readings"} · ${fmt(f.total)} g packed · mean ${fmt(f.mean)} g · minimum ${fmt(f.min)} g · ${f.below} below the ${fmt(record.settings.fill)} g target.</p>`
        : '<p class="caption">No complete container readings yet.</p>';
    } catch (e) {
      $("production-fill-result").innerHTML = `<p class="error">${esc(errorMessage(e))}</p>`;
    }
  }
  function exportRows() {
    return batchExportRows(record, source);
  }
  function selectRecord(id: string) {
    if (id === record.id) return true;
    refreshSaved(recordArchive(readWorkspace(localStorage.getItem(storageKey))));
    const draft = drafts.get(id);
    const entry = (draft &&
    (draft.dirty || same(draft.savedVersion, saved.get(id)) || !saved.has(id))
      ? draft
      : null) || {
      record: saved.get(id),
      dirty: false,
      savedVersion: saved.get(id) ?? null,
    };
    if (!entry.record) return false;
    remember();
    record = clone(entry.record);
    dirty = entry.dirty;
    savedVersion = clone(entry.savedVersion);
    render();
    return true;
  }
  function openRecord(id: string) {
    try {
      if (!selectRecord(id)) throw new Error("This batch is no longer available.");
      openScreen("production-overview");
    } catch (error) {
      notify(errorMessage(error), { persistent: true });
    }
  }
  function selectFromHash() {
    const id = productionRecordId(location.hash);
    if (!id) return;
    let message: string;
    try {
      if (selectRecord(id)) return;
      message = "This batch isn't saved on this browser. Showing all batches.";
    } catch (error) {
      message = "This batch could not be opened: " + errorMessage(error);
    }
    history.replaceState(null, "", "#production/batches");
    updateScreenNavigation($("view-production"));
    notify(message, { persistent: true });
  }
  function refreshReferences() {
    refs = formulaChoices();
    const select = $<HTMLSelectElement>("production-reference");
    select.innerHTML =
      '<option value="">Current formula</option>' +
      refs
        .map(
          (f) =>
            `<option value="${f.key}" ${f.libraryRef?.versionId === record.formula.libraryRef?.versionId && f.libraryRef !== null ? "selected" : ""}>${f.category} · ${esc(f.choiceLabel ?? f.name)}</option>`,
        )
        .join("");
  }
  onWorkspaceChange(() => {
    try {
      refreshSaved(recordArchive(readWorkspace(localStorage.getItem(storageKey))));
      options();
      refreshReferences();
      status();
    } catch {
      /* Keep working drafts when storage cannot be read. */
    }
  });
  function recordFilename(extension: "json" | "csv") {
    return downloadName(
      "batch-record",
      [record.notes.batchId || record.formula.name, record.notes.date],
      extension,
    );
  }
  function loadFormula(
    formula: Formula,
    batch?: number,
    notes: Record<string, string> = {},
    fragrance?: RecipeFragranceChoice,
  ) {
    remember();
    record = newRecord(formula);
    savedVersion = null;
    record.notes = { ...record.notes, ...notes };
    if (typeof batch === "number" && Number.isFinite(batch)) {
      record.settings.units = 1;
      record.settings.fill = batch;
      record.settings.retain = 0;
      record.settings.loss = 0;
    }
    if (fragrance) {
      record.oils[0] = { ...fragrance.oil };
      record.settings.eo = fragrance.percent;
      record.notes.version = notes.version || "Recipe fragrance comparison · off-skin scent trial.";
    }
    dirty = true;
    render();
    openScreen(fragrance ? "production-weigh" : "production-recipe");
    notify("Batch record opened.");
  }
  function openWorkingCopy(next: BatchRecord) {
    const validated = validateRecord(next);
    remember();
    record = clone(validated);
    record.id = newRecord(validated.formula).id;
    savedVersion = null;
    dirty = true;
    render();
    openScreen("production-recipe");
    notify("Batch opened as a new working copy with its weights and notes.");
  }
  function download(name: string, text: string, type: string) {
    const url = URL.createObjectURL(new Blob([text], { type })),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const restored = workingDraft(
    "production",
    {
      record,
      dirty,
      savedVersion,
      drafts,
      browser,
    },
    {
      record: recordDraftShape(record),
      dirty,
      savedVersion: draftNullable(recordDraftShape(record)),
      drafts: new Map([
        [
          record.id,
          {
            record: recordDraftShape(record),
            dirty,
            savedVersion: draftNullable(recordDraftShape(record)),
          },
        ],
      ]),
      browser,
    },
  );
  ({ record, dirty, savedVersion } = restored);
  for (const [id, draft] of restored.drafts) drafts.set(id, draft);
  Object.assign(browser, restored.browser);
  render();
  persistDraft("production", $("view-production"), () => {
    remember();
    purchaseHelper?.remember();
    return { record, dirty, savedVersion, drafts, browser };
  });
  window.addEventListener("hashchange", () => {
    const menu = $("view-production").querySelector<HTMLDetailsElement>(".record-actions");
    if (menu) menu.open = false;
  });
  document.addEventListener("click", (event) => {
    const menu = $("view-production").querySelector<HTMLDetailsElement>(".record-actions");
    if (menu?.open && event.target instanceof Node && !menu.contains(event.target))
      menu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    const menu = $("view-production").querySelector<HTMLDetailsElement>(".record-actions");
    if (event.key === "Escape" && menu?.open && !$("view-production").hidden) {
      menu.open = false;
      menu.querySelector("summary")?.focus({ preventScroll: true });
      event.preventDefault();
    }
  });
  return { loadFormula, openRecord, openWorkingCopy, selectFromHash };
}

export function initPractice(link: SharedViewOptions["link"]) {
  const researchCards = (findings: typeof practiceFindings) =>
    `<div class="evidence-grid">${findings.map((c) => `<article class="panel evidence-card"><span class="badge">${c.tag}</span><h3>${c.title}</h3><p>${c.text}</p><details class="reference-notes"><summary>Evidence and limits</summary><p>${c.limit}</p><div class="audit-refs">${c.refs.map(link).join("")}</div></details></article>`).join("")}</div>`;
  $("view-practice").innerHTML =
    `<div class="page-title"><div><p class="eyebrow">MISSOURI / UNITED STATES</p><h1>Research &amp; practice</h1><p>Methods, evidence, and production guidance.</p></div><a class="button" href="#glossary">Glossary</a></div>
    ${screenNavigation("Research screens", [
      ["practice-production", "Production"],
      ["practice-ingredients", "Ingredient origins"],
      ["practice-comparisons", "Comparisons & weighing"],
      ["practice-scents", "Scent formulation"],
      ["practice-calculations", "Calculations"],
    ])}
    <div class="section-title page-section" id="practice-production"><h2>Making and testing products</h2></div>${researchCards(practiceFindings)}
    <div class="section-title page-section" id="practice-ingredients"><h2>Ingredient origins and processing</h2></div><div class="evidence-grid">
      <article class="panel evidence-card"><h3>Origin describes the starting material and route</h3><p>“Natural material” means a plant, animal, or mineral material recovered from its source. “Transformed natural feedstock” means biological inputs changed through chemical or biological conversion. Synthetic ingredients are made through synthesis; petroleum-derived materials can instead be refined fractions. Mixed materials combine origins; unspecified grades remain unconfirmed.</p></article>
      <article class="panel evidence-card"><h3>Processing bands describe steps, not impact</h3><p>The bands cover extraction or separation, refining or fractionation, conversion, and multiple conversion steps. Entries distinguish documented routes from estimates and unresolved supplier details. The bands do not measure energy, waste, cost, or carbon emissions; refining and conversion can overlap.</p><p>These are project research terms, with no formal natural standard adopted. Origin alone does not establish skin tolerance or formula performance. ${glossaryLink("feedstock", "Feedstock")} · ${glossaryLink("processing", "Processing estimate")}</p></article>
    </div>
    <div class="section-title page-section" id="practice-comparisons"><h2>Comparisons and weighing</h2></div>${researchCards(methodsFindings)}
    ${scentReference(link)}
    <section class="panel production-panel page-section" id="practice-calculations"><div class="panel-heading"><h2>How the calculators work</h2></div><dl class="calculation-notes">
      <div><dt>Percentages and substitutions</dt><dd>Percentages use total ingredient weight. A changed ingredient replaces its balancing ingredient gram for gram, keeping the total at 100%. Fixed-dose ingredients keep their specified percentages.</dd></div>
      <div><dt>Ratio denominators</dt><dd>The lotion chart compares emulsifier with liquid oil alone. The balm chart compares wax with liquid oil, excluding butter. The heated oil phase includes ingredients assigned to that phase, including emulsifier, oil, butter, and fatty thickener when present.</dd></div>
      <div><dt>Starting weight and losses</dt><dd>The batch plan includes container fills, extra fill, retained samples, and expected transfer loss. It assumes lost product has the same composition as the mixture. Recorded input percentages use weighed amounts before evaporation and transfer losses.</dd></div>
      <div><dt>Rounding checks</dt><dd>Targets stay unrounded. The rounding bound is half the scale’s display increment divided by the target weight, expressed as a percentage. This assumes rounding to the nearest increment; calibration, drift, and repeatability need separate measurements. ${glossaryLink("rounding-bound", "Rounding bound")} · ${glossaryLink("minimum-weight", "Minimum weight")}</dd></div>
      <div><dt>Comparison summaries</dt><dd>Means average the entered batch results. Sample SD describes variation within a group and appears with at least two results. Mean differences appear after all regular runs have results. Midpoint gaps may reflect a nonlinear response or changes during preparation; these summaries are descriptive. ${link("nist-factorial")} · ${link("nist-centers")}</dd></div>
      <div><dt>Spoon conversions</dt><dd>For U.S. recipe measures, 1 cup = 16 tablespoons and 1 tablespoon = 3 teaspoons. Spoon weights are editable estimates; published weight quantities stay fixed.</dd></div>
    </dl></section>`;
}
