import { test } from "node:test";
import assert from "node:assert/strict";
import { starterRecipes } from "../site/starter-data.ts";
import {
  freshStarterDraft,
  hasStarterMeasurements,
  importStarterDraft,
  parseStarterDraft,
  starterPlan,
  starterRecord,
  starterReadings,
} from "../site/starter-model.ts";
import { cosmeticSources } from "../site/cosmetics-data.ts";
import { readWorkspace, workspaceKey } from "../site/library-model.ts";
import { saveArchive } from "../site/storage.ts";

test("learning batches retain the example proportions and citations and fixed functional doses", () => {
  for (const recipe of starterRecipes) {
    assert.ok(cosmeticSources.some((s) => s.id === recipe.formula.source));
    for (const item of recipe.formula.items.filter((i) => i.percent > 0))
      assert.ok(recipe.purposes[item.id]?.trim());
    const draft = freshStarterDraft(recipe.id);
    draft.resolution = "0.01";
    const record = starterRecord(draft);
    assert.equal(record.settings.fill, recipe.batch);
    assert.equal(record.settings.eo, 0);
    assert.equal(record.settings.loss, 0);
    assert.equal(record.settings.retain, 0);
    assert.equal(record.settings.units, 1);
    assert.deepEqual(record.formula, recipe.formula);
    assert.equal(
      starterPlan(draft).rows.reduce((sum, r) => sum + r.target, 0),
      recipe.batch,
    );
  }
  const lotion = freshStarterDraft("lotion");
  lotion.resolution = "0.01";
  lotion.batch = "200";
  assert.equal(starterPlan(lotion).rows.find((r) => r.id === "preservative")?.target, 1);
  assert.equal(
    starterRecord(lotion).formula.items.find((r) => r.id === "preservative")?.percent,
    0.5,
  );
});

test("guide scale checks reject empty inputs, retain exact targets, and include net minimums", () => {
  const draft = freshStarterDraft("lotion");
  assert.throws(() => starterPlan(draft), /scale display/);
  draft.resolution = "0.1";
  const plan = starterPlan(draft);
  assert.equal(plan.flags.length, 1);
  assert.equal(plan.flags[0].id, "preservative");
  assert.equal(plan.flags[0].target, 0.5);
  assert.equal(plan.suggestedBatch, 200);
  draft.batch = "200";
  assert.equal(starterPlan(draft).flags.length, 0);
  draft.minimumWeight = "2";
  assert.equal(starterPlan(draft).suggestedBatch, 400);
  draft.batch = "400";
  assert.equal(starterPlan(draft).flags.length, 0);
  for (const invalid of ["", "invalid", "1e999", "0", "501"]) {
    draft.batch = invalid;
    assert.throws(() => starterPlan(draft), /Batch size/);
  }
});

test("saved learning records keep actual weights and process readings separate from plans", () => {
  const draft = freshStarterDraft("lotion");
  draft.resolution = "0.01";
  draft.weights = { water: "81.51", preservative: "0.49" };
  draft.steps[0] = true;
  Object.assign(draft.notes, {
    waterBefore: "140",
    waterAfter: "138",
    waterAdded: "2",
    pH: "5.4",
    temperature: "38",
    bulkYield: "97",
    appearance: "No visible separation at 24 hours",
    question: "Change the oil amount?",
  });
  const record = starterRecord(draft);
  assert.equal(record.materials.preservative.actual, 0.49);
  assert.equal(record.formula.items.find((r) => r.id === "preservative")?.percent, 0.5);
  assert.equal(record.settings.pHValue, 5.4);
  assert.equal(record.settings.preservativeTemperature, 38);
  assert.equal(record.notes.waterAdded, "2");
  assert.match(record.notes.observations, /24 hours/);
  assert.match(record.notes.observations, /Change the oil/);
  assert.equal(record.notes.starterProgress, "1/5 making steps checked");
  assert.equal(record.notes.bulkYield, "97");
  assert.ok(hasStarterMeasurements(draft));
  draft.weights.water = "invalid";
  assert.throws(() => starterRecord(draft), /Actual net weight/);
});

test("draft restoration retains unfinished text and rejects malformed or mismatched references", () => {
  const draft = freshStarterDraft();
  draft.weights.oil = "invalid";
  draft.notes.question = "What changes?\nKeep a second observation.";
  assert.deepEqual(parseStarterDraft(JSON.parse(JSON.stringify(draft))), draft);
  const changes = [
    { recipe: "missing" },
    { schemaVersion: 1 },
    { stage: 5 },
    { stage: 1.5 },
    { ready: [] },
    { weights: { missing: "2" } },
    { weights: { oil: null } },
    { batch: "x".repeat(101) },
    { notes: { ...draft.notes, unwanted: "extra" } },
    { kind: "other" },
  ];
  for (const change of changes) assert.throws(() => parseStarterDraft({ ...draft, ...change }));
  assert.throws(() => parseStarterDraft({ ...draft, batch: "" }), /recorded measurements/);
  assert.doesNotThrow(() => parseStarterDraft({ ...freshStarterDraft(), batch: "" }));
  const saved = freshStarterDraft();
  saved.resolution = "0.01";
  saved.savedVersion = starterRecord(saved);
  assert.deepEqual(parseStarterDraft(saved), saved);
  const tampered = structuredClone(saved);
  tampered.savedVersion!.id = "another-record";
  assert.throws(() => parseStarterDraft(tampered), /saved first-batch reference/);
});

test("a restored file creates a new record and cannot overwrite the exported record", () => {
  const draft = freshStarterDraft();
  draft.resolution = "0.01";
  draft.weights.oil = "24";
  draft.savedVersion = starterRecord(draft);
  const memory = new Map<string, string>();
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
  };
  saveArchive(storage, workspaceKey, draft.savedVersion);
  const imported = importStarterDraft(draft);
  assert.notEqual(imported.recordId, draft.recordId);
  assert.equal(imported.savedVersion, null);
  assert.deepEqual(imported.weights, draft.weights);
  assert.deepEqual(imported.steps, draft.steps);
  saveArchive(storage, workspaceKey, starterRecord(imported));
  const workspace = readWorkspace(storage.getItem(workspaceKey));
  assert.equal(workspace.records.length, 2);
  assert.deepEqual(workspace.records[0], draft.savedVersion);
});

test("blank readings remain unmeasured and invalid readings cannot become zero", () => {
  const draft = freshStarterDraft();
  draft.resolution = "0.01";
  draft.weights.oil = "";
  assert.equal(hasStarterMeasurements(draft), false);
  assert.deepEqual(starterRecord(draft).materials, {});
  draft.notes.bulkYield = "0";
  assert.ok(hasStarterMeasurements(draft));
  assert.equal(starterRecord(draft).notes.bulkYield, "0");
  draft.weights.oil = "-1";
  assert.throws(() => starterRecord(draft));
  draft.weights.oil = "0x10";
  assert.throws(() => starterRecord(draft));
  for (const raw of ["+12", "12.", " 12 "]) {
    draft.weights.oil = raw;
    assert.throws(() => starterRecord(draft));
  }
});

test("beginner readings use complete actual inputs and existing preservative windows", () => {
  const draft = freshStarterDraft("lotion");
  draft.resolution = "0.01";
  draft.weights = {
    water: "81.5",
    glycerin: "5",
    oil: "10",
    emulsifier: "3",
    preservative: "0.51",
  };
  draft.notes.pH = "9";
  draft.notes.temperature = "50";
  const review = starterReadings(draft);
  assert.equal(review.composition.complete, true);
  assert.ok(
    review.preservative.rows.find((r) => r.name === "Actual weighed-input dose")!.value! > 0.5,
  );
  assert.equal(
    review.preservative.rows.find((r) => r.name === "Actual weighed-input dose")!.status,
    "Above reference range",
  );
  assert.equal(
    review.preservative.rows.find((r) => r.name === "Recorded pH")!.status,
    "Above reference range",
  );
  assert.match(
    review.preservative.rows.find((r) => r.name === "Recorded addition temperature")!.status,
    /Above/,
  );
  delete draft.weights.water;
  const incomplete = starterReadings(draft);
  assert.equal(incomplete.composition.percentages, null);
  assert.equal(
    incomplete.preservative.rows.find((r) => r.name === "Actual weighed-input dose")!.value,
    null,
  );
});

test("lotion water readings calculate a difference without treating missing readings as zero", () => {
  const draft = freshStarterDraft("lotion");
  draft.resolution = "0.01";
  assert.equal(starterReadings(draft).waterLoss, null);
  draft.notes.waterBefore = "140";
  assert.equal(starterReadings(draft).waterLoss, null);
  draft.notes.waterAfter = "138";
  draft.notes.waterAdded = "2";
  assert.equal(starterReadings(draft).waterLoss, 2);
  assert.equal(starterReadings(draft).waterAdded, 2);
  draft.notes.waterAfter = "141";
  assert.throws(() => starterReadings(draft), /higher/);
});

test("all allowed learning notes fit the shared record without truncation", () => {
  const draft = freshStarterDraft();
  draft.resolution = "0.01";
  for (const key of ["conditions", "appearance", "making", "question"])
    draft.notes[key] = "x".repeat(2000);
  const record = starterRecord(parseStarterDraft(draft));
  assert.equal((record.notes.observations.match(/x{2000}/g) ?? []).length, 4);
  assert.ok(record.notes.observations.length < 10000);
  draft.notes.question += "x";
  assert.throws(() => parseStarterDraft(draft), /notes/);
});
