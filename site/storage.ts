import type { Archive, BatchRecord, Study, Formula, FormulaNote, Workspace } from "./types.ts";
import { validateRecord } from "./production-model.ts";
import {
  newId,
  readWorkspace,
  recordArchive,
  validateWorkspace,
  mergeWorkspace,
  same,
} from "./library-model.ts";

export function withStorageLock<T>(
  key: string,
  task: () => T | Promise<T>,
  locks:
    | { request<T>(name: string, task: () => T | Promise<T>): Promise<T> }
    | null
    | undefined = globalThis.navigator?.locks,
): Promise<T> {
  if (!locks?.request)
    return Promise.reject(
      new Error("Saving is unavailable in this browser. Download JSON to keep your work."),
    );
  return locks.request("cosmetics-research:" + key, task);
}

export function readArchive(raw: string | null): Archive {
  if (raw === null) return { version: 1, active: null, records: [] };
  const archive = JSON.parse(raw) as Archive;
  if (
    !archive ||
    archive.version !== 1 ||
    !Array.isArray(archive.records) ||
    archive.records.length > 100
  )
    throw new Error("Unsupported archive.");
  const ids = new Set();
  for (const record of archive.records) {
    validateRecord(record);
    if (ids.has(record.id)) throw new Error("Duplicate record IDs in archive.");
    ids.add(record.id);
  }
  if (archive.active !== null && (typeof archive.active !== "string" || !ids.has(archive.active)))
    throw new Error("Invalid active record.");
  return archive;
}
export function mergeRecord(
  raw: string | null,
  record: BatchRecord,
  knownRecord?: BatchRecord | null,
): Archive {
  validateRecord(record);
  const archive = readArchive(raw),
    records = new Map(archive.records.map((r) => [r.id, r])),
    current = records.get(record.id);
  if (current && !same(current, knownRecord) && !same(current, record))
    throw new Error(
      "This record changed in another tab. Keep your draft, export its JSON, or use Copy record to save a separate copy.",
    );
  if (!current && knownRecord)
    throw new Error(
      "This saved record was removed in another tab. Save a new copy to retain your work.",
    );
  records.set(record.id, structuredClone(record));
  if (records.size > 100)
    throw new Error("The archive holds 100 records. Remove a saved copy to make room.");
  return { version: 1, active: record.id, records: [...records.values()] };
}
export function saveArchive(
  storage: Pick<Storage, "getItem" | "setItem">,
  key: string,
  record: BatchRecord,
  knownRecord?: BatchRecord | null,
) {
  const workspace = readWorkspace(storage.getItem(key));
  const next = mergeRecord(JSON.stringify(recordArchive(workspace)), record, knownRecord);
  workspace.records = next.records;
  workspace.activeRecord = next.active;
  writeWorkspace(storage, key, workspace);
  return next;
}
export function saveComparison(
  storage: Pick<Storage, "getItem" | "setItem">,
  key: string,
  study: Study,
  knownStudy: Study | null,
) {
  const current = readWorkspace(storage.getItem(key));
  const saved = current.studies.find((s) => s.id === study.id);
  if ((saved && !same(saved, knownStudy) && !same(saved, study)) || (!saved && knownStudy))
    throw new Error(
      "The saved comparison changed in another tab. Keep your draft or export it as JSON. Refresh will retain this conflict.",
    );
  current.studies = current.studies.filter((s) => s.id !== study.id);
  current.studies.push(structuredClone(study));
  current.activeStudy = study.id;
  writeWorkspace(storage, key, current);
  return current;
}

/** Restore a current-format backup without overwriting a different saved version. */
export function restoreArchive(
  storage: Pick<Storage, "getItem" | "setItem">,
  key: string,
  backupRaw: string,
): Archive {
  const backup = readArchive(backupRaw),
    workspace = readWorkspace(storage.getItem(key)),
    current = recordArchive(workspace),
    records = new Map(current.records.map((record) => [record.id, record]));
  for (const record of backup.records) {
    const existing = records.get(record.id);
    if (existing && !same(existing, record))
      throw new Error("A saved record differs from its backup. No records were restored.");
    records.set(record.id, record);
  }
  if (records.size > 100) throw new Error("Restoring this archive would exceed 100 saved records.");
  const next: Archive = {
    version: 1,
    active: current.active ?? backup.active,
    records: [...records.values()],
  };
  workspace.records = next.records;
  workspace.activeRecord = next.active;
  writeWorkspace(storage, key, workspace);
  return next;
}

export function removeSavedRecord(
  storage: Pick<Storage, "getItem" | "setItem">,
  key: string,
  knownRecord: BatchRecord,
): Archive {
  const workspace = readWorkspace(storage.getItem(key)),
    current = recordArchive(workspace),
    saved = current.records.find((record) => record.id === knownRecord.id);
  if (!saved || !same(saved, knownRecord))
    throw new Error("This saved record changed in another tab. Its saved copy was kept.");
  const records = current.records.filter((record) => record.id !== knownRecord.id),
    next: Archive = {
      version: 1,
      active: current.active === knownRecord.id ? (records.at(-1)?.id ?? null) : current.active,
      records,
    };
  workspace.records = next.records;
  workspace.activeRecord = next.active;
  for (const family of workspace.formulas)
    for (const note of family.notes) if (note.recordId === knownRecord.id) note.recordId = null;
  writeWorkspace(storage, key, workspace);
  return next;
}

type LocalStore = Pick<Storage, "getItem" | "setItem">;
export function removeSavedComparison(storage: LocalStore, key: string, knownStudy: Study) {
  const ws = readWorkspace(storage.getItem(key)),
    saved = ws.studies.find((s) => s.id === knownStudy.id);
  if (!saved || !same(saved, knownStudy))
    throw new Error("This saved comparison changed in another tab. Its saved copy was kept.");
  ws.studies = ws.studies.filter((s) => s.id !== knownStudy.id);
  if (ws.activeStudy === knownStudy.id) ws.activeStudy = ws.studies.at(-1)?.id ?? null;
  for (const family of ws.formulas)
    for (const note of family.notes) if (note.studyId === knownStudy.id) note.studyId = null;
  writeWorkspace(storage, key, ws);
  return ws;
}
export function writeWorkspace(storage: LocalStore, key: string, workspace: Workspace) {
  validateWorkspace(workspace);
  storage.setItem(key, JSON.stringify(workspace));
}
export function importWorkspace(storage: LocalStore, key: string, raw: string) {
  const next = mergeWorkspace(readWorkspace(storage.getItem(key)), readWorkspace(raw));
  writeWorkspace(storage, key, next);
  return next;
}
export function saveFormulaVersion(
  storage: LocalStore,
  key: string,
  options: {
    formula: Formula;
    familyId: string | null;
    title: string;
    changeNote: string;
    balanceId: string;
    batch: number;
    expectedVersion: string | null;
  },
) {
  const ws = readWorkspace(storage.getItem(key));
  let family = ws.formulas.find((f) => f.id === options.familyId);
  if (options.familyId && !family)
    throw new Error("This formula is no longer saved. Save it as a new formula.");
  if (family && family.versions.at(-1)?.id !== options.expectedVersion)
    throw new Error(
      "This formula has a newer version. Review it before saving your revision, or save as a new formula.",
    );
  if (!family) {
    family = {
      id: newId("formula"),
      title: options.title.trim(),
      category: options.formula.category,
      createdAt: new Date().toISOString(),
      archived: false,
      versions: [],
      notes: [],
    };
    ws.formulas.push(family);
  }
  const versionId = newId("version"),
    formula = structuredClone(options.formula);
  formula.libraryRef = { formulaId: family.id, versionId };
  family.versions.push({
    id: versionId,
    number: family.versions.length + 1,
    createdAt: new Date().toISOString(),
    changeNote: options.changeNote.trim(),
    formula,
    balanceId: options.balanceId,
    batch: options.batch,
  });
  writeWorkspace(storage, key, ws);
  return structuredClone(family);
}
export function saveFormulaNote(
  storage: LocalStore,
  key: string,
  familyId: string,
  note: FormulaNote,
  known: FormulaNote | null,
) {
  const ws = readWorkspace(storage.getItem(key)),
    family = ws.formulas.find((f) => f.id === familyId);
  if (!family) throw new Error("Formula is no longer saved.");
  const current = family.notes.find((n) => n.id === note.id);
  if ((current && !same(current, known) && !same(current, note)) || (!current && known))
    throw new Error(
      "This note changed in another tab. Keep your text or reopen the saved note before editing it again.",
    );
  family.notes = family.notes.filter((n) => n.id !== note.id);
  family.notes.push(structuredClone(note));
  writeWorkspace(storage, key, ws);
}
export function archiveFormula(
  storage: LocalStore,
  key: string,
  familyId: string,
  expected: boolean,
) {
  const ws = readWorkspace(storage.getItem(key)),
    family = ws.formulas.find((f) => f.id === familyId);
  if (!family || family.archived !== expected)
    throw new Error("Formula status changed. Reload before trying again.");
  family.archived = !expected;
  writeWorkspace(storage, key, ws);
}
