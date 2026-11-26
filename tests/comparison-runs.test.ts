import assert from "node:assert/strict";
import { test } from "node:test";
import { resultEntryState, runEntries, nextUnrecordedRun } from "../site/comparison-runs-model.ts";
import type { TrialResponse } from "../site/types.ts";

test("run progress counts zero and negative measurements but excludes blank and invalid values", () => {
  for (const value of [0, -1, 1e9, -1e9, 0.000001])
    assert.equal(resultEntryState(value), "entered");
  for (const value of [null, undefined]) assert.equal(resultEntryState(value), "empty");
  for (const value of [NaN, Infinity, -Infinity, 1e9 + 1, -1e9 - 1])
    assert.equal(resultEntryState(value), "invalid");
});

test("run navigation follows shuffled preparation order and wraps to unfinished results", () => {
  const runs = [{ code: "R19" }, { code: "R03" }, { code: "R28" }, { code: "R01" }];
  const value = (value: number | null): TrialResponse => ({ value, preparation: "", note: "" });
  const responses = { R19: value(0), R03: value(NaN), R28: value(12) };
  const original = structuredClone(responses);
  const entries = runEntries(runs, responses);
  assert.deepEqual(
    entries.map((entry) => entry.state),
    ["entered", "invalid", "entered", "empty"],
  );
  assert.equal(nextUnrecordedRun(entries, "R19"), "R03");
  assert.equal(nextUnrecordedRun(entries, "R03"), "R01");
  assert.equal(nextUnrecordedRun(entries, "R01"), "R03");
  assert.equal(nextUnrecordedRun(entries, "missing"), "R03");
  assert.deepEqual(responses, original);
  assert.equal(nextUnrecordedRun([], "missing"), null);
  assert.equal(nextUnrecordedRun([{ code: "R01", state: "empty" }], "R01"), "R01");
  assert.equal(
    nextUnrecordedRun(
      entries.map((entry) => ({ ...entry, state: "entered" })),
      "R19",
    ),
    null,
  );
});
