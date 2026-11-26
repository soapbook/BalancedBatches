import { element, errorMessage } from "./dom.ts";
import { downloadName } from "./download-name.ts";
import { readWorkspace, same, workspaceKey } from "./library-model.ts";
import { saveArchive, withStorageLock } from "./storage.ts";
import { tabStateKey, tabStorage } from "./tab-state.ts";
import { onWorkspaceChange, workspaceChanged } from "./workspace.ts";
import { starterRecipe, starterRecipes } from "./starter-data.ts";
import { ingredientSquares, initIngredientSquares, recipeProcess } from "./starter-graphics.ts";
import { scrollToSection } from "./navigation.ts";
import {
  freshStarterDraft,
  hasStarterMeasurements,
  importStarterDraft,
  parseStarterDraft,
  starterPlan,
  starterRecord,
  starterReadings,
  starterNoteLimit,
} from "./starter-model.ts";
import type { BatchRecord, Formula, Notify, SharedViewOptions } from "./types.ts";

const esc = (value: string | number) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const fmt = (value: number) => value.toFixed(3).replace(/\.?0+$/, "");
const stages = ["Choose", "Prepare", "Make", "Learn"];
const readingLabels: Record<string, string> = {
  "Actual weighed-input dose": "Preservative from entered weights",
  "Recorded pH": "Measured pH",
  "Recorded addition temperature": "Preservative addition temperature",
};

export function initStarter({
  link,
  notify,
  openRecord,
  saveFormula,
  planComparison,
}: Pick<SharedViewOptions, "link"> & {
  notify: Notify;
  openRecord: (record: BatchRecord) => void;
  saveFormula: (formula: Formula, batch: number, balance: string) => void;
  planComparison: (formula: Formula, batch: number, balance: string) => void;
}) {
  const storage = tabStorage();
  const key = tabStateKey("first-batch");
  let draft = freshStarterDraft();
  let storageError = "";
  let earlierRaw: string | null = null;
  let savedCopyMessage = "";
  let saving = false;
  let pendingRecipe: string | null = null;
  let pendingImport: ReturnType<typeof importStarterDraft> | null = null;
  try {
    const raw = storage?.getItem(key);
    if (raw) {
      earlierRaw = raw;
      draft = parseStarterDraft(JSON.parse(raw));
      earlierRaw = null;
    }
  } catch {
    storageError = earlierRaw
      ? "Earlier notes could not be restored. Download the earlier data before starting a new draft."
      : "This tab could not read draft storage. Download notes to keep new work.";
  }
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => element<T>("starter-" + id);
  const recipe = () => starterRecipe(draft.recipe);
  function persist() {
    if (storage && earlierRaw === null) {
      try {
        storage.setItem(key, JSON.stringify(draft));
        storageError = "";
      } catch {
        storageError = "This tab could not keep the draft. Download notes to retain your work.";
      }
    }
    updateStatus();
  }
  function updateStatus() {
    $("draft-status").textContent =
      storageError || (storage ? "Draft kept in this tab" : "Download notes to keep this draft");
    let unchanged = false;
    if (draft.savedVersion) {
      try {
        unchanged = same(starterRecord(draft), draft.savedVersion);
      } catch {
        /* Partial edits still belong to the draft. */
      }
    }
    $("save-status").textContent =
      savedCopyMessage ||
      (draft.savedVersion
        ? unchanged
          ? "Batch saved."
          : "Unsaved changes to this batch."
        : "Save a batch to keep it after closing this tab.");
    $("save").toggleAttribute("disabled", saving);
    $("recover").hidden = earlierRaw === null;
  }
  function refreshSavedCopy() {
    savedCopyMessage = "";
    if (draft.savedVersion) {
      try {
        const saved = readWorkspace(localStorage.getItem(workspaceKey)).records.find(
          (r) => r.id === draft.recordId,
        );
        if (!same(saved, draft.savedVersion))
          savedCopyMessage =
            "Saved copy changed or was removed. Open in Batch records to save a new copy.";
      } catch {
        savedCopyMessage = "Saved workspace could not be read. Download notes to keep this draft.";
      }
    }
    updateStatus();
  }
  function report(message: string) {
    $("message").textContent = message;
    $("message").hidden = false;
    $("message").focus({ preventScroll: true });
    $("message").scrollIntoView({ block: "center", behavior: "instant" });
  }
  function field(key: string, label: string, type = "text", extra = "") {
    return `<label class="field">${label}<input data-note="${key}" type="${type}" ${type === "number" ? 'step="any"' : `maxlength="${starterNoteLimit(key)}"`} value="${esc(draft.notes[key])}" ${extra}></label>`;
  }
  function note(key: string, label: string, placeholder: string) {
    return `<label class="field">${label}<textarea data-note="${key}" rows="3" maxlength="${starterNoteLimit(key)}" placeholder="${esc(placeholder)}">${esc(draft.notes[key])}</textarea><span data-note-count="${key}" class="caption" ${draft.notes[key].length < 1800 ? "hidden" : ""}>${draft.notes[key].length} / ${starterNoteLimit(key)} characters</span></label>`;
  }
  function targetList(batch: number) {
    const ref = recipe();
    return `${ingredientSquares(ref.formula.items, batch)}<ul class="starter-targets">${ref.formula.items
      .filter((row) => row.percent > 0)
      .map(
        (row) =>
          `<li data-ratio-ingredient="${esc(row.id)}"><span><span class="starter-swatch" style="background:${esc(row.color ?? "var(--link)")}" aria-hidden="true"></span>${row.catalogId ? `<a href="#ingredients/${row.catalogId}">${esc(row.name)}</a>` : esc(row.name)}<span class="caption starter-purpose">${esc(ref.purposes[row.id])}</span></span><strong>${fmt((row.percent * batch) / 100)} g<span class="caption">${fmt(row.percent)}%</span></strong></li>`,
      )
      .join("")}</ul>`;
  }
  function render() {
    if (draft.stage === 2) {
      try {
        const plan = starterPlan(draft);
        if (plan.flags.length) draft.stage = 1;
      } catch {
        draft.stage = 1;
      }
    }
    const ref = recipe();
    $("replace").hidden = true;
    $("message").hidden = true;
    $("stage-nav").innerHTML = stages
      .map(
        (name, i) =>
          `<button class="starter-stage" data-stage="${i}" ${draft.stage === i ? 'aria-current="step"' : ""}><span>${i + 1}</span>${name}</button>`,
      )
      .join("");
    $("stage-title").textContent =
      `${draft.stage + 1}. ${["Choose a recipe", "Get ready", "Make your batch", "Record what you learned"][draft.stage]}`;
    const content = $("content");
    if (draft.stage === 0) {
      content.innerHTML = `<div class="starter-recipes">${starterRecipes.map((r) => `<article class="panel starter-recipe ${r.id === draft.recipe ? "selected" : ""}"><span class="badge">${esc(r.skill)}</span><h3>${esc(r.title)}</h3>${recipeProcess(r.id)}<p>${esc(r.learn)}</p><p class="caption">${r.formula.items.filter((i) => i.percent > 0).length} ingredients · ${r.batch} g starting batch</p><button class="button ${r.id === draft.recipe ? "primary" : ""}" data-recipe="${r.id}" aria-pressed="${r.id === draft.recipe}">${r.id === draft.recipe ? "Selected" : "Choose recipe"}</button></article>`).join("")}</div><div class="panel starter-context"><h3>${esc(ref.title)}</h3><p>${esc(ref.check)}</p><div class="audit-refs">${link(ref.formula.source)}</div><details class="reference-notes"><summary>Recipe and research details</summary><p>${esc(ref.formula.method)}</p><p>These examples demonstrate the calculations. See the linked source for a published method.</p></details></div>`;
    } else if (draft.stage === 1) {
      content.innerHTML = `<div class="starter-prep-grid"><section class="panel starter-panel"><h3>Batch and scale</h3><div class="production-grid two"><label class="field">Batch size (g)<input id="starter-batch" data-setting="batch" type="number" min="5" max="500" step="any" value="${esc(draft.batch)}" ${hasStarterMeasurements(draft) ? "readonly" : ""}></label><label class="field">Smallest scale display step (g)<input data-setting="resolution" type="number" min="0.0001" max="10" step="any" placeholder="For example, 0.01" value="${esc(draft.resolution)}"></label></div>${hasStarterMeasurements(draft) ? '<p class="caption">This batch size is fixed with your making notes. Start another batch to change it.</p>' : ""}<details class="reference-notes"><summary>Documented minimum weight</summary><label class="field">Minimum net weight (g), if documented<input data-setting="minimumWeight" type="number" min="0.0001" max="5000" step="any" value="${esc(draft.minimumWeight)}"></label><p class="caption">Use a value established for your scale and method. <a href="#glossary/minimum-weight">What does this mean?</a></p></details><div id="starter-scale-check" role="status"></div><p class="caption">Checks allow up to 5% rounding from display steps; they do not establish accuracy. Check vessel plus contents against scale capacity.</p></section><section class="panel starter-panel"><h3>What to weigh</h3><div id="starter-targets"></div></section></div><section class="panel starter-panel"><h3>Preparation reminders</h3><div class="starter-checklist">${[...ref.equipment, "Ingredients in the listed grades and quantities", "Source method and supplier instructions reviewed"].map((text, i) => `<label class="starter-check"><input data-ready="${i}" type="checkbox" ${draft.ready[i] ? "checked" : ""}><span>${esc(text)}</span></label>`).join("")}</div><p class="caption">${esc(ref.check)}</p></section>`;
      updatePlan();
      initIngredientSquares($("targets"));
    } else if (draft.stage === 2) {
      content.innerHTML = `<div class="starter-making-grid"><section class="panel starter-panel starter-weigh"><h3>Weighing checklist</h3><p class="caption">Enter net grams for each ingredient, rather than cumulative vessel readings.</p><div id="starter-weights"></div><div id="starter-readings" role="status"></div></section><section class="panel starter-panel"><h3>Making steps</h3><ol class="starter-steps">${ref.steps.map((step, i) => `<li><label class="starter-check"><input data-step="${i}" type="checkbox" ${draft.steps[i] ? "checked" : ""}><span><strong>${esc(step.title)}</strong><span>${esc(step.text)}</span></span></label></li>`).join("")}</ol><div class="audit-refs">${link(ref.formula.source)}</div></section></div>${draft.recipe === "lotion" ? `<details class="panel starter-panel" open><summary>Lotion process readings</summary><div class="production-grid two">${field("waterBefore", "Water-phase vessel + contents before heat (g)", "number", 'min="0" max="15000"')}${field("waterAfter", "Same vessel + contents after heat (g)", "number", 'min="0" max="15000"')}${field("waterAdded", "Replacement distilled water added (g)", "number", 'min="0" max="5000"')}${field("temperature", "Preservative addition temperature (°C)", "number", 'min="-20" max="150"')}${field("pH", "Measured final pH", "number", 'min="0" max="14"')}</div><div id="starter-process-check" role="status"></div><p class="caption">The difference assumes the same vessel and only evaporated water. <a href="#practice/production">Preservative and process checks</a></p></details>` : ""}<section class="panel starter-panel">${note("conditions", "Conditions and method", "Room temperature, cooling, mixing, and anything you did differently.")}${note("making", "How did making it go?", "What was easy, difficult, or unexpected?")}</section>`;
      const plan = starterPlan(draft);
      $("weights").innerHTML = plan.rows
        .map(
          (row) =>
            `<div class="starter-weight"><div><strong>${esc(row.name)}</strong><span>${fmt(row.target)} g target · ${fmt(row.percent)}% by weight</span>${draft.recipe === "lotion" ? `<span>${esc(row.phase)}</span>` : ""}</div><label class="field">Actual ${esc(row.name)} (g)<input data-weight="${row.id}" type="number" min="0" max="10000" step="any" value="${esc(draft.weights[row.id] ?? "")}"></label></div>`,
        )
        .join("");
    } else {
      content.innerHTML = `<section class="panel starter-panel"><h3>${esc(ref.title)} · ${esc(draft.batch)} g planned</h3><div class="production-grid two">${field("batchId", "Batch name", "text", 'placeholder="For example, first balm"')}${field("date", "Date made / planned", "date")}</div>${note("appearance", "What did you notice?", ref.observe)}<details class="reference-notes"><summary>Conditions and making notes</summary>${note("conditions", "When and under what conditions?", "Sample age, storage and room temperature; mixing and cooling method.")}${note("making", "What was easy or difficult?", "A short note is enough.")}${field("bulkYield", "Recovered mixture (g), if measured", "number", 'min="0" max="5000"')}</details>${note("question", "What would you try next?", "One change you want to understand.")}<div id="starter-readings" role="status"></div><p class="caption">${draft.steps.filter(Boolean).length} of ${draft.steps.length} making steps checked. You can save an unfinished batch.</p></section><details class="panel starter-panel starter-next-ideas"><summary>Try one change next</summary><p>${esc(ref.next)}</p><div class="button-row"><button class="button" id="starter-comparison">Plan a comparison</button><button class="button" id="starter-formula">Save formula to library</button><button class="button" id="starter-record">Open in Batch records</button></div><p class="caption">Batch records opens a working copy with these weights and notes. <a href="#practice/comparisons">How to compare fairly</a></p></details>`;
      $("comparison").addEventListener("click", () => transfer("comparison"));
      $("formula").addEventListener("click", () => transfer("formula"));
      $("record").addEventListener("click", () => transfer("record"));
    }
    content
      .querySelectorAll<HTMLElement>(
        "[data-note], [data-setting], [data-weight], [data-ready], [data-step]",
      )
      .forEach((el) =>
        el.addEventListener("input", () => {
          const input = el as HTMLInputElement;
          const raw = input.validity.badInput ? "invalid" : input.value;
          if (el.dataset.note) {
            draft.notes[el.dataset.note] = raw;
            const count = content.querySelector<HTMLElement>(
              `[data-note-count="${el.dataset.note}"]`,
            );
            if (count) {
              count.textContent = `${raw.length} / ${starterNoteLimit(el.dataset.note)} characters`;
              count.hidden = raw.length < 1800;
            }
          }
          if (el.dataset.weight) draft.weights[el.dataset.weight] = raw;
          if (el.dataset.setting) {
            const setting = el.dataset.setting as "batch" | "resolution" | "minimumWeight";
            if (setting === "batch" && draft.batch !== raw) draft.ready.fill(false);
            draft[setting] = raw;
            content.querySelectorAll<HTMLInputElement>("[data-ready]").forEach((check, i) => {
              check.checked = draft.ready[i];
            });
            updatePlan();
          }
          if (el.dataset.ready) draft.ready[Number(el.dataset.ready)] = input.checked;
          if (el.dataset.step) draft.steps[Number(el.dataset.step)] = input.checked;
          updateChecklistProgress();
          updateReadings();
          persist();
        }),
      );
    content
      .querySelectorAll<HTMLButtonElement>("[data-recipe]")
      .forEach((button) => button.addEventListener("click", () => choose(button.dataset.recipe!)));
    $("stage-nav")
      .querySelectorAll<HTMLButtonElement>("[data-stage]")
      .forEach((button) =>
        button.addEventListener("click", () => go(Number(button.dataset.stage))),
      );
    $("back").hidden = draft.stage === 0;
    $("next").hidden = draft.stage === 3;
    $("next").textContent = [
      "Prepare this batch",
      "Check all & start making",
      "Record observations",
      "",
    ][draft.stage];
    $("save").hidden = draft.stage !== 3;
    updateChecklistProgress();
    updateReadings();
    refreshSavedCopy();
    persist();
  }
  function updateChecklistProgress() {
    const content = $("content");
    for (const list of content.querySelectorAll<HTMLElement>(
      ".starter-checklist, .starter-steps",
    )) {
      const checks = [...list.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
      let progress = list.previousElementSibling;
      if (!progress?.classList.contains("checklist-progress")) {
        progress = document.createElement("div");
        progress.className = "checklist-progress";
        progress.setAttribute("role", "status");
        list.before(progress);
      }
      const done = checks.filter((check) => check.checked).length;
      if (!progress.firstElementChild) {
        const label = document.createElement("span");
        const bar = document.createElement("span");
        bar.className = "checklist-track";
        bar.setAttribute("aria-hidden", "true");
        bar.append(document.createElement("span"));
        progress.append(label, bar);
      }
      const label = progress.firstElementChild!;
      const fill = progress.querySelector<HTMLElement>(".checklist-track > span")!;
      const text = `${done} of ${checks.length} ${list.classList.contains("starter-steps") ? "steps" : "reminders"} checked`;
      // Keep the live region quiet for unrelated notes and preserve the animated fill.
      if (label.textContent !== text) label.textContent = text;
      fill.style.width = `${checks.length ? (done / checks.length) * 100 : 0}%`;
    }
  }
  function updateReadings() {
    const output = document.getElementById("starter-readings");
    const processOutput = document.getElementById("starter-process-check");
    if (!output) return;
    output.hidden = draft.stage === 3 && !hasStarterMeasurements(draft);
    if (output.hidden) return;
    try {
      const { composition, preservative, waterLoss, waterAdded } = starterReadings(draft);
      output.innerHTML = `<p class="caption">${composition.known} ingredient weights recorded · ${fmt(composition.mass)} g total entered.${composition.complete ? "" : " Enter all weights to check actual proportions."}</p>`;
      if (processOutput) processOutput.innerHTML = "";
      const checkRows = (rows: typeof preservative.rows) =>
        `<ul class="starter-reading-checks">${rows.map((row) => `<li class="${/Above|Below reference/.test(row.status) ? "error" : "caption"}">${esc(readingLabels[row.name] ?? row.name)}: ${row.value === null ? "not yet recorded" : `${fmt(row.value)}${row.unit} · ${esc(row.status)}`}</li>`).join("")}</ul>`;
      if (preservative.profile) {
        const checks = preservative.rows.slice(1);
        output.innerHTML += checkRows(processOutput ? checks.slice(0, 1) : checks);
        if (processOutput) processOutput.innerHTML += checkRows(checks.slice(1));
        (processOutput ?? output).innerHTML +=
          `<p class="caption">Reference ranges: ${link(preservative.profile.doseSource)} · <a href="#practice/production">What these checks cover</a></p>`;
      }
      if (waterLoss !== null)
        (processOutput ?? output).innerHTML +=
          `<p class="caption">Estimated water loss: ${fmt(waterLoss)} g.${waterAdded === null ? " Replacement not yet recorded." : ` Recorded replacement: ${fmt(waterAdded)} g.`}</p>`;
    } catch (error) {
      output.innerHTML = `<p class="caption">Readings not checked: ${esc(errorMessage(error))}</p>`;
      if (processOutput) processOutput.innerHTML = output.innerHTML;
    }
  }
  function updatePlan() {
    try {
      const plan = starterPlan(draft);
      $("targets").innerHTML = targetList(plan.batch);
      $("scale-check").innerHTML = plan.flags.length
        ? `<p class="error">Check small quantities: ${plan.flags.map((r) => `${esc(r.name)} (${fmt(r.target)} g)`).join(", ")}.</p><p class="caption">${plan.suggestedBatch <= 500 ? `A batch of at least ${fmt(Math.ceil(plan.suggestedBatch))} g meets the entered rounding and minimum-weight checks. Recheck scale and mixing capacity.` : "A larger batch within this guide’s range will not resolve this. Use a scale suited to these quantities."} Do not replace a precise dose with a spoon measure.</p>${plan.suggestedBatch <= 500 && !hasStarterMeasurements(draft) ? `<button class="button" id="starter-size-suggestion">Use ${Math.ceil(plan.suggestedBatch)} g</button>` : ""}`
        : '<p class="starter-scale-pass">Listed quantities meet the entered rounding and minimum-weight checks.</p>';
      if (document.getElementById("starter-size-suggestion"))
        $("size-suggestion").addEventListener("click", () => {
          draft.batch = String(Math.ceil(plan.suggestedBatch));
          draft.ready.fill(false);
          render();
          $("batch").focus({ preventScroll: true });
        });
    } catch (error) {
      $("scale-check").innerHTML =
        `<p class="caption">${esc(draft.resolution.trim() === "" ? "Enter your scale’s smallest display step, such as 0.01 g." : errorMessage(error))}</p>`;
      const mass = Number(draft.batch);
      $("targets").innerHTML =
        draft.batch.trim() && Number.isFinite(mass) && mass >= 5 && mass <= 500
          ? targetList(mass)
          : '<p class="caption">Enter a batch size to see the quantities.</p>';
    }
  }
  function go(stage: number, reveal = false) {
    if (stage === 2) {
      try {
        const plan = starterPlan(draft);
        if (plan.flags.length)
          throw new Error("Resolve the small-quantity scale checks in Prepare before making.");
        if (reveal && draft.stage === 1) draft.ready.fill(true);
      } catch (error) {
        if (draft.stage !== 1) {
          draft.stage = 1;
          render();
        }
        report(errorMessage(error));
        return;
      }
    }
    const top = window.scrollY;
    draft.stage = stage;
    render();
    window.scrollTo({ top, behavior: "instant" });
    $("stage-title").focus({ preventScroll: true });
    // Footer actions may leave the next step's first fields above the viewport.
    // Step buttons stay in place; an explicit Next/Back reveals the new heading gently.
    if (reveal) {
      const heading = $("stage-title").getBoundingClientRect();
      if (
        heading.top < $("stage-nav").getBoundingClientRect().bottom ||
        heading.bottom > innerHeight
      )
        scrollToSection($("stage-title"));
    }
  }
  function choose(id: string, force = false) {
    if (id === draft.recipe && !force) return;
    pendingImport = null;
    $("confirm-new").textContent = "Start new draft";
    if (
      !force &&
      !hasStarterMeasurements(draft) &&
      !draft.ready.some(Boolean) &&
      !Object.entries(draft.notes).some(([k, v]) => k !== "date" && v.trim() !== "") &&
      !storageError
    ) {
      draft = freshStarterDraft(id);
      render();
      return;
    }
    pendingRecipe = id;
    $("replace").hidden = false;
    $("replace").scrollIntoView({ block: "center", behavior: "instant" });
    $("confirm-new").focus({ preventScroll: true });
  }
  function download(raw: string, label: string) {
    const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = downloadName("first-batch", [label], "json");
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function transfer(action: "record" | "formula" | "comparison") {
    try {
      if (action === "record") {
        openRecord(starterRecord(draft));
        return;
      }
      const plan = starterPlan(draft);
      const balance = draft.recipe === "lotion" ? "water" : "oil";
      if (action === "formula") saveFormula(structuredClone(recipe().formula), plan.batch, balance);
      else planComparison(structuredClone(recipe().formula), plan.batch, balance);
    } catch (error) {
      report(errorMessage(error));
    }
  }
  element("view-start").innerHTML =
    `<div class="page-title"><div><p class="eyebrow">FIRST BATCH</p><h1>First batch guide</h1><p>Choose a recipe, get ready, and keep a few notes as you learn.</p></div><button class="button" id="starter-new">Start another batch</button></div><nav id="starter-stage-nav" class="starter-stage-nav" aria-label="First-batch steps"></nav><div id="starter-replace" class="panel starter-panel" hidden><p>Replace this draft? Download these notes first if you want to keep them. Saved batches stay in your workspace.</p><div class="button-row"><button class="button primary" id="starter-confirm-new">Start new draft</button><button class="button" id="starter-cancel-new">Keep this batch</button><button class="button" id="starter-download-before">Download current notes</button></div></div><p id="starter-message" class="error" role="alert" tabindex="-1" hidden></p><h2 id="starter-stage-title" class="starter-stage-title" tabindex="-1"></h2><div id="starter-content"></div><div class="starter-footer"><div class="button-row"><button class="button" id="starter-back">Back</button><button class="button primary" id="starter-next">Next</button><button class="button" id="starter-save">Save batch record</button></div><p id="starter-save-status" class="caption" role="status"></p><div class="button-row"><button class="text-button" id="starter-download">Download notes</button><label class="button file-button">Restore notes<input id="starter-import" type="file" accept=".json,application/json"></label><a href="#library">Formula library &amp; backups</a></div><p id="starter-draft-status" class="caption" role="status"></p><button class="text-button" id="starter-recover" hidden>Download earlier data for recovery</button></div><div class="starter-explore"><span>Explore more:</span><a href="#compare">Deodorants</a><a href="#lotions">Lotions</a><a href="#balms">Balms &amp; butters</a><a href="#scents">Scent studio</a><a href="#glossary">Glossary</a></div>`;
  $("back").addEventListener("click", () => go(draft.stage - 1, true));
  $("next").addEventListener("click", () => go(draft.stage + 1, true));
  $("new").addEventListener("click", () => choose(draft.recipe, true));
  $("cancel-new").addEventListener("click", () => {
    pendingRecipe = null;
    pendingImport = null;
    $("replace").hidden = true;
    $("new").focus({ preventScroll: true });
  });
  $("confirm-new").addEventListener("click", () => {
    draft = pendingImport ?? freshStarterDraft(pendingRecipe ?? draft.recipe);
    storageError = "";
    earlierRaw = null;
    pendingRecipe = null;
    pendingImport = null;
    render();
    $("stage-title").focus({ preventScroll: true });
  });
  const downloadDraft = () => {
    try {
      download(JSON.stringify(draft, null, 2), draft.notes.batchId || recipe().title);
    } catch (error) {
      report(errorMessage(error));
    }
  };
  $("download").addEventListener("click", downloadDraft);
  $("download-before").addEventListener("click", downloadDraft);
  $("recover").addEventListener("click", () => {
    if (earlierRaw !== null) download(earlierRaw, "earlier-draft");
  });
  $("save").addEventListener("click", async () => {
    try {
      const record = starterRecord(draft);
      const expected = structuredClone(draft.savedVersion);
      saving = true;
      updateStatus();
      await withStorageLock(workspaceKey, () =>
        saveArchive(localStorage, workspaceKey, record, expected),
      );
      workspaceChanged();
      if (draft.recordId === record.id) {
        draft.savedVersion = record;
        refreshSavedCopy();
        persist();
      }
      notify("Batch saved. Its notes are included in workspace backups.");
    } catch (error) {
      report("Batch was not saved: " + errorMessage(error));
    } finally {
      saving = false;
      updateStatus();
    }
  });
  $("import").addEventListener("change", async (event) => {
    const input = event.currentTarget as HTMLInputElement;
    try {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 1024 * 1024) throw new Error("First-batch file exceeds 1 MB.");
      const imported = importStarterDraft(JSON.parse(await file.text()));
      pendingImport = imported;
      pendingRecipe = null;
      $("replace").hidden = false;
      $("confirm-new").textContent = "Restore as new draft";
      $("confirm-new").focus({ preventScroll: true });
      $("replace").scrollIntoView({ block: "center", behavior: "instant" });
    } catch (error) {
      report("Restore rejected; current notes kept: " + errorMessage(error));
    } finally {
      input.value = "";
    }
  });
  onWorkspaceChange(refreshSavedCopy);
  render();
}
