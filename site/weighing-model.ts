import type { Material } from "./types.ts";

/** Zero is a recorded reading; blanks and invalid readings still need attention. */
export function weighingProgress(
  rows: { id: string }[],
  materials: Record<string, Pick<Material, "actual">>,
) {
  const missing: string[] = [],
    invalid: string[] = [];
  for (const { id } of rows) {
    const value = materials[id]?.actual;
    if (value === null || value === undefined) missing.push(id);
    else if (!Number.isFinite(value) || value < 0 || value > 10000) invalid.push(id);
  }
  return {
    entered: rows.length - missing.length - invalid.length,
    total: rows.length,
    missing,
    invalid,
    next: invalid[0] ?? missing[0] ?? null,
  };
}
