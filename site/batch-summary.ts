import type { BatchRecord } from "./types.ts";
import { errorMessage } from "./dom.ts";
import { actualComposition } from "./methods-model.ts";
import { planBatch, fragranceFormula, fillSummary } from "./production-model.ts";
import { readProcessMass, processMassLabels } from "./record-fields.ts";

function read<T>(calculate: () => T): { value: T; error: null } | { value: null; error: string } {
  try {
    return { value: calculate(), error: null };
  } catch (error) {
    return { value: null, error: errorMessage(error) };
  }
}

/** Keep recorded evidence readable even when an unrelated planning field is unfinished. */
export function batchSummary(record: BatchRecord) {
  const plan = read(() => planBatch(record.settings));
  const ingredients = read(() => {
    const items = fragranceFormula(
      record.formula,
      record.settings.eo,
      record.oils,
      record.replacement,
    );
    const weights = actualComposition(items, record.materials);
    return {
      weights,
      rows: items.map((item) => ({
        ...item,
        target: plan.value === null ? null : (item.percent * plan.value.batch) / 100,
        actual: record.materials[item.id]?.actual ?? null,
        actualPercent: weights.percentages?.[item.id] ?? null,
        lot: record.materials[item.id]?.lot ?? "",
      })),
    };
  });
  return {
    plan,
    ingredients,
    recovered: read(() => readProcessMass(record.notes.bulkYield, processMassLabels.bulkYield)),
    fills: read(() => fillSummary(record.fills, record.settings.fill)),
  };
}
