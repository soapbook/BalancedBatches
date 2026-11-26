import type { Amounts, CosmeticPreset, Ingredient } from "./types.ts";
import { required } from "./dom.ts";
import { sourceLimit, heatedOilPercent, sourceHeatedOilLimit } from "./production-model.ts";
const sum = (object: Amounts) => Object.values(object).reduce((a, b) => a + b, 0);
export function percentages(input: unknown) {
  const values = input as Amounts;
  if (
    !values ||
    typeof values !== "object" ||
    Array.isArray(values) ||
    !Object.keys(values).length ||
    Object.values(values).some((v) => !Number.isFinite(v) || v < 0 || v > 100)
  )
    throw new Error("Enter finite ingredient percentages between 0 and 100.");
  if (Math.abs(sum(values) - 100) > 1e-8)
    throw new Error("Ingredient percentages must total 100%.");
  return { ...values };
}
export function scalePercentages(values: Amounts, batch: number) {
  percentages(values);
  if (!Number.isFinite(batch) || batch < 5 || batch > 500)
    throw new Error("Batch size must be 5–500 g.");
  return Object.fromEntries(Object.entries(values).map(([id, p]) => [id, (p * batch) / 100]));
}
export function lotionPercentages(reference: CosmeticPreset, oil: number, glycerin?: number) {
  const p = Object.fromEntries(
    required(reference.ingredients).map((i) => [i.id, required(i.percent)]),
  );
  p.oil = oil;
  if (Object.hasOwn(p, "glycerin")) p.glycerin = required(glycerin);
  else if (glycerin !== undefined && glycerin !== 0)
    throw new Error("This source formula has no glycerin. Keep its named stock solution fixed.");
  p.water = 100 - sum(Object.fromEntries(Object.entries(p).filter(([id]) => id !== "water")));
  if (p.water < 0)
    throw new Error(
      "Oil, glycerin, and fixed ingredients exceed 100%. Reduce oil or glycerin to leave room for water.",
    );
  const warning = sourceLimit(
    { source: reference.source, items: required(reference.ingredients) },
    p,
  );
  if (warning) throw new Error(warning);
  return percentages(p);
}
export function balmPercentages(wax: number, butter: number) {
  if (wax + butter > 100)
    throw new Error("Wax and butter exceed 100%. Reduce one to leave room for oil.");
  return percentages({ oil: 100 - wax - butter, wax, butter });
}
export type RecipeAdjustment = "oil" | "glycerin" | "wax" | "butter";
/** Slider bounds retain the other adjustment and all fixed source ingredients. */
export function recipeAdjustmentRange(
  reference: CosmeticPreset,
  target: RecipeAdjustment,
  other: number,
) {
  if (!Number.isFinite(other) || other < 0 || other > 100) return null;
  const min = target === "oil" ? 0.1 : 0;
  let max = 100 - other;
  if (target === "oil" || target === "glycerin") {
    const items = required(reference.ingredients);
    if (!items.some((item) => item.id === target)) return null;
    const fixed = items.filter((item) => !["water", "oil", "glycerin"].includes(item.id));
    max -= fixed.reduce((total, item) => total + required(item.percent), 0);
    const limit = sourceHeatedOilLimit({ source: reference.source, items });
    if (target === "oil" && limit !== null)
      max = Math.min(
        max,
        limit -
          fixed
            .filter((item) => item.phase === "Heated oil")
            .reduce((total, item) => total + required(item.percent), 0),
      );
  }
  // Range inputs move in tenths; never round a maximum above the available mass.
  max = Math.floor((max + 1e-8) * 10) / 10;
  return max >= min ? { min, max } : null;
}
export function substitute(values: Amounts, target: string, replacement: string, level: number) {
  const p = percentages(values);
  if (target === replacement || !Object.hasOwn(p, target) || !Object.hasOwn(p, replacement))
    throw new Error("Choose two different ingredients from this formula.");
  if (!Number.isFinite(level) || level < 0 || level > p[target] + p[replacement] + 1e-8)
    throw new Error("The selected level exceeds the available ingredient pair.");
  p[replacement] = Math.max(0, p[replacement] + p[target] - level);
  p[target] = level;
  return percentages(p);
}
export function comparisonSeries(
  values: Amounts,
  target: string,
  replacement: string,
  low: number,
  high: number,
  batch: number,
) {
  if (!Number.isFinite(low) || !Number.isFinite(high) || low < 0 || high <= low)
    throw new Error("Choose two different levels with 0 ≤ low < high.");
  return [low, (low + high) / 2, high].map((level, n) => {
    const p = substitute(values, target, replacement, level);
    return { label: ["A", "B", "C"][n], level, percentages: p, grams: scalePercentages(p, batch) };
  });
}
export function lotionRatios(p: Amounts, items?: Ingredient[]) {
  percentages(p);
  const heatedOil = items ? heatedOilPercent(items, p) : p.oil + p.emulsifier;
  const emulsifier = items
    ? items
        .filter((item) => item.role === "Emulsifier")
        .reduce((total, item) => total + required(p[item.id]), 0)
    : p.emulsifier;
  return {
    heatedOil,
    emulsifierOil: p.oil > 0 ? emulsifier / p.oil : null,
    emulsifierPhase: heatedOil > 0 ? (emulsifier / heatedOil) * 100 : null,
  };
}
export function balmRatios(p: Amounts) {
  percentages(p);
  return { waxOil: p.wax > 0 ? p.oil / p.wax : null };
}
