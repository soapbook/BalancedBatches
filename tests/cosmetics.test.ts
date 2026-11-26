import { required } from "../site/dom.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lotions,
  balms,
  cosmeticSources,
  lotionEvidence,
  balmEvidence,
} from "../site/cosmetics-data.ts";
import { sources } from "../site/data.ts";
import {
  percentages,
  scalePercentages,
  lotionPercentages,
  balmPercentages,
  comparisonSeries,
  substitute,
  lotionRatios,
  balmRatios,
  recipeAdjustmentRange,
} from "../site/cosmetics-model.ts";
const close = (a: number | null | undefined, b: number) => {
  assert.ok(typeof a === "number");
  assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
};
const total = (p: Record<string, number>) => Object.values(p).reduce((a, b) => a + b, 0);

test("Lotion example percentages scale without changing named preservative or stock concentrations", () => {
  for (const ref of lotions) {
    const original = Object.fromEntries(ref.ingredients.map((i) => [i.id, i.percent]));
    const p = lotionPercentages(ref, original.oil, original.glycerin);
    for (const key of Object.keys(original)) close(p[key], original[key]);
    close(total(p), 100);
    for (const batch of [5, 30, 100, 500]) {
      const grams = scalePercentages(p, batch);
      close(total(grams), batch);
      close(grams.preservative, (p.preservative * batch) / 100);
    }
  }
  const p = lotionPercentages(lotions[1], 15, 10);
  close(p.arginine * 0.1, 0.1); // Stock concentration is distinct from pure-ingredient loading.
});
test("Lotion substitutions compensate with water and conserve every fixed ingredient", () => {
  for (const ref of lotions) {
    const original = lotionPercentages(
      ref,
      required(ref.ingredients.find((i) => i.id === "oil")).percent,
      ref.ingredients.find((i) => i.id === "glycerin")?.percent ?? 0,
    );
    for (const target of ["oil", "glycerin"].filter((id) => Object.hasOwn(original, id))) {
      const series = comparisonSeries(original, target, "water", 2, 12, 30);
      close(series[1].level, 7);
      for (const sample of series) {
        close(total(sample.percentages), 100);
        close(total(sample.grams), 30);
        close(
          sample.percentages[target] + sample.percentages.water,
          original[target] + original.water,
        );
        for (const key of Object.keys(original).filter((k) => ![target, "water"].includes(k)))
          close(sample.percentages[key], original[key]);
      }
    }
  }
});
test("Ratio denominators distinguish oil alone from the combined heated phase", () => {
  const p = lotionPercentages(lotions[1], 15, 10),
    ratios = lotionRatios(p);
  close(ratios.emulsifierOil, 0.3);
  close(ratios.heatedOil, 19.5);
  close(ratios.emulsifierPhase, (4.5 / 19.5) * 100);
  close(lotionRatios(lotionPercentages(lotions[0], 10, 10)).emulsifierOil, 0.3);
});
test("Balm source ratios are mass ratios with exact fractions", () => {
  for (const ref of balms) {
    close(total(ref.percentages), 100);
    const grams = scalePercentages(ref.percentages, 30);
    close(total(grams), 30);
  }
  close(balms[1].percentages.wax, 20);
  close(balmRatios(balms[1].percentages).waxOil, 4);
  close(balms[2].percentages.wax, 100 / 7);
  close(balmRatios(balms[2].percentages).waxOil, 6);
});
test("Balm wax and butter experiments preserve the other ingredient and batch mass", () => {
  const p = balmPercentages(20, 10);
  for (const target of ["wax", "butter"])
    for (const sample of comparisonSeries(p, target, "oil", 5, 25, 30)) {
      close(total(sample.grams), 30);
      close(sample.percentages[target] + sample.percentages.oil, p[target] + p.oil);
      const fixed = target === "wax" ? "butter" : "wax";
      close(sample.percentages[fixed], p[fixed]);
    }
  assert.equal(balmRatios(balmPercentages(0, 0)).waxOil, null);
});
test("Recipe slider endpoints preserve fixed ingredients, remaining mass, and source limits", () => {
  for (const ref of lotions) {
    const original = Object.fromEntries(ref.ingredients.map((i) => [i.id, i.percent]));
    for (const target of ["oil", "glycerin"] as const) {
      if (!Object.hasOwn(original, target)) {
        assert.equal(recipeAdjustmentRange(ref, target, original.oil), null);
        continue;
      }
      const other = original[target === "oil" ? "glycerin" : "oil"] ?? 0;
      const range = required(recipeAdjustmentRange(ref, target, other));
      for (const level of [range.min, range.max]) {
        const p = lotionPercentages(
          ref,
          target === "oil" ? level : other,
          target === "glycerin" ? level : other,
        );
        close(total(p), 100);
        for (const item of ref.ingredients.filter((i) => ![target, "water"].includes(i.id)))
          close(p[item.id], item.percent);
      }
      assert.throws(() =>
        lotionPercentages(
          ref,
          target === "oil" ? range.max + 0.1 : other,
          target === "glycerin" ? range.max + 0.1 : other,
        ),
      );
    }
  }
  close(required(recipeAdjustmentRange(lotions[1], "oil", 10)).max, 20.5);
  for (const other of [0, 20, 100, 14.2857142857]) {
    const range = required(recipeAdjustmentRange(balms[1], "wax", other));
    const p = balmPercentages(range.max, other);
    assert.ok(p.oil >= 0);
    close(p.butter, other);
    assert.throws(() => balmPercentages(range.max + 0.1, other));
  }
  for (const other of [NaN, Infinity, -1, 101])
    assert.equal(recipeAdjustmentRange(balms[1], "butter", other), null);
  assert.equal(recipeAdjustmentRange(lotions[0], "oil", 100), null);
});
test("Invalid percentages are rejected rather than diluting preservative through normalization", () => {
  for (const p of [
    {},
    { oil: 99 },
    { oil: 101, water: -1 },
    { oil: NaN, water: 100 },
    { oil: Infinity },
  ])
    assert.throws(() => percentages(p));
  assert.throws(() => lotionPercentages(lotions[0], 95, 10));
  assert.throws(() => lotionPercentages(lotions[0], NaN, 10));
  assert.throws(() => balmPercentages(80, 30));
  assert.throws(() => balmPercentages(-1, 0));
  assert.throws(() => scalePercentages({ oil: 100 }, NaN));
  assert.throws(() => scalePercentages({ oil: 100 }, 501));
  assert.throws(() => comparisonSeries({ oil: 80, wax: 20 }, "wax", "oil", 10, 10, 30));
  assert.throws(() => comparisonSeries({ oil: 70, wax: 20, butter: 10 }, "wax", "oil", 10, 95, 30));
  assert.throws(() => substitute({ oil: 80, wax: 20 }, "missing", "oil", 1));
});
test("Every added formula and evidence reference resolves to a unique source", () => {
  const all = [...sources, ...cosmeticSources],
    ids = new Set(all.map((s) => s.id));
  assert.equal(ids.size, all.length);
  for (const r of [...lotions, ...balms]) assert.ok(ids.has(r.source), r.source);
  for (const c of [...lotionEvidence, ...balmEvidence])
    for (const id of c.refs) assert.ok(ids.has(id), id);
});

test("Percentage imports reject arrays and primitive values", () => {
  for (const value of [[100], 100, "100", true, null]) assert.throws(() => percentages(value));
});
