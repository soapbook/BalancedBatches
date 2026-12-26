import assert from "node:assert/strict";
import { test } from "node:test";
import { findTools } from "../site/tool-search.ts";
import { screenPath } from "../site/navigation-model.ts";

const tools = [
  { path: "library", title: "Formula library", group: "Workspace" },
  { path: "production", title: "Batch records", group: "Workspace" },
  { path: "experiments", title: "Batch comparisons", group: "Workspace" },
  { path: "lotions", title: "Lotions", group: "Formulate" },
  { path: "balms", title: "Balms & butters", group: "Formulate" },
  { path: "ingredients", title: "Ingredients", group: "Formulate" },
  { path: "practice", title: "Research & practice", group: "Reference" },
];
const paths = (query: string) => findTools(tools, query).map((item) => item.path);

test("tool search keeps the sidebar order and prefers a page to an incidental worksheet match", () => {
  assert.deepEqual(findTools(tools, "  "), tools);
  assert.deepEqual(paths("formulate"), ["lotions", "balms", "ingredients"]);
  assert.equal(paths("ingredients")[0], "ingredients");
  assert.deepEqual(paths("lotions"), ["lotions"]);
  assert.deepEqual(paths("ingredient library"), ["ingredients"]);
  assert.deepEqual(paths("unavailable"), []);
});

test("tool search reaches specific worksheets by name, parent and task", () => {
  const examples = [
    [" WEIGH   batch ", "production/weighing"],
    ["scale", "production/weighing"],
    ["cost", "production/costs"],
    ["backup", "library/files"],
    ["formula workbench", "ingredients/workbench"],
    ["calculator lotion", "lotions/calculator"],
    ["butter calculator", "balms/calculator"],
    ["run sheet", "experiments/order"],
    ["research calculations", "practice/calculations"],
  ];
  for (const [query, path] of examples) {
    const [match] = findTools(tools, query);
    assert.equal(match.path, path, query);
    assert.equal(screenPath(match.target!), path);
    assert.equal(match.group, tools.find((tool) => tool.path === path.split("/")[0])?.title);
  }
  assert.deepEqual(paths("weigh"), ["production/weighing", "practice/comparisons"]);
  assert.deepEqual(paths("workbench individual record"), []);
});
