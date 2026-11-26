import type { Formula, Amounts } from "./types.ts";
import { balanceFormula } from "./ingredient-model.ts";
import { sourceHeatedOilLimit, heatedOilPercent } from "./production-model.ts";
import { requiresExplicitDose } from "./formula-roles.ts";

export function explorationRange(formula: Formula, balanceId: string, ingredientId: string) {
  const balanced = balanceFormula(formula, balanceId);
  const item = balanced.items.find((item) => item.id === ingredientId);
  if (!item || item.id === balanceId || requiresExplicitDose(item))
    throw new Error("Choose a base ingredient other than the balancing ingredient.");
  const balance = balanced.items.find((item) => item.id === balanceId)!;
  let min = 0,
    max = Math.min(100, item.percent + balance.percent);
  const limit = sourceHeatedOilLimit(balanced);
  if (limit !== null) {
    const phase = heatedOilPercent(balanced.items, proportions(balanced));
    const available = Math.max(0, limit - phase);
    const direction = Number(item.phase === "Heated oil") - Number(balance.phase === "Heated oil");
    if (direction > 0) max = Math.min(max, item.percent + available);
    if (direction < 0) min = Math.max(min, item.percent - available);
  }
  return { min, max };
}

/** Exchange only the chosen ingredient and the remainder, preserving every other dose. */
export function exploreProportion(
  formula: Formula,
  balanceId: string,
  id: string,
  percent: number,
) {
  const range = explorationRange(formula, balanceId, id);
  if (!Number.isFinite(percent) || percent < range.min || percent > range.max)
    throw new Error("Keep the adjustment within the available balancing amount.");
  return balanceFormula(
    {
      ...formula,
      items: formula.items.map((item) => ({
        ...item,
        percent: item.id === id ? percent : item.percent,
      })),
    },
    balanceId,
  );
}

export interface ProportionHistory {
  past: Amounts[];
  present: Amounts;
  future: Amounts[];
}
export const proportions = (formula: Formula): Amounts =>
  Object.fromEntries(formula.items.map((item) => [item.id, item.percent]));
export const proportionHistory = (present: Amounts): ProportionHistory => ({
  past: [],
  present: { ...present },
  future: [],
});
export function recordProportions(history: ProportionHistory, next: Amounts) {
  if (
    Object.keys(next).length === Object.keys(history.present).length &&
    Object.entries(next).every(([id, value]) => value === history.present[id])
  )
    return;
  history.past = [...history.past, history.present].slice(-30);
  history.present = { ...next };
  history.future = [];
}
export function moveProportions(history: ProportionHistory, direction: "undo" | "redo") {
  const from = direction === "undo" ? history.past : history.future;
  const next = from.pop();
  if (!next) return false;
  (direction === "undo" ? history.future : history.past).push(history.present);
  history.present = next;
  return true;
}
