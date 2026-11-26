import { test } from "node:test";
import assert from "node:assert/strict";
import { downloadName } from "../site/download-name.ts";

test("Batch downloads identify the record and share a stem across JSON and CSV", () => {
  const identity = ["Batch #007: Rose / sensitive", "2026-10-08"];
  assert.equal(
    downloadName("batch-record", identity, "json"),
    "batch-record-batch-007-rose-sensitive-2026-10-08.json",
  );
  assert.equal(
    downloadName("batch-record", identity, "csv"),
    "batch-record-batch-007-rose-sensitive-2026-10-08.csv",
  );
});

test("Download names remove path and control characters, normalize text, and avoid reserved names", () => {
  const name = downloadName("comparison", ["../C:\\batch\u0000\n<rose>|?*", '"trial"'], "json");
  assert.equal(name, "comparison-c-batch-rose-trial.json");
  assert.doesNotMatch(name, /[<>:"/\\|?*]/);
  assert.ok(Array.from(name).every((character) => character.codePointAt(0)! >= 32));
  assert.equal(downloadName("", [null, undefined, "..."], "csv"), "cosmetics.csv");
  assert.equal(downloadName("CON", [], "json"), "cosmetics-con.json");
  assert.equal(
    downloadName("comparison", ["Ｒｏｓｅ", "Crème"], "json"),
    "comparison-rose-crème.json",
  );
});

test("Long international names stay within a byte limit without splitting a character", () => {
  const name = downloadName("comparison", ["乳液".repeat(1000)], "json");
  assert.ok(new TextEncoder().encode(name).length <= 155);
  assert.match(name, /^comparison-[乳液]+\.json$/u);
  assert.doesNotMatch(name, /\ufffd/u);
});
