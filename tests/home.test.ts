import assert from "node:assert/strict";
import { test } from "node:test";
import { findSavedWork, recentTools, rememberTool, toolName } from "../site/home-model.ts";
import { emptyWorkspace, readWorkspace, validateWorkspace } from "../site/library-model.ts";
import { saveFormulaVersion } from "../site/storage.ts";
import { newRecord } from "../site/production-model.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { comparisonDefaults, trialPlan } from "../site/methods-model.ts";
import type { Study } from "../site/types.ts";

function workspace() {
  let raw: string | null = null;
  const storage = {
    getItem: () => raw,
    setItem: (_key: string, value: string) => {
      raw = value;
    },
  };
  const formula = referenceFormulas().find((f) => f.key === "balm-wax4")!;
  let family = saveFormulaVersion(storage, "workspace", {
    formula,
    familyId: null,
    title: "Wax variations",
    changeNote: "Original softness",
    balanceId: "oil",
    batch: 30,
    expectedVersion: null,
  });
  family = saveFormulaVersion(storage, "workspace", {
    formula,
    familyId: family.id,
    title: family.title,
    changeNote: "Cooling trial",
    balanceId: "oil",
    batch: 60,
    expectedVersion: family.versions[0].id,
  });
  const ws = readWorkspace(raw);
  ws.formulas[0].archived = true;
  ws.formulas[0].notes.push({
    id: "note-one",
    date: "2026-10-20",
    versionId: null,
    recordId: null,
    studyId: null,
    text: "Granular texture after a week",
  });
  const saved = family.versions.at(-1)!;
  const record = newRecord(saved.formula);
  record.notes.batchId = "Balm batch 2";
  record.notes.date = "2026-10-20";
  record.notes.observations = "Smooth after slow cooling";
  ws.records.push(record);
  const comparison: Study = {
    id: "comparison-one",
    kind: "cosmetics-comparison",
    schemaVersion: 1,
    formula: saved.formula,
    config: {
      ...comparisonDefaults(saved.formula),
      mode: "single",
      batch: 30,
      repeats: 2,
      centers: 3,
      seed: "home-test",
    },
    notes: {
      studyId: "Wax comparison",
      endpoint: "Spread",
      unit: "mm",
      protocol: "Hold temperature constant",
    },
    responses: {},
  };
  comparison.responses[trialPlan(comparison.formula, comparison.config).runs[0].code] = {
    value: 0,
    preparation: "Freshly mixed",
    note: "Uneven edge",
  };
  ws.studies.push(comparison);
  return validateWorkspace(ws);
}

test("home searches ingredients, earlier versions, notebook notes, and comparison observations together", () => {
  const ws = workspace(),
    before = structuredClone(ws);
  assert.equal(findSavedWork(ws).length, 3);
  assert.equal(findSavedWork(ws, "wax granular")[0].kind, "formula");
  assert.equal(findSavedWork(ws, "original softness")[0].kind, "formula");
  assert.equal(findSavedWork(ws, "BEESWAX slow cooling", "batch")[0].title, "Balm batch 2");
  assert.equal(findSavedWork(ws, "uneven temperature", "comparison")[0].id, "comparison-one");
  assert.equal(findSavedWork(ws, "uneven", "formula").length, 0);
  assert.equal(findSavedWork(ws, "unavailable").length, 0);
  assert.deepEqual(ws, before);
});

test("home opens the latest formula version, preserves archived visibility, and distinguishes saved record types", () => {
  const ws = workspace(),
    formula = findSavedWork(ws, "", "formula")[0];
  assert.equal(formula.href, `#library/${ws.formulas[0].id}/${ws.formulas[0].versions[1].id}`);
  assert.match(formula.detail, /V2.*Archived/);
  assert.equal(findSavedWork(ws, "", "batch")[0].href, `#production/overview/${ws.records[0].id}`);
  assert.equal(findSavedWork(ws, "", "comparison")[0].href, null);
  ws.records[0].notes = {};
  assert.equal(findSavedWork(ws, "", "batch")[0].title, ws.records[0].formula.name);
  assert.deepEqual(findSavedWork(emptyWorkspace()), []);
});

test("recent tools restore only known local screens and retain four distinct destinations", () => {
  assert.deepEqual(
    recentTools([
      "lab",
      "constructor",
      "home",
      "scents/planner",
      "lab",
      "https://example.test",
      3,
      null,
    ]),
    ["lab", "scents/planner"],
  );
  let recent = rememberTool([], "#ingredients/workbench");
  recent = rememberTool(recent, "#production/weighing/batch-one");
  recent = rememberTool(recent, "#lab");
  recent = rememberTool(recent, "#scents");
  recent = rememberTool(recent, "#start");
  assert.deepEqual(recent, ["start", "scents/planner", "lab", "production/weighing"]);
  assert.deepEqual(rememberTool(recent, "#lab"), [
    "lab",
    "start",
    "scents/planner",
    "production/weighing",
  ]);
  assert.deepEqual(rememberTool(recent, "#home"), recent);
  assert.deepEqual(rememberTool(recent, "#glossary/parts"), recent);
  assert.deepEqual(rememberTool(recent, "#unknown"), recent);
  assert.deepEqual(recentTools({}), []);
  assert.equal(toolName("constructor"), null);
});
