import type { ResearchSource } from "./types.ts";
import { ingredientProfiles, type IngredientProfile } from "./ingredient-data.ts";
import { ingredientGuidance } from "./ingredient-guidance.ts";
import { ingredientUses } from "./ingredient-uses.ts";

export type IndexedSource = ResearchSource & { ingredients: IngredientProfile[] };
export const sourceKinds = {
  recipes: "Recipes & formulations",
  studies: "Studies & reviews",
  supplier: "Supplier documents",
  guidance: "Standards & guidance",
  references: "Other references",
} as const;
export type SourceKind = keyof typeof sourceKinds;
/** Browsing groups describe document types, not the strength of their evidence. */
export function sourceKind(source: ResearchSource): SourceKind {
  if (/study|studies|trial|review|report|paper|assay|observations|experiment/i.test(source.type))
    return "studies";
  if (/recipe|formulation|blend examples/i.test(source.type)) return "recipes";
  if (/manufacturer|specification/i.test(source.type)) return "supplier";
  if (
    /guidance|regulator|standard|statute|federal|authority|association|certification/i.test(
      source.type,
    )
  )
    return "guidance";
  return "references";
}
export function indexSources(sources: readonly ResearchSource[]): IndexedSource[] {
  const references = ingredientProfiles.map((p) => {
    const guidance = ingredientGuidance[p.id];
    return {
      profile: p,
      refs: new Set([
        ...p.refs,
        ...(guidance?.refs ?? []),
        ...(guidance?.concerns.flatMap((c) => c.refs) ?? []),
        ...(ingredientUses[p.id]?.evidence.flatMap((e) => e.refs) ?? []),
      ]),
    };
  });
  return sources.map((s) => ({
    ...s,
    ingredients: references.filter((r) => r.refs.has(s.id)).map((r) => r.profile),
  }));
}

export const sourceBrowseDefaults = { search: "", ingredient: "all", kind: "all" };
export type SourceBrowseState = typeof sourceBrowseDefaults;
export function parseSourceBrowseState(value: unknown): SourceBrowseState | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (
    typeof v.search !== "string" ||
    v.search.length > 300 ||
    typeof v.ingredient !== "string" ||
    (v.ingredient !== "all" && !ingredientProfiles.some((p) => p.id === v.ingredient)) ||
    (v.kind !== undefined &&
      (typeof v.kind !== "string" || (v.kind !== "all" && !Object.hasOwn(sourceKinds, v.kind))))
  )
    return null;
  return {
    search: v.search,
    ingredient: v.ingredient,
    kind: (v.kind as string | undefined) ?? "all",
  };
}

export function filterSources(
  sources: readonly IndexedSource[],
  state: Pick<SourceBrowseState, "search" | "ingredient"> & { kind?: string },
) {
  const terms = state.search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return sources.filter((s) => {
    const text = [
      s.title,
      s.type,
      s.subtitle,
      s.limit,
      ...s.ingredients.flatMap((p) => [p.name, p.inci]),
    ]
      .join(" ")
      .toLocaleLowerCase();
    return (
      (state.ingredient === "all" || s.ingredients.some((p) => p.id === state.ingredient)) &&
      (!state.kind || state.kind === "all" || sourceKind(s) === state.kind) &&
      terms.every((term) => text.includes(term))
    );
  });
}

export function parseSourceDisclosures(value: unknown, sources: readonly ResearchSource[]) {
  if (!Array.isArray(value) || value.length > sources.length * 2) return null;
  const valid = new Set(sources.flatMap((s) => [s.id + ":evidence", s.id + ":ingredients"]));
  if (!value.every((entry) => typeof entry === "string" && valid.has(entry))) return null;
  return [...new Set(value)] as string[];
}
