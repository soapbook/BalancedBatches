import { ingredientProfiles } from "./ingredient-data.ts";
import { ingredientGoals } from "./ingredient-uses.ts";
import { ingredientChecks } from "./ingredient-guidance.ts";
import { ingredientTypeGroups } from "./ingredient-model.ts";

export const ingredientBrowseDefaults = {
  search: "",
  scope: "focus",
  category: "all",
  type: "all",
  goal: "all",
  check: "all",
  topic: "uses",
  selected: [] as string[],
  refined: false,
};
export type IngredientBrowseState = typeof ingredientBrowseDefaults;

export function parseIngredientBrowseState(value: unknown): IngredientBrowseState | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const choice = (key: string, choices: string[]) =>
    typeof v[key] === "string" && choices.includes(v[key]);
  if (
    typeof v.search !== "string" ||
    v.search.length > 300 ||
    !choice("scope", ["focus", "all", "comparators"]) ||
    !choice("category", ["all", "deodorant", "lotion", "balm"]) ||
    !choice("type", ["all", ...Object.keys(ingredientTypeGroups)]) ||
    !choice("goal", ["all", "oils", ...Object.keys(ingredientGoals)]) ||
    !choice("check", ["all", ...Object.keys(ingredientChecks)]) ||
    !choice("topic", ["uses", "handling", "origin", "all"]) ||
    typeof v.refined !== "boolean" ||
    !Array.isArray(v.selected) ||
    v.selected.length > 3 ||
    new Set(v.selected).size !== v.selected.length ||
    !v.selected.every((id) => ingredientProfiles.some((p) => p.id === id))
  )
    return null;
  return {
    search: v.search,
    scope: v.scope as string,
    category: v.category as string,
    type: v.type as string,
    goal: v.goal as string,
    check: v.check as string,
    topic: v.topic as string,
    selected: v.selected as string[],
    refined: v.refined,
  };
}
