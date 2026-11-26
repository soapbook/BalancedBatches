import { emptyWorkspace, readWorkspace } from "../site/library-model.ts";
import type { Formula } from "../site/types.ts";
import { required } from "../site/dom.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceFormulas } from "../site/production-data.ts";
import { lotions } from "../site/cosmetics-data.ts";
import { normalize, experiment } from "../site/model.ts";
import { lotionPercentages, lotionRatios } from "../site/cosmetics-model.ts";
import {
  validateFormula,
  validateRecord,
  newRecord,
  formulationNotes,
  checkFragrance,
  checkActualFragrance,
} from "../site/production-model.ts";
import {
  comparisonDefaults,
  axisNumber,
  responseNumber,
  summaryNumber,
  trialPlan,
  validateStudy,
  actualComposition,
  mixtureAt,
} from "../site/methods-model.ts";
import {
  readArchive,
  mergeRecord,
  saveArchive,
  saveComparison,
  withStorageLock,
  restoreArchive,
  removeSavedRecord,
} from "../site/storage.ts";
import { encodeCsv, csvCell } from "../site/csv.ts";
import { batchExportRows } from "../site/record-export.ts";
const refs = referenceFormulas(),
  scg = required(refs.find((f) => f.key === "lotion-scg")),
  balm = required(refs.find((f) => f.key === "balm-wax4"));
const close = (a: number | null | undefined, b: number) => {
  assert.ok(typeof a === "number");
  assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
};

test("SCG source phase cap applies to records and imports as well as the lotion calculator", () => {
  const bad = structuredClone(scg);
  required(bad.items.find((i) => i.id === "oil")).percent = 21;
  required(bad.items.find((i) => i.id === "water")).percent -= 6;
  assert.throws(() => validateFormula(bad), /caps/);
  assert.throws(() => validateRecord({ ...newRecord(scg), formula: bad }), /caps/);
  assert.throws(() => lotionPercentages(lotions[1], 21, 10), /caps/);
  assert.ok(lotionPercentages(lotions[1], 20.5, 10));
});
test("SCG variations flag the author’s emulsifier fraction without claiming instability", () => {
  assert.deepEqual(formulationNotes(scg), []);
  assert.match(formulationNotes(scg, { oil: 5, emulsifier: 4.5 })[0], /47.37%/);
  assert.match(formulationNotes(scg, { oil: 20, emulsifier: 4.5 })[0], /18.37%/);
  assert.deepEqual(
    formulationNotes(required(refs.find((f) => f.key === "lotion-nf")), { oil: 5, emulsifier: 3 }),
    [],
  );
});
test("SCG phase checks include added oil-phase ingredients and renamed emulsifier IDs", () => {
  const formula = structuredClone(scg);
  const emulsifier = required(formula.items.find((item) => item.id === "emulsifier"));
  emulsifier.id = "scgBlend";
  required(formula.items.find((item) => item.id === "water")).percent -= 5.5;
  formula.items.push({
    id: "extraButter",
    catalogId: null,
    name: "Additional butter",
    role: "Butter",
    phase: "Heated oil",
    percent: 5.5,
  });
  validateFormula(formula);
  const p = Object.fromEntries(formula.items.map((item) => [item.id, item.percent]));
  const ratios = lotionRatios(p, formula.items);
  close(ratios.heatedOil, 25);
  close(ratios.emulsifierPhase, 18);
  close(ratios.emulsifierOil, 0.3);
  assert.match(formulationNotes(formula)[0], /18.00% of the heated oil phase/);
  assert.throws(() => mixtureAt(formula, { extraButter: 6 }, "water"), /caps/);
  const over = structuredClone(formula);
  required(over.items.find((item) => item.id === "extraButter")).percent = 10;
  required(over.items.find((item) => item.id === "water")).percent -= 4.5;
  assert.throws(() => validateFormula(over), /caps/);
  assert.throws(() => validateRecord({ ...newRecord(formula), formula: over }), /caps/);
});
test("Normalization rejects unknown keys and ignores inherited ingredient amounts", () => {
  for (const input of [null, [], { coconut: 10, unknown: 10 }, { coconut: 1, soda: NaN }])
    assert.throws(() => normalize(input));
  const inherited = Object.assign(Object.create({ soda: 50 }), { coconut: 1 });
  close(normalize(inherited).coconut, 100);
  close(normalize(inherited).soda, 0);
  assert.throws(() => experiment({ coconut: 10, soda: 1, arrowroot: 10 }, "soda", 1, 1, 30));
  assert.equal(lotionRatios({ water: 100, oil: 0, emulsifier: 0 }).emulsifierPhase, null);
});
test("Inactive imported numeric controls are validated before rendering", () => {
  const config = {
    mode: "single",
    batch: 30,
    repeats: 2,
    centers: 3,
    seed: "review",
    ...comparisonDefaults(balm),
  };
  const study = {
    kind: "cosmetics-comparison",
    id: "study-test",
    schemaVersion: 1,
    formula: balm,
    config,
    notes: { studyId: "", endpoint: "Spread", unit: "mm", protocol: "" },
    responses: {},
  };
  validateStudy(study);
  for (const edit of [
    { lowB: '" autofocus onfocus="alert(1)' },
    { highB: NaN },
    { centers: "3" },
    { b: "unknown" },
  ])
    assert.throws(() => validateStudy({ ...study, config: { ...config, ...edit } }));
});
test("Comparison defaults use valid IDs for transferred custom ingredient names", () => {
  const custom: Formula = {
    key: "custom",
    libraryRef: null,
    name: "Custom balm",
    source: "manual",
    method: "Recorded method",
    replacement: "carrierA",
    category: "balm",
    items: [
      {
        id: "carrierA",
        catalogId: null,
        name: "Oil",
        percent: 80,
        role: "Liquid oil",
        phase: "Melt",
      },
      { id: "structure", catalogId: null, name: "Wax", percent: 20, role: "Wax", phase: "Melt" },
    ],
  };
  const config = {
    ...comparisonDefaults(custom),
    mode: "single",
    batch: 30,
    repeats: 2,
    centers: 3,
    seed: "review",
  };
  assert.equal(config.a, "structure");
  assert.equal(config.replacement, "carrierA");
  assert.equal(trialPlan(custom, config).runs.length, 6);
  for (const formula of refs)
    assert.equal(
      trialPlan(formula, {
        ...comparisonDefaults(formula),
        mode: "single",
        batch: 30,
        repeats: 2,
        centers: 3,
        seed: "review",
      }).runs.length,
      6,
    );
});
test("Complete actual oil inputs recalculate blend shares and expose overshoots hidden by the plan", () => {
  const oils = [
    {
      id: "eo1",
      name: "Test A",
      share: 60,
      limit: 0.35,
      docCategory: "5A",
      document: "Hypothetical",
    },
    { id: "eo2", name: "Test B", share: 40, limit: 1, docCategory: "5A", document: "Hypothetical" },
    { id: "eo3", name: "", share: 0, limit: null, docCategory: "", document: "" },
  ];
  const constituents = [
    {
      name: "Test constituent",
      fractions: { eo1: 50, eo2: 25, eo3: null },
      limit: 0.3,
      docCategory: "5A",
      document: "Hypothetical",
    },
  ];
  const planned = checkFragrance(0.5, oils, constituents, "5A");
  assert.equal(planned.oils[0].over, false);
  const actual = actualComposition([{ id: "bulk" }, { id: "eo1" }, { id: "eo2" }], {
    bulk: { actual: 99 },
    eo1: { actual: 0.8 },
    eo2: { actual: 0.2 },
  });
  const result = required(checkActualFragrance(actual, oils, constituents, "5A"));
  close(result.total, 1);
  close(result.oils[0].percent, 0.8);
  close(result.constituents[0].percent, 0.45);
  assert.equal(result.oils[0].over, true);
  assert.equal(result.constituents[0].over, true);
  assert.equal(
    checkActualFragrance({ complete: false, percentages: null }, oils, constituents, "5A"),
    null,
  );
});
test("Positive weights outside the current plan are retained and block actual percentage conclusions", () => {
  const rows = [{ id: "oil" }],
    materials = { oil: { actual: 30 }, eo1: { actual: 1 } };
  const result = actualComposition(rows, materials);
  close(result.mass, 31);
  assert.equal(result.complete, false);
  assert.equal(result.percentages, null);
  assert.deepEqual(result.unplanned, [{ id: "eo1", actual: 1 }]);
  materials.eo1.actual = 0;
  assert.equal(actualComposition(rows, materials).complete, true);
  materials.eo1.actual = NaN;
  assert.throws(() => actualComposition(rows, materials));
});
test("Invalid constituent fractions and limits never become unassessed numeric conclusions", () => {
  const oils = [
      {
        id: "eo1",
        name: "Test",
        share: 100,
        limit: 1,
        docCategory: "5A",
        document: "Hypothetical",
      },
    ],
    c = {
      name: "Test constituent",
      limit: 0.1,
      docCategory: "5A",
      document: "Hypothetical",
      fractions: { eo1: 50 },
    };
  for (const value of [-1, 101, NaN])
    assert.throws(() => checkFragrance(1, oils, [{ ...c, fractions: { eo1: value } }], "5A"));
  assert.throws(() => checkFragrance(1, [{ ...oils[0], limit: 101 }], [c], "5A"));
});
test("Saving merges other records but rejects concurrent changes to the same record", () => {
  const a = newRecord(balm),
    b = newRecord(scg),
    archive = { version: 1, active: a.id, records: [a, b] },
    edited = structuredClone(a);
  edited.notes.operator = "Local edit";
  const next = mergeRecord(JSON.stringify(archive), edited, a);
  assert.equal(next.records.length, 2);
  assert.equal(required(next.records.find((r) => r.id === b.id)).formula.name, b.formula.name);
  const changed = structuredClone(archive);
  changed.records[0].notes.operator = "Other tab edit";
  assert.throws(() => mergeRecord(JSON.stringify(changed), edited, a), /another tab/);
  assert.throws(
    () => mergeRecord(JSON.stringify({ version: 1, active: b.id, records: [b] }), edited, a),
    /removed/,
  );
  const copy = { ...edited, id: "new-copy" };
  assert.equal(mergeRecord(JSON.stringify(changed), copy, undefined).records.length, 3);
});
test("Malformed archives, duplicate IDs, and quota failures preserve existing saved bytes", () => {
  const a = newRecord(balm),
    valid = JSON.stringify({ ...emptyWorkspace(), activeRecord: a.id, records: [a] });
  let raw = valid;
  const storage = {
    getItem: () => raw,
    setItem: () => {
      throw new Error("Quota exceeded");
    },
  };
  assert.throws(() => saveArchive(storage, "test", a, a), /Quota/);
  assert.equal(raw, valid);
  assert.throws(
    () => readArchive(JSON.stringify({ version: 1, active: a.id, records: [a, a] })),
    /Duplicate/,
  );
  raw = "invalid JSON";
  assert.throws(() => saveArchive(storage, "test", a, a));
  assert.equal(raw, "invalid JSON");
});
test("A comparison changed in another tab is not overwritten by a stale save", () => {
  const prior = validateStudy({
    id: "study-test",
    kind: "cosmetics-comparison",
    schemaVersion: 1,
    formula: balm,
    config: {
      ...comparisonDefaults(balm),
      mode: "single",
      batch: 30,
      repeats: 2,
      centers: 3,
      seed: "test",
    },
    notes: { studyId: "", endpoint: "Spread", unit: "mm", protocol: "" },
    responses: {},
  });
  const other = structuredClone(prior),
    local = structuredClone(prior);
  other.notes.protocol = "Other tab";
  local.notes.protocol = "Local change";
  let raw = JSON.stringify({ ...emptyWorkspace(), studies: [other], activeStudy: other.id });
  const original = raw,
    storage = {
      getItem: () => raw,
      setItem: (_: string, value: string) => {
        raw = value;
      },
    };
  assert.throws(() => saveComparison(storage, "test", local, prior), /another tab/);
  assert.equal(raw, original);
  assert.deepEqual(saveComparison(storage, "test", local, other).studies, [local]);
});
test("Browser storage locks serialize overlapping writes and reject unlocked saving", async () => {
  let tail = Promise.resolve(),
    raw: string | null = null;
  const lockNames: string[] = [];
  const locks = {
    request<T>(name: string, task: () => T | Promise<T>): Promise<T> {
      lockNames.push(name);
      const next = tail.then(task);
      tail = next.then(
        () => {},
        () => {},
      );
      return next;
    },
  };
  const storage = {
      getItem: () => raw,
      setItem: (_: string, value: string) => {
        raw = value;
      },
    },
    a = newRecord(balm),
    b = newRecord(scg);
  await Promise.all(
    [a, b].map((record) =>
      withStorageLock("archive", () => saveArchive(storage, "archive", record, undefined), locks),
    ),
  );
  assert.equal(readWorkspace(raw).records.length, 2);
  assert.equal(new Set(lockNames).size, 1);
  let ran = false;
  await assert.rejects(
    withStorageLock(
      "unsupported",
      () => {
        ran = true;
      },
      null,
    ),
    /Saving is unavailable/,
  );
  assert.equal(ran, false);
});
test("Archive restoration merges backups atomically and preserves conflicts or failed writes", () => {
  const a = newRecord(balm),
    b = newRecord(scg);
  let raw: string | null = null;
  let writes = 0;
  const storage = {
    getItem: () => raw,
    setItem: (_: string, text: string) => {
      raw = text;
      writes++;
    },
  };
  const backup = JSON.stringify({ version: 1, active: a.id, records: [a] });
  assert.equal(restoreArchive(storage, "archive", backup).active, a.id);
  const both = JSON.stringify({ version: 1, active: b.id, records: [a, b] });
  assert.equal(restoreArchive(storage, "archive", both).records.length, 2);
  assert.equal(restoreArchive(storage, "archive", both).records.length, 2);
  const original = raw;
  const edited = structuredClone(a);
  edited.notes.operator = "Different saved version";
  assert.throws(
    () =>
      restoreArchive(
        storage,
        "archive",
        JSON.stringify({ version: 1, active: a.id, records: [edited] }),
      ),
    /differs/,
  );
  assert.equal(raw, original);
  assert.equal(writes, 3);
  assert.throws(
    () =>
      restoreArchive(
        storage,
        "archive",
        JSON.stringify({ version: 1, active: "missing", records: [a] }),
      ),
    /active/,
  );
  assert.throws(
    () =>
      restoreArchive(
        {
          ...storage,
          setItem: () => {
            throw new Error("Quota exceeded");
          },
        },
        "archive",
        both,
      ),
    /Quota/,
  );
  assert.equal(raw, original);
  const full = Array.from({ length: 100 }, (_, n) => ({ ...a, id: "record-" + n }));
  assert.throws(
    () =>
      restoreArchive(
        storage,
        "archive",
        JSON.stringify({ version: 1, active: full[0].id, records: full }),
      ),
    /100/,
  );
  assert.equal(raw, original);
});
test("Removing a saved record preserves other records and rejects stale deletion", () => {
  const a = newRecord(balm),
    b = newRecord(scg);
  let raw = JSON.stringify({ ...emptyWorkspace(), activeRecord: a.id, records: [a, b] });
  const storage = {
    getItem: () => raw,
    setItem: (_: string, text: string) => {
      raw = text;
    },
  };
  const stale = structuredClone(a);
  stale.notes.operator = "Outdated";
  assert.throws(() => removeSavedRecord(storage, "archive", stale), /another tab/);
  assert.equal(readWorkspace(raw).records.length, 2);
  const next = removeSavedRecord(storage, "archive", a);
  assert.equal(next.active, b.id);
  assert.deepEqual(next.records, [b]);
  assert.throws(() => removeSavedRecord(storage, "archive", a), /another tab/);
  assert.equal(removeSavedRecord(storage, "archive", b).active, null);
});
test("Malformed nested record rows and inherited dictionary names are rejected before rendering", () => {
  const record = newRecord(balm);
  for (const edit of [
    { settings: [] },
    { oils: [null, ...record.oils.slice(1)] },
    { constituents: [[], record.constituents[1]] },
    { constituents: [{ ...record.constituents[0], fractions: [] }, record.constituents[1]] },
    { materials: { toString: { lot: "", actual: null, price: null } } },
  ])
    assert.throws(() => validateRecord({ ...record, ...edit }));
  for (const id of ["toString", "valueOf", "hasOwnProperty"]) {
    const formula = structuredClone(balm);
    formula.items[0].id = id;
    formula.replacement = id;
    assert.throws(() => validateFormula(formula), /reserved/);
  }
});
test("Batch files reject settings outside the current format", () => {
  const record = newRecord(balm);
  for (const setting of [{ retiredSetting: 1 }, { toString: 1 }, { comment: "Custom setting" }])
    assert.throws(
      () => validateRecord({ ...record, settings: { ...record.settings, ...setting } }),
      /Unsupported batch setting/,
    );
});
test("CSV and print rows preserve custom record notes without inherited-label lookups", () => {
  const record = newRecord(balm);
  const customValue = "Custom field with an inherited object name";
  record.notes = {
    ...record.notes,
    supplierMemo: "Keep this custom note",
    toString: customValue,
  };
  const rows = batchExportRows(record, () => undefined);
  assert.ok(
    rows.some(
      (row) => row[0] === "Custom note · supplierMemo" && row[1] === record.notes.supplierMemo,
    ),
  );
  assert.ok(rows.some((row) => row[0] === "Custom note · toString" && row[1] === customValue));
  const csv = encodeCsv(rows);
  assert.ok(csv.includes("Keep this custom note"));
  assert.ok(csv.includes("Custom field with an inherited object name"));
});
test("CSV escaping covers formula prefixes after whitespace and preserves numeric cells and literal quotes", () => {
  for (const text of ["=1+2", " -1+2", "-1+COMMAND()", "\n=1+2", "@command", "＋SUM(1)", "\t=1"])
    assert.ok(csvCell(text).startsWith("\"'"), text);
  for (const value of [-2.5, "-2.500", "3.1e-3", 0])
    assert.equal(csvCell(value), '"' + value + '"');
  assert.equal(
    encodeCsv([
      ['Lot "A"', "line 1\nline 2"],
      [1, -2],
    ]),
    '"Lot ""A""","line 1\nline 2"\r\n"1","-2"',
  );
});
test("Batch CSV and print data include costs, preservative checks, actual oil overshoots, and outside-plan weights", () => {
  const record = newRecord(required(refs.find((f) => f.key === "lotion-nf")));
  record.settings = { ...record.settings, units: 1, fill: 100, retain: 0, loss: 0, eo: 0.2 };
  Object.assign(record.oils[0], {
    name: "Hypothetical oil",
    limit: 0.3,
    docCategory: "5A",
    document: "Hypothetical",
  });
  for (const item of record.formula.items)
    record.materials[item.id] = {
      actual: item.percent - (item.id === "oil" ? 0.2 : 0),
      price: 10,
      lot: "Test lot",
    };
  record.materials.eo1 = { actual: 0.8, price: 12, lot: "Test EO lot" };
  record.notes.observations = ' -1+TEST()\nQuoted "note"';
  const source = (id: string) => ({ url: "https://example.invalid/" + id });
  const rows = batchExportRows(record, source),
    csv = encodeCsv(rows);
  assert.ok(rows.some((row) => row[0] === "Ingredient subtotal (USD)"));
  assert.ok(rows.some((row) => row[0] === "Planned supplied-blend dose" && row[1] === 0.5));
  assert.ok(
    rows.some((row) => row[0] === "Hypothetical oil" && row[3] === "Exceeds entered limit"),
  );
  assert.ok(csv.includes("' -1+TEST()"));
  assert.ok(csv.includes('Quoted ""note""'));
  record.settings.eo = 0;
  const outside = batchExportRows(record, source);
  assert.ok(
    outside.some(
      (row) => row[0] === "Hypothetical oil" && row[1] === "Outside current plan" && row[8] === 0.8,
    ),
  );
  assert.ok(
    outside.some(
      (row) =>
        row[0] === "Actual composition basis" &&
        typeof row[1] === "string" &&
        row[1].startsWith("Unresolved"),
    ),
  );
});
test("Record exports retain outside-plan lot and price entries without an actual weight", () => {
  const record = newRecord(balm);
  record.materials.eo1 = { lot: "Retained oil lot", actual: null, price: 75 };
  record.oils[0].name = "Trial essential oil";
  const rows = batchExportRows(record, () => undefined);
  assert.ok(rows.some((row) => row.includes("Retained oil lot") && row.includes(75)));
});

test("Response axis labels remain distinct for small decimals and large closely spaced measurements", () => {
  for (const ticks of [
    [0.000001, 0.000002, 0.000003],
    [100.0001, 100.0002, 100.0003],
    [999999999.1, 999999999.2, 999999999.3],
  ]) {
    const labels = ticks.map((value) => axisNumber(value, ticks[1] - ticks[0]));
    assert.equal(new Set(labels).size, 3);
    for (let n = 0; n < ticks.length; n++)
      assert.ok(Math.abs(Number(labels[n]) - ticks[n]) < (ticks[1] - ticks[0]) / 2);
  }
  assert.equal(axisNumber(0, 1), "0");
  assert.throws(() => axisNumber(1, 0));
  for (const value of [0.000001, 0.000002, -0.00000007, 999999999.1, 999999999.2])
    assert.equal(Number(responseNumber(value)), value);
  assert.notEqual(responseNumber(0.000001), responseNumber(0.000002));
  assert.equal(responseNumber(0), "0");
  assert.equal(responseNumber(null), "—");
});
test("Compact summary numbers retain distinct means at small and large scales", () => {
  assert.equal(summaryNumber(4.949747468305833), "4.94975");
  assert.equal(summaryNumber(null), "—");
  assert.equal(summaryNumber(NaN), "—");
  assert.equal(summaryNumber(0), "0");
  for (const values of [
    [0.000001, 0.000002, 0.000003],
    [100.00001, 100.00002, 100.00003],
    [999999999.1, 999999999.2, 999999999.3],
  ]) {
    const labels = values.map((value) => summaryNumber(value, values));
    assert.equal(new Set(labels).size, values.length);
    for (let i = 0; i < values.length; i++)
      assert.ok(Math.abs(Number(labels[i]) - values[i]) < (values[1] - values[0]) / 2);
  }
  assert.equal(responseNumber(4.949747468305833), "4.94974746830583");
});
test("Imported document categories must match the options that the interface can render", () => {
  const record = newRecord(balm);
  record.oils[0].docCategory = "unknown";
  assert.throws(() => validateRecord(record), /category/);
  record.oils[0].docCategory = "";
  record.constituents[0].docCategory = "5Z";
  assert.throws(() => validateRecord(record), /category/);
});

test("Imported formulas retain their own source ID when the library has no matching source", () => {
  const record = newRecord(scg);
  record.formula.source = "supplier-notebook";
  const rows = batchExportRows(record, () => undefined);
  assert.ok(rows.some((row) => row[0] === "Source" && row[1] === "supplier-notebook"));
});
