import { initFilterChips } from "./filter-chips.ts";
import { formulaDraftShape } from "./draft-shapes.ts";
import {
  draftNullable,
  draftDictionary,
  workingDraft,
  persistDraft,
  queueDraftSave,
  draftFields,
  restoreDraftFields,
} from "./draft-state.ts";
import { glossaryLink } from "./glossary-data.ts";
import type { Formula, LibraryFormula, Notify, SharedViewOptions } from "./types.ts";
import { element, required, errorMessage } from "./dom.ts";
import {
  formulaDifferences,
  formulaRatio,
  readWorkspace,
  same,
  workspaceKey,
} from "./library-model.ts";
import { archiveFormula, saveFormulaNote, saveFormulaVersion, withStorageLock } from "./storage.ts";
import { onWorkspaceChange, workspaceChanged } from "./workspace.ts";
import { planBatch } from "./production-model.ts";
import { comparisonDefaults, trialPlan } from "./methods-model.ts";
import { profileMarkup } from "./ingredients.ts";
import { initWorkspaceFiles, workspaceFilesMarkup } from "./workspace-files.ts";
import { downloadName } from "./download-name.ts";
import { screenNavigation, updateScreenNavigation } from "./navigation.ts";
import {
  type NoteDraft,
  type Notebook,
  restoreNotebooks,
  newNotebookNote,
  openNotebookNote,
  finishNoteSave,
  recoverNotebookNote,
  notebookNoteLabel,
} from "./notebook-model.ts";

const $ = element;
const esc = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const fmt = (n: number) => Number(n.toPrecision(7)).toString();
const clone = <T>(v: T): T => structuredClone(v);
const detailSections = [
  "library-recipe",
  "library-version-comparison",
  "library-ratio-options",
  "library-records",
  "library-note-links",
] as const;
const detailFields =
  "#library-compare-a, #library-compare-b, #library-compare-mass, #library-ratio-a, #library-ratio-b, #library-note-filter";
interface DetailView {
  open: string[];
  fields: Record<string, string>;
}
export function initLibrary({
  notify,
  prepareBatch,
  planComparison,
  editFormula,
  openRecord,
  openStudy,
  csvDownload,
  link,
  source,
}: SharedViewOptions & {
  notify: Notify;
  prepareBatch: (formula: Formula, batch: number) => void;
  planComparison: (formula: Formula, batch: number, balanceId: string) => void;
  editFormula: (formula: Formula, batch: number, balanceId: string) => void;
  openRecord: (id: string) => void;
  openStudy: (id: string) => void;
}) {
  let selected: string | null = null,
    versionId: string | null = null;
  let detailDirty = true;
  let savingCapture = false;
  let refreshNotes: (() => void) | null = null;
  let pending: {
    formula: Formula;
    batch: number;
    balanceId: string;
    expectedVersion: string | null;
    familyId: string | null;
    title: string;
    changeNote: string;
  } | null = null;
  const notebooks = new Map<string, Notebook>();
  const savingNotes = new Set<string>();
  const detailViews = workingDraft(
    "library-views",
    new Map<string, DetailView>(),
    new Map([["version", { open: [""], fields: draftDictionary("") }]]),
  );
  let renderedDetailKey = "";
  function rememberDetailView() {
    if (renderedDetailKey) {
      const root = $("library-detail");
      detailViews.set(renderedDetailKey, {
        open: detailSections.filter((id) => root.querySelector<HTMLDetailsElement>("#" + id)?.open),
        fields: draftFields(root, detailFields),
      });
    }
    return detailViews;
  }
  const load = () => readWorkspace(localStorage.getItem(workspaceKey));
  $("view-library").innerHTML =
    `<div class="page-title"><div><p class="eyebrow">FORMULAS / RECORDS</p><h1>Formula library</h1><p>Keep recipe versions, compare changes, and collect observations from your batches.</p></div><a class="button primary" href="#ingredients/workbench">Formula workbench</a></div>${screenNavigation(
      "Formula library screens",
      [
        ["library-collection", "Formulas"],
        ["library-detail", "Versions & notes"],
        ["library-files", "Backup & import"],
      ],
    )}<section class="panel production-panel" id="library-capture" hidden></section><section class="panel production-panel page-section" id="library-collection"><div class="panel-heading"><h2>Saved formulas</h2><span id="library-count" class="badge"></span></div><div class="production-grid three" id="library-filters"><label class="field">Search formulas<input id="library-search" type="search" placeholder="Name, ingredient, or version note"></label><label class="field">Product type<select id="library-category"><option value="all">All products</option><option value="deodorant">Deodorant</option><option value="lotion">Lotion</option><option value="balm">Balm / butter</option></select></label><label class="field">Status<select id="library-scope"><option value="active">Active formulas</option><option value="all">Active and archived</option><option value="archived">Archived formulas</option></select></label></div><div id="library-active-filters"></div><div id="library-list" class="library-list"></div><p class="error" id="library-storage-error" role="status" hidden></p></section><section class="panel production-panel page-section" id="library-detail" hidden></section><section class="panel production-panel page-section" id="library-files">${workspaceFilesMarkup()}</section>`;
  const renderFilterChips = initFilterChips(
    $("library-active-filters"),
    [
      { control: $<HTMLInputElement>("library-search"), label: "Search", reset: "" },
      { control: $<HTMLSelectElement>("library-category"), label: "Product", reset: "all" },
      { control: $<HTMLSelectElement>("library-scope"), label: "Status", reset: "all" },
    ],
    renderCollection,
  );
  function report(e: unknown) {
    notify(errorMessage(e), { persistent: true });
  }
  function renderCollection() {
    try {
      const ws = load(),
        search = $<HTMLInputElement>("library-search").value.toLowerCase().trim(),
        category = $<HTMLSelectElement>("library-category").value,
        scope = $<HTMLSelectElement>("library-scope").value;
      const families = ws.formulas
        .filter(
          (f) =>
            (category === "all" || f.category === category) &&
            (scope === "all" || (scope === "archived" ? f.archived : !f.archived)) &&
            [
              f.title,
              ...f.versions.flatMap((v) => [
                v.formula.name,
                v.changeNote,
                ...v.formula.items.map((i) => i.name),
              ]),
            ]
              .join(" ")
              .toLowerCase()
              .includes(search),
        )
        .reverse();
      $("library-storage-error").textContent = "";
      $("library-storage-error").hidden = true;
      $("library-filters").hidden = ws.formulas.length === 0;
      renderFilterChips();
      if (!ws.formulas.length) $("library-active-filters").hidden = true;
      $("library-count").textContent =
        `${ws.formulas.length} ${ws.formulas.length === 1 ? "FORMULA" : "FORMULAS"}`;
      $("library-list").innerHTML = families.length
        ? families
            .map((f) => {
              const latest = required(f.versions.at(-1));
              const items = latest.formula.items.filter((item) => item.percent > 0);
              const preview =
                items
                  .slice(0, 3)
                  .map((item) => item.name)
                  .join(" · ") + (items.length > 3 ? ` · +${items.length - 3} more` : "");
              const strip = `<span class="library-card-strip" aria-hidden="true">${items.map((item) => `<span style="width:${item.percent}%;background:${esc(item.color ?? "var(--accent)")}"></span>`).join("")}</span>`;
              return `<button class="library-card ${f.id === selected ? "selected" : ""}" data-library-formula="${f.id}" aria-pressed="${f.id === selected}"><strong>${esc(f.title)}</strong><span>${f.category} · ${f.versions.length} ${f.versions.length === 1 ? "version" : "versions"}${f.archived ? " · Archived" : ""}</span>${strip}<span class="library-card-preview"><b>Latest · V${latest.number}</b>${esc(preview)}</span><small>${ws.records.filter((r) => r.formula.libraryRef?.formulaId === f.id).length} batches · ${ws.studies.filter((s) => s.formula.libraryRef?.formulaId === f.id).length} comparisons · ${f.notes.length} notes</small></button>`;
            })
            .join("")
        : ws.formulas.length
          ? '<div class="library-empty"><h3>No formulas match these filters</h3><p>Try another search or include archived formulas.</p><button class="button" id="library-clear-filters">Show all formulas</button></div>'
          : '<div class="library-empty empty-folder"><h3>No formulas saved yet</h3><p>Save your first recipe from the <a href="#ingredients/workbench">formula workbench</a> or a <a href="#production/batches">batch record</a> to start tracking versions.</p><a class="button" href="#library/files">Import a workspace backup</a></div>';
      document.getElementById("library-clear-filters")?.addEventListener("click", () => {
        $<HTMLInputElement>("library-search").value = "";
        $<HTMLSelectElement>("library-category").value = "all";
        $<HTMLSelectElement>("library-scope").value = "all";
        renderCollection();
        $("library-search").focus();
      });
      $("library-list")
        .querySelectorAll<HTMLButtonElement>("[data-library-formula]")
        .forEach((button) =>
          button.addEventListener("click", () => {
            selected = required(button.dataset.libraryFormula);
            versionId = null;
            renderDetail();
            renderCollection();
            openDetail();
            $("library-version").focus({ preventScroll: true });
          }),
        );
    } catch (e) {
      $("library-storage-error").textContent =
        "Saved workspace could not be read: " + errorMessage(e);
      $("library-storage-error").hidden = false;
    }
  }
  const versionOptions = (family: LibraryFormula, value: string | null, all = false) =>
    `${all ? '<option value="">All versions</option>' : ""}${family.versions.map((v) => `<option value="${v.id}" ${v.id === value ? "selected" : ""}>V${v.number} · ${esc(v.formula.name)}</option>`).join("")}`;
  function draftFor(family: LibraryFormula) {
    let book = notebooks.get(family.id);
    if (!book) {
      book = { active: "", drafts: new Map() };
      notebooks.set(family.id, book);
    }
    let draft = book.drafts.get(book.active);
    if (!draft) {
      draft = newNotebookNote(book, versionId);
    }
    return draft;
  }
  function notebookStatus() {
    const book = notebooks.get(selected ?? ""),
      draft = book?.drafts.get(book.active),
      button = document.getElementById("library-note-save");
    if (!book || !draft || !button) return;
    button.toggleAttribute("disabled", savingNotes.has(draft.note.id));
    button.textContent = draft.known ? "Save note changes" : "Add note";
    const option = $<HTMLSelectElement>("library-note-draft").selectedOptions[0];
    if (option) option.textContent = notebookNoteLabel(draft);
    const message = savingNotes.has(draft.note.id)
      ? "Saving note…"
      : same(draft.note, draft.known)
        ? "Saved on this browser"
        : "Unsaved note · kept in this tab through refresh";
    const status = $("library-note-status");
    if (status.textContent !== message) status.textContent = message;
    try {
      const latest = load()
        .formulas.find((f) => f.id === selected)
        ?.notes.find((n) => n.id === draft.note.id);
      $("library-note-conflict").hidden = !draft.known || same(draft.known, latest);
      const conflictMessage = latest
        ? "The saved note changed in another tab. Your text is still here."
        : "The saved note was removed. Your text is still here.";
      const conflictStatus = $("library-note-conflict-message");
      if (conflictStatus.textContent !== conflictMessage)
        conflictStatus.textContent = conflictMessage;
      $("library-note-recover").textContent = latest
        ? "Keep draft & open saved note"
        : "Keep as a new note";
      $<HTMLButtonElement>("library-note-recover").disabled = savingNotes.has(draft.note.id);
    } catch {
      /* The workspace error remains visible without interrupting the editor. */
    }
  }
  function openDetail() {
    if (!selected || !versionId) return;
    location.hash = `library/${selected}/${versionId}`;
    updateScreenNavigation($("view-library"));
  }
  function renderDetail() {
    rememberDetailView();
    renderedDetailKey = "";
    refreshNotes = null;
    try {
      const ws = load(),
        family = ws.formulas.find((f) => f.id === selected);
      $("library-detail").hidden = !family;
      required(
        $("view-library").querySelector<HTMLAnchorElement>('[data-screen-target="library-detail"]'),
      ).hidden = !family;
      updateScreenNavigation($("view-library"));
      if (!family) return;
      const version =
        family.versions.find((v) => v.id === versionId) ?? required(family.versions.at(-1));
      versionId = version.id;
      const detailLink = required(
        $("view-library").querySelector<HTMLAnchorElement>('[data-screen-target="library-detail"]'),
      );
      const option = [
        ...required($("view-library").querySelector<HTMLSelectElement>(".screen-select select"))
          .options,
      ].find((entry) => entry.value === detailLink.hash);
      detailLink.hash = `library/${family.id}/${version.id}`;
      if (option) option.value = detailLink.hash;
      updateScreenNavigation($("view-library"));

      const records = ws.records.filter((r) => r.formula.libraryRef?.formulaId === family.id),
        studies = ws.studies.filter((s) => s.formula.libraryRef?.formulaId === family.id),
        draft = draftFor(family),
        book = required(notebooks.get(family.id));
      const label = (id: string | null) =>
        `V${family.versions.find((v) => v.id === id)?.number ?? "?"}`;
      const refOptions = (kind: "record" | "study", value: string | null) =>
        '<option value="">None</option>' +
        (kind === "record"
          ? records.map((r) => ({
              id: r.id,
              name: `${r.notes.batchId || r.formula.name} · ${r.notes.date || "Undated"} · ${label(r.formula.libraryRef?.versionId ?? null)}`,
              version: r.formula.libraryRef?.versionId,
            }))
          : studies.map((s) => ({
              id: s.id,
              name: `${s.notes.studyId || s.formula.name} · ${label(s.formula.libraryRef?.versionId ?? null)}`,
              version: s.formula.libraryRef?.versionId,
            }))
        )
          .filter((r) => !draft.note.versionId || r.version === draft.note.versionId)
          .map(
            (r) =>
              `<option value="${r.id}" ${r.id === value ? "selected" : ""}>${esc(r.name)}</option>`,
          )
          .join("");
      let comparable = true;
      try {
        comparisonDefaults(version.formula, version.balanceId);
      } catch {
        comparable = false;
      }
      const ratioRows = [
        ...new Map(
          family.versions
            .flatMap((v) => formulaDifferences(v.formula, v.formula))
            .map((r) => [r.key, r]),
        ).values(),
      ];
      const ratioOptions = (index: number) =>
        ratioRows
          .map(
            (r, i) =>
              `<option value="${esc(r.key)}" ${i === index ? "selected" : ""}>${esc(r.name)}</option>`,
          )
          .join("");
      $("library-detail").innerHTML =
        `<div class="panel-heading"><h2>${esc(family.title)}</h2><button class="button" id="library-archive">${family.archived ? "Restore to active" : "Archive formula"}</button></div><div class="production-grid two"><label class="field">Formula version<select id="library-version">${versionOptions(family, version.id)}</select></label><div><span class="badge">${label(version.id)} · ${version.batch} G DEFAULT</span><p class="caption">${esc(version.changeNote || "No change note.")} · Saved ${new Date(version.createdAt).toLocaleDateString()}</p></div></div><div class="button-row"><button class="button primary" id="library-batch">Prepare batch</button><button class="button" id="library-comparison" ${comparable ? "" : "disabled"}>Plan comparison</button><button class="button" id="library-edit">Edit in workbench</button></div><p class="caption">Editing makes a draft; saved versions keep their recipe and method.</p><details class="reference-notes" id="library-recipe"><summary>Ingredients and method · ${label(version.id)}</summary><div class="details-body"><ul>${version.formula.items.map((i) => `<li>${esc(i.name)} · ${fmt(i.percent)}% · ${esc(i.phase)}</li>`).join("")}</ul><p class="library-prose">${esc(version.formula.method)}</p><p class="caption">${source(version.formula.source) ? link(version.formula.source) : esc(version.formula.source)}</p>${profileMarkup(version.formula.items)}</div></details>
      ${family.versions.length > 1 ? `<details class="library-subsection library-detail-options" id="library-version-comparison"><summary><span>Compare versions</span><span class="caption" id="library-compare-summary"></span></summary><div class="production-grid three"><label class="field">Version A<select id="library-compare-a">${versionOptions(family, family.versions.at(-2)!.id)}</select></label><label class="field">Version B<select id="library-compare-b">${versionOptions(family, version.id)}</select></label><label class="field">Comparison mass (g)<input id="library-compare-mass" type="number" min="5" max="5000" step="any" required value="${version.batch}"></label></div><details class="reference-notes" id="library-ratio-options"><summary>Ingredient mass ratio</summary><div class="production-grid two library-ratio-controls"><label class="field">First ingredient in ratio<select id="library-ratio-a">${ratioOptions(0)}</select></label><label class="field">Second ingredient in ratio<select id="library-ratio-b">${ratioOptions(1)}</select></label></div><p id="library-ratio" class="note" role="status"></p></details><div id="library-diff"></div><button class="button" id="library-diff-csv">Download version comparison CSV</button></details>` : ""}
      <details class="library-subsection library-detail-options" id="library-records"><summary><span>Linked batches and comparisons</span><span class="caption">${records.length} ${records.length === 1 ? "batch" : "batches"} · ${studies.length} ${studies.length === 1 ? "comparison" : "comparisons"}</span></summary><div class="library-linked-section"><h3>Batch records</h3><p class="caption">Each record keeps its formula version, actual weights, and essential-oil changes.</p>${records.length ? `<div class="production-table-scroll" tabindex="0" role="region" aria-label="Formula batch records"><table><thead><tr><th>Batch</th><th>Based on</th><th>Planned starting mass</th><th>Recorded bulk yield</th><th>Recorded pH</th><th>Essential oils</th><th>Observations</th></tr></thead><tbody>${records.map((r) => `<tr><th scope="row"><button class="text-button" data-library-record="${r.id}">${esc(r.notes.batchId || r.formula.name)}</button><small>${esc(r.notes.date || "Undated")}</small></th><td>${label(r.formula.libraryRef?.versionId ?? null)}</td><td>${fmt(planBatch(r.settings).batch)} g</td><td>${r.notes.bulkYield ? esc(r.notes.bulkYield) + " g" : "—"}</td><td>${r.settings.pHValue ?? "—"}</td><td>${fmt(r.settings.eo)}%</td><td class="library-prose">${esc(r.notes.observations || "—")}</td></tr>`).join("")}</tbody></table></div>` : '<p class="caption">No saved batches yet. Prepare a batch from this library to link it to a version.</p>'}</div>
      <div class="library-linked-section"><h3>Batch comparisons</h3>${studies.length ? `<div class="production-table-scroll" tabindex="0" role="region" aria-label="Formula comparisons"><table><thead><tr><th>Comparison</th><th>Based on</th><th>Measurement</th><th>Results recorded</th></tr></thead><tbody>${studies.map((s) => `<tr><th scope="row"><button class="text-button" data-library-study="${s.id}">${esc(s.notes.studyId || s.formula.name)}</button></th><td>${label(s.formula.libraryRef?.versionId ?? null)}</td><td>${esc(s.notes.endpoint)}${s.notes.unit ? ` (${esc(s.notes.unit)})` : ""}</td><td>${Object.values(s.responses).filter((r) => r.value !== null).length} / ${trialPlan(s.formula, s.config).runs.length}</td></tr>`).join("")}</tbody></table></div>` : '<p class="caption">No saved comparisons yet.</p>'}</div>
      </details><div class="library-subsection"><div class="panel-heading"><h3>Formula notebook</h3><button class="button" id="library-note-new">New note</button></div><label class="field library-working-note" ${book.drafts.size < 2 ? "hidden" : ""}>Working note<select id="library-note-draft">${[...book.drafts].map(([id, entry]) => `<option value="${esc(id)}" ${id === book.active ? "selected" : ""}>${esc(notebookNoteLabel(entry))}</option>`).join("")}</select></label><p class="caption">Notes stay in this tab through refresh. Save to share them with other tabs and include them in backups.</p><div id="library-note-conflict" class="note draft-conflict" role="status" hidden><p id="library-note-conflict-message"></p><button class="button" id="library-note-recover"></button></div><div class="production-grid two"><label class="field">Note date<input id="library-note-date" type="date" required value="${esc(draft.note.date)}"></label><label class="field">Applies to<select id="library-note-version">${versionOptions(family, draft.note.versionId, true)}</select></label></div><details class="reference-notes" id="library-note-links" ${records.length || studies.length ? "" : "hidden"}><summary>Link to a batch or comparison<span class="caption" id="library-note-links-summary"></span></summary><div class="production-grid two"><label class="field">Related batch<select id="library-note-record">${refOptions("record", draft.note.recordId)}</select></label><label class="field">Related comparison<select id="library-note-study">${refOptions("study", draft.note.studyId)}</select></label></div></details><label class="field">Observation, method, question, or decision<textarea id="library-note-text" rows="4" required maxlength="10000" placeholder="Describe the observation and conditions, or record your next question.">${esc(draft.note.text)}</textarea></label><div class="button-row"><button class="button primary" id="library-note-save">${draft.known ? "Save note changes" : "Add note"}</button></div><p id="library-note-status" class="caption" role="status"></p><label class="field library-note-filter" ${family.versions.length < 2 || !family.notes.length ? "hidden" : ""}>Show notes for<select id="library-note-filter">${versionOptions(family, null, true)}</select></label><div id="library-notes"></div></div>`;
      renderedDetailKey = `${family.id}/${version.id}`;
      const rememberedView = detailViews.get(renderedDetailKey);
      for (const id of detailSections) {
        const details = $("library-detail").querySelector<HTMLDetailsElement>("#" + id);
        if (!details) continue;
        details.open = rememberedView?.open.includes(id) ?? false;
        details.addEventListener("toggle", () => {
          if (!details.isConnected) return;
          rememberDetailView();
          queueDraftSave();
        });
      }
      if (rememberedView) restoreDraftFields($("library-detail"), rememberedView.fields);
      function noteLinkSummary() {
        $("library-note-links-summary").textContent =
          [draft.note.recordId ? "Batch linked" : "", draft.note.studyId ? "Comparison linked" : ""]
            .filter(Boolean)
            .join(" · ") || "Optional";
      }
      noteLinkSummary();
      $("library-version").addEventListener("change", () => {
        versionId = $<HTMLSelectElement>("library-version").value;
        renderDetail();
        openDetail();
        $("library-version").focus({ preventScroll: true });
      });
      $("library-batch").addEventListener("click", () =>
        prepareBatch(clone(version.formula), version.batch),
      );
      $("library-comparison").addEventListener("click", () =>
        planComparison(clone(version.formula), Math.min(500, version.batch), version.balanceId),
      );
      $("library-edit").addEventListener("click", () =>
        editFormula(clone(version.formula), version.batch, version.balanceId),
      );
      $("library-archive").addEventListener("click", async () => {
        try {
          await withStorageLock(workspaceKey, () =>
            archiveFormula(localStorage, workspaceKey, family.id, family.archived),
          );
          workspaceChanged();
          renderDetail();
          notify(
            family.archived ? "Formula restored." : "Formula archived; versions and records kept.",
          );
        } catch (e) {
          report(e);
        }
      });
      $("library-detail")
        .querySelectorAll<HTMLButtonElement>("[data-library-record]")
        .forEach((b) =>
          b.addEventListener("click", () => openRecord(required(b.dataset.libraryRecord))),
        );
      $("library-detail")
        .querySelectorAll<HTMLButtonElement>("[data-library-study]")
        .forEach((b) =>
          b.addEventListener("click", () => openStudy(required(b.dataset.libraryStudy))),
        );
      let renderedNotes = "";
      function renderNotes() {
        const notes = load().formulas.find((f) => f.id === family!.id)?.notes ?? [];
        required($("library-note-filter").closest<HTMLElement>("label")).hidden =
          family!.versions.length < 2 || !notes.length;
        const filter = $<HTMLSelectElement>("library-note-filter").value;
        const signature = JSON.stringify([filter, notes]);
        if (signature === renderedNotes) return;
        renderedNotes = signature;
        $("library-notes").innerHTML =
          notes
            .filter((n) => !filter || n.versionId === filter || n.versionId === null)
            .toSorted((a, b) => b.date.localeCompare(a.date))
            .map(
              (n) =>
                `<article class="library-note"><div><strong>${esc(n.date)} · ${n.versionId ? label(n.versionId) : "All versions"}</strong><button class="text-button" data-library-note="${n.id}">Edit<span class="sr-only"> note from ${n.date}</span></button></div><p class="library-prose">${esc(n.text)}</p>${n.recordId ? `<p class="caption">Batch: ${esc(records.find((r) => r.id === n.recordId)?.notes.batchId || records.find((r) => r.id === n.recordId)?.formula.name)}</p>` : ""}${n.studyId ? `<p class="caption">Comparison: ${esc(studies.find((s) => s.id === n.studyId)?.notes.studyId || studies.find((s) => s.id === n.studyId)?.formula.name)}</p>` : ""}</article>`,
            )
            .join("") || '<p class="caption">No notes for this selection.</p>';
        $("library-notes")
          .querySelectorAll<HTMLButtonElement>("[data-library-note]")
          .forEach((b) =>
            b.addEventListener("click", () => {
              const n = required(notes.find((n) => n.id === b.dataset.libraryNote));
              openNotebookNote(book, n);
              renderDetail();
              $("library-note-text").focus({ preventScroll: true });
            }),
          );
      }
      $("library-note-filter").addEventListener("change", renderNotes);
      refreshNotes = renderNotes;
      renderNotes();
      $("library-note-draft").addEventListener("change", () => {
        book.active = $<HTMLSelectElement>("library-note-draft").value;
        renderDetail();
        $("library-note-draft").focus({ preventScroll: true });
      });
      $("library-note-recover").addEventListener("click", () => {
        try {
          const latest = load()
            .formulas.find((f) => f.id === family.id)
            ?.notes.find((n) => n.id === draft.note.id);
          if (!draft.known || same(draft.known, latest)) {
            notebookStatus();
            return;
          }
          recoverNotebookNote(book, draft, latest);
          renderDetail();
          $("library-note-text").focus({ preventScroll: true });
          notify(
            latest
              ? "Saved note opened. Your earlier text is kept as a separate unsaved note."
              : "Your text is kept as a new note. Save it when ready.",
          );
        } catch (e) {
          report(e);
        }
      });
      for (const suffix of ["date", "version", "record", "study", "text"])
        $("library-note-" + suffix).addEventListener("input", () => {
          const value = ($("library-note-" + suffix) as HTMLInputElement).value;
          if (suffix === "text") {
            draft.note.text = value;
            $<HTMLTextAreaElement>("library-note-text").setCustomValidity("");
          } else if (suffix === "date") draft.note.date = value;
          else draft.note[(suffix + "Id") as "versionId" | "recordId" | "studyId"] = value || null;
          if (suffix === "version") {
            draft.note.recordId = null;
            draft.note.studyId = null;
            renderDetail();
            $("library-note-version").focus({ preventScroll: true });
          }
          noteLinkSummary();
          notebookStatus();
        });
      $("library-note-save").addEventListener("click", async () => {
        if (savingNotes.has(draft.note.id)) return;
        const text = $<HTMLTextAreaElement>("library-note-text");
        text.setCustomValidity(text.value.trim() ? "" : "Enter a note before saving.");
        if (!$<HTMLInputElement>("library-note-date").reportValidity() || !text.reportValidity())
          return;
        savingNotes.add(draft.note.id);
        notebookStatus();
        try {
          const snapshot = clone(draft);
          await withStorageLock(workspaceKey, () =>
            saveFormulaNote(localStorage, workspaceKey, family.id, snapshot.note, snapshot.known),
          );
          finishNoteSave(book, draft, snapshot.note);
          workspaceChanged();
          notify("Formula note saved.");
        } catch (e) {
          report(e);
        } finally {
          savingNotes.delete(draft.note.id);
          notebookStatus();
          queueDraftSave();
        }
      });
      $("library-note-new").addEventListener("click", () => {
        newNotebookNote(book, versionId);
        renderDetail();
        $("library-note-text").focus({ preventScroll: true });
      });
      notebookStatus();
      if (family.versions.length > 1) {
        function ratioText() {
          const a = required(
              family!.versions.find(
                (v) => v.id === $<HTMLSelectElement>("library-compare-a").value,
              ),
            ),
            b = required(
              family!.versions.find(
                (v) => v.id === $<HTMLSelectElement>("library-compare-b").value,
              ),
            ),
            numerator = $<HTMLSelectElement>("library-ratio-a").value,
            denominator = $<HTMLSelectElement>("library-ratio-b").value;
          const value = (formula: Formula) => {
            const rows = formulaDifferences(formula, formula);
            if (
              !rows.some((r) => r.key === denominator) ||
              rows.find((r) => r.key === denominator)!.a === 0
            )
              return "Undefined (denominator is 0%)";
            if (!rows.some((r) => r.key === numerator)) return "0 : 1";
            const ratio = formulaRatio(formula, numerator, denominator);
            return ratio === null ? "Undefined (denominator is 0%)" : fmt(ratio) + " : 1";
          };
          return `Mass ratio · V${a.number}: ${value(a.formula)} · V${b.number}: ${value(b.formula)}`;
        }
        for (const suffix of ["a", "b"])
          $("library-ratio-" + suffix).addEventListener("input", () => {
            $("library-ratio").textContent = ratioText();
          });
        function differences() {
          const a = required(
              family!.versions.find(
                (v) => v.id === $<HTMLSelectElement>("library-compare-a").value,
              ),
            ),
            b = required(
              family!.versions.find(
                (v) => v.id === $<HTMLSelectElement>("library-compare-b").value,
              ),
            ),
            mass = $<HTMLInputElement>("library-compare-mass").valueAsNumber;
          if (!Number.isFinite(mass) || mass < 5 || mass > 5000)
            throw new Error("Enter a comparison mass between 5 and 5,000 g.");
          return { a, b, mass, rows: formulaDifferences(a.formula, b.formula) };
        }
        function renderDiff() {
          try {
            const { a, b, mass, rows } = differences();
            $("library-compare-summary").textContent =
              `V${a.number} → V${b.number} · ${fmt(mass)} g`;
            $("library-ratio").textContent = ratioText();
            $("library-diff").innerHTML =
              `<div class="production-table-scroll" tabindex="0" role="region" aria-label="Formula version differences"><table><thead><tr><th>Ingredient</th><th>V${a.number} %</th><th>V${b.number} %</th><th>Change (${glossaryLink("percentage-points", "pp")})</th><th>V${a.number} g</th><th>V${b.number} g</th><th>Change</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${fmt(r.a)}</td><td>${fmt(r.b)}</td><td>${r.delta > 0 ? "+" : ""}${fmt(r.delta)}</td><td>${fmt((r.a * mass) / 100)}</td><td>${fmt((r.b * mass) / 100)}</td><td><span class="library-delta ${r.delta === 0 ? "unchanged" : r.delta < 0 ? "decrease" : "increase"}" style="--delta:${Math.min(100, Math.abs(r.delta))}%">${r.delta === 0 ? "Unchanged" : r.delta > 0 ? "Increased" : "Decreased"}</span></td></tr>`).join("")}</tbody></table></div><p class="caption">Rows for the same catalog ingredient are combined. Other materials match by their ingredient ID.</p><details class="reference-notes"><summary>Methods and ingredient descriptions</summary><div class="library-method-grid"><div><h4>V${a.number}</h4><p class="library-prose">${esc(a.formula.method)}</p><ul>${a.formula.items.map((i) => `<li>${esc(i.name)} · ${esc(i.role)} · ${esc(i.phase)}</li>`).join("")}</ul></div><div><h4>V${b.number}</h4><p class="library-prose">${esc(b.formula.method)}</p><ul>${b.formula.items.map((i) => `<li>${esc(i.name)} · ${esc(i.role)} · ${esc(i.phase)}</li>`).join("")}</ul></div></div></details>`;
            $<HTMLButtonElement>("library-diff-csv").disabled = false;
          } catch (e) {
            $("library-compare-summary").textContent = "Check comparison settings";
            $("library-diff").textContent = errorMessage(e);
            $("library-ratio").textContent = "";
            $<HTMLButtonElement>("library-diff-csv").disabled = true;
          }
        }
        for (const suffix of ["a", "b", "mass"])
          $("library-compare-" + suffix).addEventListener("input", renderDiff);
        renderDiff();
        $("library-diff-csv").addEventListener("click", () => {
          try {
            const { a, b, mass, rows } = differences();
            csvDownload(downloadName("formula-versions", [family.title], "csv"), [
              ["Formula", family.title],
              ["Comparison mass g", mass],
              ["Version A", a.number],
              ["Version B", b.number],
              ["Ingredient", "A %", "B %", "Change pp", "A g", "B g"],
              ...rows.map((r) => [
                r.name,
                r.a,
                r.b,
                r.delta,
                (r.a * mass) / 100,
                (r.b * mass) / 100,
              ]),
              [
                "Mass ratio numerator",
                $<HTMLSelectElement>("library-ratio-a").selectedOptions[0].textContent,
              ],
              [
                "Mass ratio denominator",
                $<HTMLSelectElement>("library-ratio-b").selectedOptions[0].textContent,
              ],
              ["Mass ratio", ratioText()],
              ["Method A", a.formula.method],
              ["Method B", b.formula.method],
            ]);
          } catch (e) {
            report(e);
          }
        });
      }
      detailDirty = false;
    } catch (e) {
      report(e);
    }
  }
  function captureFormula(formula: Formula, batch: number, balanceId: string) {
    try {
      const ws = load(),
        family = ws.formulas.find((f) => f.id === formula.libraryRef?.formulaId);
      pending = {
        formula: clone(formula),
        batch,
        balanceId,
        familyId: family?.id ?? null,
        expectedVersion: family?.versions.at(-1)?.id ?? null,
        title: formula.name,
        changeNote: "",
      };
      renderCapture();
      location.hash = "library";
      queueDraftSave();
      requestAnimationFrame(() => {
        $("library-capture").scrollIntoView({ block: "start" });
        $("library-capture-family").focus({ preventScroll: true });
      });
    } catch (e) {
      report(e);
    }
  }
  function renderCapture() {
    try {
      const ws = load(),
        { formula, batch } = required(pending);
      $("library-capture").hidden = false;
      $("library-capture").innerHTML =
        `<div class="panel-heading"><h2>Save formula version</h2><button class="button" id="library-capture-cancel">Cancel</button></div><p><strong>${esc(formula.name)}</strong> · ${formula.category} · ${batch} g</p><div class="production-grid two"><label class="field">Save to<select id="library-capture-family"><option value="">New formula</option>${ws.formulas
          .filter((f) => f.category === formula.category)
          .map(
            (f) =>
              `<option value="${f.id}" ${f.id === pending?.familyId ? "selected" : ""}>${esc(f.title)} · latest V${f.versions.length}${f.archived ? " · Archived" : ""}</option>`,
          )
          .join(
            "",
          )}</select></label><label class="field">New formula name<input id="library-capture-title" maxlength="300" value="${esc(pending?.title)}"></label></div><label class="field">Version change note<textarea id="library-capture-change" maxlength="4000" rows="2" placeholder="What changed, and what do you want to learn?">${esc(pending?.changeNote)}</textarea></label><p id="library-capture-basis" class="caption"></p><div class="button-row"><button class="button primary" id="library-capture-save">Save version</button></div><p class="error" id="library-capture-error" role="status" hidden></p>`;
      function basis(update: boolean) {
        const latest = load();
        const f = latest.formulas.find(
          (f) => f.id === $<HTMLSelectElement>("library-capture-family").value,
        );
        if (update) {
          required(pending).familyId = f?.id ?? null;
          required(pending).expectedVersion = f?.versions.at(-1)?.id ?? null;
        }
        $<HTMLInputElement>("library-capture-title").disabled = !!f;
        const parent = ws.formulas
          .find((f) => f.id === formula.libraryRef?.formulaId)
          ?.versions.find((v) => v.id === formula.libraryRef?.versionId);
        $("library-capture-basis").textContent =
          (parent ? `Working copy based on V${parent.number}. ` : "") +
          (f
            ? `Saves V${f.versions.length + 1} to ${f.title}. Earlier versions stay available.`
            : "Saves the first version of a new formula.");
      }
      const familySelect = $<HTMLSelectElement>("library-capture-family");
      if (pending?.familyId && !ws.formulas.some((f) => f.id === pending?.familyId))
        familySelect.add(new Option("Original formula is unavailable", pending.familyId));
      familySelect.value = pending?.familyId ?? "";
      basis(false);
      $("library-capture-family").addEventListener("change", () => basis(true));
      for (const [id, field] of [
        ["library-capture-title", "title"],
        ["library-capture-change", "changeNote"],
      ] as const)
        $(id).addEventListener("input", () => {
          required(pending)[field] = $<HTMLInputElement | HTMLTextAreaElement>(id).value;
        });
      $("library-capture-cancel").addEventListener("click", () => {
        pending = null;
        $("library-capture").hidden = true;
      });
      $("library-capture-save").addEventListener("click", async () => {
        if (savingCapture) return;
        savingCapture = true;
        const button = $<HTMLButtonElement>("library-capture-save");
        button.disabled = true;
        const submitted = required(pending);
        try {
          const snapshot = clone(submitted);
          const saved = await withStorageLock(workspaceKey, () =>
            saveFormulaVersion(localStorage, workspaceKey, snapshot),
          );
          const savedVersionId = required(saved.versions.at(-1)).id;
          if (pending === submitted && same(pending, snapshot)) {
            selected = saved.id;
            versionId = savedVersionId;
            pending = null;
            $("library-capture").hidden = true;
            renderDetail();
            openDetail();
            $("library-version").focus({ preventScroll: true });
          } else if (pending === submitted) {
            // Advance only the submitted destination; keep later edits and explicit destination changes.
            if (
              pending.familyId === snapshot.familyId &&
              pending.expectedVersion === snapshot.expectedVersion &&
              pending.title === snapshot.title
            ) {
              pending.familyId = saved.id;
              pending.expectedVersion = savedVersionId;
            }
            renderCapture();
          }
          workspaceChanged();
          notify(
            `Formula saved · V${saved.versions.length}.${pending === submitted ? " Later edits are still in the save form." : ""}`,
          );
        } catch (e) {
          if (pending === submitted) {
            $("library-capture-error").textContent = errorMessage(e);
            $("library-capture-error").hidden = false;
          } else report(e);
        } finally {
          savingCapture = false;
          button.disabled = false;
          $<HTMLButtonElement>("library-capture-save").disabled = false;
          queueDraftSave();
        }
      });
      $<HTMLButtonElement>("library-capture-save").disabled = savingCapture;
    } catch (e) {
      report(e);
    }
  }
  initWorkspaceFiles(notify, (workspace) => {
    selected ??= workspace.formulas.at(-1)?.id ?? null;
    renderDetail();
  });
  for (const suffix of ["search", "category", "scope"])
    $("library-" + suffix).addEventListener("input", renderCollection);
  onWorkspaceChange(() => {
    renderCollection();
    detailDirty = true;
    try {
      refreshNotes?.();
      notebookStatus();
    } catch {
      /* Keep the editor when shared storage cannot be read. */
    }
  });
  function selectFromHash() {
    const [route, familyId, requestedVersion] = location.hash.slice(1).split("/");
    if (route !== "library") return;
    try {
      const family = load().formulas.find((f) => f.id === familyId);
      if (!family) {
        if (detailDirty) renderDetail();
        return;
      }
      const nextVersion =
        family.versions.find((v) => v.id === requestedVersion) ?? required(family.versions.at(-1));
      // Screen-only changes keep mounted controls, comparison choices, and keyboard focus.
      if (selected === family.id && versionId === nextVersion.id && !detailDirty) return;
      selected = family.id;
      versionId = nextVersion.id;
    } catch {
      renderCollection();
      return;
    }
    renderCollection();
    renderDetail();
  }
  try {
    selected =
      load()
        .formulas.filter((f) => !f.archived)
        .at(-1)?.id ?? null;
  } catch {
    /* Show storage error with backup access. */
  }

  const fields = "#library-search, #library-category, #library-scope";
  const restored = workingDraft(
    "library",
    {
      selected,
      versionId,
      pending,
      notebooks,
      noteDrafts: new Map<string, NoteDraft>(),
      fields: draftFields($("view-library"), fields),
    },
    {
      selected: draftNullable(""),
      versionId: draftNullable(""),
      pending: draftNullable({
        formula: formulaDraftShape,
        batch: 0,
        balanceId: "",
        familyId: draftNullable(""),
        expectedVersion: draftNullable(""),
        title: "",
        changeNote: "",
      }),
      fields: draftDictionary(""),
    },
  );
  ({ selected, versionId, pending } = restored);
  for (const [id, book] of restoreNotebooks(restored.notebooks, restored.noteDrafts))
    notebooks.set(id, book);
  restoreDraftFields($("view-library"), restored.fields);
  renderCollection();
  renderDetail();
  if (pending) renderCapture();
  persistDraft("library", $("view-library"), () => ({
    selected,
    versionId,
    pending,
    notebooks,
    fields: draftFields($("view-library"), fields),
  }));
  persistDraft("library-views", $("library-detail"), rememberDetailView);
  return { captureFormula, selectFromHash };
}
