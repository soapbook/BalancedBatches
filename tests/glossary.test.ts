import { test } from "node:test";
import assert from "node:assert/strict";
import {
  glossary,
  glossaryCategories,
  findGlossaryEntries,
  parseGlossaryBrowseState,
} from "../site/glossary-data.ts";

test("glossary browsing restores searches and topics while rejecting damaged preferences", () => {
  const state = { search: "mass %", category: "Formulas" };
  assert.deepEqual(parseGlossaryBrowseState(state), state);
  for (const value of [
    null,
    [],
    "query",
    { ...state, category: "missing" },
    { ...state, search: "x".repeat(301) },
    { ...state, search: null },
  ])
    assert.equal(parseGlossaryBrowseState(value), null);
});

test("Glossary search finds abbreviations, technical field names, and words within examples", () => {
  assert.ok(findGlossaryEntries("SD").some((entry) => entry.id === "sd"));
  assert.deepEqual(
    findGlossaryEntries(" mass % ").map((entry) => entry.id),
    ["weight-percent"],
  );
  assert.deepEqual(
    findGlossaryEntries("READABILITY").map((entry) => entry.id),
    ["scale-increment"],
  );
  assert.ok(findGlossaryEntries("60% increase").some((entry) => entry.id === "percentage-points"));
});

test("Glossary topic filters combine with search and recover an empty result", () => {
  const results = findGlossaryEntries("water", "Ingredients");
  assert.ok(results.length > 0);
  assert.ok(results.every((entry) => entry.category === "Ingredients"));
  assert.deepEqual(findGlossaryEntries("no-such-term", "Ingredients"), []);
  assert.equal(findGlossaryEntries("  ").length, glossary.length);
});

test("Glossary entries have unique link targets and valid topics", () => {
  const ids = glossary.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const entry of glossary) {
    assert.match(entry.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(glossaryCategories.includes(entry.category));
    assert.ok(entry.definition.trim());
  }
});
