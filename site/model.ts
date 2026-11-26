import type { Amounts } from "./types.ts";
import { required } from "./dom.ts";
import { ingredients, formulas } from "./data.ts";
export const defaults = Object.fromEntries(ingredients.map((i) => [i.id, i.factor]));
export const total = (values: Amounts) => Object.values(values).reduce((s, v) => s + v, 0);
export function normalize(value: unknown) {
  const weights = value as Amounts;
  if (
    !weights ||
    typeof weights !== "object" ||
    Array.isArray(weights) ||
    Object.keys(weights).some((id) => !ingredients.some((i) => i.id === id))
  )
    throw new Error("Use known ingredient IDs for the mass calculation.");
  const sum = total(weights);
  if (
    !Number.isFinite(sum) ||
    sum <= 0 ||
    Object.values(weights).some((v) => !Number.isFinite(v) || v < 0)
  )
    throw new Error("Ingredient amounts must be finite and nonnegative, with a positive total.");
  return Object.fromEntries(
    ingredients.map((i) => [
      i.id,
      ((Object.hasOwn(weights, i.id) ? weights[i.id] : 0) / sum) * 100,
    ]),
  );
}
export function recipeWeights(id: string, factors = defaults, oilTbsp = 5.5) {
  const recipe = formulas.find((f) => f.id === id);
  if (!recipe) throw new Error("Unknown formula");
  return Object.fromEntries(
    ingredients.map((i) => {
      const m = recipe.measures[i.id];
      const factor = factors[i.id];
      if (!Number.isFinite(factor) || factor <= 0) throw new Error("Conversions must be positive.");
      return [
        i.id,
        !m
          ? 0
          : (m.grams ??
            (id === "classic" && i.id === "coconut" ? oilTbsp : required(m.tbsp)) * factor),
      ];
    }),
  );
}
export function metrics(weights: Amounts) {
  const p = normalize(weights);
  const starch = p.arrowroot + p.cornstarch;
  const powder = starch + p.soda + p.clay;
  const carrier = p.coconut + p.shea;
  return {
    soda: p.soda,
    starch,
    powder,
    carrier,
    wax: p.wax,
    clay: p.clay,
    sodaStarch: starch > 0 ? p.soda / starch : null,
    powderCarrier: carrier > 0 ? powder / carrier : null,
  };
}
export function scale(weights: Amounts, batch: number) {
  if (!Number.isFinite(batch) || batch < 5 || batch > 500)
    throw new Error("Batch size must be 5–500 g.");
  const p = normalize(weights);
  return Object.fromEntries(ingredients.map((i) => [i.id, (p[i.id] / 100) * batch]));
}
export function swap(weights: Amounts, target: string, replacement: string, targetPercent: number) {
  const p = normalize(weights);
  if (
    !ingredients.some((i) => i.id === target) ||
    !ingredients.some((i) => i.id === replacement) ||
    target === replacement
  )
    throw new Error("Choose two different ingredients.");
  if (
    !Number.isFinite(targetPercent) ||
    targetPercent < 0 ||
    targetPercent > p[target] + p[replacement] + 1e-8
  )
    throw new Error("The selected swap exceeds the available ingredient pair.");
  p[replacement] = Math.max(0, p[replacement] + p[target] - targetPercent);
  p[target] = targetPercent;
  return p;
}
export function experiment(
  weights: Amounts,
  variable: string,
  low: number,
  high: number,
  batch: number,
) {
  const pairs: Record<string, [string, string]> = {
    soda: ["soda", "arrowroot"],
    wax: ["wax", "coconut"],
    shea: ["shea", "coconut"],
  };
  const pair = pairs[variable];
  if (!pair) throw new Error("Unknown experiment variable.");
  if (!Number.isFinite(low) || !Number.isFinite(high) || low < 0 || high <= low)
    throw new Error("Choose different levels with 0 ≤ low < high.");
  return [low, (low + high) / 2, high].map((level, n) => ({
    label: ["A", "B", "C"][n],
    level,
    percentages: swap(weights, ...pair, level),
    grams: scale(swap(weights, ...pair, level), batch),
  }));
}
export function spray(abv: number, volume: number, vinegarAcidity = 5) {
  if (
    !Number.isFinite(abv) ||
    abv < 0 ||
    abv > 100 ||
    !Number.isFinite(volume) ||
    volume < 5 ||
    volume > 500 ||
    !Number.isFinite(vinegarAcidity) ||
    vinegarAcidity < 0 ||
    vinegarAcidity > 10
  )
    throw new Error("Invalid spray input.");
  return {
    spirit: (volume * 2) / 3,
    vinegar: volume / 3,
    finalAbv: (abv * 2) / 3,
    acid: vinegarAcidity / 3,
  };
}
