import { scentPresetReviewDate, scentPresets, type ScentPreset } from "./scent-preset-data.ts";
import { scentSources } from "./scent-data.ts";
import type { ScentDraft } from "./scent-draft.ts";

export function filterScentPresets(search: string) {
  const terms = search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return scentPresets.filter((preset) => {
    const text = [
      preset.name,
      preset.description,
      preset.kind === "recipe" ? "Published recipe" : "Project comparison",
      ...preset.materials.map(({ name }) => name),
    ]
      .join(" ")
      .toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

export function scentPresetSources(preset: ScentPreset) {
  return preset.refs.map((id) => {
    const source = scentSources.find((source) => source.id === id);
    if (!source) throw new Error(`Unknown scent preset source: ${id}`);
    return source;
  });
}

/** Replace only the blend and its notes; a previous blend's dose must not follow new materials. */
export function scentDraftFromPreset(preset: ScentPreset, current: ScentDraft): ScentDraft {
  return {
    ...current,
    name: preset.name,
    total: "",
    materials: preset.materials.map(({ name, parts }) => ({
      name,
      parts: String(parts),
      family: "Other / not set",
    })),
    notes: [
      `Starting preset: ${preset.name} (${preset.kind === "recipe" ? "published recipe ratio" : "project comparison"}).`,
      "Starting parts by weight: " +
        preset.materials.map(({ name, parts }) => `${name} ${parts}`).join("; ") +
        ".",
      preset.basis,
      preset.note,
      ...scentPresetSources(preset).map((source) => `${source.title}: ${source.url}`),
      `Preset sources checked ${scentPresetReviewDate}. Concentration not supplied; check the exact materials and intended product use. Slider edits change the starting ratio above.`,
      "Observations:",
    ].join("\n\n"),
  };
}
