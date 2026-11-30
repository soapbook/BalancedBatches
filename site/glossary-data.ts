export const glossaryCategories = [
  "Formulas",
  "Ingredients",
  "Weighing",
  "Comparisons",
  "Files",
] as const;
export type GlossaryCategory = (typeof glossaryCategories)[number];

interface GlossaryEntry {
  id: string;
  term: string;
  category: GlossaryCategory;
  definition: string;
  aliases?: string;
  example?: string;
  research?: string;
}

export const glossary = [
  {
    id: "density",
    term: "Density",
    category: "Weighing",
    definition:
      "Mass per unit volume, such as grams per milliliter. It depends on the material and temperature.",
    aliases: "g/mL volume mass bottle purchase price",
    example: "If an oil’s documented density is 0.90 g/mL, 100 mL has a mass of 90 g.",
    research: "#practice/production",
  },
  {
    id: "formula",
    term: "Formula",
    category: "Formulas",
    definition:
      "The ingredients and their proportions. A recipe also explains how to prepare them.",
    aliases: "formulation recipe",
  },
  {
    id: "reference",
    term: "Reference recipe",
    category: "Formulas",
    definition:
      "A starting recipe used for comparison. An adapted reference includes changes from the published recipe; its source notes explain them.",
    aliases: "preset baseline",
  },
  {
    id: "weight-percent",
    term: "Percent by weight",
    category: "Formulas",
    definition:
      "An ingredient’s share of the total batch weight. The ingredient percentages add up to 100%.",
    aliases: "mass percent mass % w/w concentration dose",
    example: "5% beeswax in a 40 g batch means 2 g of beeswax.",
  },
  {
    id: "parts",
    term: "Parts",
    category: "Formulas",
    definition:
      "Relative amounts by weight. Add all the parts, then divide the batch weight among them.",
    example: "2 parts oil and 1 part wax in a 30 g batch means 20 g oil and 10 g wax.",
  },
  {
    id: "ratio",
    term: "Ratio",
    category: "Formulas",
    definition:
      "One amount compared with another, in the order named. Ratios on this site use weight unless stated otherwise.",
    aliases: "numerator denominator",
    example:
      "Wax : oil = 1 : 4 means 1 g wax for every 4 g liquid oil; butter is excluded from that ratio.",
    research: "#practice/calculations",
  },
  {
    id: "percentage-points",
    term: "Percentage points",
    category: "Formulas",
    definition: "The difference between two percentages.",
    aliases: "pp",
    example:
      "Changing wax from 5% to 8% adds 3 percentage points. That is a 60% increase relative to the original amount.",
  },
  {
    id: "balance",
    term: "Balancing ingredient",
    category: "Formulas",
    definition:
      "The ingredient that fills the remaining percentage so the formula totals 100%. Increasing another ingredient reduces this one.",
    aliases: "remainder replacement",
    research: "#practice/comparisons",
  },
  {
    id: "version",
    term: "Formula version",
    category: "Formulas",
    definition:
      "A saved recipe and method. Save changes as a new version so earlier batches can still be compared with the recipe they used.",
  },
  {
    id: "emulsion",
    term: "Emulsion",
    category: "Ingredients",
    definition:
      "A mixture in which tiny droplets of one liquid are dispersed in another. Most lotions combine oil and water this way.",
  },
  {
    id: "emulsifier",
    term: "Emulsifier",
    category: "Ingredients",
    definition: "An ingredient or blend that helps oil and water stay mixed in a lotion.",
    research: "#lotions",
  },
  {
    id: "humectant",
    term: "Humectant",
    category: "Ingredients",
    definition: "An ingredient that attracts and holds water, such as glycerin.",
  },
  {
    id: "emollient",
    term: "Emollient",
    category: "Ingredients",
    definition: "An ingredient used to soften and smooth the skin, such as an oil or butter.",
  },
  {
    id: "preservative",
    term: "Preservative",
    category: "Ingredients",
    definition:
      "An ingredient or system used to control microbial growth, including bacteria, yeast, and mold. Its effectiveness depends on the final formula and packaging.",
    research: "#practice/production",
  },
  {
    id: "antioxidant",
    term: "Antioxidant",
    category: "Ingredients",
    definition:
      "An ingredient that slows oxidation, such as the changes that make oils become rancid. It does not replace a preservative.",
    research: "#practice/production",
  },
  {
    id: "chelator",
    term: "Chelator",
    category: "Ingredients",
    definition:
      "An ingredient that binds metal ions, such as sodium gluconate. This can help manage metals that affect a formula's color, odor, or stability. It does not replace a preservative.",
    aliases: "chelating chelation metal ions sodium gluconate",
  },
  {
    id: "phase",
    term: "Phase",
    category: "Ingredients",
    definition:
      "A group of ingredients prepared together. The water phase contains water-based ingredients; the oil phase contains oils and other ingredients assigned to it by the recipe.",
    aliases: "heated oil phase water phase",
    research: "#practice/calculations",
  },
  {
    id: "cool-down",
    term: "Cool-down addition",
    category: "Ingredients",
    definition:
      "An ingredient added as the mixture cools, at the temperature specified by the recipe or supplier.",
  },
  {
    id: "stock-solution",
    term: "Stock solution",
    category: "Ingredients",
    definition:
      "A premixed ingredient dissolved in a liquid. Weighing the solution also adds its liquid, so its concentration matters.",
    example: "1 g of a 60% sodium lactate solution contains 0.6 g sodium lactate and 0.4 g water.",
  },
  {
    id: "ph",
    term: "pH",
    category: "Ingredients",
    definition:
      "A measure of acidity or alkalinity in a water-containing sample. Record how you measured it; a diluted sample and an undiluted product may give different readings.",
    research: "#practice/comparisons",
  },
  {
    id: "inci",
    term: "INCI",
    category: "Ingredients",
    definition:
      "International Nomenclature of Cosmetic Ingredients: standardized ingredient names used to identify materials. A trade name may refer to a blend with several INCI names.",
  },
  {
    id: "material-grade",
    term: "Material grade",
    category: "Ingredients",
    definition:
      "The particular version of an ingredient, defined by its supplier specification. Purity, refining, particle size, viscosity, or blend strength can differ even when the ingredient name is the same.",
    aliases: "cosmetic grade pharmacopeial grade specification refined unrefined",
    research: "#ingredients",
  },
  {
    id: "contact-allergy",
    term: "Contact allergy",
    category: "Ingredients",
    definition:
      "An immune reaction to a substance touching the skin. Sensitization means developing that immune sensitivity; it is different from irritation caused by a product's physical or chemical effects.",
    aliases: "sensitization sensitisation allergic contact dermatitis patch testing",
    research: "#ingredients",
  },
  {
    id: "comedogenicity",
    term: "Comedogenicity",
    category: "Ingredients",
    definition:
      "The tendency to form pore plugs, called comedones. An ingredient test does not reliably predict how a finished product will behave; the site does not use ingredient pore-clogging scores.",
    aliases: "microcomedones non-comedogenic acne pore clogging",
    research: "#ingredients",
  },
  {
    id: "viscosity",
    term: "Viscosity",
    category: "Ingredients",
    definition:
      "How much a fluid resists flowing. Viscosity helps distinguish oil and silicone grades; cSt means centistokes, a unit of kinematic viscosity. Compare supplier measurements at the same temperature.",
    aliases: "cSt centistokes thickness flow",
    research: "#ingredients",
  },
  {
    id: "feedstock",
    term: "Feedstock",
    category: "Ingredients",
    definition:
      "The starting material used to make an ingredient, such as seeds, sugar, minerals, or petroleum.",
    aliases: "source origin",
    research: "#practice/ingredients",
  },
  {
    id: "processing",
    term: "Processing estimate",
    category: "Ingredients",
    definition:
      "A description of the steps used to obtain or make an ingredient. The site’s bands describe extraction, refining, and conversion; they do not measure environmental impact.",
    aliases: "natural synthetic transformed refining fractionation",
    research: "#practice/ingredients",
  },
  {
    id: "constituent",
    term: "Constituent",
    category: "Ingredients",
    definition:
      "One substance within a mixture. Fragrance oils and essential oils can contribute the same constituent, so their contributions may need to be added together.",
    research: "#practice/production",
  },
  {
    id: "ifra",
    term: "IFRA use category",
    category: "Ingredients",
    definition:
      "A product-use grouping in International Fragrance Association guidance. Fragrance limits depend on the intended use and the applicable documents.",
    research: "#practice/production",
  },
  {
    id: "anhydrous",
    term: "Anhydrous",
    category: "Ingredients",
    definition:
      "Formulated without added water. Oil-and-wax recipes here fit that description; it does not establish low microbial risk or shelf life.",
    research: "#balms",
  },
  {
    id: "natural-synthetic",
    term: "Natural and synthetic",
    category: "Ingredients",
    definition:
      "Natural materials are recovered from plant, animal, or mineral sources. Synthetic ingredients are made by synthesis. Ingredients made by converting biological starting materials are listed separately as transformed natural feedstocks.",
    research: "#practice/ingredients",
  },
  {
    id: "fatty-alcohol",
    term: "Fatty alcohol",
    category: "Ingredients",
    definition:
      "An ingredient such as cetyl or cetearyl alcohol, used to add texture and structure. These differ from ethanol, the alcohol in the spray recipe.",
    aliases: "thickener",
  },
  {
    id: "solubilizer",
    term: "Solubilizer",
    category: "Ingredients",
    definition:
      "An ingredient or blend that helps incorporate a small amount of oil, such as fragrance, into a water-based mixture.",
  },
  {
    id: "oxidation",
    term: "Oxidation",
    category: "Ingredients",
    definition:
      "Changes that can occur when oils or fragrance materials react with oxygen. They can affect odor and composition.",
    aliases: "rancidity rancid",
    research: "#practice/production",
  },
  {
    id: "stability",
    term: "Stability",
    category: "Ingredients",
    definition:
      "How well a product keeps its properties over time under specified storage conditions. Texture, separation, odor, and packaging are examples of things to observe.",
    research: "#practice/production",
  },
  {
    id: "batch",
    term: "Batch",
    category: "Weighing",
    definition:
      "One preparation made by weighing and mixing ingredients together. Record its actual weights, materials, and method.",
  },
  {
    id: "lot",
    term: "Material lot",
    category: "Weighing",
    definition:
      "The supplier’s identifier for a particular production group of an ingredient. Recording it helps trace differences between batches.",
  },
  {
    id: "tare",
    term: "Tare, gross, and net weight",
    category: "Weighing",
    definition:
      "Tare is the empty container’s weight; gross is the container plus contents; net is the contents alone.",
    example: "A 12 g jar weighing 42 g when filled contains 30 g of product.",
  },
  {
    id: "scale-increment",
    term: "Scale increment",
    category: "Weighing",
    definition:
      "The smallest step shown on the scale’s display. It does not tell you the scale’s accuracy or how small an amount it can weigh reliably.",
    aliases: "display resolution readability",
    research: "#practice/calculations",
  },
  {
    id: "minimum-weight",
    term: "Minimum weight",
    category: "Weighing",
    definition:
      "The smallest net amount the scale has been shown to weigh at a stated accuracy, under the documented conditions.",
    research: "#practice/comparisons",
  },
  {
    id: "rounding-bound",
    term: "Rounding bound",
    category: "Weighing",
    definition:
      "The largest percentage difference that rounding a target to the nearest display step could introduce. It covers rounding only.",
    research: "#practice/calculations",
  },
  {
    id: "yield",
    term: "Yield and transfer loss",
    category: "Weighing",
    definition:
      "Yield is the amount recovered from a batch. Transfer loss is product left on tools or in containers while moving and filling it.",
    aliases: "bulk recovered starting mass",
    research: "#practice/calculations",
  },
  {
    id: "retained-sample",
    term: "Retained sample",
    category: "Weighing",
    definition:
      "A portion kept for later observation or testing instead of filling sale containers.",
  },
  {
    id: "run",
    term: "Run and independent repeat",
    category: "Comparisons",
    definition:
      "A run is one freshly prepared test batch. An independent repeat starts again with new weighing and mixing; extra jars or readings from one batch are not independent repeats.",
    aliases: "replicate replication",
    research: "#practice/comparisons",
  },
  {
    id: "level",
    term: "Level",
    category: "Comparisons",
    definition: "An ingredient amount chosen for a comparison, such as 5%, 10%, or 15% oil.",
    aliases: "factor variable",
  },
  {
    id: "endpoint",
    term: "Endpoint and response",
    category: "Comparisons",
    definition:
      "The endpoint is what you measure; a response is one recorded result. Choose the measurement and unit before starting.",
    example: "Spread diameter is the endpoint; 32 mm is a response.",
  },
  {
    id: "seed",
    term: "Shuffle key (seed)",
    category: "Comparisons",
    definition:
      "Text used to reproduce the same shuffled preparation order and sample codes for the same plan.",
    aliases: "randomization random order run-order seed",
    research: "#practice/comparisons",
  },
  {
    id: "checkpoint",
    term: "Midpoint checkpoint",
    category: "Comparisons",
    definition:
      "A batch with both ingredients at their middle amounts, prepared at a planned point in the sequence. Comparing these batches can reveal changes during the experiment or behavior between the low and high settings.",
    research: "#practice/comparisons",
  },
  {
    id: "mean",
    term: "Mean",
    category: "Comparisons",
    definition: "The average: add the recorded values and divide by their number.",
    example: "Results of 20, 22, and 24 mm have a mean of 22 mm.",
  },
  {
    id: "sd",
    term: "Standard deviation (SD)",
    category: "Comparisons",
    definition:
      "A measure of how spread out the recorded values are around their mean. The site uses sample SD and needs at least two responses in a group to show it.",
    aliases: "variation variability whisker",
    research: "#practice/comparisons",
  },
  {
    id: "interaction",
    term: "Interaction",
    category: "Comparisons",
    definition:
      "When the effect of changing ingredient A differs depending on the amount of ingredient B. Here, both changes also change the balancing ingredient.",
    aliases: "difference of differences substitution effect",
    research: "#practice/comparisons",
  },
  {
    id: "descriptive",
    term: "Descriptive results",
    category: "Comparisons",
    definition:
      "Summaries of the batches entered here. They show patterns to investigate; they do not establish that a difference will hold for other batches or recipes.",
    research: "#practice/comparisons",
  },
  {
    id: "csv",
    term: "CSV spreadsheet",
    category: "Files",
    definition:
      "A text file that spreadsheet apps can open as rows and columns. Use it to review weights, notes, and results outside this site.",
  },
  {
    id: "json",
    term: "JSON backup",
    category: "Files",
    definition:
      "A structured file this site can import. A workspace backup contains all saved formulas, notes, batch records, and comparisons; unsaved drafts are excluded.",
    aliases: "export import archive local storage browser",
  },
] as const satisfies readonly GlossaryEntry[];

export type GlossaryTermId = (typeof glossary)[number]["id"];

export const glossaryBrowseDefaults = { search: "", category: "all" };
export function parseGlossaryBrowseState(value: unknown): typeof glossaryBrowseDefaults | null {
  if (!value || typeof value !== "object") return null;
  const state = value as Record<string, unknown>;
  if (
    typeof state.search !== "string" ||
    state.search.length > 300 ||
    typeof state.category !== "string" ||
    (state.category !== "all" &&
      !glossaryCategories.some((category) => category === state.category))
  )
    return null;
  return { search: state.search, category: state.category };
}

export function findGlossaryEntries(query: string, category: string = "all") {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return [...glossary]
    .filter((entry: GlossaryEntry) => {
      const text = [entry.term, entry.aliases, entry.definition, entry.example]
        .join(" ")
        .toLowerCase();
      return (
        (category === "all" || entry.category === category) &&
        words.every((word) => text.includes(word))
      );
    })
    .sort((a, b) => a.term.localeCompare(b.term));
}

export function glossaryLink(id: GlossaryTermId, label: string) {
  return `<a href="#glossary/${id}">${label}</a>`;
}
