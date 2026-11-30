import type { Workspace } from "./types.ts";
import { localDate, mergeWorkspace } from "./library-model.ts";
import { downloadName } from "./download-name.ts";

export function workspaceBackupFilename() {
  return downloadName("balanced-batches-workspace", [localDate()], "json");
}

export function workspaceInventory(workspace: Workspace) {
  return {
    formulas: workspace.formulas.length,
    versions: workspace.formulas.reduce((sum, family) => sum + family.versions.length, 0),
    notes: workspace.formulas.reduce((sum, family) => sum + family.notes.length, 0),
    records: workspace.records.length,
    studies: workspace.studies.length,
  };
}

/** Use the real merge validation for previews, including conflicts and capacity limits. */
export function previewWorkspaceImport(current: Workspace, incoming: Workspace) {
  const merged = mergeWorkspace(current, incoming),
    before = workspaceInventory(current),
    after = workspaceInventory(merged),
    additions = {
      formulas: after.formulas - before.formulas,
      versions: after.versions - before.versions,
      notes: after.notes - before.notes,
      records: after.records - before.records,
      studies: after.studies - before.studies,
    };
  return {
    contents: workspaceInventory(incoming),
    additions,
    hasAdditions: Object.values(additions).some((count) => count > 0),
  };
}

/** Recognize other project exports without treating them as valid workspace backups. */
export function backupDestination(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const file = value as Record<string, unknown>;
  switch (file.kind) {
    case "cosmetics-scent-trial":
      return { label: "Restore trial JSON in Scent studio", href: "#scents/planner" };
    case "cosmetics-first-batch":
      return { label: "Restore notes in First batch guide", href: "#start" };
    case "cosmetics-comparison":
      return { label: "Import comparison JSON in Batch comparisons", href: "#experiments/files" };
    case "cosmetics-research-workspace":
      return null;
  }
  if (file.schemaVersion === 1 && file.formula && file.materials)
    return { label: "Import record JSON in Batch records", href: "#production/files" };
  if (file.version === 1 && Array.isArray(file.records))
    return { label: "Restore saved archive in Batch records", href: "#production/files" };
  return null;
}
