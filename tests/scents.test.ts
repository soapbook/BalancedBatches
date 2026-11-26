import assert from "node:assert/strict";
import { test } from "node:test";
import {
  scentBlend,
  scentPlan,
  scentNumber,
  adjustScentShare,
  evenScentShares,
  type ScentPlanInput,
} from "../site/scent-model.ts";
import {
  freshScentDraft,
  parseScentDraft,
  parseScentSession,
  scentTrialFile,
  parseScentTrialFile,
} from "../site/scent-draft.ts";
import { ingredientProfiles } from "../site/ingredient-data.ts";
import { diffuserReferenceMaterials, scentSources } from "../site/scent-data.ts";
import { scentPresets } from "../site/scent-preset-data.ts";
import {
  filterScentPresets,
  scentDraftFromPreset,
  scentPresetSources,
} from "../site/scent-preset-model.ts";
import {
  scentMaterialChoices,
  scentMaterialGroups,
  scentMaterialValue,
} from "../site/scent-materials.ts";

const input = (): ScentPlanInput => ({
  batchGrams: 75,
  totalPercent: 3,
  useCategory: "2",
  materials: [
    { name: "Lavender", family: "Floral", parts: 2 },
    { name: "Cedarwood", family: "Woody", parts: 1 },
    { name: "", family: "Other / not set", parts: 0 },
  ],
});
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-10);

test("material choices cover the project library and deduplicate existing scent references", () => {
  assert.equal(
    new Set(scentMaterialChoices.map(({ value }) => value)).size,
    scentMaterialChoices.length,
  );
  const library = scentMaterialGroups.find(({ label }) => label === "Ingredient library")!;
  assert.equal(library.materials.length, ingredientProfiles.length);
  for (const profile of ingredientProfiles) {
    const value = `ingredient:${profile.id}`;
    assert.deepEqual(
      library.materials.find((choice) => choice.value === value),
      { value, name: profile.name },
    );
    assert.equal(scentMaterialValue(profile.name), value);
  }
  for (const name of [
    ...diffuserReferenceMaterials,
    ...scentPresets.flatMap(({ materials }) => materials.map(({ name }) => name)),
  ])
    assert.notEqual(scentMaterialValue(name), "custom");
  assert.equal(
    new Set(scentMaterialChoices.map(({ name }) => name)).size,
    scentMaterialChoices.length,
  );
});

test("every preset is a valid mass blend with resolvable provenance and selectable materials", () => {
  assert.equal(new Set(scentPresets.map(({ id }) => id)).size, scentPresets.length);
  assert.equal(new Set(scentSources.map(({ id }) => id)).size, scentSources.length);
  for (const preset of scentPresets) {
    assert.ok(preset.refs.length > 0);
    assert.equal(scentPresetSources(preset).length, preset.refs.length);
    const draft = scentDraftFromPreset(preset, freshScentDraft());
    assert.deepEqual(parseScentDraft(draft, ["2"]), draft);
    const blend = scentBlend(
      draft.materials.map((material) => ({ ...material, parts: Number(material.parts) })),
    );
    assert.equal(blend.rows.length, preset.materials.length);
    close(
      blend.rows.reduce((sum, row) => sum + row.blendShare, 0),
      100,
    );
    for (const material of preset.materials)
      assert.notEqual(scentMaterialValue(material.name), "custom");
    for (const source of scentPresetSources(preset)) assert.ok(draft.notes.includes(source.url));
    assert.ok(draft.notes.includes(preset.basis));
    assert.ok(draft.notes.includes(preset.note));
  }
});

test("published preset proportions follow source weights rather than drop counts or product doses", () => {
  const sourceWeights: Record<string, number[]> = {
    "lavender-cardamom": [0.1, 0.05],
    "lime-pine-tea-tree": [0.5, 0.3, 0.2],
    "three-citrus": [0.2, 0.25, 0.25],
    "grapefruit-cardamom-benzoin": [0.3, 0.2, 0.4],
    "orange-patchouli-resins": [0.3, 0.3, 0.2, 0.2],
    "lavender-cedarwood-botanical": [0.15, 0.075, 0.075, 0.125, 0.05],
  };
  for (const preset of scentPresets.filter(({ kind }) => kind === "recipe")) {
    const weights = sourceWeights[preset.id];
    assert.ok(weights, `Missing inspected weights for ${preset.id}`);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const parts = preset.materials.reduce((sum, material) => sum + material.parts, 0);
    preset.materials.forEach((material, index) =>
      close(material.parts / parts, weights[index] / total),
    );
  }
});

test("loading a preset clears the previous dose, preserves batch context and exports the starting provenance", () => {
  const current = freshScentDraft();
  current.name = "Current unfinished trial";
  current.notes = "My observations";
  current.materials[0] = { name: "My supplier's oil", parts: "", family: "Floral" };
  current.batch = "30";
  current.category = "5A";
  current.total = "0.8";
  const original = structuredClone(current);
  const preset = scentPresets[0];
  const next = scentDraftFromPreset(preset, current);
  assert.equal(next.batch, "30");
  assert.equal(next.category, "5A");
  assert.equal(next.total, "");
  assert.equal(next.name, preset.name);
  assert.ok(next.notes.includes("Starting parts by weight: Lavender 2; Cardamom 1."));
  assert.ok(!next.notes.includes("My observations"));
  assert.deepEqual(current, original);
  next.materials[0].parts = "99";
  assert.equal(preset.materials[0].parts, 2);
  const restored = parseScentTrialFile(scentTrialFile(next), ["2", "5A"]);
  assert.equal(restored.notes, next.notes);
  assert.equal(restored.total, "");
  for (const batch of ["", "0", "5001"]) {
    const partial = scentDraftFromPreset(preset, { ...current, batch });
    assert.equal(partial.batch, batch);
    assert.equal(partial.total, "");
    assert.equal(
      scentBlend(
        partial.materials.map((material) => ({ ...material, parts: Number(material.parts) })),
      ).rows.length,
      2,
    );
  }
});

test("preset search handles multiple materials, evidence labels, and no matches", () => {
  assert.equal(filterScentPresets("  ").length, scentPresets.length);
  assert.deepEqual(
    filterScentPresets("  PINE   lime ").map(({ id }) => id),
    ["lime-pine-tea-tree"],
  );
  assert.equal(filterScentPresets("comparison lavender").length, 2);
  assert.equal(filterScentPresets("published recipe").length, 6);
  assert.deepEqual(filterScentPresets("nonexistent ingredient"), []);
  const [a, b] = scentPresets.filter(({ kind }) => kind === "comparison");
  assert.deepEqual(
    a.materials.map(({ name }) => name),
    b.materials.map(({ name }) => name),
  );
  assert.deepEqual(
    a.materials.map(({ parts }) => parts),
    b.materials.map(({ parts }) => parts).reverse(),
  );
  for (const preset of [a, b]) {
    assert.ok(preset.basis.includes("not a published recipe or a study result"));
    assert.ok(preset.refs.includes("scent-preference-study"));
  }
});

test("material selectors keep supplier names and partial matches available as custom entries", () => {
  assert.equal(scentMaterialValue(""), "");
  for (const name of ["My supplier's lavender", "lavender", " Lavender ", "<custom blend>"])
    assert.equal(scentMaterialValue(name), "custom");
});

test("share adjustments conserve the blend and preserve the other materials' ratios", () => {
  for (const weights of [
    [2, 1],
    [7, 2, 1],
    [0, 0, 0],
    [100, 0, 0],
    [0.00001, 1000000, 0.003],
    [1, 2, 3, 4, 5, 6, 7, 8],
  ]) {
    for (let index = 0; index < weights.length; index++) {
      for (const share of [0, 0.1, 25, 99.9, 100]) {
        const next = adjustScentShare(weights, index, share);
        close(
          next.reduce((sum, value) => sum + value, 0),
          100,
        );
        close(next[index], share);
        assert.ok(next.every((value) => Number.isFinite(value) && value >= 0 && value <= 100));
        const others = weights.flatMap((value, at) =>
          at !== index ? [{ value, next: next[at] }] : [],
        );
        const total = others.reduce((sum, item) => sum + item.value, 0);
        for (const item of others)
          close(
            item.next,
            total ? ((100 - share) * item.value) / total : (100 - share) / others.length,
          );
      }
    }
  }
  assert.deepEqual(adjustScentShare([0], 0, 25), [100]);
  assert.deepEqual(adjustScentShare([3, 2, 1], 0, 40), [40, 40, 20]);
  const original = [3, 2, 1];
  adjustScentShare(original, 1, 0);
  assert.deepEqual(original, [3, 2, 1]);
});

test("even mixes and repeated slider movements keep a 100% budget", () => {
  for (let count = 1; count <= 8; count++) {
    let shares = evenScentShares(count);
    close(
      shares.reduce((sum, value) => sum + value, 0),
      100,
    );
    assert.ok(shares.every((share) => share === shares[0]));
    for (let step = 0; step < 150; step++) {
      shares = adjustScentShare(shares, step % count, (step * 37) % 101);
      close(
        shares.reduce((sum, value) => sum + value, 0),
        100,
      );
    }
  }
  for (const count of [0, 9, 1.5, NaN]) assert.throws(() => evenScentShares(count));
  for (const [weights, index, percent] of [
    [[], 0, 50],
    [[1, -1], 0, 50],
    [[1, Infinity], 0, 50],
    [[1, 2], -1, 50],
    [[1, 2], 2, 50],
    [[1, 2], 0, 101],
    [[1, 2], 0, NaN],
  ] as const)
    assert.throws(() => adjustScentShare(weights, index, percent));
});

test("scent ratios conserve finished-product mass and ignore unused material rows", () => {
  for (const batchGrams of [5, 75, 5000]) {
    for (const totalPercent of [0, 0.015, 3, 100]) {
      const plan = scentPlan({ ...input(), batchGrams, totalPercent });
      assert.equal(plan.rows.length, 2);
      close(
        plan.rows.reduce((sum, row) => sum + row.blendShare, 0),
        100,
      );
      close(
        plan.rows.reduce((sum, row) => sum + row.finishedPercent!, 0),
        totalPercent,
      );
      close(
        plan.rows.reduce((sum, row) => sum + row.grams!, 0),
        (batchGrams * totalPercent) / 100,
      );
      close(plan.rows[0].grams!, 2 * plan.rows[1].grams!);
      close(
        plan.familyShares.reduce((sum, family) => sum + family.percent, 0),
        100,
      );
    }
  }
  const scaled = input();
  scaled.materials = scaled.materials.map((material) => ({
    ...material,
    parts: material.parts * 11,
  }));
  assert.deepEqual(
    scentPlan(scaled).rows.map((row) => row.grams),
    scentPlan(input()).rows.map((row) => row.grams),
  );
});

test("a blank concentration gives ratios without claiming a zero-dose trial", () => {
  const plan = scentPlan({ ...input(), totalPercent: null });
  assert.equal(plan.totalPercent, null);
  assert.ok(plan.rows.every((row) => row.grams === null && row.finishedPercent === null));
  close(plan.rows[0].blendShare, 200 / 3);
  const zero = scentPlan({ ...input(), totalPercent: 0 });
  assert.ok(zero.rows.every((row) => row.grams === 0 && row.finishedPercent === 0));
});

test("blend proportions remain available independently of unfinished batch quantities", () => {
  const blend = scentBlend(input().materials);
  assert.equal(blend.rows.length, 2);
  close(blend.rows[0].blendShare, 200 / 3);
  close(blend.rows[1].blendShare, 100 / 3);
  const plan = scentPlan(input());
  assert.deepEqual(plan.familyShares, blend.familyShares);
  assert.equal(plan.totalParts, blend.totalParts);
});

test("positive trace amounts are displayed distinctly from zero", () => {
  assert.equal(scentNumber(0), "0.0000");
  assert.equal(scentNumber(0.3), "0.3000");
  for (const value of [0.0000001, 0.000049, 2e-14]) {
    const display = scentNumber(value);
    assert.ok(Number(display) > 0);
    assert.ok(Math.abs(Number(display) - value) / value < 0.01);
  }
});

test("invalid scent inputs cannot produce plausible-looking batch targets", () => {
  for (const batchGrams of [NaN, Infinity, 0, 5001])
    assert.throws(() => scentPlan({ ...input(), batchGrams }), /Batch size/);
  for (const totalPercent of [NaN, Infinity, -0.1, 100.1])
    assert.throws(() => scentPlan({ ...input(), totalPercent }), /between 0 and 100/);
  for (const parts of [NaN, Infinity, -1, 1000001]) {
    const invalid = input();
    invalid.materials[0].parts = parts;
    assert.throws(() => scentPlan(invalid), /Parts/);
  }
  assert.throws(() => scentPlan({ ...input(), materials: [] }), /positive/);
  const unnamed = input();
  unnamed.materials[0].name = " ";
  assert.throws(() => scentPlan(unnamed), /Name each/);
  assert.throws(
    () =>
      scentPlan({ ...input(), materials: Array.from({ length: 9 }, () => input().materials[0]) }),
    /eight/,
  );
});

test("scent drafts restore partial work independently and reject malformed storage", () => {
  const draft = freshScentDraft();
  draft.materials[0].name = "Unfinished oil identity";
  draft.materials[0].parts = "";
  draft.batch = "";
  draft.notes = "Compare with the unscented base.\nSupplier lot pending.";
  const restored = parseScentDraft(JSON.parse(JSON.stringify(draft)), ["2", "5A"]);
  assert.deepEqual(restored, draft);
  restored.materials[0].name = "Different trial";
  assert.equal(draft.materials[0].name, "Unfinished oil identity");
  for (const invalid of [
    null,
    [],
    {},
    { ...draft, version: 2 },
    { ...draft, category: "unknown" },
    { ...draft, notes: "x".repeat(4001) },
    { ...draft, batch: "not a weight" },
    { ...draft, total: "Infinity" },
    { ...draft, total: "1e400" },
    { ...draft, materials: [] },
    { ...draft, materials: [null] },
    { ...draft, materials: [{ name: "Oil", family: "unknown", parts: "1" }] },
    { ...draft, materials: [{ name: "Oil", family: "Floral", parts: 1 }] },
  ])
    assert.throws(() => parseScentDraft(invalid, ["2", "5A"]), /could not be restored/);
});

test("trial JSON round-trips partial entries, zero concentrations, notes, and unusual names", () => {
  const draft = freshScentDraft();
  draft.name = '<Trial A & B> "notes"';
  draft.batch = "";
  draft.total = "0";
  draft.notes = "Lot 123\nObservation at 24 h: pending.";
  draft.materials[0] = { name: "Lavender", family: "Floral", parts: "2e-3" };
  const file = scentTrialFile(draft);
  draft.name = "New trial";
  const restored = parseScentTrialFile(JSON.parse(JSON.stringify(file)), ["2", "5A"]);
  assert.equal(restored.name, '<Trial A & B> "notes"');
  assert.equal(restored.batch, "");
  assert.equal(restored.total, "0");
  assert.equal(restored.materials[0].parts, "2e-3");
  assert.equal(restored.materials[1].parts, "");
  assert.equal(restored.notes, draft.notes);
  restored.materials[0].name = "Changed";
  assert.equal(file.draft.materials[0].name, "Lavender");
  for (const invalid of [
    null,
    [],
    draft,
    { ...file, kind: "cosmetics-comparison" },
    { ...file, schemaVersion: 2 },
    { ...file, draft: { ...draft, materials: [] } },
  ])
    assert.throws(() => parseScentTrialFile(invalid, ["2", "5A"]));
  assert.deepEqual(
    parseScentTrialFile({ ...file, draft: { ...file.draft, unexpected: "Discard" } }, ["2"]),
    file.draft,
  );
});

test("scent sessions retain full-trial and mix undo through refresh without changing trial files", () => {
  const original = freshScentDraft();
  original.name = "My unfinished trial";
  original.notes = "Supplier lot pending.\nCompare tomorrow.";
  original.batch = "";
  original.total = "0";
  original.materials[0] = { name: "My lavender", family: "Floral", parts: "2e-3" };
  const current = scentDraftFromPreset(scentPresets[0], original);
  for (const action of ["clear", "restore", "preset", "removal"] as const) {
    const stored = {
      ...current,
      undo: { draft: original, action, earlierRaw: null },
      mixUndo: ["", "1.25"],
    };
    const restored = parseScentSession(JSON.parse(JSON.stringify(stored)), ["2"]);
    assert.deepEqual(restored.draft, current);
    assert.deepEqual(restored.undo, stored.undo);
    assert.deepEqual(restored.mixUndo, ["", "1.25"]);
    restored.undo!.draft.materials[0].name = "New name";
    assert.equal(original.materials[0].name, "My lavender");
    assert.deepEqual(scentTrialFile(restored.draft).draft, current);
  }
  assert.deepEqual(parseScentSession(original, ["2"]), {
    draft: original,
    undo: null,
    mixUndo: null,
  });
});

test("damaged optional scent history never discards a valid current blend", () => {
  const draft = freshScentDraft();
  draft.name = "Keep this blend";
  const undo = { draft, action: "preset", earlierRaw: null };
  for (const invalid of [
    null,
    {},
    { ...undo, action: "unknown" },
    { ...undo, draft: { ...draft, materials: [] } },
    { ...undo, earlierRaw: {} },
  ]) {
    const restored = parseScentSession({ ...draft, undo: invalid, mixUndo: ["2", "1"] }, ["2"]);
    assert.deepEqual(restored.draft, draft);
    assert.equal(restored.undo, null);
    assert.deepEqual(restored.mixUndo, ["2", "1"]);
  }
  for (const invalid of [null, {}, [], ["1"], ["1", "2", "3"], ["NaN", "1"], [1, 2]]) {
    const restored = parseScentSession({ ...draft, undo, mixUndo: invalid }, ["2"]);
    assert.deepEqual(restored.draft, draft);
    assert.deepEqual(restored.undo, undo);
    assert.equal(restored.mixUndo, null);
  }
  assert.throws(() => parseScentSession({ ...draft, materials: [], undo }, ["2"]));
});

test("scent undo preserves unreadable earlier bytes after a replacement and refresh", () => {
  const earlierRaw = '{"version":99,"notes":"Keep original bytes\\n\u2603"';
  const draft = freshScentDraft();
  const stored = { ...draft, undo: { draft, action: "clear", earlierRaw } };
  const restored = parseScentSession(JSON.parse(JSON.stringify(stored)), ["2"]);
  assert.equal(restored.undo!.earlierRaw, earlierRaw);
  assert.deepEqual(restored.draft, draft);
  assert.deepEqual(restored.undo!.draft, draft);
});
