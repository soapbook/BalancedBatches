import { initComparisonRuns } from "./comparison-runs.ts";
import { studyDraftShape, responseDraftShape } from "./draft-shapes.ts";
import { workingDraft, persistDraft, queueDraftSave, draftNullable } from "./draft-state.ts";
import { workspaceKey, readWorkspace, newId, same } from "./library-model.ts";
import { workspaceBackupFilename } from "./backup-model.ts";
import {
  formulaChoices,
  onWorkspaceChange,
  workspaceChanged,
  libraryBasis,
  libraryHref,
  savedFormulaPlan,
} from "./workspace.ts";
import { glossaryLink } from "./glossary-data.ts";
import { screenNavigation, updateScreenNavigation, openScreen } from "./navigation.ts";
import { downloadName } from "./download-name.ts";
import type {
  Formula,
  SharedViewOptions,
  Study,
  TrialResponse,
  ComparisonConfig,
  Notify,
} from "./types.ts";
import { element, required, errorMessage, optionalNumber } from "./dom.ts";
import {
  adjustableIngredients,
  comparisonDefaults,
  axisNumber,
  responseNumber,
  summaryNumber,
  trialPlan,
  responseSummary,
  validateStudy,
} from "./methods-model.ts";
import { formulationNotes } from "./production-model.ts";
import { saveComparison, removeSavedComparison, withStorageLock } from "./storage.ts";
import { requiresExplicitDose } from "./formula-roles.ts";
import {
  measurementMethods,
  comparisonContextKey,
  rememberResponses,
  compactResponseContexts,
} from "./measurement-methods.ts";

const $ = element,
  esc = (value: unknown) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
    );
const fmt = (n: number | null | undefined, d = 2) =>
    typeof n === "number" && Number.isFinite(n) ? n.toFixed(d) : "—",
  clone = <T>(value: T): T => structuredClone(value);
const summaryValue = (value: number | null, peers: readonly (number | null)[]) =>
  `<span title="${responseNumber(value)}">${summaryNumber(value, peers)}</span>`;
const key = workspaceKey;
const colors = ["#9272c6", "#279d96", "#db8b27", "#428dc6", "#c96398"];
interface ComparisonDraft {
  study: Study;
  dirty: boolean;
  savedVersion: Study | null;
  contexts: Map<string, Record<string, TrialResponse>>;
}
export function initExperiments({
  link,
  source,
  csvDownload,
  notify,
  prepareBatch,
}: SharedViewOptions & {
  notify: Notify;
  prepareBatch: (formula: Formula, batch: number, notes: Record<string, string>) => void;
}) {
  let refs = formulaChoices();
  const saved = new Map<string, Study>(),
    numbers = new Map<string, number>();
  const drafts = new Map<string, ComparisonDraft>();
  let contexts = new Map<string, Record<string, TrialResponse>>(),
    study = fresh(required(refs.find((f) => f.key === "balm-wax4"))),
    plan: ReturnType<typeof trialPlan> | null = null,
    activeKey = "",
    dirty = true,
    savedVersion: Study | null = null,
    storageProblem = "",
    saving = false;
  let runSheet: ReturnType<typeof initComparisonRuns> | null = null;
  try {
    const ws = readWorkspace(localStorage.getItem(key));
    for (const entry of ws.studies) saved.set(entry.id, clone(entry));
    const active = saved.get(ws.activeStudy ?? "");
    if (active) {
      study = clone(active);
      savedVersion = clone(active);
      dirty = false;
    }
  } catch (e) {
    storageProblem = "Saved workspace was not loaded: " + errorMessage(e);
    notify(storageProblem, { persistent: true });
  }
  function fresh(formula: Formula, batch = 30, balanceId?: string): Study {
    const defaults = comparisonDefaults(formula, balanceId);
    return {
      id: newId("study"),
      kind: "cosmetics-comparison",
      schemaVersion: 1,
      formula: clone(formula),
      config: { mode: "single", batch, repeats: 2, centers: 3, seed: "trial-1", ...defaults },
      notes: {
        studyId: "",
        endpoint: "Spread diameter after fixed load",
        unit: "mm",
        protocol: "",
      },
      responses: {},
    };
  }
  function idFor() {
    return comparisonContextKey(study);
  }
  function remember() {
    if (activeKey) rememberResponses(contexts, activeKey, study.responses);
  }
  function rememberDraft() {
    remember();
    drafts.set(study.id, {
      study: clone(study),
      dirty,
      savedVersion: clone(savedVersion),
      contexts: clone(contexts),
    });
  }
  function draftLabel(id: string, entry: Pick<ComparisonDraft, "study" | "dirty">) {
    if (!numbers.has(id)) numbers.set(id, numbers.size + 1);
    return `${entry.dirty ? "Unsaved" : "Saved"} · ${numbers.get(id)} · ${entry.study.notes.studyId || entry.study.formula.name}`;
  }
  function draftOptions() {
    const all = new Map<string, ComparisonDraft>(
      [...saved].map(([id, s]) => [
        id,
        { study: s, dirty: false, savedVersion: s, contexts: new Map() },
      ]),
    );
    for (const [id, draft] of drafts) all.set(id, draft);
    all.set(study.id, { study, dirty, savedVersion, contexts });
    $("experiment-draft-picker").hidden = all.size < 2;
    $("experiment-draft").innerHTML = [...all]
      .reverse()
      .map(
        ([id, entry]) =>
          `<option value="${id}" ${id === study.id ? "selected" : ""}>${esc(draftLabel(id, entry))}</option>`,
      )
      .join("");
  }
  function openStudy(next: Study) {
    rememberDraft();
    study = clone(next);
    savedVersion = null;
    contexts = new Map();
    dirty = true;
    render();
    openScreen("experiment-design");
    focusWorkingComparison();
  }
  function focusWorkingComparison() {
    $($("experiment-draft-picker").hidden ? "experiment-reference" : "experiment-draft").focus({
      preventScroll: true,
    });
  }
  function response(code: string) {
    return (
      study.responses[code] || (study.responses[code] = { value: null, preparation: "", note: "" })
    );
  }
  function status() {
    $<HTMLButtonElement>("experiment-save").disabled = !plan || saving;
    $<HTMLButtonElement>("experiment-remove").disabled = !saved.has(study.id) || saving;
    $("experiment-status").textContent = dirty ? "Unsaved comparison" : "Saved on this browser";
    const conflict = savedVersion !== null && !same(savedVersion, saved.get(study.id));
    $("experiment-conflict").hidden = !conflict;
    $("experiment-conflict-message").textContent = saved.has(study.id)
      ? "The saved comparison changed in another tab. Your entries are still here."
      : "The saved comparison was removed in another tab. Your entries are still here.";
    $("experiment-resolve-conflict").textContent = saved.has(study.id)
      ? "Keep draft & open saved copy"
      : "Keep as a new comparison";
    $<HTMLButtonElement>("experiment-resolve-conflict").disabled = saving;
    $("experiment-current-name").textContent = study.notes.studyId || study.formula.name;
    const option = $<HTMLSelectElement>("experiment-draft").selectedOptions[0];
    if (option) option.textContent = draftLabel(study.id, { study, dirty });
    try {
      $<HTMLButtonElement>("experiment-backup").disabled = localStorage.getItem(key) === null;
    } catch {
      $<HTMLButtonElement>("experiment-backup").disabled = false;
    }
  }
  function number(
    key: keyof ComparisonConfig,
    label: string,
    min: number,
    max: number,
    accessible = label,
  ) {
    return `<label class="field">${label}<input id="experiment-${key}" aria-label="${accessible}" data-config="${key}" type="number" min="${min}" max="${max}" step="${key === "repeats" ? 1 : "any"}" value="${esc(study.config[key])}"></label>`;
  }
  function options(items: { id: string; name: string }[], value: string) {
    return items
      .map(
        (i) =>
          `<option value="${i.id}" ${i.id === value ? "selected" : ""}>${esc(i.name)}</option>`,
      )
      .join("");
  }
  const view = workingDraft("comparison-view", { advanced: false, measurement: false });
  function rememberView() {
    const root = $("view-experiments");
    view.advanced =
      root.querySelector<HTMLDetailsElement>("#experiment-options")?.open ?? view.advanced;
    view.measurement =
      root.querySelector<HTMLDetailsElement>("#experiment-measurement")?.open ?? view.measurement;
    return view;
  }
  function render() {
    rememberView();
    runSheet?.destroy();
    refs = formulaChoices();
    const variables = adjustableIngredients(study.formula),
      balancers = study.formula.items.filter((i) => !requiresExplicitDose(i));
    $("view-experiments").innerHTML =
      `<div class="page-title comparison-heading"><div><p class="eyebrow">EXPERIMENTS</p><h1>Batch comparisons</h1><p id="experiment-current-name" class="comparison-name">${esc(study.notes.studyId || study.formula.name)}</p></div>
        <div class="comparison-actions"><span class="badge" id="experiment-status"></span><div class="button-row"><button class="button primary" id="experiment-save">Save comparison</button><details class="record-actions" id="experiment-actions"><summary>More actions</summary><div class="record-actions-menu"><div class="button-row"><button class="button" id="experiment-new">New comparison</button><button class="button" id="experiment-remove">Remove saved copy</button></div><p class="caption">Drafts stay in this tab through refresh. Save to include them in backups and share them with other tabs.</p></div></details></div></div>
      </div>
      ${screenNavigation("Comparison screens", [
        ["experiment-design", "Plan"],
        ["experiment-compositions", "Test recipes"],
        ["experiment-budget-panel", "Ingredients"],
        ["experiment-run-panel", "Run sheet"],
        ["experiment-result-panel", "Results"],
        ["experiment-files", "Files"],
      ])}
      <label class="field comparison-draft-picker" id="experiment-draft-picker">Working comparison<select id="experiment-draft" aria-label="Working comparison"></select></label>
      <div id="experiment-conflict" class="note draft-conflict" role="status" hidden><p id="experiment-conflict-message"></p><button class="button" id="experiment-resolve-conflict"></button></div>
      <div class="panel production-panel experiment-design page-section" id="experiment-design">
        <div class="panel-heading"><h2>Plan the comparison</h2></div>
        <div class="production-grid two">
          <label class="field">Starting recipe<select aria-label="Starting recipe" id="experiment-reference"><option value="">${esc(study.formula.name)} · current formula</option>${refs.map((f) => `<option value="${f.key}" ${f.key === study.formula.key && JSON.stringify(f.items) === JSON.stringify(study.formula.items) ? "selected" : ""}>${f.category} · ${esc(f.choiceLabel ?? f.name)}</option>`).join("")}</select><small>${study.formula.libraryRef ? `<a href="${libraryHref(study.formula)}">${esc(libraryBasis(study.formula))}</a> · ` : ""}${source(study.formula.source) ? link(study.formula.source) : "Imported recipe"}</small></label>
          <label class="field">Compare<select id="experiment-mode" data-config="mode"><option value="single" ${study.config.mode === "single" ? "selected" : ""}>One ingredient</option><option value="grid" ${study.config.mode === "grid" ? "selected" : ""}>Two ingredients</option></select></label>
        </div>
        <div class="comparison-variables" id="experiment-variables">
          <div class="comparison-variable"><label class="field"><span id="experiment-a-label">Ingredient to change</span><select id="experiment-a" data-config="a">${options(variables, study.config.a)}</select></label><div class="production-grid two">${number("lowA", "Low (% by weight)", 0, 100, "First ingredient low (% by weight)")}${number("highA", "High (% by weight)", 0, 100, "First ingredient high (% by weight)")}</div></div>
          <div class="comparison-variable experiment-second"><label class="field">Second ingredient<select id="experiment-b" data-config="b">${options(variables, study.config.b)}</select></label><div class="production-grid two">${number("lowB", "Low (% by weight)", 0, 100, "Second ingredient low (% by weight)")}${number("highB", "High (% by weight)", 0, 100, "Second ingredient high (% by weight)")}</div></div>
        </div>
        <p class="caption" id="experiment-substitution"></p>
        <div class="production-grid two comparison-amounts">${number("batch", "Size of each test batch (g)", 5, 500)}${number("repeats", "Fresh batches per level", 1, 5)}</div>
        <details class="comparison-options" id="experiment-options" ${view.advanced ? "open" : ""}><summary>Design options<span class="caption" id="experiment-options-summary"></span></summary><div class="production-grid two"><label class="field">Balancing ingredient<select id="experiment-replacement" data-config="replacement">${options(balancers, study.config.replacement)}</select></label><label class="field experiment-second">Midpoint checkpoints<select aria-label="Midpoint checkpoints" data-config="centers"><option value="0" ${study.config.centers === 0 ? "selected" : ""}>0 · no checkpoints</option><option value="3" ${study.config.centers === 3 ? "selected" : ""}>3 · start / middle / end</option><option value="5" ${study.config.centers === 5 ? "selected" : ""}>5 · evenly interspersed</option></select></label><label class="field">Shuffle key<input id="experiment-seed" data-config="seed" value="${esc(study.config.seed)}" maxlength="120" required></label></div><p class="caption">The ${glossaryLink("balance", "balancing ingredient")} fills the remaining percentage. The same ${glossaryLink("seed", "shuffle key")} keeps the preparation order repeatable.</p></details>
        <details class="comparison-options" id="experiment-measurement" ${view.measurement ? "open" : ""}><summary>Measurement setup<span class="caption" id="experiment-measurement-summary"></span></summary><div class="production-grid two measurement-templates"><label class="field">Measurement checklist<select id="experiment-method">${measurementMethods.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join("")}</select></label><div class="workbench-load"><button class="button" id="experiment-use-method">Use checklist</button></div></div><p class="caption">A checklist replaces the measurement, unit, and method below. Fill in your conditions before making batches.</p><div class="production-grid three">${text("studyId", "Comparison name (optional)")}${text("endpoint", "What to measure")}${text("unit", "Measurement unit")}</div><label class="field">Test method and conditions<textarea aria-label="Test method and conditions" data-note="protocol" rows="${Math.min(10, Math.max(3, study.notes.protocol.split("\n").length))}" maxlength="10000" placeholder="Record the amount applied, load, surface, wait time, temperature, and sample age.">${esc(study.notes.protocol)}</textarea></label></details>
        <div class="comparison-plan-footer" id="experiment-plan-summary"><p id="experiment-plan-total" role="status"></p><a class="button" href="#experiments/recipes">Review test recipes →</a></div>
      </div>
      <p class="error" role="status">${esc(storageProblem)}</p><div id="experiment-error" role="status"></div><div class="panel production-panel" id="experiment-compositions" data-page-section><div class="panel-heading"><h2>Test recipes</h2><span class="badge">% BY WEIGHT</span></div><div id="experiment-groups" class="experiment-group-grid"></div><p class="caption">Select a level to see its ingredient weights.</p><div id="experiment-detail"></div></div>
      <div class="panel production-panel" id="experiment-budget-panel" data-page-section><div class="panel-heading"><h2>Total ingredients needed</h2><button class="button" id="experiment-export-plan">Download preparation CSV</button></div><div id="experiment-budget"></div><p class="caption">Includes every test batch. Allow for losses and kept samples in each batch record.</p></div>
      <div class="panel production-panel" id="experiment-run-panel" data-page-section><div class="panel-heading"><h2>Preparation order and results</h2><button class="button" id="experiment-reviewer">Download reviewer sheet</button></div><p class="caption">Follow the shuffled order. The reviewer sheet shows sample codes without recipe details. ${glossaryLink("seed", "About run order")}.</p><div id="experiment-run-navigation" class="comparison-run-navigation"></div><div id="experiment-runs" class="production-table-scroll weighing-scroll" tabindex="0" role="region" aria-label="Comparison run sheet"></div></div>
      <div class="panel production-panel" id="experiment-result-panel" data-page-section><div class="panel-heading"><h2>Results</h2><span class="badge">MEAN / SD / RUNS</span></div><div id="experiment-analysis" aria-live="polite"></div><p class="caption">Complete the regular runs to see average differences. ${glossaryLink("sd", "What is SD?")} · <a href="#practice/comparisons">How to interpret results</a>.</p></div>
      <div class="panel production-panel page-section" id="experiment-files"><div class="panel-heading"><h2>Downloads and import</h2><span class="badge">FILES</span></div><div class="button-row"><button class="button" id="experiment-json">Download comparison JSON</button><button class="button" id="experiment-backup">Download workspace backup</button><label class="button file-button">Import comparison JSON<input id="experiment-import" type="file" accept=".json,application/json"></label></div><p class="caption">A workspace backup keeps all saved work. Download this comparison separately, or use the CSV sheets above for spreadsheet review.</p></div>`;
    queueDraftSave();
    for (const id of ["experiment-options", "experiment-measurement"]) {
      const details = $<HTMLDetailsElement>(id);
      details.addEventListener("toggle", () => {
        if (!details.isConnected) return;
        rememberView();
        queueDraftSave();
      });
    }
    runSheet = initComparisonRuns(
      $("experiment-run-navigation"),
      $("experiment-runs"),
      () => study.responses,
    );
    bind();
    $("experiment-actions")
      .querySelectorAll("button")
      .forEach((button) =>
        button.addEventListener("click", () => {
          $<HTMLDetailsElement>("experiment-actions").open = false;
        }),
      );
    draftOptions();
    activeKey = idFor();
    remember();
    generate(false);
    status();
  }
  function text(key: keyof Study["notes"], label: string) {
    return `<label class="field">${label}<input aria-label="${label}" data-note="${key}" value="${esc(study.notes[key])}" maxlength="${key === "unit" ? 40 : 500}"></label>`;
  }
  function changed() {
    dirty = true;
    status();
  }
  function bind() {
    $("experiment-resolve-conflict").addEventListener("click", () => {
      try {
        const ws = readWorkspace(localStorage.getItem(key));
        saved.clear();
        for (const entry of ws.studies) saved.set(entry.id, clone(entry));
        const latest = saved.get(study.id);
        if (!savedVersion || same(savedVersion, latest)) {
          status();
          return;
        }
        remember();
        const copy = clone(study);
        copy.id = newId("study");
        drafts.delete(study.id);
        drafts.set(copy.id, {
          study: copy,
          dirty: true,
          savedVersion: null,
          contexts: clone(contexts),
        });
        study = clone(latest ?? copy);
        savedVersion = clone(latest ?? null);
        if (latest) contexts = new Map();
        dirty = !latest;
        render();
        openScreen("experiment-design");
        focusWorkingComparison();
        notify(
          latest
            ? "Saved copy opened. Your earlier entries and results are kept as a separate unsaved comparison."
            : "Your entries are kept as a new comparison. Save it when ready.",
        );
      } catch (error) {
        notify(errorMessage(error), { persistent: true });
      }
    });
    $("experiment-use-method").addEventListener("click", () => {
      const method = required(
        measurementMethods.find((m) => m.id === $<HTMLSelectElement>("experiment-method").value),
      );
      remember();
      for (const key of ["endpoint", "unit", "protocol"] as const) {
        study.notes[key] = method[key];
        required(
          $("experiment-design").querySelector<HTMLInputElement | HTMLTextAreaElement>(
            `[data-note="${key}"]`,
          ),
        ).value = method[key];
      }
      changed();
      generate(true);
      const protocol = required(
        $("experiment-design").querySelector<HTMLTextAreaElement>('[data-note="protocol"]'),
      );
      protocol.rows = Math.min(10, Math.max(3, method.protocol.split("\n").length));
      protocol.focus();
      protocol.setSelectionRange(0, 0);
      protocol.scrollTop = 0;
      measurementSummary();
      notify("Checklist applied. Fill in your test conditions before making batches.");
    });
    $("experiment-draft").addEventListener("change", (event) => {
      const id = (event.currentTarget as HTMLSelectElement).value;
      rememberDraft();
      const remembered = drafts.get(id);
      const draft = (remembered &&
      (remembered.dirty || same(remembered.savedVersion, saved.get(id)) || !saved.has(id))
        ? remembered
        : null) || {
        study: required(saved.get(id)),
        dirty: false,
        savedVersion: required(saved.get(id)),
        contexts: new Map(),
      };
      study = clone(draft.study);
      dirty = draft.dirty;
      savedVersion = clone(draft.savedVersion);
      contexts = clone(draft.contexts);
      render();
      focusWorkingComparison();
    });
    $("experiment-new").addEventListener("click", () =>
      loadFormula(study.formula, study.config.batch, study.config.replacement),
    );
    $("view-experiments")
      .querySelectorAll<HTMLInputElement>("[data-config]")
      .forEach((e) =>
        e.addEventListener("input", () => {
          remember();
          const key = required(e.dataset.config) as keyof ComparisonConfig;
          switch (key) {
            case "mode":
            case "a":
            case "b":
            case "replacement":
            case "seed":
              study.config[key] = e.value;
              break;
            default:
              study.config[key] = key === "centers" ? Number(e.value) : e.valueAsNumber;
          }
          changed();
          generate(true);
        }),
      );
    $("view-experiments")
      .querySelectorAll<HTMLInputElement>("[data-note]")
      .forEach((e) =>
        e.addEventListener("input", () => {
          remember();
          study.notes[required(e.dataset.note) as keyof Study["notes"]] = e.value;
          changed();
          measurementSummary();
          if (required(e.dataset.note) === "studyId") return;
          generate(true);
        }),
      );
    $("experiment-reference").addEventListener("change", (e) => {
      const f = refs.find((f) => f.key === (e.currentTarget as HTMLInputElement).value);
      if (f) {
        const savedPlan = savedFormulaPlan(f);
        loadFormula(
          f,
          savedPlan ? Math.min(500, savedPlan.batch) : study.config.batch,
          savedPlan?.balanceId,
        );
      }
    });
    $("experiment-export-plan").addEventListener("click", () => {
      try {
        if (plan) {
          validateStudy(study);
          csvDownload(comparisonFilename("comparison-runs", "csv"), rows());
        }
      } catch (error) {
        notify("Correct the comparison before export: " + errorMessage(error), {
          persistent: true,
        });
      }
    });
    $("experiment-reviewer").addEventListener("click", () => {
      if (plan)
        csvDownload(comparisonFilename("reviewer-sheet", "csv"), [
          ["Comparison ID", study.notes.studyId],
          ["Endpoint", study.notes.endpoint],
          ["Unit", study.notes.unit],
          ["Protocol", study.notes.protocol],
          ["Sample code", "Response", "Reviewer observations"],
          ...required(plan).runs.map((r) => [r.code, "", ""]),
        ]);
    });
    $("experiment-save").addEventListener("click", async () => {
      try {
        if (storageProblem)
          throw new Error(
            "Existing comparison could not be loaded. Back up its saved JSON and export this working comparison.",
          );
        validateStudy(study);
        const snapshot = clone(study),
          expected = clone(savedVersion);
        saving = true;
        status();
        $<HTMLInputElement>("experiment-save").disabled = true;
        const ws = await withStorageLock(key, () =>
          saveComparison(localStorage, key, snapshot, expected),
        );
        saved.clear();
        for (const entry of ws.studies) saved.set(entry.id, clone(entry));
        const existing = drafts.get(snapshot.id);
        if (existing) {
          existing.savedVersion = clone(snapshot);
          existing.dirty = JSON.stringify(existing.study) !== JSON.stringify(snapshot);
        }
        if (study.id === snapshot.id) {
          savedVersion = clone(snapshot);
          dirty = JSON.stringify(study) !== JSON.stringify(snapshot);
        }
        rememberDraft();
        workspaceChanged();
        draftOptions();
        status();
        notify("Comparison saved on this browser.");
      } catch (e) {
        notify("Comparison not saved: " + errorMessage(e), { persistent: true });
      } finally {
        saving = false;
        status();
        $<HTMLInputElement>("experiment-save").disabled = !plan;
      }
    });
    $("experiment-remove").addEventListener("click", async () => {
      const expected = clone(savedVersion);
      if (!expected) return;
      try {
        saving = true;
        status();
        const ws = await withStorageLock(key, () =>
          removeSavedComparison(localStorage, key, expected),
        );
        saved.clear();
        for (const entry of ws.studies) saved.set(entry.id, clone(entry));
        const working =
            study.id === expected.id ? study : (drafts.get(expected.id)?.study ?? expected),
          copy = clone(working);
        copy.id = newId("study");
        const remembered = drafts.get(expected.id);
        drafts.delete(expected.id);
        const entry = {
          study: copy,
          dirty: true,
          savedVersion: null,
          contexts:
            study.id === expected.id ? clone(contexts) : clone(remembered?.contexts ?? new Map()),
        };
        drafts.set(copy.id, entry);
        if (study.id === expected.id) {
          study = copy;
          dirty = true;
          savedVersion = null;
        }
        workspaceChanged();
        draftOptions();
        status();
        notify("Saved comparison removed. Its working copy remains available.");
      } catch (e) {
        notify("Comparison not removed: " + errorMessage(e), { persistent: true });
      } finally {
        saving = false;
        status();
      }
    });
    $("experiment-backup").addEventListener("click", () => {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) throw new Error("No saved workspace exists.");
        download(workspaceBackupFilename(), raw);
        notify("Workspace backup downloaded.");
      } catch (e) {
        notify("Backup failed: " + errorMessage(e), { persistent: true });
      }
    });
    $("experiment-json").addEventListener("click", () => {
      try {
        validateStudy(study);
        download(comparisonFilename("comparison", "json"), JSON.stringify(study, null, 2));
        notify("Comparison JSON exported.");
      } catch (e) {
        notify("Correct the comparison: " + errorMessage(e), { persistent: true });
      }
    });
    $("experiment-import").addEventListener("change", async (e) => {
      const input = e.currentTarget as HTMLInputElement;
      try {
        const file = input.files?.[0];
        if (!file) return;
        if (file.size > 1024 * 1024) throw new Error("File exceeds 1 MB.");
        const imported = validateStudy(JSON.parse(await file.text()));
        imported.id = newId("study");
        openStudy(imported);
        notify("Comparison imported; save it to keep it on this browser.");
      } catch (error) {
        notify("Import rejected; comparison kept: " + errorMessage(error), { persistent: true });
        input.value = "";
      }
    });
  }
  function measurementSummary() {
    $("experiment-measurement-summary").textContent =
      `${study.notes.endpoint || "Choose what to measure"}${study.notes.unit ? " · " + study.notes.unit : ""}`;
  }
  function generate(switchContext: boolean) {
    plan = null;
    const grid = study.config.mode === "grid",
      balance = study.formula.items.find((i) => i.id === study.config.replacement),
      ingredient = study.formula.items.find((i) => i.id === study.config.a);
    $("experiment-variables").classList.toggle("two-ingredients", grid);
    $("experiment-a-label").textContent = grid ? "First ingredient" : "Ingredient to change";
    $("experiment-substitution").textContent =
      `${grid ? "Both ingredients replace" : (ingredient?.name ?? "This ingredient") + " replaces"} ${balance?.name ?? "the balancing ingredient"}. Other ingredients stay fixed.`;
    $("experiment-options-summary").textContent =
      `Balance: ${balance?.name ?? "choose an ingredient"}${grid ? " · " + study.config.centers + " midpoint checkpoints" : ""}`;
    measurementSummary();
    $("view-experiments")
      .querySelectorAll<HTMLElement>(".experiment-second")
      .forEach((e) => (e.hidden = study.config.mode !== "grid"));
    try {
      plan = trialPlan(study.formula, study.config);
      if (switchContext) {
        activeKey = idFor();
        study.responses = clone(contexts.get(activeKey) || {});
      }
      $("experiment-error").innerHTML = "";
      $("experiment-plan-total").textContent =
        `${plan.runs.length} fresh batches · ${Number(study.config.batch.toPrecision(7))} g each · ${Number(plan.totalMass.toPrecision(7))} g total`;
      const a = required(study.formula.items.find((i) => i.id === study.config.a)),
        b = required(study.formula.items.find((i) => i.id === study.config.b)),
        balance = required(study.formula.items.find((i) => i.id === study.config.replacement));
      $("experiment-groups").innerHTML = required(plan)
        .groups.map(
          (g) =>
            `<button class="experiment-group" data-group="${g.id}" aria-label="Inspect ${g.id} composition"><strong>${g.id === "C" ? "Midpoint checkpoint" : g.id}</strong><span>${esc(a.name)} ${fmt(g.a)}%${study.config.mode === "grid" ? "<br>" + esc(b.name) + " " + fmt(g.b) + "%" : ""}</span><div class="stack" aria-hidden="true">${study.formula.items
              .filter((i) => g.percentages[i.id] > 0)
              .map(
                (i) =>
                  `<span style="width:${g.percentages[i.id]}%;background:${/^#[0-9a-f]{6}$/i.test(i.color ?? "") ? i.color : colors[study.formula.items.indexOf(i) % colors.length]}"></span>`,
              )
              .join(
                "",
              )}</div><small>${esc(balance.name)} remainder: ${fmt(g.percentages[balance.id])}%</small>${formulationNotes(study.formula, g.percentages).length ? '<small class="error">Outside source emulsifier ratio</small>' : ""}</button>`,
        )
        .join("");
      $("experiment-groups")
        .querySelectorAll<HTMLElement>("[data-group]")
        .forEach((e) => e.addEventListener("click", () => detail(required(e.dataset.group))));
      detail(required(plan).groups[0].id);
      $("experiment-budget").innerHTML =
        `<div class="production-metrics"><div><strong>${required(plan).runs.length}</strong><span>fresh batches</span></div><div><strong>${fmt(study.config.batch)} g</strong><span>per run</span></div><div><strong>${fmt(required(plan).totalMass)} g</strong><span>ingredient total</span></div></div><div class="production-table-scroll" tabindex="0" role="region" aria-label="Total ingredient weights"><table><thead><tr><th scope="col">Material</th><th scope="col">Total target (g)</th></tr></thead><tbody>${study.formula.items
          .filter((i) => required(plan).materials[i.id] > 0)
          .map(
            (i) =>
              `<tr><th scope="row">${esc(i.name)}</th><td>${fmt(required(plan).materials[i.id], 4)}</td></tr>`,
          )
          .join("")}</tbody></table></div>`;
      $("experiment-runs").innerHTML =
        `<table><thead><tr><th>Order / sample code</th><th>Level / fresh repeat</th><th>Preparation ID / actual conditions</th><th>Result (${esc(study.notes.unit)})</th><th>Observation</th><th>Weighing record</th></tr></thead><tbody>${required(
          plan,
        )
          .runs.map((r) => {
            const responseRow = response(r.code);
            return `<tr id="comparison-run-${r.code}" data-run-row="${r.code}"><td data-label="Sample"><strong>${r.order} · ${r.code}</strong></td><td data-label="Level / fresh repeat">${r.id === "C" ? "Midpoint" : r.id} · ${r.replicate}</td><td data-label="Preparation ID / actual conditions"><textarea aria-label="${r.code} preparation conditions" data-response="${r.code}" data-key="preparation" placeholder="Batch ID, day, temperature" rows="2" maxlength="2000">${esc(responseRow.preparation)}</textarea></td><td data-label="Result (${esc(study.notes.unit)})"><input aria-label="${r.code} measured result (${esc(study.notes.unit)})" id="response-${r.code}" data-response="${r.code}" data-key="value" type="number" min="-1000000000" max="1000000000" step="any" value="${responseRow.value ?? ""}"></td><td data-label="Observation"><textarea aria-label="${r.code} observation" data-response="${r.code}" data-key="note" placeholder="Sample IDs, readings, appearance" rows="2" maxlength="2000">${esc(responseRow.note)}</textarea></td><td data-label="Weighing record"><button class="text-button" data-prepare="${r.code}">Prepare ${r.code}</button></td></tr>`;
          })
          .join("")}</tbody></table>`;
      $("experiment-runs")
        .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-response]")
        .forEach((e) =>
          e.addEventListener("input", () => {
            const row = response(required(e.dataset.response));
            const key = required(e.dataset.key);
            if (key === "value") row.value = optionalNumber(e as HTMLInputElement);
            else if (key === "preparation" || key === "note") row[key] = e.value;
            changed();
            analysis();
            runSheet?.sync();
          }),
        );
      $("experiment-runs")
        .querySelectorAll<HTMLElement>("[data-prepare]")
        .forEach((e) =>
          e.addEventListener("click", () => {
            try {
              const r = required(
                  required(plan).runs.find((r) => r.code === required(e.dataset.prepare)),
                ),
                formula = {
                  ...clone(study.formula),
                  key: "trial-" + r.code,
                  name: (study.notes.studyId || study.formula.name) + " · " + r.code,
                  items: study.formula.items.map((i) => ({ ...i, percent: r.percentages[i.id] })),
                };
              prepareBatch(formula, study.config.batch, {
                batchId: r.code,
                comparisonProtocol: study.notes.protocol,
                observations:
                  "Comparison " +
                  (study.notes.studyId || study.config.seed) +
                  "; order " +
                  r.order +
                  ", treatment " +
                  r.id +
                  ", independent repeat " +
                  r.replicate +
                  ". Endpoint: " +
                  study.notes.endpoint +
                  " (" +
                  study.notes.unit +
                  "). Preparation notes: " +
                  response(r.code).preparation,
              });
            } catch (error) {
              notify("Run was not transferred: " + errorMessage(error), { persistent: true });
            }
          }),
        );
      runSheet?.setRuns(plan.runs, study.id + ":" + activeKey);
      analysis();
    } catch (e) {
      plan = null;
      if (
        !$<HTMLInputElement>("experiment-seed").validity.valid ||
        !balance ||
        balance.id === study.config.a ||
        (grid && balance.id === study.config.b) ||
        (grid && ![0, 3, 5].includes(study.config.centers))
      )
        $<HTMLDetailsElement>("experiment-options").open = true;
      $("experiment-error").innerHTML =
        `<p class="panel production-panel error">${esc(errorMessage(e))}</p>`;
    }
    $("experiment-plan-summary").hidden = !plan;
    for (const id of ["compositions", "budget-panel", "run-panel", "result-panel"])
      $("experiment-" + id).hidden = !plan;
    for (const id of ["export-plan", "reviewer", "save", "json"])
      $<HTMLInputElement>("experiment-" + id).disabled = !plan || (id === "save" && saving);
    updateScreenNavigation($("view-experiments"));
  }
  function detail(id: string) {
    const g = required(required(plan).groups.find((g) => g.id === id));
    $("experiment-groups")
      .querySelectorAll<HTMLElement>("[data-group]")
      .forEach((e) => e.setAttribute("aria-pressed", String(required(e.dataset.group) === id)));
    $("experiment-detail").innerHTML = `${formulationNotes(study.formula, g.percentages)
      .map((note) => `<p class="note">${esc(note)}</p>`)
      .join(
        "",
      )}<div class="production-table-scroll" tabindex="0" role="region" aria-label="Ingredient weights for recipe ${g.id}"><table><thead><tr><th scope="col">${g.id} ingredient</th><th scope="col">% by weight</th><th scope="col">Per batch (g)</th></tr></thead><tbody>${study.formula.items
      .filter((i) => g.percentages[i.id] > 0)
      .map(
        (i) =>
          `<tr><th scope="row">${esc(i.name)}</th><td>${fmt(g.percentages[i.id], 4)}</td><td>${fmt((g.percentages[i.id] * study.config.batch) / 100, 4)}</td></tr>`,
      )
      .join("")}</tbody></table></div>`;
  }
  function analysis() {
    if (!plan) return;
    try {
      const summary = responseSummary(required(plan), study.responses),
        labels: Record<string, string> = {
          highMinusLow: "Average high − low",
          midpointGap:
            study.config.mode === "single"
              ? "Middle − average of low and high"
              : "Checkpoint − average of four recipes",
          aEffect: "Average difference for A (high − low)",
          bEffect: "Average difference for B (high − low)",
          aAtLowB: "Difference for A when B is low",
          aAtHighB: "Difference for A when B is high",
          differenceOfDifferences: "Change in A’s difference when B changes",
        };
      $("experiment-analysis").innerHTML =
        `<p class="caption">${summary.count} of ${required(plan).runs.length} results recorded · ${esc(study.notes.endpoint)} (${esc(study.notes.unit)}).</p>${plot(summary)}<div class="production-table-scroll" tabindex="0" role="region" aria-label="Results by level"><table><thead><tr><th scope="col">Level</th><th>Recorded / planned</th><th>Average (${esc(study.notes.unit)})</th><th>${glossaryLink("sd", "Sample SD")}</th><th>Observed range</th></tr></thead><tbody>${summary.groups
          .map(
            (g) =>
              `<tr><th scope="row">${g.id}</th><td>${g.n} / ${g.planned}</td><td>${summaryValue(
                g.mean,
                summary.groups.map((group) => group.mean),
              )}</td><td>${summaryValue(
                g.sd,
                summary.groups.map((group) => group.sd),
              )}</td><td>${g.n ? responseNumber(g.min) + " to " + responseNumber(g.max) : "—"}</td></tr>`,
          )
          .join("")}</tbody></table></div>${
          summary.complete
            ? `<div class="experiment-contrasts">${Object.entries(summary.contrasts)
                .map(
                  ([id, value]) =>
                    `<div><span>${labels[id]}</span><strong>${summaryValue(value, Object.values(summary.contrasts))} ${esc(study.notes.unit)}</strong></div>`,
                )
                .join("")}</div>`
            : '<p class="caption">Complete the remaining runs to compare group means.</p>'
        }`;
      $("experiment-analysis")
        .querySelectorAll<HTMLElement>("[data-focus]")
        .forEach((e) => {
          const focus = () => {
            runSheet?.focus(required(e.dataset.focus));
          };
          e.addEventListener("click", focus);
          e.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              focus();
            }
          });
        });
    } catch (e) {
      $("experiment-analysis").innerHTML = `<p class="error">${esc(errorMessage(e))}</p>`;
    }
  }
  function plot(summary: ReturnType<typeof responseSummary>) {
    const measured = required(plan).runs.filter((r) => Number.isFinite(response(r.code).value));
    if (!measured.length)
      return '<div class="experiment-empty">Enter responses to plot batch results, means, and variation.</div>';
    const bounds = [
      ...measured.map((r) => response(r.code).value),
      ...summary.groups
        .filter((g) => g.n)
        .flatMap((g) => [required(g.mean) - (g.sd || 0), required(g.mean) + (g.sd || 0)]),
    ];
    let low = Math.min(...bounds.map((v) => required(v))),
      high = Math.max(...bounds.map((v) => required(v)));
    const pad = (high - low) * 0.12 || Math.abs(high) * 0.1 || 1;
    low -= pad;
    high += pad;
    const ticks = [0, 1, 2, 3, 4].map((n) => ({
        value: low + ((high - low) * n) / 4,
        label: axisNumber(low + ((high - low) * n) / 4, (high - low) / 4),
      })),
      left = Math.max(70, ...ticks.map((t) => t.label.length * 8 + 18));
    const y = (value: number | null) => 230 - ((required(value) - low) / (high - low)) * 190,
      x = (index: number) =>
        left + 25 + (index * (590 - left - 25)) / Math.max(1, summary.groups.length - 1);
    return `<div class="experiment-plot"><svg viewBox="0 0 670 290" role="group" aria-label="${esc(study.notes.endpoint)}: individual run responses and group means with sample standard deviations"><title>Entered observations only; vertical whiskers show sample SD.</title>${ticks.map(({ value, label }) => `<line x1="${left}" x2="625" y1="${y(value)}" y2="${y(value)}" stroke="var(--border)"/><text x="${left - 12}" y="${y(value) + 4}" text-anchor="end">${label}</text>`).join("")}${summary.groups
      .map((g, n) => {
        const xp = x(n),
          points = measured.filter((r) => r.id === g.id);
        return `<text x="${xp}" y="265" text-anchor="middle">${g.id}</text>${points.map((r, k) => `<circle cx="${xp + (k - (points.length - 1) / 2) * 9}" cy="${y(response(r.code).value)}" r="5" fill="${colors[n % colors.length]}" opacity=".7" role="button" tabindex="0" data-focus="${r.code}" aria-label="Inspect ${r.code}: ${responseNumber(response(r.code).value)} ${esc(study.notes.unit)}"><title>${r.code}: ${responseNumber(response(r.code).value)} ${esc(study.notes.unit)}</title></circle>`).join("")}${g.n ? `<line x1="${xp}" x2="${xp}" y1="${y(required(g.mean) - (g.sd || 0))}" y2="${y(required(g.mean) + (g.sd || 0))}" stroke="var(--ink)" stroke-width="2"/><line x1="${xp - 12}" x2="${xp + 12}" y1="${y(g.mean)}" y2="${y(g.mean)}" stroke="var(--ink)" stroke-width="3"/>` : ""}`;
      })
      .join(
        "",
      )}</svg><p class="caption">Points: batches · bar: average · whiskers: ±1 sample SD with at least two results. Select a point to inspect it.</p></div>`;
  }
  function rows() {
    const summary = responseSummary(required(plan), study.responses);
    return [
      ["Comparison ID", study.notes.studyId],
      ["Reference", study.formula.name],
      ["Saved comparison ID", study.id],
      ["Library formula ID", study.formula.libraryRef?.formulaId ?? ""],
      ["Library version ID", study.formula.libraryRef?.versionId ?? ""],
      ["Source", source(study.formula.source)?.url || study.formula.source],
      ["Source method and preset provenance", study.formula.method],
      ["Endpoint", study.notes.endpoint],
      ["Unit", study.notes.unit],
      ["Protocol", study.notes.protocol],
      ["Design setting", "Value"],
      ...Object.entries(study.config),
      [
        "Order",
        "Sample code",
        "Treatment",
        "Independent repeat",
        "A mass %",
        "B mass %",
        ...study.formula.items.map((i) => i.name + " g"),
        "Preparation / conditions",
        "Measured response",
        "Observation",
      ],
      ...required(plan).runs.map((r) => [
        r.order,
        r.code,
        r.id,
        r.replicate,
        r.a,
        r.b ?? "",
        ...study.formula.items.map((i) => r.grams[i.id]),
        response(r.code).preparation,
        response(r.code).value ?? "",
        response(r.code).note,
      ]),
      ["Source formulation note", "Treatment"],
      ...required(plan).groups.flatMap((g) =>
        formulationNotes(study.formula, g.percentages).map((note) => [note, g.id]),
      ),
      ["Summary group", "n", "Planned runs", "Mean", "Sample SD", "Minimum", "Maximum"],
      ...summary.groups.map((g) => [
        g.id,
        g.n,
        g.planned,
        g.mean ?? "",
        g.sd ?? "",
        g.min ?? "",
        g.max ?? "",
      ]),
      ["Descriptive contrast", "Value"],
      ...Object.entries(summary.contrasts),
      [
        "Interpretation",
        "Selected fixed-total substitution paths; independent preparations required. SD is descriptive; no significance, optimum, stability, safety, or shelf-life determination.",
      ],
    ];
  }
  function loadFormula(formula: Formula, batch = 30, balanceId?: string) {
    openStudy(fresh(formula, batch, balanceId));
  }
  function comparisonFilename(kind: string, extension: "csv" | "json") {
    return downloadName(kind, [study.notes.studyId || study.formula.name], extension);
  }
  function download(name: string, text: string) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" })),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function openSavedStudy(id: string) {
    rememberDraft();
    const ws = readWorkspace(localStorage.getItem(key));
    saved.clear();
    for (const entry of ws.studies) saved.set(entry.id, clone(entry));
    const remembered = drafts.get(id);
    const draft = (remembered &&
    (remembered.dirty || same(remembered.savedVersion, saved.get(id)) || !saved.has(id))
      ? remembered
      : null) || {
      study: required(saved.get(id)),
      dirty: false,
      savedVersion: required(saved.get(id)),
      contexts: new Map(),
    };
    study = clone(draft.study);
    dirty = draft.dirty;
    savedVersion = clone(draft.savedVersion);
    contexts = clone(draft.contexts);
    render();
    openScreen("experiment-design");
    focusWorkingComparison();
  }
  function refreshReferences() {
    refs = formulaChoices();
    const select = $<HTMLSelectElement>("experiment-reference");
    select.innerHTML =
      '<option value="">Current formula</option>' +
      refs
        .map(
          (f) =>
            `<option value="${f.key}">${f.category} · ${esc(f.choiceLabel ?? f.name)}</option>`,
        )
        .join("");
  }
  onWorkspaceChange(() => {
    try {
      const ws = readWorkspace(localStorage.getItem(key));
      saved.clear();
      for (const entry of ws.studies) saved.set(entry.id, clone(entry));
      draftOptions();
      refreshReferences();
      status();
    } catch {
      /* Keep working drafts. */
    }
  });
  const restored = workingDraft(
    "experiments",
    {
      study,
      dirty,
      savedVersion,
      contexts,
      drafts,
      numbers,
    },
    {
      study: studyDraftShape(study),
      dirty,
      savedVersion: draftNullable(studyDraftShape(study)),
      contexts: new Map([["context", responseDraftShape]]),
      drafts: new Map([
        [
          study.id,
          {
            study: studyDraftShape(study),
            dirty,
            savedVersion: draftNullable(studyDraftShape(study)),
            contexts: new Map([["context", responseDraftShape]]),
          },
        ],
      ]),
      numbers: new Map([[study.id, 1]]),
    },
  );
  ({ study, dirty, savedVersion, contexts } = restored);
  compactResponseContexts(contexts);
  for (const [id, draft] of restored.drafts) {
    compactResponseContexts(draft.contexts);
    drafts.set(id, draft);
  }
  for (const [id, number] of restored.numbers) numbers.set(id, number);
  render();
  persistDraft("experiments", $("view-experiments"), () => {
    rememberDraft();
    return { study, dirty, savedVersion, contexts, drafts, numbers };
  });
  persistDraft("comparison-view", $("view-experiments"), rememberView);
  const actions = () => $<HTMLDetailsElement>("experiment-actions");
  window.addEventListener("hashchange", () => {
    actions().open = false;
  });
  document.addEventListener("click", (event) => {
    const menu = actions();
    if (menu.open && event.target instanceof Node && !menu.contains(event.target))
      menu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    const menu = actions();
    if (event.key === "Escape" && menu.open && !$("view-experiments").hidden) {
      menu.open = false;
      menu.querySelector("summary")?.focus({ preventScroll: true });
      event.preventDefault();
    }
  });
  return { loadFormula, openSavedStudy };
}
