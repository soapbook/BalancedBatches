export const scentFamilies = [
  "Citrus",
  "Floral",
  "Herbal",
  "Minty",
  "Resinous",
  "Woody",
  "Spicy",
  "Other / not set",
] as const;

export type ScentFamily = (typeof scentFamilies)[number];

/** Do not display a positive trace quantity as a zero target. */
export function scentNumber(value: number, digits = 4) {
  return value !== 0 && Math.abs(value) < 0.5 * 10 ** -digits
    ? value.toExponential(2)
    : value.toFixed(digits);
}

/** Set one share of the blend and preserve the ratios between the other materials. */
export function adjustScentShare(
  parts: readonly number[],
  index: number,
  percent: number,
): number[] {
  if (
    parts.length < 1 ||
    parts.length > 8 ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= parts.length ||
    !Number.isFinite(percent) ||
    percent < 0 ||
    percent > 100 ||
    parts.some((value) => !Number.isFinite(value) || value < 0 || value > 1000000)
  )
    throw new Error("Choose valid materials and a blend share between 0 and 100%.");
  if (parts.length === 1) return [100];
  const otherTotal = parts.reduce((sum, value, at) => sum + (at === index ? 0 : value), 0);
  return parts.map((value, at) =>
    at === index
      ? percent
      : otherTotal > 0
        ? (value / otherTotal) * (100 - percent)
        : (100 - percent) / (parts.length - 1),
  );
}

export function evenScentShares(count: number): number[] {
  if (!Number.isInteger(count) || count < 1 || count > 8)
    throw new Error("Choose one to eight materials for an even mix.");
  return Array.from({ length: count }, () => 100 / count);
}

export interface ScentMaterial {
  name: string;
  family: ScentFamily;
  parts: number;
}

export interface ScentPlanInput {
  batchGrams: number;
  totalPercent: number | null;
  useCategory: string;
  materials: ScentMaterial[];
}

export interface ScentPlanRow extends ScentMaterial {
  blendShare: number;
  finishedPercent: number | null;
  grams: number | null;
}

export interface ScentPlan {
  batchGrams: number;
  totalPercent: number | null;
  useCategory: string;
  totalParts: number;
  rows: ScentPlanRow[];
  familyShares: { family: ScentFamily; percent: number }[];
}

const finite = (value: unknown, label: string, min: number, max: number) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max)
    throw new Error(`${label} must be between ${min} and ${max}.`);
  return value;
};

/** Blend shares do not depend on batch size or finished-product concentration. */
export function scentBlend(materials: ScentMaterial[]) {
  if (!Array.isArray(materials) || materials.length > 8)
    throw new Error("A scent plan can include up to eight materials.");

  for (const material of materials) {
    if (!scentFamilies.includes(material.family)) throw new Error("Choose a scent family.");
    finite(material.parts, `Parts for ${material.name || "an unnamed material"}`, 0, 1000000);
  }
  const active = materials.filter((material) => material.parts > 0);
  if (!active.length) throw new Error("Enter a positive amount of blend parts.");
  for (const material of active) {
    if (typeof material.name !== "string" || !material.name.trim() || material.name.length > 120)
      throw new Error("Name each material with a positive part amount.");
  }

  const totalParts = active.reduce((total, material) => total + material.parts, 0);
  if (!Number.isFinite(totalParts) || totalParts <= 0)
    throw new Error("Blend parts must add up to a positive amount.");

  const rows = active.map((material) => {
    const blendShare = (material.parts / totalParts) * 100;
    return {
      ...material,
      name: material.name.trim(),
      blendShare,
    };
  });

  const familyTotals = new Map<ScentFamily, number>();
  for (const row of rows)
    familyTotals.set(row.family, (familyTotals.get(row.family) ?? 0) + row.blendShare);

  return {
    totalParts,
    rows,
    familyShares: [...familyTotals]
      .map(([family, percent]) => ({ family, percent }))
      .sort((a, b) => b.percent - a.percent || a.family.localeCompare(b.family)),
  };
}

export function scentPlan(input: ScentPlanInput): ScentPlan {
  const batchGrams = finite(input.batchGrams, "Batch size (g)", 5, 5000);
  if (
    input.totalPercent !== null &&
    (typeof input.totalPercent !== "number" ||
      !Number.isFinite(input.totalPercent) ||
      input.totalPercent < 0 ||
      input.totalPercent > 100)
  )
    throw new Error("Total essential-oil blend must be between 0 and 100%.");
  if (!input.useCategory || input.useCategory.length > 20)
    throw new Error("Choose an intended product use.");
  const blend = scentBlend(input.materials);
  return {
    ...blend,
    batchGrams,
    totalPercent: input.totalPercent,
    useCategory: input.useCategory,
    rows: blend.rows.map((row) => {
      const finishedPercent =
        input.totalPercent === null ? null : (input.totalPercent * row.blendShare) / 100;
      return {
        ...row,
        finishedPercent,
        grams: finishedPercent === null ? null : (batchGrams * finishedPercent) / 100,
      };
    }),
  };
}
