import assert from "node:assert/strict";
import { test } from "node:test";
import { referenceFormulas } from "../site/production-data.ts";
import { requiresExplicitDose } from "../site/formula-roles.ts";
import { heatedOilPercent } from "../site/production-model.ts";
import { balanceFormula } from "../site/ingredient-model.ts";
import {
  explorationRange,
  exploreProportion,
  proportionHistory,
  recordProportions,
  moveProportions,
} from "../site/workbench-exploration-model.ts";

test("exploration conserves mass, fixes other doses, and reaches both bounds for every reference", () => {
  for (const reference of referenceFormulas()) {
    const balance = reference.items.find((item) => !requiresExplicitDose(item))!;
    const formula = balanceFormula(reference, balance.id);
    for (const item of formula.items.filter(
      (item) => item.id !== balance.id && !requiresExplicitDose(item),
    )) {
      const original = structuredClone(formula);
      const range = explorationRange(formula, balance.id, item.id);
      for (const percent of [range.min, (range.min + range.max) / 2, range.max]) {
        const adjusted = exploreProportion(formula, balance.id, item.id, percent);
        assert.ok(
          Math.abs(adjusted.items.reduce((sum, item) => sum + item.percent, 0) - 100) < 1e-7,
        );
        assert.equal(adjusted.items.find((entry) => entry.id === item.id)!.percent, percent);
        for (const fixed of formula.items.filter(
          (entry) => ![balance.id, item.id].includes(entry.id),
        ))
          assert.deepEqual(
            adjusted.items.find((entry) => entry.id === fixed.id),
            fixed,
          );
        assert.ok(adjusted.items.every((item) => item.percent >= 0));
      }
      assert.deepEqual(formula, original);
      for (const percent of [-1, NaN, Infinity, range.max + 0.01, range.min - 0.01])
        assert.throws(() => exploreProportion(formula, balance.id, item.id, percent));
    }
    for (const fixed of formula.items.filter(requiresExplicitDose))
      assert.throws(() => explorationRange(formula, balance.id, fixed.id));
    assert.throws(() => explorationRange(formula, balance.id, balance.id));
  }
});

test("proportion history is bounded, snapshots input, and branches after undo", () => {
  const first = { oil: 80, wax: 20 };
  const history = proportionHistory(first);
  first.oil = 1;
  assert.equal(history.present.oil, 80);
  recordProportions(history, { oil: 80, wax: 20 });
  assert.equal(history.past.length, 0);
  for (let wax = 21; wax <= 60; wax++) recordProportions(history, { oil: 100 - wax, wax });
  assert.equal(history.past.length, 30);
  assert.ok(moveProportions(history, "undo"));
  assert.equal(history.present.wax, 59);
  assert.ok(moveProportions(history, "redo"));
  assert.equal(history.present.wax, 60);
  moveProportions(history, "undo");
  recordProportions(history, { oil: 75, wax: 25 });
  assert.equal(history.future.length, 0);
  assert.equal(moveProportions(history, "redo"), false);
  while (moveProportions(history, "undo")) {
    /* Reach the retained boundary. */
  }
  assert.equal(moveProportions(history, "undo"), false);
});

test("a heated-oil balancer also imposes a lower bound on water exchange", () => {
  const formula = referenceFormulas().find((formula) => formula.key === "lotion-scg")!;
  const range = explorationRange(formula, "oil", "water");
  assert.ok(range.min > 0);
  const adjusted = exploreProportion(formula, "oil", "water", range.min);
  assert.ok(
    Math.abs(
      heatedOilPercent(
        adjusted.items,
        Object.fromEntries(adjusted.items.map((item) => [item.id, item.percent])),
      ) - 25,
    ) < 1e-7,
  );
  assert.throws(() => exploreProportion(formula, "oil", "water", range.min - 0.01));
});
