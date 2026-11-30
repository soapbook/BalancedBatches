import { fragranceTrialLevels, isFragranceCarrier } from "./production-model.ts";
import { scentSources } from "./scent-data.ts";
import type { Formula, Oil } from "./types.ts";

export const recipeFragrances = [
  {
    sourceId: "fo-ray-of-sunshine",
    name: "Ray of Sunshine",
    sku: "V001351",
    notes: "Fruit and citrus",
    assessed: "2024-07-03",
    limits: { "2": 1.15, "5A": 5.5 },
  },
  {
    sourceId: "fo-sandalwood-mint",
    name: "Sandalwood Mint",
    sku: "V002038",
    notes: "Mint, florals, and warm woods",
    assessed: "2026-01-22",
    limits: { "2": 1.5, "5A": 7.13 },
  },
];

export interface RecipeFragranceChoice {
  oil: Oil;
  percent: number;
}

export function recipeFragranceOptions(formula: Formula, batch: number, sourceId: string) {
  const fragrance = recipeFragrances.find((entry) => entry.sourceId === sourceId);
  const source = scentSources.find((entry) => entry.id === sourceId);
  const carrier = formula.items.find((item) => item.id === formula.replacement);
  if (!fragrance || !source || !carrier || !isFragranceCarrier(carrier) || carrier.percent <= 0)
    return null;

  const category = formula.category === "deodorant" ? "2" : "5A";
  const oil: Oil = {
    id: "eo1",
    name: `Bramble Berry ${fragrance.name} Fragrance Oil (${fragrance.sku})`,
    share: 100,
    limit: fragrance.limits[category],
    docCategory: category,
    document: `Bramble Berry IFRA 51st Amendment statement, assessed ${fragrance.assessed}. ${source.url}`,
  };
  const levels = fragranceTrialLevels(category)
    .filter(
      (percent) =>
        percent > 0 && percent <= carrier.percent && percent <= fragrance.limits[category],
    )
    .map((percent) => ({
      choice: { oil, percent },
      grams: (percent * batch) / 100,
    }));
  return { carrier, levels };
}
