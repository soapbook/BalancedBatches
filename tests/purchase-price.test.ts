import assert from "node:assert/strict";
import { test } from "node:test";
import {
  purchasePrice,
  purchasePriceNote,
  purchaseNoteKey,
  type PurchasePrice,
} from "../site/purchase-price.ts";
import {
  costEstimate,
  newRecord,
  nextBatchRecord,
  validateRecord,
} from "../site/production-model.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { batchExportRows, recordNoteLabel } from "../site/record-export.ts";
import { required } from "../site/dom.ts";

const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const base: PurchasePrice = { paid: 12, quantity: 500, unit: "g", density: null };

test("equivalent purchase weights give the same price per kg without rounding stored prices", () => {
  close(required(purchasePrice(base)).perKg, 24);
  close(required(purchasePrice({ ...base, quantity: 0.5, unit: "kg" })).perKg, 24);
  const pounds = required(purchasePrice({ ...base, quantity: 1, unit: "lb" }));
  const ounces = required(purchasePrice({ ...base, quantity: 16, unit: "oz" }));
  close(pounds.grams, 453.59237);
  close(pounds.perKg, ounces.perKg);
  close(required(purchasePrice({ ...base, quantity: 3 })).perKg, 4000);
  const awkward = required(purchasePrice({ ...base, paid: 11.99, quantity: 3, unit: "oz" }));
  assert.notEqual(awkward.perKg, Number(awkward.perKg.toFixed(2)));
});

test("volume purchases need explicit material density and differ from weight ounces", () => {
  assert.equal(purchasePrice({ ...base, unit: "mL" }), null);
  const volume = required(purchasePrice({ ...base, quantity: 100, unit: "mL", density: 0.9 }));
  close(volume.grams, 90);
  close(volume.perKg, 12 / 0.09);
  close(
    required(purchasePrice({ ...base, quantity: 0.1, unit: "L", density: 0.9 })).perKg,
    volume.perKg,
  );
  const fluid = required(purchasePrice({ ...base, quantity: 1, unit: "usFloz", density: 0.9 }));
  close(fluid.grams, 29.57353 * 0.9);
  assert.notEqual(fluid.grams, required(purchasePrice({ ...base, quantity: 1, unit: "oz" })).grams);
  close(required(purchasePrice({ ...base, density: Number.NaN })).perKg, 24);
});

test("purchase prices distinguish blanks from free materials and reject invalid or overflowing inputs", () => {
  assert.equal(purchasePrice({ ...base, paid: null }), null);
  assert.equal(purchasePrice({ ...base, quantity: null }), null);
  assert.equal(required(purchasePrice({ ...base, paid: 0 })).perKg, 0);
  for (const change of [
    { paid: -1 },
    { paid: Number.NaN },
    { paid: Infinity },
    { paid: 1e10 },
    { quantity: 0 },
    { quantity: -1 },
    { quantity: Infinity },
    { quantity: 1e-320 },
    { unit: "mL", density: 0 },
    { unit: "mL", density: -1 },
    { unit: "mL", density: Infinity },
    { unit: "mL", density: Number.NaN },
    { unit: "constructor" },
  ])
    assert.throws(() => purchasePrice({ ...base, ...change } as PurchasePrice));
});

test("unused ingredients do not need prices, but positive missing inputs keep costs incomplete", () => {
  const rows = [
    { id: "oil", target: 80 },
    { id: "wax", target: 20 },
    { id: "butter", target: 0 },
  ];
  const settings = { units: 2, packaging: 1, minutes: 0, hourly: 0, overhead: 0 };
  const result = costEstimate(rows, { oil: 10, wax: 20, butter: null }, settings);
  assert.equal(result.complete, true);
  assert.equal(result.lines, 2);
  assert.equal(result.known, 2);
  close(result.total, 3.2);
  const partial = costEstimate(rows, { oil: 10, wax: null }, settings);
  assert.equal(partial.complete, false);
  assert.equal(partial.known, 1);
  close(partial.total, 2.8);
  assert.equal(costEstimate(rows, { oil: 10, wax: 0 }, settings).complete, true);
  for (const target of [-1, Number.NaN, Infinity])
    assert.throws(() => costEstimate([{ id: "bad", target }], {}, settings));
});

test("purchase calculation notes survive batch JSON, exports, and a new batch while observations clear", () => {
  const record = newRecord(required(referenceFormulas().find((f) => f.key === "balm-wax4")));
  const key = purchaseNoteKey("oil"),
    price = required(purchasePrice(base));
  record.materials.oil = { price: price.perKg, actual: 25, lot: "supplier-lot" };
  record.notes[key] = purchasePriceNote(base);
  record.notes.observations = "Prior batch observation";
  const imported = validateRecord(JSON.parse(JSON.stringify(record)));
  assert.equal(imported.materials.oil.price, 24);
  assert.equal(imported.notes[key], record.notes[key]);
  const label = recordNoteLabel(key, record);
  assert.equal(label, "Purchase price · Sunflower seed oil");
  assert.ok(
    batchExportRows(record, () => undefined).some(
      (r) => r[0] === label && r[1] === record.notes[key],
    ),
  );
  const next = nextBatchRecord(record);
  assert.equal(next.notes[key], record.notes[key]);
  assert.equal(next.materials.oil.price, 24);
  assert.equal(next.materials.oil.actual, null);
  assert.equal(next.materials.oil.lot, "");
  assert.equal(next.notes.observations, undefined);
  validateRecord(next);
});
