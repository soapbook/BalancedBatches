import { test } from "node:test";
import assert from "node:assert/strict";
import { weighingProgress } from "../site/weighing-model.ts";

test("Weighing progress counts measured zero, retains missing readings, and ignores other materials", () => {
  const rows = [{ id: "oil" }, { id: "wax" }, { id: "butter" }];
  const materials = { oil: { actual: 0 }, wax: { actual: null }, old: { actual: 12 } };
  assert.deepEqual(weighingProgress(rows, materials), {
    entered: 1,
    total: 3,
    missing: ["wax", "butter"],
    invalid: [],
    next: "wax",
  });
  assert.equal(materials.wax.actual, null);
  assert.equal(weighingProgress(rows.slice(0, 1), materials).next, null);
});

test("Weighing progress directs attention to invalid readings before unentered weights", () => {
  for (const actual of [NaN, Infinity, -1, 10001]) {
    const progress = weighingProgress([{ id: "oil" }, { id: "wax" }], { wax: { actual } });
    assert.equal(progress.entered, 0);
    assert.deepEqual(progress.invalid, ["wax"]);
    assert.equal(progress.next, "wax");
  }
  const complete = weighingProgress([{ id: "oil" }, { id: "wax" }], {
    oil: { actual: 10000 },
    wax: { actual: 0 },
  });
  assert.equal(complete.entered, 2);
  assert.equal(complete.next, null);
});
