import { required } from "../site/dom.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { formulas } from "../site/data.ts";
import { recipeWeights, normalize } from "../site/model.ts";
import { lotions, balms } from "../site/cosmetics-data.ts";
import {
  lotionPercentages,
  lotionRatios,
  scalePercentages,
  balmRatios,
  comparisonSeries,
} from "../site/cosmetics-model.ts";
import { referenceFormulas, cosmeticFormula, deodorantFormula } from "../site/production-data.ts";
import { newRecord, validateRecord, formulationNotes } from "../site/production-model.ts";
import { comparisonDefaults, trialPlan, adjustableIngredients } from "../site/methods-model.ts";
import { batchExportRows } from "../site/record-export.ts";
const close = (a: number | null | undefined, b: number) => {
  assert.ok(typeof a === "number");
  assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
};

test("Additional deodorant bases retain their source spoon choices and separate coconut quantity", () => {
  const shea = recipeWeights("wellness-shea");
  close(shea.shea, 2 * 13.25);
  close(shea.coconut, 3 * 14.125);
  close(shea.soda, 3 * 14.4);
  close(shea.arrowroot, 2 * 8);
  const coconut = recipeWeights("wellness-coconut");
  close(coconut.coconut, 6 * 14.125);
  close(coconut.soda, 4 * 14.4);
  close(coconut.arrowroot, 4 * 8);
  close(coconut.cornstarch, 0);
  assert.deepEqual(
    recipeWeights("wellness-coconut", undefined, 5),
    recipeWeights("wellness-coconut", undefined, 6),
  );
  assert.notDeepEqual(normalize(coconut), normalize(recipeWeights("classic")));
  for (const id of ["wellness-shea", "wellness-coconut"]) {
    const formula = deodorantFormula(id, normalize(recipeWeights(id)));
    validateRecord(newRecord(formula));
    assert.match(formula.method, /Source quantities:/);
    assert.match(formula.method, /spoon|volume/);
  }
  assert.equal(
    required(formulas.find((f) => f.id === "wellness-coconut")).rating,
    "No separate recipe rating",
  );
});

test("New lotion presets preserve stock identity, fixed additives, and mass balance", () => {
  const easy = required(lotions.find((r) => r.id === "easy-scg")),
    rich = required(lotions.find((r) => r.id === "rich-nf"));
  const p = lotionPercentages(easy, 15, 0);
  assert.equal(p.water, 75);
  assert.equal(p.lactate, 4);
  assert.equal(Object.hasOwn(p, "glycerin"), false);
  close(p.lactate * 0.6, 2.4);
  assert.throws(() => lotionPercentages(easy, 15, 5), /no glycerin/);
  const easyFormula = cosmeticFormula(easy, "lotion");
  assert.equal(
    required(easyFormula.items.find((i) => i.id === "lactate")).role,
    "Humectant stock solution",
  );
  assert.equal(
    adjustableIngredients(easyFormula).some((i) => i.id === "lactate"),
    false,
  );
  const defaults = comparisonDefaults(easyFormula);
  assert.throws(
    () =>
      trialPlan(easyFormula, {
        ...defaults,
        a: "lactate",
        mode: "single",
        batch: 30,
        repeats: 2,
        centers: 3,
        seed: "stock-review",
      }),
    /functional additives unchanged/,
  );
  assert.throws(
    () =>
      trialPlan(easyFormula, {
        ...defaults,
        replacement: "lactate",
        mode: "single",
        batch: 30,
        repeats: 2,
        centers: 3,
        seed: "stock-review",
      }),
    /fixed functional ingredient/,
  );
  const altered = lotionPercentages(easy, 10, 0);
  assert.equal(altered.lactate, 4);
  assert.equal(altered.emulsifier, 5);
  assert.equal(altered.preservative, 1);
  assert.equal(formulationNotes(cosmeticFormula(easy, "lotion")).length, 0);
  assert.match(formulationNotes(cosmeticFormula(easy, "lotion", altered))[0], /3–5/);
  const cream = lotionPercentages(rich, 13, 8);
  close(cream.water, 64.5);
  close(cream.butter, 7);
  close(cream.cetyl, 3);
  close(cream.preservative, 0.5);
  const variant = lotionPercentages(rich, 14, 10);
  assert.equal(variant.butter, 7);
  assert.equal(variant.cetyl, 3);
  assert.equal(variant.preservative, 0.5);
  for (const values of [p, altered, cream, variant])
    close(
      Object.values(scalePercentages(values, 30)).reduce((a, b) => a + b, 0),
      30,
    );
});

test("A cream’s heated phase includes butter and thickener while its oil-alone denominator stays explicit", () => {
  const rich = required(lotions.find((r) => r.id === "rich-nf")),
    p = lotionPercentages(rich, 13, 8),
    ratios = lotionRatios(p, rich.ingredients);
  close(ratios.heatedOil, 27);
  close(ratios.emulsifierOil, 4 / 13);
  close(ratios.emulsifierPhase, (4 / 27) * 100);
  const easy = required(lotions.find((r) => r.id === "easy-scg"));
  close(lotionRatios(lotionPercentages(easy, 15, 0), easy.ingredients).heatedOil, 20);
});

test("Balm presets preserve cocoa and apricot identities and wax-free comparison paths", () => {
  const bar = required(balms.find((r) => r.id === "cocoa-bar")),
    formula = cosmeticFormula(bar, "balm");
  assert.equal(required(formula.items.find((i) => i.id === "butter")).name, "Cocoa butter");
  assert.equal(required(formula.items.find((i) => i.id === "oil")).name, "Sweet almond oil");
  close(bar.percentages.oil, (6.4 / 16) * 100);
  close(bar.percentages.wax, (4.8 / 16) * 100);
  close(bar.percentages.butter, (4.8 / 16) * 100);
  for (const id of ["whipped40", "whipped35"]) {
    const r = required(balms.find((r) => r.id === id)),
      f = cosmeticFormula(r, "balm");
    validateRecord(newRecord(f));
    assert.equal(required(f.items.find((i) => i.id === "oil")).name, "Apricot kernel oil");
    assert.equal(balmRatios(r.percentages).waxOil, null);
    assert.match(f.method, /whip/);
    const defaults = comparisonDefaults(f);
    assert.equal(defaults.a, "butter");
    const plan = trialPlan(f, {
      ...defaults,
      mode: "single",
      batch: 30,
      repeats: 2,
      centers: 3,
      seed: "preset-review",
    });
    for (const run of plan.runs) {
      assert.equal(run.percentages.wax, 0);
      close(
        Object.values(run.grams).reduce((a, b) => a + b, 0),
        30,
      );
    }
    for (const run of comparisonSeries(r.percentages, "butter", "oil", 35, 40, 30))
      assert.equal(run.percentages.wax, 0);
  }
});

test("Preset adaptation and method provenance remain available after transfer and record export", () => {
  const refs = referenceFormulas();
  assert.equal(new Set(refs.map((f) => f.key)).size, 17);
  for (const key of ["lotion-rich-nf", "balm-cocoa-bar"]) {
    const f = required(refs.find((f) => f.key === key)),
      record = newRecord(f);
    validateRecord(record);
    const provenance = key.startsWith("lotion-") ? "Preset basis:" : "Preset adaptation:";
    assert.ok(f.method.includes(provenance));
    const rows = batchExportRows(record, (id) => ({ url: "https://source.example/" + id }));
    assert.ok(
      rows.some((row) =>
        row.some((value) => typeof value === "string" && value.includes(provenance)),
      ),
    );
    const restored = validateRecord(JSON.parse(JSON.stringify(record)));
    assert.equal(restored.formula.method, f.method);
  }
});
