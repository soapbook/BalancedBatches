import assert from "node:assert/strict";
import { test } from "node:test";
import { readTabState, writeTabState } from "../site/tab-state.ts";
import { parseIngredientBrowseState, ingredientBrowseDefaults } from "../site/ingredient-browse.ts";
import {
  filterSources,
  indexSources,
  parseSourceBrowseState,
  sourceBrowseDefaults,
  sourceKind,
  sourceKinds,
  parseSourceDisclosures,
} from "../site/source-model.ts";
import { ingredientProfiles, ingredientSources } from "../site/ingredient-data.ts";
import { ingredientGuidance } from "../site/ingredient-guidance.ts";
import { ingredientUses } from "../site/ingredient-uses.ts";
import { sources } from "../site/data.ts";
import { cosmeticSources } from "../site/cosmetics-data.ts";
import { productionSources } from "../site/production-data.ts";
import { methodsSources } from "../site/methods-data.ts";
import { scentSources } from "../site/scent-data.ts";

test("optional tab preferences tolerate unavailable, corrupt, and denied storage", () => {
  const fallback = sourceBrowseDefaults;
  const read = (raw: string | null) =>
    readTabState({ getItem: () => raw }, "sources", fallback, parseSourceBrowseState);
  assert.equal(readTabState(null, "sources", fallback, parseSourceBrowseState), fallback);
  for (const raw of [null, "{", "null", '"string"', '{"search":"oil","ingredient":"deleted"}'])
    assert.equal(read(raw), fallback);
  const denied = {
    getItem(): never {
      throw new Error("Access denied");
    },
    setItem(): never {
      throw new Error("Quota exceeded");
    },
  };
  assert.equal(readTabState(denied, "sources", fallback, parseSourceBrowseState), fallback);
  assert.doesNotThrow(() => writeTabState(denied, "sources", fallback));
  assert.doesNotThrow(() => writeTabState(null, "sources", fallback));
  const state = { search: "tocopherol", ingredient: "tocopherol" };
  assert.deepEqual(read(JSON.stringify(state)), { ...state, kind: "all" });
});

test("ingredient preferences reject unknown, oversized, and duplicate selections", () => {
  const state = {
    ...ingredientBrowseDefaults,
    search: "glide",
    selected: ["jojoba", "dimethicone"],
    scope: "all",
    refined: true,
  };
  assert.deepEqual(parseIngredientBrowseState(state), state);
  for (const change of [
    { selected: ["missing"] },
    { selected: ["jojoba", "jojoba"] },
    { selected: ingredientProfiles.slice(0, 4).map((p) => p.id) },
    { search: "x".repeat(301) },
    { scope: "anything" },
    { type: "missing" },
    { goal: "missing" },
    { check: "missing" },
    { category: "soap" },
    { topic: "missing" },
    { refined: "true" },
  ])
    assert.equal(parseIngredientBrowseState({ ...state, ...change }), null);
  assert.equal(parseSourceBrowseState({ search: "x".repeat(301), ingredient: "all" }), null);
});

const catalog = indexSources([
  ...sources,
  ...cosmeticSources,
  ...productionSources,
  ...methodsSources,
  ...ingredientSources,
  ...scentSources,
]);

test("source document groups combine with ingredient and text filters without grading evidence", () => {
  const group = (id: string) => sourceKind(catalog.find((s) => s.id === id)!);
  assert.equal(group("cadry"), "recipes");
  assert.equal(group("magnesium"), "studies"); // A supplier study stays a study.
  assert.equal(group("wax-study"), "studies");
  assert.equal(group("geogard"), "supplier");
  assert.equal(group("aad-deo"), "guidance");
  assert.equal(group("weights"), "references");
  const grouped = Object.keys(sourceKinds).flatMap((kind) =>
    filterSources(catalog, { ...sourceBrowseDefaults, kind }),
  );
  assert.equal(grouped.length, catalog.length);
  assert.equal(new Set(grouped.map((s) => s.id)).size, catalog.length);
  const supplier = filterSources(catalog, {
    search: "manufacturer",
    ingredient: "tocopherol",
    kind: "supplier",
  });
  assert.ok(supplier.length > 0);
  assert.ok(supplier.every((s) => s.ingredients.some((p) => p.id === "tocopherol")));
  assert.equal(
    filterSources(catalog, { search: "manufacturer", ingredient: "tocopherol", kind: "recipes" })
      .length,
    0,
  );
});

test("new source filters retain old browsing preferences and reject invalid groups", () => {
  const previous = { search: "tocopherol", ingredient: "tocopherol" };
  assert.deepEqual(parseSourceBrowseState(previous), { ...previous, kind: "all" });
  assert.deepEqual(parseSourceBrowseState({ ...previous, kind: "studies" }), {
    ...previous,
    kind: "studies",
  });
  for (const kind of ["missing", "constructor", null, [], ["recipes"], 4])
    assert.equal(parseSourceBrowseState({ ...previous, kind }), null);
});

test("source disclosures restore bounded known entries without accepting unrelated data", () => {
  assert.deepEqual(
    parseSourceDisclosures(["cadry:evidence", "cadry:ingredients", "cadry:evidence"], catalog),
    ["cadry:evidence", "cadry:ingredients"],
  );
  for (const value of [
    null,
    {},
    ["missing:evidence"],
    ["cadry:missing"],
    [1],
    Array(catalog.length * 2 + 1).fill("cadry:evidence"),
  ])
    assert.equal(parseSourceDisclosures(value, catalog), null);
});

test("every ingredient citation has a reverse link, including concerns and oil-use evidence", () => {
  for (const p of ingredientProfiles) {
    const guidance = ingredientGuidance[p.id];
    const refs = new Set([
      ...p.refs,
      ...guidance.refs,
      ...guidance.concerns.flatMap((c) => c.refs),
      ...(ingredientUses[p.id]?.evidence.flatMap((e) => e.refs) ?? []),
    ]);
    for (const id of refs) {
      const source = catalog.find((s) => s.id === id);
      assert.ok(source, `${p.id}: missing ${id}`);
      assert.ok(
        source.ingredients.some((item) => item.id === p.id),
        `${id}: missing ${p.id} backlink`,
      );
      assert.equal(source.ingredients.filter((item) => item.id === p.id).length, 1);
    }
  }
});

test("source search includes linked ingredient identities and combines them with evidence words", () => {
  const tocopherol = filterSources(catalog, { ingredient: "tocopherol", search: "" });
  assert.ok(tocopherol.length > 0);
  assert.deepEqual(
    filterSources(catalog, { ingredient: "all", search: "vegetable mixed tocopherols" }),
    tocopherol,
  );
  const supplier = filterSources(catalog, { ingredient: "tocopherol", search: "manufacturer" });
  assert.ok(supplier.length > 0);
  assert.ok(supplier.length < tocopherol.length);
  assert.deepEqual(
    filterSources(catalog, { ingredient: "tocopherol", search: "no-matching-source" }),
    [],
  );
  assert.equal(filterSources(catalog, sourceBrowseDefaults).length, catalog.length);
  assert.ok(filterSources(catalog, sourceBrowseDefaults).some((s) => s.ingredients.length === 0));
});
