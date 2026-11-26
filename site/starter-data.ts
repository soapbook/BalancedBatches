import { balms, lotions } from "./cosmetics-data.ts";
import { required } from "./dom.ts";
import { cosmeticFormula } from "./production-data.ts";
import type { Formula } from "./types.ts";

export interface StarterRecipe {
  id: string;
  title: string;
  skill: string;
  learn: string;
  batch: number;
  formula: Formula;
  equipment: string[];
  purposes: Record<string, string>;
  check: string;
  steps: { title: string; text: string }[];
  observe: string;
  next: string;
}

export const starterRecipes: StarterRecipe[] = [
  {
    id: "balm",
    title: "Two-ingredient balm",
    skill: "Melt and stir",
    learn: "Learn how wax changes the firmness of an oil.",
    batch: 30,
    formula: cosmeticFormula(required(balms.find((r) => r.id === "wax4")), "balm"),
    purposes: {
      oil: "Liquid base for the wax comparison.",
      wax: "Gives the mixture structure and firmness.",
    },
    equipment: [
      "Gram scale and a container within its capacity",
      "Heat-safe vessel, saucepan for a water bath, and stirrer",
      "Dry sample containers, labels, and a thermometer",
    ],
    check: "Use the same beeswax and sunflower oil lots across samples.",
    steps: [
      {
        title: "Weigh",
        text: "Record each ingredient’s net weight, taring the vessel between additions.",
      },
      {
        title: "Melt and mix",
        text: "Warm the wax and oil together in a water bath until melted; stir to combine. Keep bath water out of the mixture.",
      },
      {
        title: "Cool",
        text: "Transfer to dry, labelled sample containers. Note the cooling method and room temperature.",
      },
      {
        title: "Observe later",
        text: "Compare firmness at a recorded sample age. Record the room temperature and sample age for each reading.",
      },
    ],
    observe: "Note firmness and whether the surface differs from the mixture underneath.",
    next: "Change the wax amount in fresh batches. Keep the oil, cooling method, and sample age the same.",
  },
  {
    id: "butter",
    title: "Whipped shea butter",
    skill: "Chill and whip",
    learn: "Learn how cooling and room temperature affect texture.",
    batch: 50,
    formula: cosmeticFormula(required(balms.find((r) => r.id === "whipped40")), "balm"),
    purposes: { oil: "Softens the shea-butter base.", butter: "Provides body for whipping." },
    equipment: [
      "Gram scale and a heat-safe bowl within its capacity",
      "Saucepan for a water bath, spatula, and thermometer",
      "Freezer and electric beaters that reach the mixture",
      "Dry containers and labels",
    ],
    check: "Use refined shea and apricot kernel oil. Note room temperature when comparing texture.",
    steps: [
      {
        title: "Weigh and melt",
        text: "Weigh the butter and oil into a heat-safe bowl. Melt together in a gentle water bath.",
      },
      {
        title: "Chill",
        text: "Dry the outside of the bowl. Chill until soft-solid rather than freely sloshing.",
      },
      {
        title: "Whip",
        text: "Beat and scrape the bowl. If the mixture collapses, chill briefly and whip again until it holds soft folds.",
      },
      {
        title: "Let it settle",
        text: "Leave at room temperature overnight and record its texture before packaging. Cooling times change with batch size.",
      },
    ],
    observe: "Note texture after settling, room temperature, and chilling and whipping stages.",
    next: "Compare butter amounts in fresh batches while keeping the oil and chilling and whipping method the same.",
  },
  {
    id: "lotion",
    title: "Five-ingredient lotion",
    skill: "Heat two phases · next skill",
    learn: "Learn to combine water and oil and add a heat-sensitive preservative.",
    batch: 100,
    formula: cosmeticFormula(required(lotions.find((r) => r.id === "nf")), "lotion"),
    purposes: {
      water: "Makes up the water phase.",
      glycerin: "Helps hold water.",
      emulsifier: "Helps oil and water stay mixed.",
      oil: "Provides the oil phase and changes the feel.",
      preservative: "Part of the lotion’s microbial protection.",
    },
    equipment: [
      "Gram scale that can measure the preservative, plus sufficient capacity for the heated vessels",
      "Two heat-safe vessels, saucepan for a water bath, and spatula",
      "Immersion blender that works at this batch size, thermometer, and pH measurement equipment",
      "Clean packaging and labels",
    ],
    check:
      "This example uses a water phase and a preservative. Review the linked method and supplier guidance before making it. Keep Emulsifying Wax NF and Liquid Germall Plus at their named grades and doses. Check supplier instructions and pH requirements; beeswax cannot replace the emulsifier.",
    steps: [
      {
        title: "Weigh the phases",
        text: "Keep water and glycerin separate from oil and emulsifier. Record water-phase vessel plus contents before heating. Reserve the preservative.",
      },
      {
        title: "Heat and replace water loss",
        text: "Heat both phases in a water bath. Once dissolved and melted, reweigh the water phase with the same vessel. Replace evaporated water before combining.",
      },
      {
        title: "Combine and blend",
        text: "Pour water phase into oil phase. Record the blending and cooling steps, including any pauses.",
      },
      {
        title: "Add the preservative",
        text: "Mix in the weighed preservative according to supplier instructions. Record the addition temperature and measured pH.",
      },
      {
        title: "Package and observe",
        text: "Label the container and record later appearance changes. Visible stability does not establish microbial quality or shelf life.",
      },
    ],
    observe:
      "Note mixing and cooling, pH, and any later separation, with sample age and storage conditions.",
    next: "Compare oil amounts in fresh batches, balancing with water. Keep emulsifier and preservative doses fixed.",
  },
];

export function starterRecipe(id: string): StarterRecipe {
  return required(
    starterRecipes.find((r) => r.id === id),
    "Choose a starting recipe.",
  );
}
