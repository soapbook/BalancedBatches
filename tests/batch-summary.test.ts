import { test } from "node:test";
import assert from "node:assert/strict";
import { batchSummary } from "../site/batch-summary.ts";
import { newRecord } from "../site/production-model.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { required } from "../site/dom.ts";

const batch = () => newRecord(required(referenceFormulas().find((f) => f.key === "balm-wax4")));

test("batch summaries preserve missing and zero measurements, with no partial percentages", () => {
  const record = batch();
  let summary = batchSummary(record);
  assert.equal(summary.plan.value?.batch, 200);
  assert.equal(summary.ingredients.value?.weights.known, 0);
  assert.ok(
    summary.ingredients.value?.rows.every((r) => r.actual === null && r.actualPercent === null),
  );
  assert.equal(summary.recovered.value, null);
  assert.equal(summary.fills.value?.mean, null);
  record.materials.wax = { lot: "test lot", actual: 0, price: null };
  record.notes.bulkYield = "0";
  summary = batchSummary(record);
  assert.equal(summary.ingredients.value?.weights.known, 1);
  assert.equal(summary.ingredients.value?.weights.complete, false);
  assert.equal(summary.ingredients.value?.rows.find((r) => r.id === "wax")?.actual, 0);
  assert.equal(summary.recovered.value, 0);
});

test("complete summaries use weighed inputs and fragrance replacement, rejecting unplanned mass", () => {
  const record = batch();
  record.settings.eo = 0.5;
  record.oils[0].name = "Test oil";
  record.materials = {
    wax: { lot: "", actual: 40, price: null },
    oil: { lot: "", actual: 159, price: null },
    eo1: { lot: "", actual: 1, price: null },
  };
  let summary = batchSummary(record);
  assert.equal(summary.ingredients.value?.weights.complete, true);
  assert.equal(summary.ingredients.value?.rows.find((r) => r.id === "oil")?.percent, 79.5);
  assert.equal(summary.ingredients.value?.rows.find((r) => r.id === "eo1")?.actualPercent, 0.5);
  record.materials.extra = { lot: "", actual: 2, price: null };
  summary = batchSummary(record);
  assert.equal(summary.ingredients.value?.weights.mass, 202);
  assert.equal(summary.ingredients.value?.weights.complete, false);
  assert.ok(summary.ingredients.value?.rows.every((r) => r.actualPercent === null));
  assert.deepEqual(summary.ingredients.value?.weights.unplanned, [{ id: "extra", actual: 2 }]);
});

test("unfinished plans and invalid process entries do not hide independently recorded evidence", () => {
  const record = batch();
  record.settings.units = NaN;
  record.materials = {
    wax: { lot: "", actual: 39, price: null },
    oil: { lot: "", actual: 160, price: null },
  };
  record.notes.bulkYield = "unknown";
  record.fills = [
    { tare: 10, gross: 39 },
    { tare: null, gross: 40 },
  ];
  let summary = batchSummary(record);
  assert.ok(summary.plan.error);
  assert.ok(summary.recovered.error);
  assert.equal(summary.ingredients.value?.weights.mass, 199);
  assert.ok(summary.ingredients.value?.rows.every((r) => r.target === null));
  assert.equal(summary.ingredients.value?.weights.complete, true);
  assert.equal(summary.fills.value?.total, 29);
  assert.equal(summary.fills.value?.nets.length, 1);
  record.fills[0].gross = 9;
  summary = batchSummary(record);
  assert.ok(summary.fills.error);
  assert.equal(summary.ingredients.value?.weights.mass, 199);
});
