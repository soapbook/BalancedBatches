import type { FormulaItem } from "./types.ts";

const explicitDoseRoles = new Set([
  "Emulsifier",
  "Preservative blend",
  "pH stock solution",
  "Humectant stock solution",
  "Antioxidant",
  "Chelator",
  "Skin-conditioning additive",
]);

/** These doses stay explicit rather than absorbing the formula's remaining percentage. */
export const requiresExplicitDose = (item: Pick<FormulaItem, "role">) =>
  explicitDoseRoles.has(item.role);
