import { initScentOverview } from "./scent-overview.ts";
import { element, errorMessage, optionalNumber } from "./dom.ts";
import {
  scentFamilies,
  scentNumber,
  scentBlend,
  scentPlan,
  adjustScentShare,
  evenScentShares,
  type ScentFamily,
  type ScentPlan,
} from "./scent-model.ts";
import {
  freshScentDraft,
  parseScentSession,
  scentTrialFile,
  parseScentTrialFile,
  type ScentDraft,
  type ScentUndo,
} from "./scent-draft.ts";
import { useCategories } from "./production-data.ts";
import { scrollToSection } from "./navigation.ts";
import { readTabState, writeTabState, tabStateKey, tabStorage } from "./tab-state.ts";
import { downloadName } from "./download-name.ts";
import {
  scentMaterialGroups,
  scentMaterialChoices,
  scentMaterialValue,
} from "./scent-materials.ts";
import type { SharedViewOptions } from "./types.ts";
import { scentPresetLibrary, initScentPresets } from "./scent-presets.ts";
import { scentDraftFromPreset } from "./scent-preset-model.ts";

const esc = (value: unknown) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const quantity = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : scentNumber(value);

export function initScents({ csvDownload }: Pick<SharedViewOptions, "csvDownload">) {
  const root = element("view-scents");
  const storage = tabStorage(),
    key = tabStateKey("scent-draft");
  const categories = useCategories.map((category) => category.id);
  let draft = freshScentDraft();
  let storageError = "",
    earlierRaw: string | null = null;
  let previous: ScentUndo | null = null;
  let pending: ScentDraft | null = null;
  let validBlend: ReturnType<typeof scentBlend> | null = null;
  let validPlan: ScentPlan | null = null;
  let mixUndo: string[] | null = null;
  let mixGesture: string[] | null = null;
  let mixAdjustable = false;
  try {
    const raw = storage?.getItem(key);
    if (raw) {
      earlierRaw = raw;
      ({ draft, undo: previous, mixUndo } = parseScentSession(JSON.parse(raw), categories));
      earlierRaw = null;
    }
  } catch {
    storageError = earlierRaw
      ? "Earlier draft could not be restored. Download earlier data before replacing it."
      : "Draft storage could not be read. Download trial JSON to keep your work.";
  }

  root.innerHTML = `<div class="page-title"><div><h1>Scent studio</h1><p>Calculate blend proportions and finished-batch weights.</p></div></div>
    <section id="scent-planner" aria-label="Scent planner">
      ${scentPresetLibrary()}
      <div class="scent-planner-layout">
        <section class="panel scent-planner" aria-labelledby="scent-blend-title">
          <div class="panel-heading"><h2 id="scent-blend-title">Blend</h2><div class="button-row"><button class="text-button" id="scent-reset">Clear plan</button><button class="text-button" id="scent-undo" hidden>Undo clear</button></div></div>
          <p id="scent-action-status" class="sr-only" role="status"></p>
          <label class="field">Trial name (optional)<input id="scent-name" maxlength="120" placeholder="e.g. Lavender / cedarwood A"></label>
          <p class="caption" id="scent-parts-help">Choose materials from the project or enter a custom name, then drag to adjust their shares. The other materials rebalance automatically.</p>
          <div id="scent-mix-overview" class="scent-mix-overview" role="group" aria-label="Blend overview" hidden></div><div id="scent-materials" class="scent-materials"></div>
          <div class="button-row scent-actions"><button class="button" id="scent-add">Add material</button><button class="button" id="scent-even" disabled>Even mix</button><span class="caption" id="scent-material-count"></span></div>
          <div class="scent-mix-feedback"><p class="caption" id="scent-mix-help"></p><button class="text-button" id="scent-mix-undo" hidden>Undo mix change</button><button class="text-button scent-mobile-action" id="scent-review">View batch weights ↓</button></div>
          <p id="scent-blend-error" class="error" role="status" hidden></p>
          <details class="scent-optional" id="scent-exact"><summary>Exact parts by weight</summary><p class="caption">For a 2:1 blend, enter 2 and 1. Parts do not need to total 100. Moving a share slider converts the mix to parts out of 100.</p><div id="scent-exact-fields" class="scent-family-fields"></div></details>
          <details class="scent-optional" id="scent-family-options"><summary>Aroma families (optional)</summary><div id="scent-family-fields" class="scent-family-fields"></div></details>
          <details class="scent-optional" id="scent-notes-details"><summary>Trial notes</summary><label class="field">Materials and observations<textarea id="scent-notes" rows="4" maxlength="4000" placeholder="Supplier, lot, base, date, and observations"></textarea></label></details>
          <details class="scent-optional" id="scent-files"><summary>Trial files</summary><p class="caption">JSON keeps all entries and can be restored here. CSV contains the calculated breakdown for a spreadsheet.</p><div class="button-row"><button class="button" id="scent-download-json">Download trial JSON</button><button class="button" id="scent-restore">Restore trial JSON</button><input type="file" id="scent-file" accept=".json,application/json" hidden></div><p class="caption" id="scent-file-status" role="status"></p>
            <section id="scent-import-preview" class="scent-import-preview" aria-labelledby="scent-import-title" hidden><h3 id="scent-import-title" tabindex="-1">Restore trial</h3><div id="scent-import-summary"></div><p class="caption">Replaces the current entries. Undo restore will bring them back.</p><div class="button-row"><button class="button primary" id="scent-import-apply">Use this trial</button><button class="button" id="scent-import-cancel">Cancel</button></div></section>
          </details>
          <div class="scent-draft-footer"><p id="scent-draft-status" class="caption"></p><button class="text-button" id="scent-recover" hidden>Download earlier data</button></div>
        </section>
        <section class="panel scent-result" aria-labelledby="scent-breakdown-title">
          <div class="panel-heading"><h2 id="scent-breakdown-title">Batch weights</h2><button class="text-button scent-mobile-action" id="scent-edit">Edit blend ↑</button></div>
          <div class="scent-inputs"><div class="scent-quantity-control"><label class="field" for="scent-batch">Finished batch (g)<input id="scent-batch" type="number" min="5" max="5000" step="any" inputmode="decimal" aria-describedby="scent-batch-help"></label><input class="scent-range" id="scent-batch-range" type="range" min="5" max="500" step="1" aria-label="Adjust finished batch weight" aria-describedby="scent-batch-help"><div class="scent-range-ends" aria-hidden="true"><span>5 g</span><span id="scent-batch-range-max">500 g</span></div><div class="scent-batch-presets" role="group" aria-label="Batch sizes">${[10, 30, 60, 100].map((grams) => `<button class="button" data-scent-batch="${grams}">${grams} g</button>`).join("")}</div><small class="caption" id="scent-batch-help">5–5,000 g, including scent.</small></div>
            <div class="scent-quantity-control"><label class="field" for="scent-total">Scent concentration (%)<input id="scent-total" type="number" min="0" max="100" step="any" inputmode="decimal" placeholder="Not set" aria-describedby="scent-total-help"></label><input class="scent-range" id="scent-total-range" type="range" min="0" max="1" step="0.01" value="0" aria-label="Adjust scent concentration" aria-describedby="scent-total-help"><div class="scent-range-ends" aria-hidden="true"><span>0%</span><span id="scent-total-range-max">1%</span></div><div class="scent-concentration-tools"><label class="field scent-range-scale">Slider range<select id="scent-total-scale" aria-label="Concentration slider range"><option value="1">0–1%</option><option value="5">0–5%</option><option value="100">0–100%</option></select></label><button class="text-button" id="scent-ratio-only">Clear concentration</button></div><small class="caption" id="scent-total-help">Blank shows blend shares only. Slider range is not a use limit.</small></div>
            <label class="field scent-category-field">Intended product use<select id="scent-category">${useCategories.map((category) => `<option value="${category.id}">${esc(category.name)}</option>`).join("")}</select></label></div>
          <p id="scent-error" class="error" role="status" hidden></p><p id="scent-result-status" class="caption" role="status"></p><div id="scent-result"></div>
          <div class="button-row"><button class="button primary" id="scent-download" disabled>Download breakdown CSV</button></div>
          <p class="caption scent-result-boundary">Use a documented concentration for the exact materials and product. <a href="#production/fragrance">Check entered supplier limits</a> · <a href="#production/weighing">Check scale resolution</a>. Enter the plan separately in Batch records.</p>
        </section>
      </div>
      <p class="caption scent-reference-link"><a href="#practice/scents">Scent formulation reference</a> · Proportions, comparisons, product compatibility, and material limits.</p>
    </section>`;
  const rowsRoot = element("scent-materials");
  const renderOverview = initScentOverview(element("scent-mix-overview"), rowsRoot);
  const familiesRoot = element("scent-family-fields");
  const exactRoot = element("scent-exact-fields");
  const categoryInput = element<HTMLSelectElement>("scent-category");
  const batchInput = element<HTMLInputElement>("scent-batch");
  const totalInput = element<HTMLInputElement>("scent-total");
  const nameInput = element<HTMLInputElement>("scent-name");
  const notesInput = element<HTMLTextAreaElement>("scent-notes");
  const error = element("scent-error");
  const blendError = element("scent-blend-error");
  const output = element("scent-result");
  const resultStatus = element("scent-result-status");
  const actionStatus = element("scent-action-status");
  const fileStatus = element("scent-file-status");
  const download = element<HTMLButtonElement>("scent-download");
  const undo = element<HTMLButtonElement>("scent-undo");
  const fileInput = element<HTMLInputElement>("scent-file");
  const preview = element("scent-import-preview");
  const batchRange = element<HTMLInputElement>("scent-batch-range");
  const totalRange = element<HTMLInputElement>("scent-total-range");
  const totalScale = element<HTMLSelectElement>("scent-total-scale");
  const mixUndoButton = element<HTMLButtonElement>("scent-mix-undo");
  const optionalSections = [
    "scent-exact",
    "scent-family-options",
    "scent-notes-details",
    "scent-files",
  ].map((id) => element<HTMLDetailsElement>(id));
  const controlsKey = tabStateKey("scent-controls");
  const controls = readTabState(
    storage,
    controlsKey,
    {
      scale: Number(draft.total) > 5 ? "100" : Number(draft.total) > 1 ? "5" : "1",
      batchMax: Number(draft.batch) > 500 ? "5000" : "500",
      expanded: [
        ...(draft.notes ? ["scent-notes-details"] : []),
        ...(draft.materials.some((material) => material.family !== "Other / not set")
          ? ["scent-family-options"]
          : []),
      ],
    },
    (value) => {
      const state = value as { scale: string; batchMax: string; expanded: string[] } | null;
      if (
        !state ||
        !["1", "5", "100"].includes(state.scale) ||
        !["500", "5000"].includes(state.batchMax) ||
        !Array.isArray(state.expanded) ||
        state.expanded.length > optionalSections.length ||
        !state.expanded.every((id) => optionalSections.some((section) => section.id === id))
      )
        return null;
      return { scale: state.scale, batchMax: state.batchMax, expanded: [...state.expanded] };
    },
  );
  totalScale.value = controls.scale;
  batchRange.max = controls.batchMax;
  optionalSections.forEach((section) => (section.open = controls.expanded.includes(section.id)));
  const rangeKeys = [
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End",
    "PageUp",
    "PageDown",
  ];

  function persist() {
    if (storage && earlierRaw === null) {
      try {
        storage.setItem(key, JSON.stringify({ ...draft, undo: previous, mixUndo }));
        storageError = "";
      } catch {
        storageError = "Draft could not be kept in this tab. Download trial JSON to retain it.";
      }
    }
    element("scent-draft-status").textContent =
      storageError ||
      (storage
        ? "Draft kept in this tab. Download trial JSON before closing."
        : "Draft lasts for this visit. Download trial JSON to keep it.");
    element("scent-recover").hidden = earlierRaw === null;
    persistControls();
  }

  function persistControls() {
    writeTabState(storage, controlsKey, {
      scale: totalScale.value,
      batchMax: batchRange.max,
      expanded: optionalSections.filter((section) => section.open).map((section) => section.id),
    });
  }

  function renderRows(focusIndex?: number) {
    rowsRoot.innerHTML = draft.materials
      .map((material, index) => {
        const value = scentMaterialValue(material.name);
        return `<div class="scent-row" data-scent-row="${index}" role="group" aria-label="Material ${index + 1}"><div class="scent-row-fields"><label class="field">Material ${index + 1}<select data-scent-choice="${index}" aria-describedby="scent-row-help-${index}"><option value="" disabled ${value === "" ? "selected" : ""}>Choose a material…</option>${scentMaterialGroups.map((group) => `<optgroup label="${esc(group.label)}">${group.materials.map((choice) => `<option value="${esc(choice.value)}" ${choice.value === value ? "selected" : ""}>${esc(choice.name)}</option>`).join("")}</optgroup>`).join("")}<option value="custom" ${value === "custom" ? "selected" : ""}>Custom material…</option></select></label><div class="scent-share"><output data-scent-share="${index}" for="scent-share-range-${index}" aria-live="off">—</output><small>of blend</small></div><button class="text-button scent-remove" type="button" data-scent-remove="${index}" aria-label="Remove material ${index + 1}" title="Remove material ${index + 1}" ${draft.materials.length === 1 ? "disabled" : ""}>×</button></div><label class="field scent-custom-name" data-scent-custom="${index}" ${value === "custom" ? "" : "hidden"}>Custom name<input data-scent-name="${index}" value="${esc(material.name)}" maxlength="120" placeholder="Exact material or supplier name" aria-label="Custom name, material ${index + 1}" aria-describedby="scent-row-help-${index}"></label><input class="scent-range" type="range" id="scent-share-range-${index}" data-scent-range="${index}" min="0" max="100" step="0.1" value="0" aria-label="Adjust material ${index + 1} share" aria-describedby="scent-parts-help scent-row-help-${index}" disabled><small id="scent-row-help-${index}" class="scent-row-help" hidden></small></div>`;
      })
      .join("");
    exactRoot.innerHTML = draft.materials
      .map(
        (material, index) =>
          `<label class="field"><span data-scent-exact-label="${index}">${esc(material.name || `Material ${index + 1}`)}</span><input data-scent-parts="${index}" type="number" min="0" max="1000000" step="any" inputmode="decimal" value="${esc(material.parts)}" placeholder="0" aria-label="Parts by weight, material ${index + 1}" aria-describedby="scent-row-help-${index}"></label>`,
      )
      .join("");
    familiesRoot.innerHTML = draft.materials
      .map(
        (material, index) =>
          `<label class="field"><span data-scent-family-label="${index}">${esc(material.name || `Material ${index + 1}`)}</span><select data-scent-family="${index}" aria-label="Aroma family, material ${index + 1}">${scentFamilies.map((family) => `<option ${family === material.family ? "selected" : ""}>${esc(family)}</option>`).join("")}</select></label>`,
      )
      .join("");
    element<HTMLButtonElement>("scent-add").disabled = draft.materials.length >= 8;
    element("scent-material-count").textContent = `${draft.materials.length} of 8 materials`;
    update();
    if (focusIndex !== undefined) focusMaterial(focusIndex);
  }

  function focusMaterial(index: number, preventScroll = false) {
    const custom = rowsRoot.querySelector<HTMLElement>(`[data-scent-custom="${index}"]`)!;
    rowsRoot
      .querySelector<HTMLElement>(`[data-scent-${custom.hidden ? "choice" : "name"}="${index}"]`)
      ?.focus({ preventScroll });
  }

  function readMaterials() {
    return draft.materials.map((_, index) => {
      const name = rowsRoot.querySelector<HTMLInputElement>(`[data-scent-name="${index}"]`)!;
      const family = familiesRoot.querySelector<HTMLSelectElement>(
        `[data-scent-family="${index}"]`,
      )!;
      const parts = exactRoot.querySelector<HTMLInputElement>(`[data-scent-parts="${index}"]`)!;
      draft.materials[index] = {
        name: name.value,
        family: family.value as ScentFamily,
        parts: parts.value,
      };
      familiesRoot.querySelector(`[data-scent-family-label="${index}"]`)!.textContent =
        name.value || `Material ${index + 1}`;
      exactRoot.querySelector(`[data-scent-exact-label="${index}"]`)!.textContent =
        name.value || `Material ${index + 1}`;
      const amount = optionalNumber(parts) ?? 0;
      const needsName = amount > 0 && !name.value.trim();
      const invalidParts = !Number.isFinite(amount) || amount < 0 || amount > 1000000;
      name.setAttribute("aria-invalid", String(needsName));
      rowsRoot
        .querySelector(`[data-scent-choice="${index}"]`)!
        .setAttribute("aria-invalid", String(needsName));
      parts.setAttribute("aria-invalid", String(invalidParts));
      const hint = element(`scent-row-help-${index}`);
      hint.textContent = needsName
        ? "Choose a material or enter a custom name to include it."
        : invalidParts
          ? "Enter parts between 0 and 1,000,000."
          : name.value.trim() && amount === 0
            ? "Move its share slider or enter positive parts to include it."
            : "";
      hint.classList.toggle("error", needsName || invalidParts);
      hint.hidden = !hint.textContent;
      return { name: name.value, family: family.value as ScentFamily, parts: amount };
    });
  }

  function namedIndices() {
    return draft.materials.flatMap((material, index) => (material.name.trim() ? [index] : []));
  }
  function clearMixUndo() {
    mixUndo = null;
    mixGesture = null;
    mixUndoButton.hidden = true;
  }
  function writeMix(indices: number[], shares: number[]) {
    indices.forEach((index, at) => {
      exactRoot.querySelector<HTMLInputElement>(`[data-scent-parts="${index}"]`)!.value = String(
        Number(shares[at].toPrecision(12)),
      );
    });
    update();
  }
  function rangeFill(input: HTMLInputElement) {
    const fraction =
      (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min));
    input.style.setProperty("--scent-range-fill", `${fraction * 100}%`);
  }
  function syncMixControls(materials: ReturnType<typeof readMaterials>) {
    const named = namedIndices();
    const invalid = materials.some(
      (material) =>
        !Number.isFinite(material.parts) ||
        material.parts < 0 ||
        material.parts > 1000000 ||
        (!material.name.trim() && material.parts > 0),
    );
    const total = materials.reduce((sum, material) => sum + material.parts, 0);
    renderOverview(materials, !invalid);
    mixAdjustable = !invalid && named.length >= 2;
    element<HTMLButtonElement>("scent-even").disabled = !mixAdjustable;
    element("scent-mix-help").textContent = invalid
      ? "Complete the material entries to use the share sliders."
      : named.length < 2
        ? "Choose at least two materials to adjust the balance."
        : total === 0
          ? "Move a slider or choose Even mix to begin."
          : "";
    materials.forEach((material, index) => {
      const slider = rowsRoot.querySelector<HTMLInputElement>(`[data-scent-range="${index}"]`)!;
      const share = !invalid && total > 0 ? (material.parts / total) * 100 : 0;
      const name = material.name.trim() || `Material ${index + 1}`;
      slider.disabled = !mixAdjustable || !material.name.trim();
      slider.value = String(share);
      slider.setAttribute("aria-label", `Adjust ${name} share`);
      slider.setAttribute("aria-valuetext", `${scentNumber(share, 1)}% of blend`);
      rangeFill(slider);
      rowsRoot.querySelector(`[data-scent-share="${index}"]`)!.textContent =
        invalid || !material.name.trim() ? "—" : `${scentNumber(share, 1)}%`;
    });
    if (
      materials.some(
        (material) =>
          !Number.isFinite(material.parts) || material.parts < 0 || material.parts > 1000000,
      )
    )
      element<HTMLDetailsElement>("scent-exact").open = true;
  }
  function syncQuantitySliders() {
    const batch = optionalNumber(batchInput);
    if (batch !== null && Number.isFinite(batch) && batch > Number(batchRange.max))
      batchRange.max = "5000";
    batchRange.value = String(batch !== null && Number.isFinite(batch) ? batch : 5);
    batchRange.setAttribute(
      "aria-valuetext",
      batch === null || !batchInput.validity.valid
        ? "Move to set batch weight"
        : `${batchInput.value} grams`,
    );
    element("scent-batch-range-max").textContent = `${Number(batchRange.max).toLocaleString()} g`;
    root
      .querySelectorAll<HTMLButtonElement>("[data-scent-batch]")
      .forEach((button) =>
        button.setAttribute("aria-pressed", String(Number(button.dataset.scentBatch) === batch)),
      );
    const total = optionalNumber(totalInput);
    const current = total !== null && Number.isFinite(total) ? total : 0;
    if (current > Number(totalScale.value)) totalScale.value = current > 5 ? "100" : "5";
    totalRange.max = totalScale.value;
    totalRange.value = String(current);
    totalRange.setAttribute(
      "aria-valuetext",
      total === null || !totalInput.validity.valid
        ? "Not set; move to set concentration"
        : `${totalInput.value}% of finished product`,
    );
    for (const option of totalScale.options) option.disabled = Number(option.value) < current;
    element("scent-total-range-max").textContent = `${totalScale.value}%`;
    element<HTMLButtonElement>("scent-ratio-only").disabled =
      totalInput.value === "" && !totalInput.validity.badInput;
    rangeFill(batchRange);
    rangeFill(totalRange);
  }

  function update() {
    actionStatus.textContent = "";
    draft.name = nameInput.value;
    draft.notes = notesInput.value;
    draft.category = categoryInput.value;
    draft.batch = batchInput.value;
    draft.total = totalInput.value;
    const materials = readMaterials();
    syncMixControls(materials);
    syncQuantitySliders();
    persist();
    error.hidden = true;
    blendError.hidden = true;
    validBlend = null;
    validPlan = null;
    download.disabled = true;
    const batch = optionalNumber(batchInput),
      total = optionalNumber(totalInput);
    const batchInvalid = !batchInput.validity.valid;
    const totalInvalid = !totalInput.validity.valid;
    batchInput.setAttribute(
      "aria-invalid",
      String(batchInvalid || (total !== null && batch === null)),
    );
    totalInput.setAttribute("aria-invalid", String(totalInvalid));
    let batchProblem = "";
    if (batchInvalid) batchProblem = "Enter a finished batch between 5 and 5,000 g.";
    else if (totalInvalid) batchProblem = "Enter a concentration between 0 and 100%.";
    else if (total !== null && batch === null)
      batchProblem = "Enter the finished batch weight to calculate grams.";
    if (batchProblem) {
      error.textContent = batchProblem;
      error.hidden = false;
    }
    try {
      const blend = scentBlend(materials);
      validBlend = blend;
      download.disabled = false;
      if (!batchProblem && batch !== null)
        validPlan = scentPlan({
          batchGrams: batch,
          totalPercent: total,
          useCategory: draft.category,
          materials,
        });
      const plan = validPlan;
      const scentGrams =
        !plan || plan.totalPercent === null ? null : (plan.batchGrams * plan.totalPercent) / 100;
      const statusText =
        scentGrams === null
          ? batchProblem
            ? "Blend shares are available; batch weights need valid entries."
            : batch === null
              ? "Enter a batch weight and concentration to calculate grams."
              : "Enter a scent concentration to calculate grams."
          : `${plan!.batchGrams.toLocaleString()} g finished batch · ${plan!.totalPercent}% scent.`;
      if (resultStatus.textContent !== statusText) resultStatus.textContent = statusText;
      output.innerHTML = `${scentGrams === null ? "" : `<dl class="scent-mass-summary"><div><dt>Scent blend</dt><dd>${scentNumber(scentGrams)} <span>g</span></dd></div><div><dt>Remaining base</dt><dd>${scentNumber(plan!.batchGrams - scentGrams)} <span>g</span></dd></div></dl>`}
        <div class="scent-table-scroll" role="region" aria-label="Scent breakdown" tabindex="0"><table><caption>${scentGrams === null ? "Blend proportions" : "Calculated batch targets"}</caption><thead><tr><th scope="col">Material</th><th scope="col">Blend %</th><th scope="col">Product %</th><th scope="col">Weight (g)</th></tr></thead><tbody>${blend.rows.map((row, index) => `<tr><th scope="row">${esc(row.name)}</th><td>${scentNumber(row.blendShare, 3)}</td><td>${quantity(plan?.rows[index].finishedPercent)}</td><td>${quantity(plan?.rows[index].grams)}</td></tr>`).join("")}</tbody><tfoot><tr><th scope="row">Total scent</th><td>100</td><td>${quantity(plan?.totalPercent)}</td><td>${scentGrams === null ? "—" : scentNumber(scentGrams)}</td></tr></tfoot></table></div>
        <p class="caption">${scentGrams === null ? "Only materials with positive parts are included." : "Scent replaces part of the base to keep the finished mass fixed. Values are calculated targets, not measured weights."}</p>`;
    } catch (cause) {
      const empty =
        cause instanceof Error && cause.message === "Enter a positive amount of blend parts.";
      resultStatus.textContent = empty
        ? "Choose a material to start the blend."
        : "Complete the material entries to calculate blend shares.";
      output.innerHTML = "";
      if (!empty) {
        blendError.textContent = errorMessage(cause);
        blendError.hidden = false;
      }
    }
  }

  function renderDraft(focusIndex?: number) {
    nameInput.value = draft.name;
    notesInput.value = draft.notes;
    categoryInput.value = draft.category;
    batchInput.value = draft.batch;
    totalInput.value = draft.total;
    renderRows(focusIndex);
  }
  function replaceDraft(next: ScentDraft, action: ScentUndo["action"], focusIndex?: number) {
    previous = { draft: structuredClone(draft), action, earlierRaw };
    draft = next;
    storageError = "";
    earlierRaw = null;
    clearMixUndo();
    undo.textContent = `Undo ${action}`;
    undo.hidden = false;
    if (action === "removal") renderRows(focusIndex);
    else renderDraft(focusIndex);
    actionStatus.textContent =
      action === "clear"
        ? "Plan cleared. Undo clear restores the previous entries."
        : action === "preset"
          ? "Preset loaded. Concentration cleared. Undo preset brings back the previous entries."
          : action === "restore"
            ? "Trial restored. Undo restore brings back the previous entries."
            : "Material removed. Undo removal restores the previous blend.";
    if (focusIndex === undefined) undo.focus({ preventScroll: true });
  }
  function downloadJson(value: unknown, name: string) {
    const raw = typeof value === "string" ? value : JSON.stringify(value, null, 2);
    const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function cancelImport() {
    pending = null;
    preview.hidden = true;
    element("scent-restore").focus({ preventScroll: true });
  }
  rowsRoot.addEventListener("pointerdown", (event) => {
    if (event.target instanceof HTMLInputElement && event.target.matches("[data-scent-range]"))
      mixGesture = draft.materials.map((material) => material.parts);
  });
  rowsRoot.addEventListener("keydown", (event) => {
    if (
      event.target instanceof HTMLInputElement &&
      event.target.matches("[data-scent-range]") &&
      rangeKeys.includes(event.key)
    )
      mixGesture = draft.materials.map((material) => material.parts);
  });
  rowsRoot.addEventListener("change", (event) => {
    const choice = event.target;
    if (choice instanceof HTMLSelectElement && choice.matches("[data-scent-choice]")) {
      const index = Number(choice.dataset.scentChoice);
      const name = rowsRoot.querySelector<HTMLInputElement>(`[data-scent-name="${index}"]`)!;
      const custom = choice.value === "custom";
      rowsRoot.querySelector<HTMLElement>(`[data-scent-custom="${index}"]`)!.hidden = !custom;
      clearMixUndo();
      if (custom) {
        name.focus();
        name.select();
      } else {
        const material = scentMaterialChoices.find((material) => material.value === choice.value);
        if (!material) return;
        if (name.value !== material.name)
          familiesRoot.querySelector<HTMLSelectElement>(`[data-scent-family="${index}"]`)!.value =
            "Other / not set";
        name.value = material.name;
      }
      name.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    // A name field can also emit change while focus moves into a slider.
    if (event.target instanceof HTMLInputElement && event.target.matches("[data-scent-range]"))
      mixGesture = null;
  });
  rowsRoot.addEventListener("pointercancel", () => {
    mixGesture = null;
  });
  rowsRoot.addEventListener("input", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.matches("[data-scent-range]")) {
      if (!mixAdjustable) return;
      const indices = namedIndices(),
        index = indices.indexOf(Number(input.dataset.scentRange));
      if (index < 0) return;
      // Keep the starting proportions even when a drag passes through 100%.
      const before = mixGesture ?? draft.materials.map((material) => material.parts);
      mixUndo = before;
      mixGesture = before;
      mixUndoButton.hidden = false;
      writeMix(
        indices,
        adjustScentShare(
          indices.map((at) => Number(before[at])),
          index,
          Number(input.value),
        ),
      );
      return;
    }
    const index = Number(input.dataset.scentName);
    if (
      input.matches("[data-scent-name]") &&
      !draft.materials[index].name.trim() &&
      input.value.trim() &&
      draft.materials[index].parts === ""
    ) {
      const materials = readMaterials(),
        indices = namedIndices();
      if (
        materials.every(
          (material) =>
            Number.isFinite(material.parts) &&
            material.parts >= 0 &&
            material.parts <= 1000000 &&
            (material.name.trim() || material.parts === 0),
        )
      ) {
        clearMixUndo();
        writeMix(
          indices,
          adjustScentShare(
            indices.map((at) => materials[at].parts),
            indices.indexOf(index),
            100 / indices.length,
          ),
        );
        return;
      }
    }
    update();
  });
  exactRoot.addEventListener("input", () => {
    clearMixUndo();
    update();
  });
  element("scent-even").addEventListener("click", () => {
    if (!mixAdjustable) return;
    mixUndo = draft.materials.map((material) => material.parts);
    mixGesture = null;
    mixUndoButton.hidden = false;
    const indices = namedIndices();
    writeMix(indices, evenScentShares(indices.length));
    actionStatus.textContent = "Materials set to equal shares.";
  });
  mixUndoButton.addEventListener("click", () => {
    if (!mixUndo || mixUndo.length !== draft.materials.length) return;
    mixUndo.forEach((value, index) => {
      exactRoot.querySelector<HTMLInputElement>(`[data-scent-parts="${index}"]`)!.value = value;
    });
    clearMixUndo();
    update();
    actionStatus.textContent = "Previous mix restored.";
    rowsRoot.querySelector<HTMLInputElement>("[data-scent-range]:not(:disabled)")?.focus();
  });
  familiesRoot.addEventListener("change", update);
  for (const control of [categoryInput, batchInput, totalInput, nameInput, notesInput])
    control.addEventListener("input", update);
  for (const [range, input] of [
    [batchRange, batchInput],
    [totalRange, totalInput],
  ]) {
    const apply = () => {
      input.value = range.value;
      update();
    };
    range.addEventListener("input", apply);
    // Explicitly choosing the minimum also sets a previously blank quantity.
    range.addEventListener("pointerup", () => {
      if (input.value === "") apply();
    });
    range.addEventListener("keydown", (event) => {
      if (input.value === "" && rangeKeys.includes(event.key)) apply();
    });
  }
  totalScale.addEventListener("change", () => {
    syncQuantitySliders();
    persistControls();
  });
  optionalSections.forEach((section) => section.addEventListener("toggle", persistControls));
  element("scent-ratio-only").addEventListener("click", () => {
    totalInput.value = "";
    update();
    totalInput.focus({ preventScroll: true });
  });
  root.querySelectorAll<HTMLButtonElement>("[data-scent-batch]").forEach((button) =>
    button.addEventListener("click", () => {
      batchRange.max = "500";
      batchInput.value = button.dataset.scentBatch!;
      update();
    }),
  );
  element("scent-add").addEventListener("click", () => {
    if (draft.materials.length >= 8) return;
    clearMixUndo();
    readMaterials();
    draft.materials.push({ name: "", family: "Other / not set", parts: "" });
    renderRows(draft.materials.length - 1);
  });
  rowsRoot.addEventListener("click", (event) => {
    const remove =
      event.target instanceof HTMLElement
        ? event.target.closest<HTMLButtonElement>("[data-scent-remove]")
        : null;
    if (!remove || draft.materials.length <= 1) return;
    const index = Number(remove.dataset.scentRemove);
    readMaterials();
    const next = structuredClone(draft);
    next.materials.splice(index, 1);
    replaceDraft(next, "removal", Math.min(index, next.materials.length - 1));
  });
  element("scent-reset").addEventListener("click", () => replaceDraft(freshScentDraft(), "clear"));
  undo.addEventListener("click", () => {
    if (!previous) return;
    ({ draft, earlierRaw } = previous);
    storageError =
      earlierRaw === null
        ? ""
        : "Earlier draft could not be restored. Download earlier data before replacing it.";
    previous = null;
    clearMixUndo();
    undo.hidden = true;
    if (earlierRaw !== null && storage) {
      try {
        storage.setItem(key, earlierRaw);
      } catch {
        storageError =
          "Earlier data is available for download during this visit. Storage could not be restored.";
      }
    }
    renderDraft(0);
    actionStatus.textContent = "Previous entries restored.";
  });
  element("scent-recover").addEventListener("click", () => {
    if (earlierRaw !== null)
      downloadJson(earlierRaw, downloadName("scent-draft", ["recovery"], "json"));
  });
  element("scent-download-json").addEventListener("click", () => {
    downloadJson(
      scentTrialFile(draft),
      downloadName("scent-trial", [draft.name || "blend"], "json"),
    );
    fileStatus.textContent = "Trial JSON downloaded. Restore it here to continue editing.";
  });
  element("scent-restore").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    pending = null;
    preview.hidden = true;
    try {
      if (file.size > 65536) throw new Error("Choose a trial JSON file no larger than 64 KB.");
      pending = parseScentTrialFile(JSON.parse(await file.text()), categories);
      element("scent-import-summary").innerHTML =
        `<strong>${esc(pending.name || "Unnamed trial")}</strong><ul>${pending.materials.map((material) => `<li>${esc(material.name || "Unnamed material")} · ${esc(material.parts || "0")} ${Number(material.parts) === 1 ? "part" : "parts"}</li>`).join("")}</ul><p class="caption">${pending.batch ? `${esc(pending.batch)} g finished batch` : "Batch weight not entered"} · ${pending.total ? `${esc(pending.total)}% concentration` : "Concentration not entered"} · ${esc(useCategories.find((category) => category.id === pending!.category)!.name)}</p>`;
      fileStatus.textContent = "Review the trial before replacing your entries.";
      preview.hidden = false;
      element("scent-import-title").focus();
    } catch (cause) {
      fileStatus.textContent =
        "Trial was not restored; current entries kept. " + errorMessage(cause);
    } finally {
      fileInput.value = "";
    }
  });
  element("scent-import-apply").addEventListener("click", () => {
    if (!pending) return;
    replaceDraft(pending, "restore");
    pending = null;
    preview.hidden = true;
    fileStatus.textContent = "";
    nameInput.focus({ preventScroll: true });
    scrollToSection(nameInput);
  });
  element("scent-import-cancel").addEventListener("click", () => {
    cancelImport();
    fileStatus.textContent = "Restore cancelled. Current entries kept.";
  });
  initScentPresets((preset) => {
    pending = null;
    preview.hidden = true;
    fileStatus.textContent = "";
    replaceDraft(scentDraftFromPreset(preset, draft), "preset");
    // Keep provenance available without opening optional fields over the mix controls.
    element<HTMLDetailsElement>("scent-notes-details").open = false;
    focusMaterial(0, true);
    scrollToSection(nameInput);
  });
  download.addEventListener("click", () => {
    if (!validBlend) return;
    const plan = validPlan;
    csvDownload(downloadName("scent-trial", [draft.name || "blend"], "csv"), [
      ["Scent trial", draft.name],
      [
        "Intended product use",
        useCategories.find((category) => category.id === draft.category)?.name,
      ],
      ["Finished batch (g), entered", draft.batch],
      ["Total scent blend (% by weight), entered", draft.total],
      [
        "Batch weights calculated",
        plan && plan.totalPercent !== null ? "Yes" : "No; blend shares only",
      ],
      [
        "Safety",
        "Calculated proportions only. Supplier limits and scale suitability have not been checked.",
      ],
      [
        "Material",
        "Aroma family",
        "Parts by weight",
        "Share of blend (%)",
        "Finished product (%)",
        "Weight (g)",
      ],
      ...validBlend.rows.map((row, index) => [
        row.name,
        row.family,
        row.parts,
        row.blendShare,
        plan?.rows[index].finishedPercent,
        plan?.rows[index].grams,
      ]),
      ["Trial notes", draft.notes],
    ]);
  });
  element("scent-review").addEventListener("click", () => {
    const heading = element("scent-breakdown-title");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    scrollToSection(heading);
  });
  element("scent-edit").addEventListener("click", () => {
    focusMaterial(0, true);
    scrollToSection(rowsRoot);
  });
  undo.hidden = previous === null;
  if (previous) undo.textContent = `Undo ${previous.action}`;
  mixUndoButton.hidden = mixUndo === null;
  renderDraft();
}
