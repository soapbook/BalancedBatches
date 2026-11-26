import { ingredientProfiles } from "./ingredient-data.ts";
import { diffuserReferenceMaterials } from "./scent-data.ts";
import { scentPresets } from "./scent-preset-data.ts";

const ingredients = [...ingredientProfiles]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map(({ id, name }) => ({ value: `ingredient:${id}`, name }));
const ingredientNames = new Set(ingredients.map(({ name }) => name));
const references = [
  ...new Set([
    ...diffuserReferenceMaterials,
    ...scentPresets.flatMap((blend) => blend.materials.map(({ name }) => name)),
  ]),
]
  .filter((name) => !ingredientNames.has(name))
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({ value: `reference:${name}`, name }));

/** Names only: selecting a reference does not copy its drop counts or choose a dose. */
export const scentMaterialGroups = [
  { label: "Scent references", materials: references },
  { label: "Ingredient library", materials: ingredients },
];
export const scentMaterialChoices = scentMaterialGroups.flatMap(({ materials }) => materials);

/** Exact matches let earlier name-only trials use the selector without rewriting their names. */
export function scentMaterialValue(name: string) {
  return name === ""
    ? ""
    : (scentMaterialChoices.find((choice) => choice.name === name)?.value ?? "custom");
}
