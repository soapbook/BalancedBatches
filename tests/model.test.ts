import { test } from "node:test";
import assert from "node:assert/strict";
import { ingredients, formulas } from "../site/data.ts";
import {
  recipeWeights,
  normalize,
  total,
  scale,
  metrics,
  experiment,
  spray,
  defaults,
} from "../site/model.ts";
const close = (a: number | null, b: number, tol = 1e-9) => {
  assert.ok(typeof a === "number");
  assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);
};
test("Every recipe preserves proportions when scaled to a small batch", () => {
  for (const f of formulas) {
    const w = recipeWeights(f.id),
      p = normalize(w),
      s = scale(w, 30);
    close(total(p), 100);
    close(total(s), 30);
    for (const i of ingredients) close(s[i.id] / 30, p[i.id] / 100);
  }
});
test("Weight ounces remain fixed when spoon conversions change", () => {
  const w = recipeWeights("stick", { ...defaults, wax: 30, coconut: 25, shea: 20 });
  close(w.wax, 21.26214234375);
  close(w.coconut, 56.69904625);
  close(w.shea, 21.26214234375);
  const free = recipeWeights("free", { ...defaults, arrowroot: 40, coconut: 30, shea: 30 });
  close(free.arrowroot, 96);
  close(free.coconut, 54);
  close(free.shea, 53);
});
test("Published mixed-unit recipes use the correct tablespoon counts", () => {
  const w = recipeWeights("reduced");
  close(w.coconut, (64 / 3) * 14.125);
  close(w.arrowroot, 96);
  close(w.soda, 57.6);
  close(w.clay, 18);
  const classic = recipeWeights("classic", defaults, 5);
  close(classic.coconut, 70.625);
  close(classic.cornstarch, 28);
});
test("Soda-to-starch ratio excludes clay and distinguishes mass from volume", () => {
  close(metrics(recipeWeights("classic")).sodaStarch, 57.6 / 28);
  close(metrics(recipeWeights("reduced")).sodaStarch, 57.6 / 96);
  assert.equal(metrics({ coconut: 100 }).sodaStarch, null);
  assert.equal(metrics({ soda: 100 }).powderCarrier, null);
});
test("Experiment substitutions keep every other ingredient and total mass fixed", () => {
  for (const variable of ["soda", "wax", "shea"]) {
    const w = recipeWeights("balanced"),
      p = normalize(w),
      pair =
        variable === "soda"
          ? ["soda", "arrowroot"]
          : variable === "wax"
            ? ["wax", "coconut"]
            : ["shea", "coconut"];
    for (const s of experiment(w, variable, 0, 15, 30)) {
      close(total(s.grams), 30);
      close(s.percentages[pair[0]] + s.percentages[pair[1]], p[pair[0]] + p[pair[1]]);
      for (const i of ingredients.filter((i) => !pair.includes(i.id)))
        close(s.grams[i.id], (p[i.id] / 100) * 30);
    }
  }
});
test("Invalid batches and infeasible substitutions fail clearly", () => {
  for (const w of [{}, { soda: -1, coconut: 2 }, { soda: NaN }, { soda: Infinity }])
    assert.throws(() => normalize(w));
  for (const b of [0, -10, NaN, Infinity, 501]) assert.throws(() => scale({ coconut: 1 }, b));
  assert.throws(() => experiment(recipeWeights("free"), "soda", 0, 80, 30));
  assert.throws(() => experiment(recipeWeights("balanced"), "soda", 10, 5, 30));
});
test("Spray dilution uses final volume, not initial spirit strength", () => {
  const s = spray(50, 45, 5);
  close(s.spirit, 30);
  close(s.vinegar, 15);
  close(s.finalAbv, 100 / 3);
  close(s.acid, 5 / 3);
  close(spray(75, 90).finalAbv, 50);
  assert.throws(() => spray(101, 45));
});
