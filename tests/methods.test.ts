import type { Study, TrialResponse } from "../site/types.ts";
import { required } from "../site/dom.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceFormulas, productionSources } from "../site/production-data.ts";
import { methodsSources, methodsFindings } from "../site/methods-data.ts";
import { sources } from "../site/data.ts";
import { cosmeticSources } from "../site/cosmetics-data.ts";
import {
  mixtureAt,
  trialPlan,
  responseSummary,
  actualComposition,
  preservativeCheck,
  validateStudy,
  pFor,
} from "../site/methods-model.ts";
import { newRecord, validateRecord, weighingRows } from "../site/production-model.ts";
const refs = referenceFormulas(),
  balm = required(refs.find((f) => f.key === "balm-wax4")),
  nf = required(refs.find((f) => f.key === "lotion-nf")),
  scg = required(refs.find((f) => f.key === "lotion-scg"));
const close = (a: number | null | undefined, b: number) => {
  assert.ok(typeof a === "number");
  assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
};
const config = {
  mode: "grid",
  a: "wax",
  b: "butter",
  replacement: "oil",
  lowA: 15,
  highA: 25,
  lowB: 0,
  highB: 5,
  batch: 30,
  repeats: 2,
  centers: 3,
  seed: "example",
};

test("Two simultaneous substitutions share a finite budget without changing fixed additives", () => {
  const p = mixtureAt(nf, { oil: 15, glycerin: 5 }, "water");
  close(p.water, 76.5);
  close(p.preservative, 0.5);
  close(p.emulsifier, 3);
  close(
    Object.values(p).reduce((a, b) => a + b, 0),
    100,
  );
  const q = mixtureAt(balm, { wax: 25, butter: 10 }, "oil");
  close(q.oil, 65);
  assert.throws(() => mixtureAt(balm, { wax: 80, butter: 30 }, "oil"));
  assert.throws(() => mixtureAt(nf, { preservative: 0.2 }, "water"));
  assert.throws(() => mixtureAt(nf, { oil: 10 }, "preservative"));
  assert.throws(() => mixtureAt(scg, { oil: 21, glycerin: 5 }, "water"));
});
test("Randomized repeated plans conserve mass and keep midpoint checkpoints interspersed", () => {
  const plan = trialPlan(balm, config);
  assert.equal(plan.runs.length, 11);
  close(plan.totalMass, 330);
  assert.deepEqual(
    plan.runs.filter((r) => r.id === "C").map((r) => r.order),
    [1, 6, 11],
  );
  assert.equal(new Set(plan.runs.map((r) => r.code)).size, 11);
  for (const run of plan.runs) {
    close(
      Object.values(run.percentages).reduce((a, b) => a + b, 0),
      100,
    );
    close(
      Object.values(run.grams).reduce((a, b) => a + b, 0),
      30,
    );
  }
  close(
    Object.values(plan.materials).reduce((a, b) => a + b, 0),
    330,
  );
  assert.deepEqual(trialPlan(balm, config), plan);
  assert.notDeepEqual(
    trialPlan(balm, { ...config, seed: "different" }).runs.map((r) => r.code),
    plan.runs.map((r) => r.code),
  );
  const five = trialPlan(balm, { ...config, centers: 5 });
  assert.deepEqual(
    five.runs.filter((r) => r.id === "C").map((r) => r.order),
    [1, 4, 7, 10, 13],
  );
});
test("A three-level repeated path is distinct from aliquots and rejects infeasible designs", () => {
  const p = trialPlan(balm, { ...config, mode: "single" });
  assert.equal(p.runs.length, 6);
  assert.deepEqual(
    p.groups.map((g) => g.a),
    [15, 20, 25],
  );
  for (const g of p.groups) assert.equal(p.runs.filter((r) => r.id === g.id).length, 2);
  for (const change of [
    { highA: 15 },
    { repeats: 1.5 },
    { batch: 0 },
    { b: "wax" },
    { highA: 95, highB: 10 },
    { seed: "" },
  ])
    assert.throws(() => trialPlan(balm, { ...config, ...change }));
});
test("Balanced contrasts and midpoint gaps reproduce known interaction data", () => {
  const p = trialPlan(balm, config),
    values: Record<string, number> = { LL: 10, HL: 14, LH: 12, HH: 20, C: 15 },
    responses: Record<string, TrialResponse> = Object.fromEntries(
      p.runs.map((r) => [r.code, { value: values[r.id], preparation: "", note: "" }]),
    );
  const result = responseSummary(p, responses);
  assert.equal(result.complete, true);
  close(result.contrasts.aEffect, 6);
  close(result.contrasts.bEffect, 4);
  close(result.contrasts.aAtLowB, 4);
  close(result.contrasts.aAtHighB, 8);
  close(result.contrasts.differenceOfDifferences, 4);
  close(result.contrasts.midpointGap, 1);
  const partial = structuredClone(responses);
  partial[required(p.runs.find((r) => r.id === "LL")).code].value = null;
  assert.equal(responseSummary(p, partial).complete, false);
  assert.deepEqual(responseSummary(p, partial).contrasts, {});
  const invalid = structuredClone(responses);
  invalid[p.runs[0].code].value = NaN;
  assert.throws(() => responseSummary(p, invalid));
});
test("Group SD uses between-preparation responses with n−1 and leaves one-run SD unknown", () => {
  const plan = trialPlan(balm, { ...config, mode: "single" }),
    responses: Record<string, TrialResponse> = {};
  for (const group of plan.groups) {
    const runs = plan.runs.filter((r) => r.id === group.id);
    responses[runs[0].code] = { value: 2, preparation: "", note: "" };
    responses[runs[1].code] = { value: 4, preparation: "", note: "" };
  }
  for (const g of responseSummary(plan, responses).groups) {
    close(g.mean, 3);
    close(g.sd, Math.sqrt(2));
  }
  responses[plan.runs[0].code].value = null;
  assert.equal(
    required(responseSummary(plan, responses).groups.find((g) => g.id === plan.runs[0].id)).sd,
    null,
  );
});
test("Complete actual weighed inputs reveal a preservative dose above its reference window", () => {
  const rows = nf.items.map((i) => ({ ...i, target: i.percent })),
    materials: Record<string, { actual: number | null }> = Object.fromEntries(
      rows.map((i) => [i.id, { actual: i.percent }]),
    );
  materials.preservative.actual = 0.6;
  const actual = actualComposition(rows, materials);
  assert.equal(actual.complete, true);
  close(actual.mass, 100.1);
  const c = preservativeCheck(
    nf,
    pFor(nf),
    actual.percentages,
    { pHValue: 8.2, preservativeTemperature: 50 },
    "lot-specific document",
  );
  assert.equal(c.documented, true);
  assert.equal(c.rows[0].status, "Within reference range");
  assert.equal(c.rows[1].status, "Above reference range");
  assert.equal(c.rows[2].status, "Above reference range");
  assert.equal(c.rows[3].status, "Above author’s addition window");
  materials.water.actual = null;
  assert.equal(actualComposition(rows, materials).percentages, null);
  const blank = { pHValue: null, preservativeTemperature: null };
  assert.throws(() => preservativeCheck(nf, pFor(nf), null, { ...blank, pHValue: NaN }, ""));
  assert.equal(preservativeCheck(balm, pFor(balm), null, blank).profile, null);
  assert.equal(
    required(preservativeCheck(scg, pFor(scg), null, blank).profile).temperatureMax,
    null,
  );
});
test("Minimum net weight and rounding are independent checks; record fields are explicit", () => {
  const r = newRecord(nf);
  validateRecord(r);
  for (const key of ["minimumWeight", "pHValue", "preservativeTemperature"]) {
    const settings = { ...r.settings };
    Reflect.deleteProperty(settings, key);
    assert.throws(() => validateRecord({ ...r, settings }), /Missing/);
  }
  const rows = weighingRows([{ id: "preservative", percent: 0.5 }], 30, 0.01, 5, 1);
  assert.equal(rows[0].flag, false);
  assert.equal(rows[0].minimumWeightFlag, true);
  close(rows[0].netMinimumBatch, 200);
  assert.equal(
    weighingRows([{ id: "preservative", percent: 0.5 }], 200, 0.01, 5, 1)[0].minimumWeightFlag,
    false,
  );
  for (const [key, value] of [
    ["minimumWeight", 0],
    ["pHValue", 15],
    ["preservativeTemperature", NaN],
  ] as const) {
    const bad = structuredClone(r);
    bad.settings[key] = value;
    assert.throws(() => validateRecord(bad));
  }
});
test("Zero preservative input is distinct from an incomplete actual composition", () => {
  const formula = structuredClone(nf);
  const preservative = required(formula.items.find((item) => item.id === "preservative"));
  required(formula.items.find((item) => item.id === "water")).percent += preservative.percent;
  preservative.percent = 0;
  const amounts = Object.fromEntries(
    formula.items.filter((item) => item.percent > 0).map((item) => [item.id, item.percent]),
  );
  const settings = { pHValue: null, preservativeTemperature: null };
  const complete = preservativeCheck(formula, amounts, amounts, settings);
  assert.equal(complete.rows[0].value, 0);
  assert.equal(complete.rows[0].status, "Below reference range");
  assert.equal(complete.rows[1].value, 0);
  assert.equal(complete.rows[1].status, "Below reference range");
  assert.equal(preservativeCheck(formula, amounts, null, settings).rows[1].value, null);
  assert.equal(preservativeCheck(nf, amounts, null, settings).rows[0].value, null);
});
test("Comparison files validate all run identities and measurements before restoring data", () => {
  const plan = trialPlan(balm, config),
    study: Study = {
      kind: "cosmetics-comparison",
      id: "study-test",
      schemaVersion: 1,
      formula: balm,
      config,
      notes: { studyId: "R1", endpoint: "Spread", unit: "mm", protocol: "Same mass and load" },
      responses: Object.fromEntries(
        plan.runs.map((r) => [r.code, { value: null, preparation: "", note: "" }]),
      ),
    };
  assert.deepEqual(validateStudy(JSON.parse(JSON.stringify(study))), study);
  for (const mutate of [
    (s: Study) => Object.assign(s, { schemaVersion: 2 }),
    (s: Study) => (s.responses.bad = { value: 1, preparation: "", note: "" }),
    (s: Study) => Object.assign(s.responses[plan.runs[0].code], { value: "1" }),
    (s: Study) => (s.notes.unit = "x".repeat(41)),
    (s: Study) => (s.config.highA = 110),
  ]) {
    const bad = structuredClone(study);
    mutate(bad);
    assert.throws(() => validateStudy(bad));
  }
});
test("Every research-driven algorithm source is unique and resolves", () => {
  const all = [...sources, ...cosmeticSources, ...productionSources, ...methodsSources],
    ids = new Set(all.map((s) => s.id));
  assert.equal(ids.size, all.length);
  for (const finding of methodsFindings) for (const id of finding.refs) assert.ok(ids.has(id), id);
});
