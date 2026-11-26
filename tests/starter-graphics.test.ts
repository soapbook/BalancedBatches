import assert from "node:assert/strict";
import { test } from "node:test";
import { starterRecipes, starterRecipe } from "../site/starter-data.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { percentageCells } from "../site/starter-graphics.ts";

test("diagram areas match every cited ingredient percentage without rounding or rescaling", () => {
  for (const formula of [
    ...starterRecipes.map((recipe) => recipe.formula),
    ...referenceFormulas(),
  ]) {
    const cells = percentageCells(formula.items);
    assert.equal(new Set(cells.map((part) => part.cell)).size, 100);
    for (const item of formula.items) {
      const area = cells
        .filter((part) => part.id === item.id)
        .reduce((sum, part) => sum + part.share, 0);
      assert.ok(Math.abs(area - item.percent) < 1e-9);
    }
    for (let cell = 0; cell < 100; cell++) {
      const parts = cells.filter((part) => part.cell === cell);
      assert.ok(Math.abs(parts.reduce((sum, part) => sum + part.share, 0) - 1) < 1e-9);
      assert.ok(parts.every((part) => part.start >= 0 && part.start + part.share <= 1));
    }
  }
});

test("a 0.5% preservative dose occupies half a square, sharing the final square with oil", () => {
  const cells = percentageCells(starterRecipe("lotion").formula.items);
  const preservative = cells.filter((part) => part.id === "preservative");
  assert.equal(preservative.length, 1);
  assert.equal(preservative[0].share, 0.5);
  assert.equal(preservative[0].start, 0.5);
  assert.deepEqual(
    cells.filter((part) => part.cell === 99).map((part) => [part.id, part.share]),
    [
      ["oil", 0.5],
      ["preservative", 0.5],
    ],
  );
});

test("incomplete, nonfinite, or negative ratios cannot silently become a complete diagram", () => {
  const items = structuredClone(starterRecipe("balm").formula.items);
  for (const percent of [-1, NaN, Infinity, 99]) {
    items[0].percent = percent;
    assert.throws(() => percentageCells(items), /complete 100% formula/);
  }
  assert.throws(() => percentageCells([]), /complete 100% formula/);
});
