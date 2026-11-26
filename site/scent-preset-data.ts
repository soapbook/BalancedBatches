export const scentPresetReviewDate = "2026-11-26";

/** Parts describe the concentrate by mass. */
export interface ScentPreset {
  id: string;
  name: string;
  kind: "recipe" | "comparison";
  description: string;
  basis: string;
  note: string;
  refs: string[];
  materials: { name: string; parts: number }[];
}

export const scentPresets: ScentPreset[] = [
  {
    id: "lavender-cardamom",
    name: "Lavender / cardamom",
    kind: "recipe",
    description: "A simple two-material blend from a facial gel cream.",
    basis: "The two essential oils in the 2019 Winter Solstice formula give a 2:1 mass ratio.",
    note: "Rose hydrosol and the cream base are omitted; they contribute to the original scent. Oil species and grades are not fully specified.",
    refs: ["scent-solstice-recipe"],
    materials: [
      { name: "Lavender", parts: 2 },
      { name: "Cardamom", parts: 1 },
    ],
  },
  {
    id: "lime-pine-tea-tree",
    name: "Lime / pine / tea tree",
    kind: "recipe",
    description: "The fragrance portion of a published deodorant stick.",
    basis: "The source's weight-percent table gives a 5:3:2 mass ratio within the fragrance.",
    note: "The deodorant base and use level are omitted. The source identifies Citrus aurantifolia, Pinus sylvestris and Melaleuca alternifolia; lime extraction is unspecified.",
    refs: ["scent-lime-pine-recipe"],
    materials: [
      { name: "Lime (Citrus aurantifolia)", parts: 5 },
      { name: "Pine (Pinus sylvestris)", parts: 3 },
      { name: "Tea tree", parts: 2 },
    ],
  },
  {
    id: "three-citrus",
    name: "Lemon / sweet orange / grapefruit",
    kind: "recipe",
    description: "Three citrus oils from a whipped body butter.",
    basis: "The essential-oil version of the butter gives a 4:5:5 mass ratio within the fragrance.",
    note: "The article describes sweet orange. The body-butter base and use level are omitted; confirm the extraction and grade of each citrus oil.",
    refs: ["scent-citrus-butter-recipe"],
    materials: [
      { name: "Lemon", parts: 4 },
      { name: "Sweet orange", parts: 5 },
      { name: "Grapefruit", parts: 5 },
    ],
  },
  {
    id: "grapefruit-cardamom-benzoin",
    name: "Pink grapefruit / cardamom / benzoin",
    kind: "recipe",
    description: "The weighed fragrance ingredients from Pemberley Hand Lotion.",
    basis: "The three weighed fragrance ingredients give a 3:2:4 mass ratio.",
    note: "Rose hydrosol and the lotion base are omitted, so this does not reproduce the whole original scent. Match the benzoin resinoid's grade, dilution and compatibility.",
    refs: ["scent-pemberley-recipe"],
    materials: [
      { name: "Pink grapefruit", parts: 3 },
      { name: "Cardamom", parts: 2 },
      { name: "Benzoin resinoid", parts: 4 },
    ],
  },
  {
    id: "orange-patchouli-resins",
    name: "Orange / patchouli / frankincense / ylang ylang",
    kind: "recipe",
    description: "Four essential oils from a published body oil.",
    basis: "The four essential oils in Heavenly Body Oil give a 3:3:2:2 mass ratio.",
    note: "Carrier oils, vitamin E and the product use level are omitted. Species and grades are not fully specified. The source's therapeutic claims are not adopted.",
    refs: ["scent-body-oil-recipe"],
    materials: [
      { name: "Sweet orange", parts: 3 },
      { name: "Patchouli", parts: 3 },
      { name: "Frankincense", parts: 2 },
      { name: "Ylang ylang", parts: 2 },
    ],
  },
  {
    id: "lavender-cedarwood-botanical",
    name: "Lavender / cedarwood / frankincense",
    kind: "recipe",
    description: "A published ointment adds helichrysum and tea tree to these three oils.",
    basis:
      "The source's weights give a 6:3:3:5:2 mass ratio. Its drop counts give a different ratio.",
    note: "Bisabolol, vitamin E and the ointment base are omitted. Species and grades are not fully specified. The source's healing and antibacterial claims are not adopted.",
    refs: ["scent-cedarwood-recipe"],
    materials: [
      { name: "Lavender", parts: 6 },
      { name: "Cedarwood", parts: 3 },
      { name: "Frankincense", parts: 3 },
      { name: "Helichrysum", parts: 5 },
      { name: "Tea tree", parts: 2 },
    ],
  },
  {
    id: "lavender-cedarwood-a",
    name: "Lavender / cedarwood — A",
    kind: "comparison",
    description: "75% lavender, 25% cedarwood. Compare with B using the same materials.",
    basis:
      "A project-selected 3:1 mass ratio, using two materials paired in the ointment recipe. This ratio is not a published recipe or a study result.",
    note: "Compare A and B in the same base at the same documented concentration. The preference study supports individual comparisons, not these ingredients or ratios; it found person-specific perfume/body-odor interactions.",
    refs: ["scent-cedarwood-recipe", "scent-preference-study"],
    materials: [
      { name: "Lavender", parts: 3 },
      { name: "Cedarwood", parts: 1 },
    ],
  },
  {
    id: "lavender-cedarwood-b",
    name: "Lavender / cedarwood — B",
    kind: "comparison",
    description: "25% lavender, 75% cedarwood. Compare with A using the same materials.",
    basis:
      "A project-selected 1:3 mass ratio, using two materials paired in the ointment recipe. This ratio is not a published recipe or a study result.",
    note: "Compare A and B in the same base at the same documented concentration. The preference study supports individual comparisons, not these ingredients or ratios; it found person-specific perfume/body-odor interactions.",
    refs: ["scent-cedarwood-recipe", "scent-preference-study"],
    materials: [
      { name: "Lavender", parts: 1 },
      { name: "Cedarwood", parts: 3 },
    ],
  },
];
