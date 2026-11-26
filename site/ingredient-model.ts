import type { Formula, FormulaItem } from "./types.ts";
import {
  ingredientProfile,
  ingredientProfiles,
  originLabels,
  processLabels,
  type IngredientProfile,
  type Origin,
  type Processing,
} from "./ingredient-data.ts";
import { validateFormula } from "./production-model.ts";
import { ingredientUses, ingredientGoals } from "./ingredient-uses.ts";
import { ingredientGuidance, ingredientChecks } from "./ingredient-guidance.ts";
import { requiresExplicitDose } from "./formula-roles.ts";

export const ingredientTypeGroups = {
  emollients: {
    label: "Oils, butters & emollients",
    roles: ["Oil", "Butter", "Semi-solid emollient"],
  },
  waxes: { label: "Waxes", roles: ["Wax"] },
  powders: { label: "Powders", roles: ["Powder"] },
  emulsifiers: { label: "Emulsifiers", roles: ["Emulsifier"] },
  thickeners: { label: "Thickeners", roles: ["Fatty thickener", "Water thickener"] },
  skinAdditives: { label: "Skin-conditioning additives", roles: ["Skin-conditioning additive"] },
  humectants: { label: "Humectants", roles: ["Humectant", "Humectant stock solution"] },
  ph: { label: "pH adjusters", roles: ["pH stock solution"] },
  preservatives: { label: "Preservatives", roles: ["Preservative blend"] },
  antioxidants: { label: "Antioxidants", roles: ["Antioxidant"] },
  chelators: { label: "Chelators", roles: ["Chelator"] },
  water: { label: "Water", roles: ["Water"] },
  odor: {
    label: "Deodorizing ingredients",
    roles: ["Deodorizing ingredient", "Odor-binding ingredient"],
  },
};

export type IngredientType = keyof typeof ingredientTypeGroups;
export function ingredientType(p: IngredientProfile): IngredientType | undefined {
  return (Object.keys(ingredientTypeGroups) as IngredientType[]).find((id) =>
    ingredientTypeGroups[id].roles.includes(p.role),
  );
}

export type IngredientDetail = "concerns" | "mixing" | "research" | "origin";
const searchWords = (search: string) => search.trim().toLowerCase().split(/\s+/).filter(Boolean);

function searchFields(p: IngredientProfile) {
  const use = ingredientUses[p.id];
  const guidance = ingredientGuidance[p.id];
  const kind = ingredientType(p);
  const fields: { detail: IngredientDetail | null; label: string; text: string }[] = [
    {
      detail: null,
      label: "Ingredient",
      text: [
        p.name,
        p.inci,
        originLabels[p.origin],
        kind ? ingredientTypeGroups[kind].label : "",
        ...(use?.cases.flatMap((c) => [c.name, c.reason]) ?? [guidance?.purpose ?? ""]),
      ].join(" "),
    },
    ...(guidance?.concerns.map((c) => ({
      detail: "concerns" as const,
      label: "When to choose something else",
      text: [c.when, c.reason, ingredientChecks[c.topic], c.basis].join(" "),
    })) ?? []),
    {
      detail: "mixing",
      label: "Mixing & buying",
      text: [guidance?.mixing, guidance?.buying].join(" "),
    },
    {
      detail: "research",
      label: "Research & a batch to try",
      text: [
        p.role,
        p.use,
        p.study,
        use?.trial,
        ...(use?.goals.map((g) => ingredientGoals[g]) ?? []),
        ...(use?.evidence.map((e) => e.finding) ?? []),
      ].join(" "),
    },
    {
      detail: "origin",
      label: "Origin & processing",
      text: [p.feedstock, p.route, p.basis, processLabels[p.processing]].join(" "),
    },
  ];
  return fields;
}

/** Explain hidden-text matches using the same fields as the search index. */
export function ingredientSearchMatch(p: IngredientProfile, search: string) {
  const words = searchWords(search);
  if (!words.length) return null;
  const fields = searchFields(p);
  const indexed = fields
    .map((f) => f.text)
    .join(" ")
    .toLowerCase();
  if (!words.every((word) => indexed.includes(word))) return null;
  const hiddenWords = words.filter((word) => !fields[0].text.toLowerCase().includes(word));
  if (!hiddenWords.length) return null;
  const matches = fields
    .slice(1)
    .map((field) => ({
      ...field,
      hits: hiddenWords.filter((word) => field.text.toLowerCase().includes(word)),
    }))
    .sort((a, b) => b.hits.length - a.hits.length);
  const match = matches[0];
  if (!match?.detail || !match.hits.length) return null;
  const position = Math.min(...match.hits.map((word) => match.text.toLowerCase().indexOf(word)));
  const start = Math.max(0, position - 40);
  const end = Math.min(match.text.length, start + 180);
  return {
    detail: match.detail,
    label: match.label,
    text: `${start ? "…" : ""}${match.text.slice(start, end).trim()}${end < match.text.length ? "…" : ""}`,
  };
}

export function filterIngredients({
  search = "",
  scope = "focus",
  category = "all",
  goal = "all",
  check = "all",
  type = "all",
}: {
  search?: string;
  scope?: string;
  category?: string;
  goal?: string;
  check?: string;
  type?: string;
} = {}) {
  const words = searchWords(search);
  return [...ingredientProfiles]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((p) => {
      const use = ingredientUses[p.id];
      const text = searchFields(p)
        .map((f) => f.text)
        .join(" ")
        .toLowerCase();
      return (
        (scope === "all" ||
          (scope === "focus" && p.focus) ||
          (scope === "comparators" && !p.focus)) &&
        (category === "all" || p.categories.some((c) => c === category)) &&
        (goal === "all" || (goal === "oils" && !!use) || use?.goals.some((g) => g === goal)) &&
        (check === "all" || ingredientGuidance[p.id]?.concerns.some((c) => c.topic === check)) &&
        (type === "all" || ingredientType(p) === type) &&
        words.every((word) => text.includes(word))
      );
    });
}

export function formulaProfile(items: Pick<FormulaItem, "percent" | "catalogId">[]) {
  const origins = Object.fromEntries(Object.keys(originLabels).map((key) => [key, 0])) as Record<
    Origin,
    number
  >;
  const processes = Object.fromEntries(Object.keys(processLabels).map((key) => [key, 0])) as Record<
    Processing,
    number
  >;
  for (const item of items) {
    if (!Number.isFinite(item.percent) || item.percent < 0 || item.percent > 100)
      throw new Error("Invalid ingredient percentage.");
    const profile = ingredientProfile(item.catalogId);
    origins[profile?.origin ?? "unknown"] += item.percent;
    processes[profile?.processing ?? "unknown"] += item.percent;
  }
  const total = items.reduce((sum, i) => sum + i.percent, 0);
  if (Math.abs(total - 100) > 1e-7)
    throw new Error("Composition breakdown requires a 100% formula.");
  return { origins, processes };
}

export function balanceFormula(formula: Formula, balanceId: string): Formula {
  const balance = formula.items.find((i) => i.id === balanceId);
  if (!balance) throw new Error("Choose a balancing ingredient in the formula.");
  if (requiresExplicitDose(balance))
    throw new Error(
      "This ingredient needs an explicit dose; choose water, an oil, or another base ingredient to balance the formula.",
    );
  let used = 0;
  for (const item of formula.items.filter((i) => i.id !== balanceId)) {
    if (!Number.isFinite(item.percent) || item.percent < 0 || item.percent > 100)
      throw new Error("Enter each percentage between 0 and 100.");
    used += item.percent;
  }
  const remainder = 100 - used;
  if (remainder < -1e-8)
    throw new Error(
      `Other ingredients total ${used.toFixed(4)}%. Reduce them to leave a nonnegative balance.`,
    );
  const items = formula.items.map((i) => ({
    ...i,
    percent: i.id === balanceId ? Math.max(0, remainder) : i.percent,
  }));
  const replacement =
    items.find((i) => i.percent > 0 && ["carrier", "Oil", "Liquid oil", "oil"].includes(i.role))
      ?.id ?? balanceId;
  return validateFormula({ ...formula, replacement, items });
}

export function catalogItem(catalogId: string, id: string, percent = 0): FormulaItem {
  const profile = ingredientProfile(catalogId);
  if (!profile) throw new Error("Unknown catalog ingredient.");
  return {
    id,
    catalogId,
    name: profile.name,
    role: profile.role,
    phase: profile.phase,
    percent,
    color: "#279d96",
  };
}

export function ingredientAdvice(formula: Formula) {
  const active = formula.items.filter((i) => i.percent > 0);
  const notes: string[] = [];
  for (const profile of ingredientProfiles) {
    const matching = active.filter((i) => i.catalogId === profile.id);
    const dose = matching.reduce((sum, i) => sum + i.percent, 0);
    if (!matching.length) continue;
    const rangeApplies =
      (!profile.range?.categories || profile.range.categories.includes(formula.category)) &&
      (profile.id !== "olivem" ||
        new Set(active.filter((i) => i.role === "Emulsifier").map((i) => i.catalogId ?? i.id))
          .size === 1);
    if (
      profile.range &&
      rangeApplies &&
      (dose < profile.range.min - 1e-8 || dose > profile.range.max + 1e-8)
    )
      notes.push(
        `${profile.name}: ${dose.toFixed(4)}% is outside the supplier's ${profile.range.min}–${profile.range.max}% guidance ${profile.range.context}.`,
      );
    if (["magnesium", "zinc", "tec", "xanthan"].includes(profile.id))
      notes.push(`${profile.name}: ${profile.use}`);
    if (!profile.categories.includes(formula.category))
      notes.push(
        `${profile.name}: this product type is outside the applications covered by this library entry.`,
      );
  }
  const water = active.some(
    (i) =>
      i.catalogId === "water" ||
      i.catalogId === "sodium-pca-50" ||
      i.role === "Water" ||
      i.role.includes("stock solution"),
  );
  const preservatives = active.filter((i) => i.role === "Preservative blend");
  if (!water)
    for (const item of active.filter((i) =>
      [
        "betaine",
        "sodium-gluconate",
        "zinc-lactate",
        "panthenol",
        "niacinamide",
        "urea",
        "aloe-extract-powder",
        "ectoin",
        "allantoin",
        "sodium-hyaluronate",
      ].includes(i.catalogId ?? ""),
    ))
      notes.push(
        `${item.name}: this entry needs a water-phase method. Review its solubility before adding it to an oil-only formula.`,
      );
  if (
    active.some((i) => i.catalogId === "sodium-gluconate") &&
    active.some((i) => ["zinc", "zinc-lactate"].includes(i.catalogId ?? ""))
  )
    notes.push(
      "Sodium gluconate binds metal ions, including zinc. Check compatibility with the zinc ingredient; the tool does not predict its effect on deodorant performance.",
    );
  if ((water || active.some((i) => i.catalogId === "honey")) && !preservatives.length)
    notes.push(
      "Added water, liquid honey, or an aqueous stock is present, with no preservative blend recorded. Choose and assess a preservation system for this formula.",
    );
  if (preservatives.length > 1)
    notes.push(
      "Multiple preservative entries are present. The batch check does not assess combined preservative systems; review the full system separately.",
    );
  if (
    (water || active.some((i) => i.catalogId === "honey")) &&
    active.some((i) =>
      ["Oil", "carrier", "Liquid oil", "Butter", "Semi-solid emollient"].includes(i.role),
    ) &&
    !active.some((i) => i.role === "Emulsifier")
  )
    notes.push(
      "Both water and oily materials are present, with no emulsifier recorded. Review how the phases will remain dispersed.",
    );
  return notes;
}
