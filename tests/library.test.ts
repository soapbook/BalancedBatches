import { test } from "node:test";
import {
  backupDestination,
  previewWorkspaceImport,
  workspaceInventory,
} from "../site/backup-model.ts";
import assert from "node:assert/strict";
import type { FormulaNote, Study } from "../site/types.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { newRecord, validateFormula } from "../site/production-model.ts";
import { comparisonDefaults } from "../site/methods-model.ts";
import { balanceFormula, catalogItem } from "../site/ingredient-model.ts";
import { batchExportRows } from "../site/record-export.ts";
import { ingredientSources } from "../site/ingredient-data.ts";
import {
  emptyWorkspace,
  formulaDifferences,
  formulaRatio,
  mergeWorkspace,
  readWorkspace,
  same,
  validateWorkspace,
} from "../site/library-model.ts";
import {
  archiveFormula,
  importWorkspace,
  removeSavedRecord,
  removeSavedComparison,
  saveArchive,
  saveComparison,
  saveFormulaNote,
  saveFormulaVersion,
  withStorageLock,
} from "../site/storage.ts";

const balm = referenceFormulas().find((f) => f.key === "balm-wax4")!;
function store() {
  let raw: string | null = null,
    writes = 0;
  return {
    getItem: () => raw,
    setItem: (_: string, next: string) => {
      raw = next;
      writes++;
    },
    get raw() {
      return raw;
    },
    get writes() {
      return writes;
    },
  };
}
const create = (storage: ReturnType<typeof store>) =>
  saveFormulaVersion(storage, "test", {
    formula: balm,
    familyId: null,
    title: "Wax study",
    changeNote: "Starting point",
    balanceId: "oil",
    batch: 30,
    expectedVersion: null,
  });
function study(formula = balm, id = "study-one"): Study {
  return {
    id,
    kind: "cosmetics-comparison",
    schemaVersion: 1,
    formula: structuredClone(formula),
    config: {
      ...comparisonDefaults(formula),
      mode: "single",
      batch: 30,
      repeats: 2,
      centers: 3,
      seed: "test",
    },
    notes: { studyId: id, endpoint: "Spread", unit: "mm", protocol: "Fixed load" },
    responses: {},
  };
}

test("New functional materials retain identities and sources in saved formulas and batch exports", () => {
  const storage = store();
  const formula = structuredClone(referenceFormulas().find((f) => f.key === "lotion-nf")!);
  formula.items.push(
    catalogItem("betaine", "betaine", 2),
    catalogItem("panthenol", "panthenol", 1),
    catalogItem("sodium-gluconate", "chelator", 0.3),
    catalogItem("tocopherol", "antioxidant", 0.1),
  );
  const next = balanceFormula(formula, "water");
  saveFormulaVersion(storage, "test", {
    formula: next,
    familyId: null,
    title: "Humectant comparison",
    changeNote: "Documented ingredient grades",
    balanceId: "water",
    batch: 100,
    expectedVersion: null,
  });
  const workspace = readWorkspace(storage.raw);
  const saved = workspace.formulas[0].versions[0].formula;
  assert.deepEqual(saved.items, next.items);
  const record = newRecord(saved);
  const rows = batchExportRows(record, (id) => ingredientSources.find((s) => s.id === id));
  for (const id of ["betaine", "panthenol", "sodium-gluconate", "tocopherol"]) {
    const row = rows.find((row) => row[10] === id);
    assert.ok(row, id);
    assert.ok(
      row.some((cell) => typeof cell === "string" && cell.includes("https://")),
      id,
    );
  }
  for (const balanceId of ["chelator", "antioxidant"]) {
    const invalid = structuredClone(workspace);
    invalid.formulas[0].versions[0].balanceId = balanceId;
    assert.throws(() => validateWorkspace(invalid), /balancing ingredient/);
  }
});

test("Saving revisions keeps immutable snapshots and rejects concurrent version numbering", () => {
  const storage = store(),
    family = create(storage),
    original = structuredClone(family.versions[0]);
  const edited = structuredClone(original.formula);
  edited.items.find((i) => i.id === "wax")!.percent += 2;
  edited.items.find((i) => i.id === "oil")!.percent -= 2;
  edited.method = "Changed cooling method";
  const next = saveFormulaVersion(storage, "test", {
    formula: edited,
    familyId: family.id,
    title: "Ignored title",
    changeNote: "More wax",
    balanceId: "oil",
    batch: 60,
    expectedVersion: original.id,
  });
  assert.equal(next.versions.length, 2);
  assert.deepEqual(next.versions[0], original);
  assert.equal(next.versions[1].number, 2);
  edited.items[0].percent = 0;
  assert.notDeepEqual(
    readWorkspace(storage.raw).formulas[0].versions[1].formula.items,
    edited.items,
  );
  const bytes = storage.raw;
  assert.throws(
    () =>
      saveFormulaVersion(storage, "test", {
        formula: original.formula,
        familyId: family.id,
        title: "Wax study",
        changeNote: "Stale",
        balanceId: "oil",
        batch: 30,
        expectedVersion: original.id,
      }),
    /newer version/,
  );
  assert.equal(storage.raw, bytes);
});
test("Independent formula, batch and comparison saves share one atomic workspace", async () => {
  const storage = store(),
    family = create(storage),
    version = family.versions[0],
    batch = newRecord(version.formula),
    comparison = study(version.formula);
  let tail = Promise.resolve();
  const locks = {
    request<T>(_: string, task: () => T | Promise<T>) {
      const next = tail.then(task);
      tail = next.then(
        () => {},
        () => {},
      );
      return next;
    },
  };
  await Promise.all([
    withStorageLock("test", () => saveArchive(storage, "test", batch, null), locks),
    withStorageLock("test", () => saveComparison(storage, "test", comparison, null), locks),
  ]);
  const ws = readWorkspace(storage.raw);
  assert.equal(ws.records.length, 1);
  assert.equal(ws.studies.length, 1);
  assert.deepEqual(ws.formulas, [family]);
  saveComparison(storage, "test", study(version.formula, "study-two"), null);
  assert.equal(readWorkspace(storage.raw).studies.length, 2);
  assert.deepEqual(readWorkspace(storage.raw).records, [batch]);
});
test("Notebook entries link only related versions and records, retain drafts on conflict, and accept valid dates", () => {
  const storage = store(),
    family = create(storage),
    version = family.versions[0],
    batch = newRecord(version.formula);
  saveArchive(storage, "test", batch, null);
  const note: FormulaNote = {
    id: "note-one",
    date: "2026-10-08",
    versionId: version.id,
    recordId: batch.id,
    studyId: null,
    text: "Smooth after cooling at 21 C.",
  };
  saveFormulaNote(storage, "test", family.id, note, null);
  assert.deepEqual(readWorkspace(storage.raw).formulas[0].notes, [note]);
  const changed = { ...note, text: "Edited observation" };
  saveFormulaNote(storage, "test", family.id, changed, note);
  const bytes = storage.raw;
  assert.throws(
    () => saveFormulaNote(storage, "test", family.id, { ...note, text: "Stale edit" }, note),
    /another tab/,
  );
  assert.equal(storage.raw, bytes);
  for (const change of [
    { date: "2026-02-30" },
    { recordId: "missing" },
    { versionId: "missing" },
    { text: " " },
  ]) {
    assert.throws(() =>
      saveFormulaNote(storage, "test", family.id, { ...changed, ...change }, changed),
    );
    assert.equal(storage.raw, bytes);
  }
  const unrelated = newRecord(balm);
  saveArchive(storage, "test", unrelated, null);
  assert.throws(
    () =>
      saveFormulaNote(storage, "test", family.id, { ...changed, recordId: unrelated.id }, changed),
    /unrelated/,
  );
  removeSavedRecord(storage, "test", batch);
  const retained = readWorkspace(storage.raw).formulas[0].notes[0];
  assert.equal(retained.recordId, null);
  assert.equal(retained.versionId, version.id);
  assert.equal(retained.text, changed.text);
});
test("Workspace backup round trips every record and merges matching prefixes without changing histories", () => {
  const source = store(),
    family = create(source),
    v = family.versions[0];
  saveArchive(source, "test", newRecord(v.formula), null);
  saveComparison(source, "test", study(v.formula), null);
  saveFormulaNote(
    source,
    "test",
    family.id,
    {
      id: "note-one",
      date: "2026-10-08",
      versionId: v.id,
      recordId: null,
      studyId: "study-one",
      text: "Compare cooling protocols.",
    },
    null,
  );
  const backup = source.raw!,
    destination = store();
  importWorkspace(destination, "test", backup);
  assert.deepEqual(readWorkspace(destination.raw), readWorkspace(backup));
  importWorkspace(destination, "test", backup);
  assert.deepEqual(readWorkspace(destination.raw), readWorkspace(backup));
  saveFormulaVersion(source, "test", {
    formula: v.formula,
    familyId: family.id,
    title: family.title,
    changeNote: "Repeat",
    balanceId: "oil",
    batch: 30,
    expectedVersion: v.id,
  });
  importWorkspace(destination, "test", source.raw!);
  importWorkspace(destination, "test", backup);
  assert.equal(readWorkspace(destination.raw).formulas[0].versions.length, 2);
  assert.equal(destination.writes, 4);
});
test("Backup preview counts only additions across matching and older histories without changing either workspace", () => {
  const storage = store(),
    family = create(storage),
    original = readWorkspace(storage.raw);
  saveFormulaVersion(storage, "test", {
    formula: family.versions[0].formula,
    familyId: family.id,
    title: family.title,
    changeNote: "Second version",
    balanceId: "oil",
    batch: 30,
    expectedVersion: family.versions[0].id,
  });
  saveFormulaNote(
    storage,
    "test",
    family.id,
    {
      id: "preview-note",
      date: "2026-10-24",
      versionId: null,
      recordId: null,
      studyId: null,
      text: "A new observation",
    },
    null,
  );
  saveArchive(storage, "test", newRecord(family.versions[0].formula), null);
  saveComparison(storage, "test", study(family.versions[0].formula), null);
  const incoming = readWorkspace(storage.raw),
    before = JSON.stringify(original),
    file = JSON.stringify(incoming);
  const preview = previewWorkspaceImport(original, incoming);
  assert.deepEqual(preview.contents, {
    formulas: 1,
    versions: 2,
    notes: 1,
    records: 1,
    studies: 1,
  });
  assert.deepEqual(preview.additions, {
    formulas: 0,
    versions: 1,
    notes: 1,
    records: 1,
    studies: 1,
  });
  assert.equal(preview.hasAdditions, true);
  assert.equal(previewWorkspaceImport(incoming, original).hasAdditions, false);
  assert.equal(previewWorkspaceImport(incoming, incoming).hasAdditions, false);
  assert.deepEqual(
    previewWorkspaceImport(emptyWorkspace(), incoming).additions,
    workspaceInventory(incoming),
  );
  assert.equal(JSON.stringify(original), before);
  assert.equal(JSON.stringify(incoming), file);
  const conflict = structuredClone(incoming);
  conflict.formulas[0].notes[0].text = "A changed observation";
  assert.throws(() => previewWorkspaceImport(incoming, conflict), /notebook entry differs/);
});
test("Backup preview validates the merged result against workspace limits", () => {
  const current = emptyWorkspace(),
    incoming = emptyWorkspace(),
    record = newRecord(balm);
  current.records = Array.from({ length: 100 }, (_, i) => ({ ...record, id: `saved-${i}` }));
  incoming.records = [{ ...record, id: "one-too-many" }];
  assert.throws(() => previewWorkspaceImport(current, incoming), /workspace/i);
  assert.equal(current.records.length, 100);
});
test("Other project JSON formats point to the appropriate restore control", () => {
  for (const [file, route] of [
    [{ kind: "cosmetics-scent-trial" }, "#scents/planner"],
    [{ kind: "cosmetics-first-batch" }, "#start"],
    [{ kind: "cosmetics-comparison" }, "#experiments/files"],
    [newRecord(balm), "#production/files"],
    [{ version: 1, records: [] }, "#production/files"],
  ] as const)
    assert.equal(backupDestination(file)?.href, route);
  assert.equal(backupDestination(emptyWorkspace()), null);
  for (const file of [null, [], {}, "text"]) assert.equal(backupDestination(file), null);
});
test("Divergent recipes, notebook changes and batch edits reject an entire import before any write", () => {
  const storage = store(),
    family = create(storage),
    batch = newRecord(family.versions[0].formula);
  saveArchive(storage, "test", batch, null);
  saveFormulaNote(
    storage,
    "test",
    family.id,
    {
      id: "note-one",
      date: "2026-10-08",
      versionId: null,
      recordId: null,
      studyId: null,
      text: "Original",
    },
    null,
  );
  const ws = readWorkspace(storage.raw),
    bytes = storage.raw,
    writes = storage.writes;
  for (const mutate of [
    (w: typeof ws) => {
      w.formulas[0].versions[0].changeNote = "Divergent";
    },
    (w: typeof ws) => {
      w.formulas[0].notes[0].text = "Divergent";
    },
    (w: typeof ws) => {
      w.records[0].notes.operator = "Different";
    },
    (w: typeof ws) => {
      w.formulas[0].title = "Renamed";
    },
  ]) {
    const incoming = structuredClone(ws);
    mutate(incoming);
    incoming.records.push({ ...batch, id: "new-record" });
    assert.throws(
      () => importWorkspace(storage, "test", JSON.stringify(incoming)),
      /Nothing was imported/,
    );
    assert.equal(storage.raw, bytes);
    assert.equal(storage.writes, writes);
  }
  // Property ordering in a JSON file is immaterial to matching entries.
  assert.ok(same({ a: 1, b: 2 }, { b: 2, a: 1 }));
  assert.deepEqual(mergeWorkspace(ws, ws), ws);
});
test("Corrupt storage and quota failures never replace the saved workspace", () => {
  const storage = store();
  create(storage);
  const bytes = storage.raw;
  const blocked = {
    getItem: storage.getItem,
    setItem: () => {
      throw new Error("Quota exceeded");
    },
  };
  assert.throws(() => saveComparison(blocked, "test", study(), null), /Quota/);
  assert.equal(storage.raw, bytes);
  assert.throws(() => importWorkspace(blocked, "test", JSON.stringify(emptyWorkspace())), /Quota/);
  assert.equal(storage.raw, bytes);
  const corrupt = {
    getItem: () => "{broken",
    setItem: () => {
      throw new Error("Must not write");
    },
  };
  assert.throws(() => saveComparison(corrupt, "test", study(), null), SyntaxError);
  assert.throws(
    () =>
      saveFormulaVersion(corrupt, "test", {
        formula: balm,
        familyId: null,
        title: "Test",
        changeNote: "",
        balanceId: "oil",
        batch: 30,
        expectedVersion: null,
      }),
    SyntaxError,
  );
});
test("Workspace validation rejects ambiguous version IDs, invalid references and excess records", () => {
  const storage = store();
  create(storage);
  const original = readWorkspace(storage.raw);
  const duplicate = structuredClone(original);
  duplicate.formulas.push({ ...structuredClone(duplicate.formulas[0]), id: "other-family" });
  assert.throws(() => validateWorkspace(duplicate));
  const bad = structuredClone(original);
  bad.formulas[0].versions[0].formula.libraryRef = null;
  assert.throws(() => validateWorkspace(bad), /version/);
  for (const ref of [undefined, {}, { formulaId: 123, versionId: "v" }])
    assert.throws(() => validateFormula({ ...balm, libraryRef: ref }));
  assert.throws(
    () =>
      validateWorkspace({
        ...emptyWorkspace(),
        studies: Array.from({ length: 101 }, (_, n) => study(balm, "study-" + n)),
      }),
    /100/,
  );
});
test("Version comparisons match catalog materials, show added and removed ingredients, and conserve deltas", () => {
  const a = structuredClone(balm),
    b = structuredClone(balm);
  b.items.find((i) => i.id === "wax")!.percent += 5;
  b.items.find((i) => i.id === "oil")!.percent -= 5;
  const wax = b.items.find((i) => i.id === "wax")!;
  wax.id = "renamed-wax";
  const rows = formulaDifferences(a, b);
  assert.equal(rows.find((r) => r.key === "catalog:beeswax")!.delta, 5);
  assert.ok(Math.abs(rows.reduce((n, r) => n + r.delta, 0)) < 1e-9);
  b.items[0].catalogId = "jojoba";
  const replacement = formulaDifferences(a, b);
  assert.ok(replacement.some((r) => r.a === 0 && r.b > 0));
  assert.ok(replacement.some((r) => r.a > 0 && r.b === 0));
  const split = structuredClone(a),
    oil = split.items.find((i) => i.id === "oil")!;
  oil.percent /= 2;
  split.items.push({ ...oil, id: "same-oil-second-row" });
  assert.ok(formulaDifferences(a, split).every((r) => r.delta === 0));
});
test("Archiving retains every version and requires the current archive status", () => {
  const storage = store(),
    family = create(storage);
  archiveFormula(storage, "test", family.id, false);
  assert.deepEqual(readWorkspace(storage.raw).formulas[0].versions, family.versions);
  assert.equal(readWorkspace(storage.raw).formulas[0].archived, true);
  assert.throws(() => archiveFormula(storage, "test", family.id, false), /changed/);
  archiveFormula(storage, "test", family.id, true);
  assert.equal(readWorkspace(storage.raw).formulas[0].archived, false);
});
test("Mass ratios aggregate catalog rows and leave zero denominators undefined", () => {
  assert.equal(formulaRatio(balm, "catalog:sunflower", "catalog:beeswax"), 4);
  assert.equal(formulaRatio(balm, "catalog:shea", "catalog:sunflower"), 0);
  assert.equal(formulaRatio(balm, "catalog:sunflower", "catalog:shea"), null);
  assert.throws(() => formulaRatio(balm, "catalog:missing", "catalog:sunflower"), /Choose/);
  const split = structuredClone(balm),
    oil = split.items.find((i) => i.id === "oil")!;
  oil.percent /= 2;
  split.items.push({ ...oil, id: "second-oil" });
  assert.equal(formulaRatio(split, "catalog:sunflower", "catalog:beeswax"), 4);
});
test("Removing a comparison retains other studies and notebook text and rejects stale removal", () => {
  const storage = store(),
    family = create(storage),
    formula = family.versions[0].formula,
    a = study(formula),
    b = study(formula, "study-two");
  saveComparison(storage, "test", a, null);
  saveComparison(storage, "test", b, null);
  saveFormulaNote(
    storage,
    "test",
    family.id,
    {
      id: "note-study",
      date: "2026-10-08",
      versionId: family.versions[0].id,
      recordId: null,
      studyId: a.id,
      text: "Observed uneven spread.",
    },
    null,
  );
  const bytes = storage.raw,
    stale = structuredClone(a);
  stale.notes.protocol = "Stale";
  assert.throws(() => removeSavedComparison(storage, "test", stale), /another tab/);
  assert.equal(storage.raw, bytes);
  const next = removeSavedComparison(storage, "test", a);
  assert.deepEqual(next.studies, [b]);
  assert.equal(next.formulas[0].notes[0].studyId, null);
  assert.equal(next.formulas[0].notes[0].text, "Observed uneven spread.");
  assert.equal(removeSavedComparison(storage, "test", b).activeStudy, null);
});
