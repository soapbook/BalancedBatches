import assert from "node:assert/strict";
import { test } from "node:test";
import {
  navigationKey,
  screenPath,
  parseWorkspacePositions,
  workspaceRoute,
  productionRecordId,
  canonicalWorkspaceHash,
} from "../site/navigation-model.ts";
import { readTabState } from "../site/tab-state.ts";

test("detail links share their workspace while empty and unknown routes open workspace home", () => {
  assert.equal(workspaceRoute("#ingredients/apricot"), "ingredients");
  assert.equal(workspaceRoute("#glossary/parts"), "glossary");
  assert.equal(workspaceRoute("#practice/calculations"), "practice");
  for (const hash of ["", "#", "#unavailable", "#constructor"])
    assert.equal(workspaceRoute(hash), "home");
  assert.equal(workspaceRoute("#start"), "start");
  assert.equal(workspaceRoute("#home"), "home");
});

test("batch links select a known screen and a bounded record identity", () => {
  assert.equal(navigationKey("#production/overview/batch-A"), "production/overview");
  assert.equal(navigationKey("#production/weighing/batch-B"), "production/weighing");
  assert.equal(productionRecordId("#production/overview/batch-A"), "batch-A");
  assert.equal(productionRecordId("#production/weighing/batch-B"), "batch-B");
  for (const hash of [
    "#production",
    "#production/overview",
    "#production/batches/batch-A",
    "#production/unknown/batch-A",
    "#production/plan/batch-A/extra",
    "#production/plan/%2F",
    `#production/plan/${"x".repeat(81)}`,
    "#library/overview/batch-A",
  ])
    assert.equal(productionRecordId(hash), null);
});

test("restored browsing positions accept only known pages and bounded finite offsets", () => {
  assert.deepEqual(
    parseWorkspacePositions({
      start: 0,
      ingredients: 1200.5,
      "ingredients/workbench": 800,
      "ingredients/apricot": 600,
      library: -1,
      production: Infinity,
      sources: "80",
      compare: 10_000_001,
      experiments: NaN,
      unrelated: 100,
    }),
    { start: 0, ingredients: 1200.5, "ingredients/workbench": 800 },
  );
  for (const value of [null, 23, "positions", []])
    assert.equal(parseWorkspacePositions(value), null);
  assert.deepEqual(
    readTabState({ getItem: () => "broken JSON" }, "positions", {}, parseWorkspacePositions),
    {},
  );
});

test("screen routing preserves research details, formula links, and independent reading positions", () => {
  assert.equal(navigationKey("#scents"), "scents/planner");
  assert.equal(navigationKey("#scents/planner"), "scents/planner");
  assert.equal(screenPath("practice-scents"), "practice/scents");
  assert.equal(navigationKey("#production"), "production/batches");
  assert.equal(navigationKey("#production/weighing"), "production/weighing");
  assert.equal(navigationKey("#ingredients/workbench"), "ingredients/workbench");
  assert.equal(navigationKey("#ingredients/apricot"), "ingredients/library");
  assert.equal(navigationKey("#practice/calculations"), "practice/calculations");
  assert.equal(navigationKey("#library/formula-123/version-456"), "library/detail");
  assert.equal(navigationKey("#library/files"), "library/files");
  assert.equal(navigationKey("#glossary/parts"), "glossary");
  assert.equal(screenPath("production-recipe"), "production/plan");
  assert.equal(screenPath("lotion-observation-panel"), "lotions/observations");
  assert.equal(screenPath("missing"), null);
});

test("old scent reference links share the relocated research screen and reading position", () => {
  for (const hash of ["#scents/ideas", "#scents/testing"]) {
    assert.equal(canonicalWorkspaceHash(hash), "#practice/scents");
    assert.equal(workspaceRoute(hash), "practice");
    assert.equal(navigationKey(hash), "practice/scents");
  }
  assert.equal(canonicalWorkspaceHash("#scents"), "#scents");
  assert.equal(canonicalWorkspaceHash("#scents/planner"), "#scents/planner");
});
