import assert from "node:assert/strict";
import { test } from "node:test";
import type { Study, TrialResponse } from "../site/types.ts";
import { required } from "../site/dom.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { comparisonDefaults, validateStudy } from "../site/methods-model.ts";
import {
  comparisonContextKey,
  measurementMethods,
  rememberResponses,
  compactResponseContexts,
} from "../site/measurement-methods.ts";

const study = (): Study => {
  const formula = structuredClone(required(referenceFormulas().find((f) => f.key === "balm-wax4")));
  const method = required(measurementMethods.find((m) => m.id === "spread"));
  return {
    id: "study-checklist",
    kind: "cosmetics-comparison",
    schemaVersion: 1,
    formula,
    config: {
      mode: "single",
      batch: 30,
      repeats: 2,
      centers: 3,
      seed: "checklist",
      ...comparisonDefaults(formula),
    },
    notes: { studyId: "", endpoint: method.endpoint, unit: method.unit, protocol: method.protocol },
    responses: {},
  };
};

test("measurement and preparation changes create separate response contexts", () => {
  const initial = study();
  const key = comparisonContextKey(initial);
  for (const edit of [
    (s: Study) => {
      s.notes.endpoint = "Indentation depth";
    },
    (s: Study) => {
      s.notes.unit = "cm";
    },
    (s: Study) => {
      s.notes.protocol += "\nLoad: 100 g";
    },
    (s: Study) => {
      s.config.batch = 40;
    },
    (s: Study) => {
      s.config.seed = "new-order";
    },
    (s: Study) => {
      s.formula.items[0].catalogId = "candelilla";
    },
  ]) {
    const changed = structuredClone(initial);
    edit(changed);
    assert.notEqual(comparisonContextKey(changed), key);
  }
  const labelled = structuredClone(initial);
  labelled.id = "different-storage-id";
  labelled.notes.studyId = "Batch comparison A";
  labelled.responses = { T1: { value: 12, preparation: "Mixed today", note: "Sample A" } };
  assert.equal(comparisonContextKey(labelled), key);
});

test("checklists fit saved comparison files and do not alter formula or preparation settings", () => {
  const initial = study();
  const keys = new Set<string>();
  for (const method of measurementMethods) {
    const next = structuredClone(initial);
    next.notes = {
      ...next.notes,
      endpoint: method.endpoint,
      unit: method.unit,
      protocol: method.protocol,
    };
    const imported = validateStudy(JSON.parse(JSON.stringify(next)));
    assert.deepEqual(imported.formula, initial.formula);
    assert.deepEqual(imported.config, initial.config);
    assert.equal(imported.notes.protocol, method.protocol);
    keys.add(comparisonContextKey(imported));
  }
  assert.equal(keys.size, measurementMethods.length);
});

test("typing a comparison method does not retain empty results for every keystroke", () => {
  const initial = study();
  initial.responses = { T1: { value: null, preparation: "", note: "" } };
  const contexts = new Map<string, Record<string, TrialResponse>>();
  for (const letter of "Keep the load, temperature, and wait time fixed.") {
    rememberResponses(contexts, comparisonContextKey(initial), initial.responses);
    initial.notes.protocol += letter;
  }
  assert.equal(contexts.size, 0);
});

test("response history keeps zero, unfinished readings, preparation details, and notes separately", () => {
  const contexts = new Map<string, Record<string, TrialResponse>>();
  for (const [key, entry] of [
    ["zero", { value: 0, preparation: "", note: "" }],
    ["unfinished", { value: NaN, preparation: "", note: "" }],
    ["preparation", { value: null, preparation: "Made this morning", note: "" }],
    ["note", { value: null, preparation: "", note: "Surface uneven" }],
  ] as const) {
    const responses: Record<string, TrialResponse> = { T1: { ...entry } };
    rememberResponses(contexts, key, responses);
    responses.T1.note = "Changed after leaving this context";
    assert.deepEqual(required(contexts.get(key)).T1, entry);
  }
  rememberResponses(contexts, "zero", { T1: { value: null, preparation: "", note: "" } });
  assert.equal(contexts.size, 3);
  assert.equal(contexts.has("zero"), false);
});

test("restoring older response history removes only empty contexts", () => {
  const retained = { T1: { value: 0, preparation: "", note: "" } };
  const contexts = new Map<string, Record<string, TrialResponse>>([
    ["empty", {}],
    ["blank runs", { T1: { value: null, preparation: "", note: "" } }],
    ["measurements", retained],
  ]);
  compactResponseContexts(contexts);
  assert.deepEqual([...contexts], [["measurements", retained]]);
});
