import { ingredientGuidance, ingredientChecks } from "../site/ingredient-guidance.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ingredientProfiles,
  ingredientSources,
  ingredientProfile,
} from "../site/ingredient-data.ts";
import {
  balanceFormula,
  formulaProfile,
  catalogItem,
  ingredientAdvice,
  filterIngredients,
  ingredientTypeGroups,
  ingredientType,
  ingredientSearchMatch,
} from "../site/ingredient-model.ts";
import { ingredientUses, ingredientGoals } from "../site/ingredient-uses.ts";
import { referenceFormulas, productionSources } from "../site/production-data.ts";
import { sources } from "../site/data.ts";
import { cosmeticSources } from "../site/cosmetics-data.ts";
import { methodsSources } from "../site/methods-data.ts";
import {
  validateFormula,
  newRecord,
  validateRecord,
  fragranceFormula,
} from "../site/production-model.ts";
import {
  preservativeCheck,
  trialPlan,
  comparisonDefaults,
  adjustableIngredients,
  mixtureAt,
} from "../site/methods-model.ts";
import { batchExportRows } from "../site/record-export.ts";
import { required } from "../site/dom.ts";

const refs = referenceFormulas();
const ref = (key: string) => structuredClone(required(refs.find((f) => f.key === key)));
const allSources = [
  ...sources,
  ...cosmeticSources,
  ...productionSources,
  ...methodsSources,
  ...ingredientSources,
];
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test("Every catalog material has conditional guidance and resolvable supporting references", () => {
  assert.deepEqual(
    Object.keys(ingredientGuidance).sort(),
    ingredientProfiles.map((p) => p.id).sort(),
  );
  const sourceIds = new Set(allSources.map((s) => s.id));
  for (const [id, guidance] of Object.entries(ingredientGuidance)) {
    assert.ok(guidance.purpose.trim() && guidance.mixing.trim() && guidance.buying.trim(), id);
    assert.ok(guidance.concerns.length && guidance.refs.length, id);
    for (const concern of guidance.concerns) {
      assert.ok(Object.hasOwn(ingredientChecks, concern.topic), id);
      assert.ok(
        concern.when.trim() && concern.reason.trim() && concern.basis.trim() && concern.refs.length,
        id,
      );
    }
    for (const ref of [...guidance.refs, ...guidance.concerns.flatMap((c) => c.refs)])
      assert.ok(sourceIds.has(ref), `${id}: ${ref}`);
  }
});

test("Practical checks combine with searches, formulation goals, product types, and origin scope", () => {
  const ids = (options: Parameters<typeof filterIngredients>[0]) =>
    filterIngredients(options).map((p) => p.id);
  assert.deepEqual(ids({ search: " ALMOND  ALLERGY ", check: "skin", goal: "oils" }), ["almond"]);
  assert.ok(
    ids({ search: "stock strength", check: "grade", category: "lotion" }).includes("lactate-stock"),
  );
  assert.deepEqual(ids({ search: "industrial", check: "grade", scope: "comparators" }), [
    "mineral-oil",
  ]);
  assert.deepEqual(ids({ search: "clumps", check: "mixing", category: "lotion" }), ["xanthan"]);
  assert.deepEqual(ids({ search: "mould", check: "preservation", category: "deodorant" }), ["tec"]);
  assert.deepEqual(ids({ search: "mould", check: "skin", scope: "all" }), []);
  assert.deepEqual(ids({ check: "nonexistent", scope: "all" }), []);
  assert.deepEqual(ids({ scope: "all" }).sort(), ingredientProfiles.map((p) => p.id).sort());
});

test("Material types cover the catalog once and combine with other browse filters", () => {
  for (const p of ingredientProfiles) {
    const groups = Object.entries(ingredientTypeGroups).filter(([, group]) =>
      group.roles.includes(p.role),
    );
    assert.equal(groups.length, 1, p.id);
    assert.equal(ingredientType(p), groups[0][0]);
  }
  const ids = (options: Parameters<typeof filterIngredients>[0]) =>
    filterIngredients(options)
      .map((p) => p.id)
      .sort();
  assert.deepEqual(ids({ type: "emulsifiers" }), ["nf", "olivem", "scg"]);
  assert.deepEqual(ids({ type: "thickeners", category: "lotion" }), ["cetyl", "xanthan"]);
  assert.deepEqual(ids({ type: "humectants" }), ["betaine", "glycerin", "lactate-stock"]);
  assert.deepEqual(ids({ type: "humectants", scope: "comparators" }), [
    "panthenol",
    "sodium-pca-50",
  ]);
  assert.ok(ids({ type: "humectants", scope: "all" }).includes("sodium-pca-50"));
  assert.deepEqual(ids({ type: "antioxidants" }), ["tocopherol"]);
  assert.deepEqual(ids({ type: "chelators" }), ["sodium-gluconate"]);
  assert.deepEqual(ids({ type: "emollients", scope: "comparators" }), [
    "dimethicone",
    "mineral-oil",
    "petrolatum",
  ]);
  assert.deepEqual(ids({ type: "emulsifiers", goal: "spread" }), []);
  assert.deepEqual(ids({ type: "missing", scope: "all" }), []);
});

test("Search explanations identify the relevant hidden notes without duplicating visible matches", () => {
  const almond = required(ingredientProfile("almond"));
  const concern = ingredientSearchMatch(almond, " ALMOND   ALLERGY ");
  assert.equal(concern?.detail, "concerns");
  assert.match(required(concern).text, /almond allergy/i);
  assert.equal(
    ingredientSearchMatch(required(ingredientProfile("xanthan")), "xanthan clumps")?.detail,
    "mixing",
  );
  assert.equal(
    ingredientSearchMatch(required(ingredientProfile("squalane")), "fermentation")?.detail,
    "origin",
  );
  assert.equal(ingredientSearchMatch(almond, "sweet almond oil"), null);
  assert.equal(ingredientSearchMatch(almond, "  "), null);
  assert.equal(ingredientSearchMatch(almond, "allergy nonexistent-query"), null);
});

test("Oil use cases resolve to catalog materials, evidence sources, and formulation goals", () => {
  for (const [id, use] of Object.entries(ingredientUses)) {
    assert.ok(ingredientProfile(id), `Unknown material: ${id}`);
    assert.ok(use.cases.length && use.evidence.length && use.trial.trim(), id);
    for (const goal of use.goals) assert.ok(Object.hasOwn(ingredientGoals, goal), `${id}: ${goal}`);
    for (const evidence of use.evidence) {
      assert.ok(evidence.finding.trim() && evidence.refs.length, id);
      for (const ref of evidence.refs)
        assert.ok(
          allSources.some((s) => s.id === ref),
          `${id}: ${ref}`,
        );
    }
  }
});

test("Ingredient searches combine practical uses, goal, category, and origin filters", () => {
  const ids = (options: Parameters<typeof filterIngredients>[0]) =>
    filterIngredients(options).map((p) => p.id);
  assert.ok(ids({ search: " BODY   BUTTER " }).includes("shea"));
  assert.ok(ids({ search: "glide", goal: "spread" }).includes("jojoba"));
  assert.ok(ids({ search: "barrier", goal: "moisture" }).includes("sunflower"));
  assert.ok(!ids({ search: "barrier", goal: "moisture" }).includes("olive"));
  assert.ok(ids({ search: "low odor", goal: "lowOdor" }).includes("cct"));
  assert.ok(!ids({ goal: "oils" }).includes("xanthan"));
  assert.ok(!ids({ goal: "oils" }).includes("dimethicone"));
  assert.deepEqual(ids({ scope: "comparators", goal: "oils", category: "deodorant" }), [
    "dimethicone",
    "mineral-oil",
  ]);
  assert.deepEqual(ids({ search: "nonexistent material", scope: "all", goal: "oils" }), []);
  assert.deepEqual(ids({ scope: "all", goal: "oils" }).sort(), Object.keys(ingredientUses).sort());
});

test("Catalog research sources and reference-material identities resolve without duplicate IDs", () => {
  assert.equal(new Set(allSources.map((s) => s.id)).size, allSources.length);
  assert.equal(new Set(ingredientProfiles.map((p) => p.id)).size, ingredientProfiles.length);
  for (const p of ingredientProfiles)
    for (const id of p.refs)
      assert.ok(
        allSources.some((s) => s.id === id),
        `${p.id}: ${id}`,
      );
  for (const f of refs) {
    validateFormula(f);
    for (const i of f.items) assert.ok(ingredientProfile(i.catalogId), `${f.key}: ${i.name}`);
  }
  assert.equal(ref("balm-cocoa-bar").items.find((i) => i.id === "butter")?.catalogId, "cocoa");
  assert.equal(ref("balm-whipped35").items.find((i) => i.id === "oil")?.catalogId, "apricot");
});
test("Formula origin and processing preserve unknown and mixed shares instead of assigning natural percentages", () => {
  const f = ref("balm-wax4");
  f.items = [
    catalogItem("jojoba", "oil", 60),
    catalogItem("squalane", "derived", 15),
    catalogItem("dimethicone", "silicone", 10),
    catalogItem("petrolatum", "petro", 5),
    catalogItem("zinc", "zinc", 5),
    { ...catalogItem("beeswax", "other", 5), catalogId: null },
  ];
  const p = formulaProfile(f.items);
  assert.deepEqual(p.origins, {
    natural: 60,
    derived: 15,
    synthetic: 10,
    petroleum: 5,
    mixed: 5,
    unknown: 5,
  });
  close(
    Object.values(p.processes).reduce((a, b) => a + b, 0),
    100,
  );
  close(p.processes.unknown, 65);
  assert.throws(() => formulaProfile([{ catalogId: null, percent: NaN }]));
  assert.throws(() => formulaProfile([{ catalogId: null, percent: 95 }]));
});
test("Explicit mass balance adds ingredients without proportionally diluting fixed lotion additives", () => {
  const f = ref("lotion-nf");
  f.items.push(catalogItem("xanthan", "gum", 0.2));
  const next = balanceFormula(f, "water");
  close(required(next.items.find((i) => i.id === "water")).percent, 81.3);
  close(required(next.items.find((i) => i.id === "preservative")).percent, 0.5);
  close(required(next.items.find((i) => i.id === "emulsifier")).percent, 3);
  close(f.items[0].percent, 81.5);
  assert.throws(
    () =>
      balanceFormula(
        { ...f, items: f.items.map((i) => (i.id === "gum" ? { ...i, percent: 90 } : i)) },
        "water",
      ),
    /nonnegative/,
  );
  assert.throws(() =>
    balanceFormula(
      { ...f, items: f.items.map((i) => (i.id === "gum" ? { ...i, percent: NaN } : i)) },
      "water",
    ),
  );
  assert.throws(() => balanceFormula(f, "missing"));
});
test("Imported catalog identities must be explicit; names cannot silently acquire ingredient evidence", () => {
  const f = ref("balm-wax4");
  assert.throws(
    () => validateFormula({ ...f, items: f.items.map((i) => ({ ...i, catalogId: "missing" })) }),
    /catalog/,
  );
  const legacy = structuredClone(f) as unknown as { items: Record<string, unknown>[] };
  delete legacy.items[0].catalogId;
  assert.throws(() => validateFormula(legacy), /catalog/);
  f.items[0].catalogId = null;
  close(formulaProfile(f.items).origins.unknown, 80);
  validateFormula(f);
});
test("Preservative windows follow catalog identity and leave combined systems unresolved", () => {
  const f = ref("lotion-nf");
  required(f.items.find((i) => i.id === "preservative")).name = "My supplier's Germall blend";
  let p = Object.fromEntries(f.items.map((i) => [i.id, i.percent]));
  assert.equal(
    preservativeCheck(f, p, null, { pHValue: 5, preservativeTemperature: 40 }).profile?.name,
    "Liquid Germall Plus",
  );
  required(f.items.find((i) => i.id === "preservative")).catalogId = null;
  assert.equal(
    preservativeCheck(f, p, null, { pHValue: 5, preservativeTemperature: 40 }).profile,
    null,
  );
  required(f.items.find((i) => i.id === "preservative")).catalogId = "lgp";
  f.items.push(catalogItem("ect", "secondPreservative", 1));
  const next = balanceFormula(f, "water");
  p = Object.fromEntries(next.items.map((i) => [i.id, i.percent]));
  assert.equal(
    preservativeCheck(next, p, null, { pHValue: 5, preservativeTemperature: 40 }).profile,
    null,
  );
  assert.ok(ingredientAdvice(next).some((n) => n.includes("Multiple preservative")));
});
test("PE 9010 checks its documented blend dose while pH and temperature remain unconfirmed", () => {
  const f = ref("lotion-nf");
  const index = f.items.findIndex((i) => i.id === "preservative");
  f.items[index] = catalogItem("pe9010", "preservative", 0.75);
  const next = balanceFormula(f, "water");
  const p = Object.fromEntries(next.items.map((i) => [i.id, i.percent]));
  const check = preservativeCheck(next, p, p, { pHValue: 5, preservativeTemperature: 40 });
  assert.equal(check.rows[0].status, "Within reference range");
  assert.equal(check.rows[2].status, "Reference window unresolved");
  assert.equal(check.profile?.temperatureMax, null);
});
test("Supplier ranges apply to the documented context and aggregate duplicate material entries", () => {
  const f = ref("lotion-nf");
  f.items = f.items.map((i) => (i.id === "emulsifier" ? catalogItem("olivem", i.id, 2) : i));
  let next = balanceFormula(f, "water");
  assert.ok(ingredientAdvice(next).some((n) => n.includes("sole O/W emulsifier")));
  f.items.push(catalogItem("nf", "coemulsifier", 1));
  next = balanceFormula(f, "water");
  assert.ok(!ingredientAdvice(next).some((n) => n.includes("sole O/W emulsifier")));
  f.items.push(catalogItem("pe9010", "p1", 0.6), catalogItem("pe9010", "p2", 0.6));
  next = balanceFormula(f, "water");
  assert.ok(ingredientAdvice(next).some((n) => n.includes("1.2000%")));
});
test("Mango butter's lotion guidance is not applied to a higher-butter balm", () => {
  const balm = ref("balm-wax4");
  balm.items.push(catalogItem("mango", "mango", 20));
  assert.ok(!ingredientAdvice(balanceFormula(balm, "oil")).some((n) => n.includes("3–5%")));
  const lotion = ref("lotion-nf");
  lotion.items.push(catalogItem("mango", "mango", 1));
  assert.ok(ingredientAdvice(balanceFormula(lotion, "water")).some((n) => n.includes("3–5%")));
  required(lotion.items.find((i) => i.id === "mango")).percent = 4;
  assert.ok(!ingredientAdvice(balanceFormula(lotion, "water")).some((n) => n.includes("3–5%")));
});
test("Antioxidant and chelator doses stay fixed in balancing and automatic comparison trials", () => {
  const lotion = ref("lotion-nf");
  lotion.items.push(
    catalogItem("tocopherol", "antioxidant", 0.1),
    catalogItem("sodium-gluconate", "chelator", 0.4),
    catalogItem("betaine", "betaine", 3),
    catalogItem("panthenol", "panthenol", 1),
  );
  const next = balanceFormula(lotion, "water");
  close(required(next.items.find((i) => i.id === "water")).percent, 77);
  for (const id of ["antioxidant", "chelator"]) {
    assert.throws(() => balanceFormula(next, id), /explicit dose/);
    assert.throws(() => comparisonDefaults(next, id), /balanc/);
    assert.throws(() => mixtureAt(next, { [id]: 1 }, "water"), /fixed-dose/);
    assert.throws(() => mixtureAt(next, { oil: 11 }, id), /balancing ingredient/);
    assert.ok(!adjustableIngredients(next).some((i) => i.id === id));
  }
  const plan = trialPlan(next, {
    ...comparisonDefaults(next, "water"),
    mode: "single",
    a: "oil",
    lowA: 8,
    highA: 12,
    repeats: 2,
    centers: 0,
    batch: 30,
    seed: "functional-additives",
  });
  for (const run of plan.runs) {
    close(run.percentages.antioxidant, 0.1);
    close(run.percentages.chelator, 0.4);
    close(
      Object.values(run.percentages).reduce((sum, p) => sum + p, 0),
      100,
    );
  }
});
test("Oil protection and chelation do not satisfy a missing preservation system", () => {
  const lotion = ref("lotion-nf");
  lotion.items = lotion.items.filter((i) => i.role !== "Preservative blend");
  lotion.items.push(
    catalogItem("tocopherol", "tocopherol", 0.1),
    catalogItem("sodium-gluconate", "chelator", 0.4),
  );
  const next = balanceFormula(lotion, "water");
  const amounts = Object.fromEntries(next.items.map((i) => [i.id, i.percent]));
  assert.ok(ingredientAdvice(next).some((n) => n.includes("no preservative blend")));
  assert.equal(
    preservativeCheck(next, amounts, null, { pHValue: 5, preservativeTemperature: 40 }).profile,
    null,
  );
});
test("Skin-care additions retain explicit doses and warn about honey in oil-only formulas", () => {
  for (const id of [
    "honey",
    "colloidal-oatmeal",
    "niacinamide",
    "urea",
    "aloe-extract-powder",
    "ectoin",
    "bisabolol-rac",
    "allantoin",
    "sodium-hyaluronate",
  ]) {
    const formula = ref("lotion-nf");
    formula.items.push(catalogItem(id, "addition", 1));
    const balanced = balanceFormula(formula, "water");
    assert.throws(() => balanceFormula(balanced, "addition"), /explicit dose/);
    assert.throws(() => mixtureAt(balanced, { addition: 2 }, "water"), /fixed-dose/);
    assert.equal(ingredientType(required(ingredientProfile(id))), "skinAdditives");
    validateRecord(newRecord(balanced));
  }
  const balm = ref("balm-wax4");
  balm.items.push(catalogItem("honey", "honey", 1), catalogItem("urea", "urea", 1));
  const advice = ingredientAdvice(balanceFormula(balm, "oil"));
  assert.ok(advice.some((note) => note.includes("no preservative blend")));
  assert.ok(advice.some((note) => note.includes("no emulsifier")));
  assert.ok(advice.some((note) => note.includes("Urea") && note.includes("water-phase method")));
});
test("Water-phase additions trigger a method note in an oil-only formula", () => {
  for (const id of [
    "betaine",
    "sodium-gluconate",
    "zinc-lactate",
    "panthenol",
    "aloe-extract-powder",
    "ectoin",
    "allantoin",
    "sodium-hyaluronate",
  ]) {
    const balm = ref("balm-wax4");
    balm.items.push(catalogItem(id, "addition", 1));
    const next = balanceFormula(balm, "oil");
    assert.ok(
      ingredientAdvice(next).some((n) => n.includes("water-phase method")),
      id,
    );
    assert.ok(!ingredientAdvice(next).some((n) => n.includes("no preservative blend")), id);
    required(balm.items.find((i) => i.id === "addition")).percent = 0;
    assert.ok(
      !ingredientAdvice(balanceFormula(balm, "oil")).some((n) => n.includes("water-phase method")),
      id,
    );
  }
});
test("Sodium PCA stock keeps its full supplied dose and signals its water in a balm", () => {
  const balm = ref("balm-wax4");
  balm.items.push(catalogItem("sodium-pca-50", "pca", 2));
  const next = balanceFormula(balm, "oil");
  close(required(next.items.find((i) => i.id === "pca")).percent, 2);
  assert.throws(() => balanceFormula(next, "pca"), /explicit dose/);
  assert.throws(() => mixtureAt(next, { pca: 3 }, "oil"), /fixed-dose/);
  assert.ok(ingredientAdvice(next).some((n) => n.includes("no preservative blend")));
  assert.ok(ingredientAdvice(next).some((n) => n.includes("no emulsifier")));
  validateRecord(newRecord(next));
  required(balm.items.find((i) => i.id === "pca")).percent = 0;
  assert.ok(
    !ingredientAdvice(balanceFormula(balm, "oil")).some((n) => n.includes("no preservative blend")),
  );
});
test("Zinc lactate dose checks combine duplicate rows and flag chelator combinations", () => {
  const formula = ref("balm-wax4");
  formula.category = "deodorant";
  formula.items.push(
    catalogItem("zinc-lactate", "zinc1", 2),
    catalogItem("zinc-lactate", "zinc2", 2),
  );
  let next = balanceFormula(formula, "oil");
  assert.ok(ingredientAdvice(next).some((n) => n.includes("4.0000%") && n.includes("1–3%")));
  formula.items.push(catalogItem("sodium-gluconate", "chelator", 0.4));
  next = balanceFormula(formula, "oil");
  assert.ok(ingredientAdvice(next).some((n) => n.includes("binds metal ions")));
  formula.items = formula.items.filter((i) => i.catalogId !== "zinc-lactate");
  assert.ok(
    !ingredientAdvice(balanceFormula(formula, "oil")).some((n) => n.includes("binds metal ions")),
  );
});
test("A new material retains its identity through repeated trials, batch records, and exports", () => {
  const f = ref("balm-wax4");
  f.items[1] = catalogItem("candelilla", "wax", 10);
  f.items.push(catalogItem("jojoba", "jojoba", 15));
  const next = balanceFormula(f, "oil");
  const config = {
    ...comparisonDefaults(next),
    mode: "single",
    a: "wax",
    replacement: "oil",
    lowA: 5,
    highA: 10,
    batch: 30,
    repeats: 2,
    centers: 0,
    seed: "ingredient-test",
  };
  const plan = trialPlan(next, config);
  for (const run of plan.runs)
    close(
      Object.values(run.grams).reduce((a, b) => a + b, 0),
      30,
    );
  const record = newRecord(next);
  validateRecord(JSON.parse(JSON.stringify(record)));
  const rows = batchExportRows(record, (id) => allSources.find((s) => s.id === id));
  const wax = required(
    rows.find((row) => row[0] === "Candelilla wax" && row[1] === "Melt and mix"),
  );
  assert.equal(wax[10], "candelilla");
  assert.ok(wax.includes("Natural material"));
  assert.ok(wax.some((cell) => typeof cell === "string" && cell.includes("fao.org")));
});
test("An unscented single-material formula does not require an unrelated carrier oil", () => {
  const f = ref("balm-wax4");
  f.items = [catalogItem("petrolatum", "petrolatum", 100)];
  f.replacement = "petrolatum";
  assert.throws(() => comparisonDefaults(f), /variable ingredient/);
  const record = newRecord(f);
  assert.equal(fragranceFormula(f, 0, record.oils)[0].catalogId, "petrolatum");
  assert.throws(() => fragranceFormula(f, 0.1, record.oils), /carrier oil/);
});

test("Changing an emulsifier display name does not bypass the source's phase cap", () => {
  const f = ref("lotion-scg");
  required(f.items.find((i) => i.id === "emulsifier")).name = "Supplier SCG blend";
  required(f.items.find((i) => i.id === "oil")).percent = 25;
  assert.throws(() => balanceFormula(f, "water"), /25%/);
});

test("Workbench comparisons retain the selected balance and start around current ingredient levels", () => {
  const f = ref("balm-wax4");
  f.key = "working-formula";
  f.items[1] = catalogItem("candelilla", "wax", 10);
  f.items.push(catalogItem("jojoba", "jojoba", 15));
  const next = balanceFormula(f, "oil");
  const config = comparisonDefaults(next, "jojoba");
  assert.equal(config.replacement, "jojoba");
  assert.equal(config.lowA, 5);
  assert.equal(config.highA, 15);
  assert.notEqual(config.a, "jojoba");
  const plan = trialPlan(next, {
    ...config,
    mode: "single",
    batch: 30,
    repeats: 2,
    centers: 0,
    seed: "balance",
  });
  for (const run of plan.runs) {
    close(run.percentages.wax + run.percentages.jojoba, 25);
    close(run.percentages.oil, 75);
  }
  assert.throws(() => comparisonDefaults(ref("lotion-nf"), "preservative"), /balancing/);
});

test("Mass balancing and comparison setup cannot assign an automatic remainder to fixed functional materials", () => {
  for (const id of ["preservative", "emulsifier"])
    assert.throws(() => balanceFormula(ref("lotion-nf"), id), /explicit dose/);
  assert.throws(() => balanceFormula(ref("lotion-scg"), "arginine"), /explicit dose/);
  const f = ref("lotion-nf");
  f.items = f.items.map((i) => ({ ...i, percent: i.id === "emulsifier" ? 100 : 0 }));
  assert.throws(() => comparisonDefaults(f), /positive combined/);
});
