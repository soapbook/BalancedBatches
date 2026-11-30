import type { BatchRecord } from "../site/types.ts";
import { required } from "../site/dom.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceFormulas, productionSources, practiceFindings } from "../site/production-data.ts";
import {
  newRecord,
  nextBatchRecord,
  validateFormula,
  validateRecord,
  planBatch,
  fragranceFormula,
  fragranceTrials,
  weighingRows,
  checkFragrance,
  costEstimate,
  fillSummary,
  waterTopUp,
} from "../site/production-model.ts";
import { sources } from "../site/data.ts";
import { recipeFragranceOptions } from "../site/recipe-fragrance-model.ts";
import { cosmeticSources } from "../site/cosmetics-data.ts";
const close = (a: number | null | undefined, b: number) => {
  assert.ok(typeof a === "number");
  assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
};
const refs = referenceFormulas();
const total = (rows: { percent: number }[]) => rows.reduce((a, i) => a + i.percent, 0);
const oils = [
  { id: "eo1", name: "Oil A", share: 60, limit: 0.3, docCategory: "5A", document: "Supplier A" },
  { id: "eo2", name: "Oil B", share: 40, limit: 1, docCategory: "5A", document: "Supplier B" },
  { id: "eo3", name: "", share: 0, limit: null, docCategory: "", document: "" },
];

test("A new batch retains formulation and planning settings but clears production evidence", () => {
  const original = newRecord(required(refs.find((f) => f.key === "lotion-nf")));
  Object.assign(original.settings, {
    units: 2,
    fill: 25,
    eo: 0.5,
    resolution: 0.001,
    minimumWeight: 0.01,
    packaging: 0.75,
    pHValue: 5.3,
    preservativeTemperature: 40,
  });
  original.oils = structuredClone(oils);
  Object.assign(original.notes, {
    batchId: "finished-batch",
    date: "2020-01-01",
    version: "recipe-2",
    operator: "Operator A",
    policy: "No added color",
    methodVersion: "method-3",
    scaleMinimumDocument: "Scale document",
    observations: "Previous run separated",
    equipment: "Old checks",
    pHMethod: "Old meter checks",
    preservativeDocument: "Previous lot",
    waterBefore: "80",
    waterAfter: "78",
    bulkYield: "49",
    packagingLot: "Previous packaging lot",
    customNote: "Previous run note",
  });
  original.materials.oil = { lot: "Previous ingredient lot", actual: 5, price: 20 };
  original.fills = [{ tare: 5, gross: 30 }];
  const before = structuredClone(original),
    next = nextBatchRecord(original);
  validateRecord(next);
  assert.notEqual(next.id, original.id);
  assert.deepEqual(next.formula, original.formula);
  assert.deepEqual(next.oils, original.oils);
  assert.deepEqual(next.constituents, original.constituents);
  assert.equal(next.category, original.category);
  assert.equal(next.replacement, original.replacement);
  assert.deepEqual(next.settings, {
    ...original.settings,
    pHValue: null,
    preservativeTemperature: null,
  });
  assert.deepEqual(next.materials.oil, { lot: "", actual: null, price: 20 });
  assert.deepEqual(next.fills, []);
  assert.deepEqual(next.notes, {
    date: newRecord(original.formula).notes.date,
    version: "recipe-2",
    operator: "Operator A",
    policy: "No added color",
    methodVersion: "method-3",
    scaleMinimumDocument: "Scale document",
  });
  next.oils[0].name = "Changed oil";
  next.constituents[0].fractions.eo1 = 99;
  next.materials.oil.price = 30;
  assert.deepEqual(original, before);
});

test("Reference formulas are complete and batch plans conserve packed, retained, and lost mass", () => {
  assert.equal(refs.length, 17);
  for (const f of refs) {
    validateFormula(f);
    validateRecord(newRecord(f));
  }
  const p = planBatch({ units: 6, fill: 30, extra: 0, retain: 10, loss: 5 });
  close(p.batch, 200);
  close(p.packed, 180);
  close(p.retained, 10);
  close(p.lost, 10);
  const q = planBatch({ units: 8, fill: 25, extra: 0.5, retain: 7, loss: 8 });
  close(q.batch, q.packed + q.retained + q.lost);
  close(q.recovered, q.batch * 0.92);
  for (const settings of [
    { units: 1.5, fill: 30, extra: 0, retain: 0, loss: 0 },
    { units: 1, fill: 30, extra: 0, retain: 0, loss: 100 },
    { units: 1000, fill: 50, extra: 0, retain: 0, loss: 0 },
    { units: 1, fill: NaN, extra: 0, retain: 0, loss: 0 },
  ])
    assert.throws(() => planBatch(settings));
});
test("Fragrance variation replaces carrier mass and preserves fixed lotion additions", () => {
  for (const f of refs) {
    const rows = fragranceFormula(f, 0.5, oils);
    close(total(rows), 100);
    close(required(rows.find((i) => i.id === "eo1")).percent, 0.3);
    close(required(rows.find((i) => i.id === "eo2")).percent, 0.2);
    close(
      required(rows.find((i) => i.id === f.replacement)).percent,
      required(f.items.find((i) => i.id === f.replacement)).percent - 0.5,
    );
    for (const i of f.items.filter((i) => i.id !== f.replacement && i.percent > 0))
      close(required(rows.find((r) => r.id === i.id)).percent, i.percent);
  }
  const f = required(refs.find((f) => f.category === "lotion"));
  assert.throws(() => fragranceFormula(f, 1, oils, "preservative"));
  assert.throws(() => fragranceFormula(f, 11, oils));
  assert.throws(() => fragranceFormula(f, 1, [{ ...oils[0], share: 70 }, oils[1], oils[2]]));
  assert.throws(() => fragranceFormula(f, 1, [{ ...oils[0], name: "" }, oils[1], oils[2]]));
});
test("Low fragrance trials use the batch mass and require matching entered restrictions", () => {
  const record = newRecord(required(refs.find((f) => f.category === "lotion")));
  const [fragrance, unused] = record.oils;
  record.settings.minimumWeight = 0.05;
  const trials = () => required(fragranceTrials(record, 30));
  assert.deepEqual(
    trials().map((row) => row.percent),
    [0, 0.1, 0.25, 0.5],
  );
  assert.ok(trials().every((row) => !row.canApply));
  Object.assign(fragrance, {
    name: "Synthetic test fragrance",
    limit: 0.25,
    docCategory: "2",
    document: "Fictional statement",
  });
  assert.ok(trials().every((row) => !row.canApply));
  fragrance.docCategory = "5A";
  assert.deepEqual(
    trials().map((row) => row.canApply),
    [false, true, true, false],
  );
  close(trials()[2].grams, 0.075);
  assert.match(trials()[1].scaleNote, /Below entered scale minimum/);

  record.constituents[0] = {
    name: "Test constituent",
    limit: 0.1,
    docCategory: "5A",
    document: "Fictional analysis",
    fractions: { eo1: 50, eo2: null, eo3: null },
  };
  assert.deepEqual(
    trials().map((row) => row.canApply),
    [false, true, false, false],
  );
  fragrance.limit = 0;
  assert.ok(trials().every((row) => !row.canApply));
  fragrance.limit = 0.25;
  fragrance.share = 50;
  unused.share = 50;
  assert.ok(trials().every((row) => !row.canApply));
  fragrance.share = 100;
  unused.share = 0;
  record.settings.eo = 0.1;
  assert.equal(trials()[0].canApply, true);
  record.materials.oil = { lot: "", actual: 0, price: null };
  assert.ok(trials().every((row) => !row.canApply));
  record.category = "5B";
  assert.equal(fragranceTrials(record, 30), null);
  const deodorant = newRecord(required(refs.find((f) => f.category === "deodorant")));
  assert.deepEqual(
    required(fragranceTrials(deodorant, 30)).map((row) => row.percent),
    [0, 0.1, 0.25],
  );
});
test("Fragrance plans retain every positive trace ingredient", () => {
  const formula = structuredClone(required(refs.find((f) => f.category === "lotion")));
  const carrier = required(formula.items.find((i) => i.id === formula.replacement));
  const trace = 1e-13;
  formula.items.push({ ...carrier, id: "trace", name: "Trace ingredient", percent: trace });
  carrier.percent -= trace;
  const rows = fragranceFormula(formula, 0.5, oils);
  const traceRow = required(rows.find((row) => row.id === "trace"));
  assert.equal(traceRow.percent, trace);
  const weight = weighingRows([traceRow], 30, 0.01, 5)[0];
  assert.ok(weight.target > 0);
  assert.equal(weight.flag, true);
  assert.equal(
    costEstimate([weight], {}, { units: 1, packaging: 0, minutes: 0, hourly: 0, overhead: 0 })
      .complete,
    false,
  );
});
test("Rounding flags tiny additions without implying calibration accuracy", () => {
  const rows = weighingRows(
    [
      { id: "tiny", percent: 0.1 },
      { id: "bulk", percent: 99.9 },
    ],
    30,
    0.01,
    5,
  );
  close(rows[0].target, 0.03);
  close(rows[0].bound, 16.6666666667);
  assert.equal(rows[0].flag, true);
  close(rows[0].minimumBatch, 100);
  assert.equal(rows[1].flag, false);
  const larger = weighingRows([{ id: "tiny", percent: 0.1 }], 100, 0.01, 5);
  assert.equal(larger[0].flag, false);
  assert.equal(weighingRows([{ id: "tiny", percent: 0.01 }], 30, 0.01, 5)[0].rounded, 0);
  assert.throws(() => weighingRows([{ percent: 1 }], 30, 0, 5));
});
test("Whole-oil and shared-constituent limits use finished-product fractions", () => {
  const c = [
    {
      name: "Shared constituent",
      fractions: { eo1: 50, eo2: 25, eo3: null },
      limit: 0.1,
      docCategory: "5A",
      document: "Analysis and limit",
    },
  ];
  const r = checkFragrance(1, oils, c, "5A");
  close(r.oils[0].percent, 0.6);
  assert.equal(r.oils[0].over, true);
  close(r.constituents[0].percent, 0.4);
  assert.equal(r.constituents[0].over, true);
  close(r.knownCeiling, 0.25);
  assert.equal(r.complete, true);
  const lower = checkFragrance(0.2, oils, c, "5A");
  assert.equal(lower.constituents[0].over, false);
  close(lower.knownCeiling, 0.25);
  const mismatch = checkFragrance(1, oils, c, "2");
  assert.equal(mismatch.knownCeiling, null);
  assert.equal(mismatch.complete, false);
  const unknown = checkFragrance(1, oils, [{ ...c[0], fractions: { eo1: null, eo2: 25 } }], "5A");
  assert.equal(unknown.constituents[0].percent, null);
  assert.equal(unknown.constituents[0].assessed, false);
  assert.equal(unknown.complete, false);
  assert.equal(checkFragrance(0, oils, c, "5A").knownCeiling, null);
});
test("Cost totals include starting bulk and distinguish unknown prices from zero", () => {
  const rows = [
      { id: "oil", target: 160 },
      { id: "wax", target: 40 },
    ],
    settings = { units: 6, packaging: 0.5, minutes: 30, hourly: 12, overhead: 2 };
  const c = costEstimate(rows, { oil: 20, wax: 30 }, settings);
  close(c.ingredients, 4.4);
  close(c.total, 15.4);
  close(c.perUnit, 15.4 / 6);
  assert.equal(c.complete, true);
  const partial = costEstimate(rows, { oil: 20, wax: null }, settings);
  assert.equal(partial.complete, false);
  close(partial.total, 14.2);
  assert.equal(costEstimate(rows, { oil: 20, wax: 0 }, settings).complete, true);
  assert.throws(() => costEstimate(rows, { oil: -1 }, settings));
});
test("Individual tares and water-phase differences reject impossible readings", () => {
  const f = fillSummary(
    [
      { tare: 12, gross: 42.4 },
      { tare: 13, gross: 42.8 },
      { tare: 14, gross: null },
    ],
    30,
  );
  close(f.total, 60.2);
  close(f.mean, 30.1);
  assert.equal(f.below, 1);
  assert.throws(() => fillSummary([{ tare: 12, gross: 11 }], 30));
  assert.throws(() => fillSummary([{ tare: -1, gross: null }], 30));
  close(waterTopUp(212.4, 209.3), 3.1);
  assert.throws(() => waterTopUp(200, 201));
});
test("Portable record validation rejects malformed data before it can replace a draft", () => {
  const r = newRecord(refs[5]);
  r.materials.oil = { lot: 'Lot "A"', actual: 20, price: 15 };
  r.notes.mixing = "Hand stirred";
  assert.deepEqual(validateRecord(JSON.parse(JSON.stringify(r))), r);
  for (const mutate of [
    (r: BatchRecord) => Object.assign(r, { schemaVersion: 2 }),
    (r: BatchRecord) => (r.settings.loss = 100),
    (r: BatchRecord) => (r.settings.resolution = 0),
    (r: BatchRecord) => (r.formula.items[0].percent = 99),
    (r: BatchRecord) => (r.formula.items[0].id = "__proto__"),
    (r: BatchRecord) => Object.assign(r.oils[0], { share: null }),
    (r: BatchRecord) => Object.assign(r.constituents[0].fractions, { eo1: "50" }),
    (r: BatchRecord) => (r.materials.oil.actual = -1),
    (r: BatchRecord) => Object.assign(r.notes, { operator: {} }),
    (r: BatchRecord) => (r.fills = [{ tare: 0, gross: -1 }]),
    (r: BatchRecord) => (r.id = "bad/id"),
  ]) {
    const bad = structuredClone(r);
    mutate(bad);
    assert.throws(() => validateRecord(bad));
  }
});
test("New production sources and research findings resolve without duplicate IDs", () => {
  const all = [...sources, ...cosmeticSources, ...productionSources],
    ids = new Set(all.map((s) => s.id));
  assert.equal(ids.size, all.length);
  for (const f of refs) assert.ok(ids.has(f.source));
  for (const finding of practiceFindings) for (const id of finding.refs) assert.ok(ids.has(id), id);
  for (const s of productionSources) assert.ok(s.url.startsWith("https://"));
});

test("Recipe fragrance choices carry the exact SKU, use limit, and batch weight", () => {
  const deodorant = required(refs.find((formula) => formula.category === "deodorant"));
  const body = required(refs.find((formula) => formula.category === "lotion"));
  const sourceId = "fo-ray-of-sunshine";
  const trials = required(recipeFragranceOptions(deodorant, 30, sourceId)).levels;
  assert.deepEqual(
    trials.map(({ choice }) => choice.percent),
    [0.1, 0.25],
  );
  const { choice, grams } = trials[1];
  close(grams, 0.075);
  assert.match(choice.oil.name, /V001351/);
  assert.equal(choice.oil.docCategory, "2");
  assert.equal(choice.oil.limit, 1.15);
  assert.match(choice.oil.document, /2024-07-03.*https:\/\//);
  const planned = fragranceFormula(deodorant, choice.percent, [choice.oil]);
  close(total(planned), 100);
  close((required(planned.find((item) => item.id === choice.oil.id)).percent * 30) / 100, grams);
  const bodyTrials = required(recipeFragranceOptions(body, 30, sourceId)).levels;
  assert.equal(bodyTrials[2].choice.percent, 0.5);
  assert.equal(bodyTrials[2].choice.oil.docCategory, "5A");
  assert.equal(bodyTrials[2].choice.oil.limit, 5.5);
  assert.equal(recipeFragranceOptions(body, 30, "unknown"), null);

  const adjusted = structuredClone(deodorant);
  required(adjusted.items.find((item) => item.id === adjusted.replacement)).percent = 0.15;
  assert.deepEqual(
    required(recipeFragranceOptions(adjusted, 30, sourceId)).levels.map(
      ({ choice }) => choice.percent,
    ),
    [0.1],
  );
});
