export const processMassLabels = {
  bulkYield: "Batch weight recovered (g)",
  waterBefore: "Water phase + container before heating (g)",
  waterAfter: "Water phase + container after heating (g)",
  waterAdded: "Replacement water added (g)",
};

export function readProcessMass(value: string | undefined, label: string): number | null {
  const text = value?.trim() ?? "";
  if (!text) return null;
  const mass = Number(text);
  if (
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ||
    !Number.isFinite(mass) ||
    mass < 0 ||
    mass > 15000
  )
    throw new Error(`${label}: enter a number from 0 to 15,000, or leave it blank.`);
  return mass;
}

export function processMasses(notes: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(processMassLabels).map(([key, label]) => [
      key,
      readProcessMass(notes[key], label),
    ]),
  ) as Record<keyof typeof processMassLabels, number | null>;
}

export function validateProductionDate(value: string | undefined) {
  if (value === undefined || value === "") return;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && value.slice(0, 4) !== "0000") {
    const date = new Date(value + "T00:00:00Z");
    if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value) return;
  }
  throw new Error("Production date must be a valid date in YYYY-MM-DD format, or blank.");
}
