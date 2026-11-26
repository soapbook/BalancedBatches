import { element, errorMessage } from "./dom.ts";
import {
  backupDestination,
  previewWorkspaceImport,
  workspaceBackupFilename,
  workspaceInventory,
} from "./backup-model.ts";
import { readWorkspace, validateWorkspace, workspaceKey } from "./library-model.ts";
import { importWorkspace, withStorageLock } from "./storage.ts";
import { onWorkspaceChange, workspaceChanged } from "./workspace.ts";
import { workingDraft, workingKey, writeDraft } from "./draft-state.ts";
import { tabStorage } from "./tab-state.ts";
import type { Notify, Workspace } from "./types.ts";

const labels = {
  formulas: "Formulas",
  versions: "Versions",
  notes: "Notebook notes",
  records: "Batches",
  studies: "Comparisons",
} as const;
const fields = Object.keys(labels) as (keyof typeof labels)[];
const singular = {
  formulas: "formula",
  versions: "version",
  notes: "notebook note",
  records: "batch",
  studies: "comparison",
};

export function workspaceFilesMarkup() {
  return `<div class="panel-heading"><h2>Backup and import</h2><span class="badge">JSON</span></div>
    <h3>Saved in this browser</h3><div id="library-inventory" class="backup-inventory"></div>
    <p class="caption">Workspace backups include saved formulas, versions, notebook notes, batches, and comparisons. Save your work first. Unsaved drafts, scent trials, and guide checklists use their own downloads.</p>
    <div class="button-row"><button class="button" id="library-export">Download workspace backup</button></div>
    <div class="backup-import"><h3>Import a workspace backup</h3><p>Choose a file to review its contents before adding anything. Matching entries are kept once; conflicts stop the import.</p>
    <label class="button file-button">Choose backup JSON<input type="file" id="library-import" accept=".json,application/json"></label>
    <p id="library-file-status" role="status" class="caption"></p>
    <div id="library-import-preview" class="backup-preview" hidden><h3 id="library-import-name" tabindex="-1"></h3><div id="library-import-summary"></div><p id="library-import-recovery" class="caption"></p><div class="button-row"><button class="button primary" id="library-import-apply">Import additions</button><button class="button" id="library-import-cancel">Dismiss preview</button></div></div></div>`;
}

export function initWorkspaceFiles(notify: Notify, imported: (workspace: Workspace) => void) {
  const $ = element,
    input = $<HTMLInputElement>("library-import"),
    apply = $<HTMLButtonElement>("library-import-apply"),
    cancel = $<HTMLButtonElement>("library-import-cancel"),
    status = $("library-file-status"),
    preview = $("library-import-preview"),
    summary = $("library-import-summary");
  let pending = workingDraft("workspace-import", { raw: "", name: "" }),
    retained = !!pending.raw,
    saving = false,
    sequence = 0;
  const load = () => readWorkspace(localStorage.getItem(workspaceKey));

  function keepPreview() {
    // Large backups must not crowd out the tab's working recipes and measurements.
    retained = false;
    try {
      const storage = tabStorage();
      storage?.removeItem(workingKey("workspace-import"));
      if (pending.raw.length <= 500_000) {
        writeDraft(storage, workingKey("workspace-import"), pending);
        retained = !!pending.raw;
      }
    } catch {
      /* The in-memory preview is still usable; its recovery status is shown below. */
    }
  }
  function renderInventory() {
    try {
      const counts = workspaceInventory(load());
      $("library-inventory").innerHTML = fields
        .map((key) => `<div><strong>${counts[key]}</strong><span>${labels[key]}</span></div>`)
        .join("");
    } catch {
      $("library-inventory").textContent =
        "Saved data could not be read. Download its stored contents for recovery before making changes.";
    }
  }
  function renderPreview() {
    preview.hidden = !pending.raw;
    apply.disabled = true;
    input.disabled = saving;
    cancel.disabled = saving;
    apply.textContent = saving ? "Importing…" : "Import additions";
    if (!pending.raw) return;
    $("library-import-name").textContent = pending.name;
    $("library-import-recovery").textContent = retained
      ? "This preview is kept in this tab through refresh. It has not been imported."
      : "This preview is available for this visit. Choose the file again after refreshing.";
    try {
      const value: unknown = JSON.parse(pending.raw),
        destination = backupDestination(value);
      if (destination) {
        summary.replaceChildren();
        const p = document.createElement("p"),
          a = document.createElement("a");
        p.textContent = "This file uses a different project format. ";
        a.href = destination.href;
        a.textContent = destination.label;
        p.append(a, ". Choose the file again there.");
        summary.append(p);
        return;
      }
      const incoming = validateWorkspace(value),
        result = previewWorkspaceImport(load(), incoming);
      summary.innerHTML = `<div class="production-table-scroll"><table class="backup-table"><caption>Backup contents and additions to this browser</caption><thead><tr><th scope="col">Saved work</th><th scope="col">In file</th><th scope="col">To add</th></tr></thead><tbody>${fields.map((key) => `<tr><th scope="row">${labels[key]}</th><td>${result.contents[key]}</td><td>${result.additions[key]}</td></tr>`).join("")}</tbody></table></div><p>${result.hasAdditions ? "Import adds the entries above and keeps your existing saved work. Drafts stay in their current tabs." : "Everything in this file is already saved here. There is nothing to add."}</p>`;
      apply.disabled = saving || !result.hasAdditions;
    } catch (e) {
      summary.textContent = "Cannot import this file. " + errorMessage(e);
    }
  }
  function clearPreview() {
    sequence++;
    pending = { raw: "", name: "" };
    keepPreview();
    renderPreview();
  }
  $("library-export").addEventListener("click", () => {
    try {
      // Preserve the raw-data recovery path even when stored data cannot be validated.
      const raw = localStorage.getItem(workspaceKey) ?? JSON.stringify(load(), null, 2),
        url = URL.createObjectURL(new Blob([raw], { type: "application/json" })),
        a = document.createElement("a");
      a.href = url;
      a.download = workspaceBackupFilename();
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = "Workspace backup downloaded.";
    } catch (e) {
      status.textContent = "Backup could not be downloaded. " + errorMessage(e);
    }
  });
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    clearPreview();
    const current = sequence;
    status.textContent = "Reading backup…";
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error("Workspace file exceeds 20 MB.");
      const raw = await file.text();
      if (current !== sequence) return;
      if (!raw.trim()) throw new Error("The file is empty. Choose a workspace backup JSON file.");
      pending = { raw, name: file.name };
      keepPreview();
      status.textContent = "File ready for review. Nothing has been imported.";
      renderPreview();
      $("library-import-name").focus();
    } catch (e) {
      if (current === sequence) status.textContent = "File could not be read. " + errorMessage(e);
    } finally {
      if (current === sequence) input.value = "";
    }
  });
  cancel.addEventListener("click", () => {
    clearPreview();
    status.textContent = "Preview dismissed. Nothing was imported.";
    input.focus();
  });
  apply.addEventListener("click", async () => {
    if (saving || !pending.raw) return;
    let completed = false;
    saving = true;
    renderPreview();
    try {
      const result = await withStorageLock(workspaceKey, () => {
        // Recheck against the latest saved data after other tabs release the lock.
        const changes = previewWorkspaceImport(load(), readWorkspace(pending.raw)),
          workspace = changes.hasAdditions
            ? importWorkspace(localStorage, workspaceKey, pending.raw)
            : load();
        return { workspace, changes };
      });
      clearPreview();
      imported(result.workspace);
      workspaceChanged();
      status.textContent = result.changes.hasAdditions
        ? "Import complete. Added: " +
          fields
            .filter((key) => result.changes.additions[key] > 0)
            .map((key) => {
              const count = result.changes.additions[key];
              return `${count} ${singular[key]}${count === 1 ? "" : "s"}`;
            })
            .join(", ") +
          "."
        : "Everything in this file is already saved here. Nothing needed to be added.";
      notify("Workspace import complete.");
      completed = true;
    } catch (e) {
      status.textContent = "Import rejected; saved workspace kept. " + errorMessage(e);
    } finally {
      saving = false;
      renderInventory();
      renderPreview();
      if (completed) input.focus();
    }
  });
  onWorkspaceChange(() => {
    renderInventory();
    renderPreview();
  });
  renderInventory();
  renderPreview();
}
