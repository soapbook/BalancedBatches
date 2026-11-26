import type { Archive, Formula, FormulaNote, LibraryFormula, Workspace } from "./types.ts";
import { validateFormula, validateRecord } from "./production-model.ts";
import { validateStudy } from "./methods-model.ts";
import { requiresExplicitDose } from "./formula-roles.ts";

export const workspaceKey = "cosmetics-research-workspace-v1";
export const newId = (prefix: string) => prefix + "-" + globalThis.crypto.randomUUID();
export function localDate() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}
export function emptyWorkspace(): Workspace {
  return {
    kind: "cosmetics-research-workspace",
    schemaVersion: 1,
    formulas: [],
    records: [],
    studies: [],
    activeRecord: null,
    activeStudy: null,
  };
}
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const id = (value: unknown) => typeof value === "string" && /^[-a-zA-Z0-9_]{1,100}$/.test(value);
const text = (value: unknown, max: number) => typeof value === "string" && value.length <= max;
const timestamp = (value: unknown) =>
  typeof value === "string" &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;
export function same(a: unknown, b: unknown): boolean {
  const canonical = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(canonical)
      : object(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, canonical(v[k])]),
          )
        : v;
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}
export function recordArchive(workspace: Workspace): Archive {
  return { version: 1, active: workspace.activeRecord, records: workspace.records };
}
export function validateNote(note: FormulaNote, family: LibraryFormula) {
  if (
    !object(note) ||
    !id(note.id) ||
    !text(note.text, 10000) ||
    !note.text.trim() ||
    typeof note.date !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(note.date) ||
    !Number.isFinite(Date.parse(note.date)) ||
    new Date(note.date).toISOString().slice(0, 10) !== note.date ||
    (note.versionId !== null && !family.versions.some((v) => v.id === note.versionId)) ||
    (note.recordId !== null && !id(note.recordId)) ||
    (note.studyId !== null && !id(note.studyId))
  )
    throw new Error("Invalid formula note or date.");
}
export function validateWorkspace(value: unknown): Workspace {
  const ws = value as Workspace;
  if (
    !object(ws) ||
    ws.kind !== "cosmetics-research-workspace" ||
    ws.schemaVersion !== 1 ||
    !Array.isArray(ws.formulas) ||
    ws.formulas.length > 100 ||
    !Array.isArray(ws.records) ||
    ws.records.length > 100 ||
    !Array.isArray(ws.studies) ||
    ws.studies.length > 100
  )
    throw new Error(
      "Unsupported workspace or workspace limit exceeded (100 formulas, batches, or comparisons).",
    );
  const unique = <T extends { id: string }>(items: T[]) => {
    const ids = new Set<string>();
    for (const item of items) {
      if (!object(item) || !id(item.id) || ids.has(item.id))
        throw new Error("Duplicate or invalid workspace IDs.");
      ids.add(item.id);
    }
    return ids;
  };
  unique(ws.formulas);
  const versionIds = new Set<string>();
  for (const family of ws.formulas) {
    if (
      !text(family.title, 300) ||
      !family.title.trim() ||
      !timestamp(family.createdAt) ||
      typeof family.archived !== "boolean" ||
      !["deodorant", "lotion", "balm"].includes(family.category) ||
      !Array.isArray(family.versions) ||
      !family.versions.length ||
      family.versions.length > 100 ||
      !Array.isArray(family.notes) ||
      family.notes.length > 500
    )
      throw new Error("Invalid saved formula.");
    unique(family.versions);
    unique(family.notes);
    family.versions.forEach((version, index) => {
      validateFormula(version.formula);
      if (
        versionIds.has(version.id) ||
        version.number !== index + 1 ||
        !timestamp(version.createdAt) ||
        !text(version.changeNote, 4000) ||
        !Number.isFinite(version.batch) ||
        version.batch < 5 ||
        version.batch > 5000 ||
        version.formula.category !== family.category ||
        !same(version.formula.libraryRef, { formulaId: family.id, versionId: version.id }) ||
        !version.formula.items.some((i) => i.id === version.balanceId && !requiresExplicitDose(i))
      )
        throw new Error("Invalid formula version or balancing ingredient.");
      versionIds.add(version.id);
    });
    for (const note of family.notes) validateNote(note, family);
  }
  const records = unique(ws.records),
    studies = unique(ws.studies);
  for (const record of ws.records) validateRecord(record);
  for (const study of ws.studies) validateStudy(study);
  if (
    (ws.activeRecord !== null && !records.has(ws.activeRecord)) ||
    (ws.activeStudy !== null && !studies.has(ws.activeStudy))
  )
    throw new Error("Invalid active workspace record.");
  for (const family of ws.formulas)
    for (const note of family.notes) {
      for (const [ref, entries] of [
        [note.recordId, ws.records],
        [note.studyId, ws.studies],
      ] as const) {
        if (ref === null) continue;
        const related = entries.find((entry) => entry.id === ref);
        if (
          !related ||
          related.formula.libraryRef?.formulaId !== family.id ||
          (note.versionId !== null && related.formula.libraryRef.versionId !== note.versionId)
        )
          throw new Error("A note refers to an unrelated or missing record.");
      }
    }
  return ws;
}
export function readWorkspace(raw: string | null): Workspace {
  return raw === null ? emptyWorkspace() : validateWorkspace(JSON.parse(raw));
}
export function mergeWorkspace(current: Workspace, incoming: Workspace): Workspace {
  validateWorkspace(current);
  validateWorkspace(incoming);
  const next = structuredClone(current);
  for (const field of ["records", "studies"] as const) {
    const entries = new Map<string, Workspace[typeof field][number]>(
      next[field].map((entry) => [entry.id, entry]),
    );
    for (const entry of incoming[field]) {
      const saved = entries.get(entry.id);
      if (saved && !same(saved, entry))
        throw new Error("A batch or comparison differs from this backup. Nothing was imported.");
      entries.set(entry.id, structuredClone(entry));
    }
    if (field === "records") next.records = [...entries.values()] as Workspace["records"];
    else next.studies = [...entries.values()] as Workspace["studies"];
  }
  for (const family of incoming.formulas) {
    const saved = next.formulas.find((f) => f.id === family.id);
    if (!saved) {
      next.formulas.push(structuredClone(family));
      continue;
    }
    if (!same({ ...saved, versions: [], notes: [] }, { ...family, versions: [], notes: [] }))
      throw new Error("Formula details differ from this backup. Nothing was imported.");
    for (let i = 0; i < Math.min(saved.versions.length, family.versions.length); i++)
      if (!same(saved.versions[i], family.versions[i]))
        throw new Error("Formula histories diverge. Nothing was imported.");
    if (family.versions.length > saved.versions.length)
      saved.versions = structuredClone(family.versions);
    for (const note of family.notes) {
      const existing = saved.notes.find((n) => n.id === note.id);
      if (existing && !same(existing, note))
        throw new Error("A notebook entry differs from this backup. Nothing was imported.");
      if (!existing) saved.notes.push(structuredClone(note));
    }
  }
  next.activeRecord ??= incoming.activeRecord;
  next.activeStudy ??= incoming.activeStudy;
  return validateWorkspace(next);
}
export function formulaDifferences(a: Formula, b: Formula) {
  const aggregate = (formula: Formula) => {
    const result = new Map<string, { name: string; percent: number }>();
    for (const item of formula.items) {
      const key = item.catalogId ? "catalog:" + item.catalogId : "local:" + item.id;
      const existing = result.get(key);
      result.set(key, {
        name: existing?.name ?? item.name,
        percent: (existing?.percent ?? 0) + item.percent,
      });
    }
    return result;
  };
  const left = aggregate(a),
    right = aggregate(b);
  return [...new Set([...left.keys(), ...right.keys()])].map((key) => ({
    key,
    name: right.get(key)?.name ?? left.get(key)!.name,
    a: left.get(key)?.percent ?? 0,
    b: right.get(key)?.percent ?? 0,
    delta: (right.get(key)?.percent ?? 0) - (left.get(key)?.percent ?? 0),
  }));
}
export function formulaRatio(formula: Formula, numerator: string, denominator: string) {
  const rows = formulaDifferences(formula, formula),
    a = rows.find((r) => r.key === numerator),
    b = rows.find((r) => r.key === denominator);
  if (!a || !b) throw new Error("Choose ingredients present in the comparison.");
  return b.a === 0 ? null : a.a / b.a;
}
