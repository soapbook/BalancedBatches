import type { LotionPreset, BalmPreset, Ingredient, ResearchSource } from "./types.ts";
export const cosmeticSources: ResearchSource[] = [
  {
    id: "lotion-nf",
    title: "Humblebee & Me · five-ingredient lotion",
    subtitle: "Marie Rayma · June 3, 2020 · published mass percentages",
    type: "Author formulation",
    url: "https://www.humblebeeandme.com/super-simple-moisturizing-lotion/",
    limit:
      "Formula and process inspected. No challenge-test results or comparative clinical trial supplied; substitutions require new assessment.",
  },
  {
    id: "lotion-scg",
    title: "Humblebee & Me · Ritamulse lotion",
    subtitle: "Published percentages, stock-solution strength, and pH procedure",
    type: "Author formulation",
    url: "https://www.humblebeeandme.com/super-simple-natural-lotion/",
    limit:
      "The source reports its expected pH range. Measure the example’s actual pH. The source supplies no finished-formula preservation validation.",
  },
  {
    id: "wax-study",
    title: "Humblebee & Me · beeswax/oil experiment",
    subtitle: "Marie Rayma · February 9, 2014 · eight gravimetric mixtures",
    type: "Material experiment",
    url: "https://www.humblebeeandme.com/a-quick-guide-to-beeswax-liquid-oil-ratios/",
    limit:
      "One author, pomace olive oil, about 20°C, subjective texture observations. Not a clinical trial or a measured melting-point study.",
  },
  {
    id: "emollient-rct",
    title: "Vaillant et al. · glycerol and petrolatum",
    subtitle: "J Cosmetic Dermatology 2020; online 2019 · DOI 10.1111/jocd.13163",
    type: "Human trial",
    url: "https://pubmed.ncbi.nlm.nih.gov/31532576/",
    limit:
      "Abstract inspected: 51 adults, four-arm crossover, 12-hour measurements. Industry funding and affiliation reported. Full formula/protocol not independently inspected.",
  },
  {
    id: "oil-study",
    title: "Danby et al. · olive and sunflower oils",
    subtitle: "Pediatric Dermatology 2013 · DOI 10.1111/j.1525-1470.2012.01865.x",
    type: "Human study",
    url: "https://pubmed.ncbi.nlm.nih.gov/22995032/",
    limit:
      "Primary paper inspected. Nineteen adults in two cohorts; neat oils, not these balms, and no infant participants.",
  },
  {
    id: "oil-paper",
    title: "Danby et al. · publisher record",
    subtitle: "Pediatric Dermatology · Wiley",
    type: "Primary paper",
    url: "https://doi.org/10.1111/j.1525-1470.2012.01865.x",
    limit:
      "The primary paper concerns two studies in adults. Publisher access may require a subscription.",
  },
  {
    id: "geogard",
    title: "Arxada · Geogard ECT technical listing",
    subtitle: "Manufacturer listing hosted on Knowde",
    type: "Manufacturer data",
    url: "https://www.knowde.com/stores/arxada/products/geogard-ect",
    limit:
      "Lists 0.6–1.0% use and pH 3–8. Supplier compatibility ranges do not prove preservation of a new formulation.",
  },
  {
    id: "iso-preservation",
    title: "ISO 11930:2019 · antimicrobial protection",
    subtitle: "Official public scope of the preservation-evaluation standard",
    type: "Standard scope",
    url: "https://www.iso.org/standard/75058.html",
    limit: "Public scope available; the full test protocol is paywalled.",
  },
  {
    id: "iso-low-risk",
    title: "ISO 29621:2017 · low microbial risk",
    subtitle: "Official public scope of the risk-assessment standard",
    type: "Standard scope",
    url: "https://www.iso.org/standard/68310.html",
    limit:
      "Public abstract inspected. Low risk depends on assessment of the finished product and intended use; the ingredient list alone does not establish it.",
  },
  {
    id: "fda-shelf",
    title: "FDA · cosmetic shelf life",
    subtitle: "Storage, separation, preservative deterioration, and contamination",
    type: "Independent guidance",
    url: "https://www.fda.gov/cosmetics/cosmetics-labeling/shelf-life-and-expiration-dating-cosmetics",
    limit: "General guidance on storage changes and expiration dating.",
  },
  {
    id: "lotion-easy-scg",
    title: "Humblebee & Me · beginner Ritamulse / sodium lactate lotion",
    subtitle: "Marie Rayma · September 5, 2022 · mass percentages and 60% stock identity",
    type: "Author formulation",
    url: "https://www.humblebeeandme.com/easy-natural-lotion-for-beginners/",
    limit:
      "The author describes a diluted pH test. Current supplier compatibility ranges and finished-formula preservation remain unverified.",
  },
  {
    id: "lotion-rich-nf",
    title: "Humblebee & Me · emulsified body butter",
    subtitle: "Marie Rayma · published mass percentages and unscented substitution",
    type: "Author formulation",
    url: "https://www.humblebeeandme.com/easy-emulsified-body-butter/",
    limit:
      "This is a source for comparison. Clinical, challenge-test, and stability results were not supplied.",
  },
  {
    id: "balm-cocoa-bar",
    title: "Bramble Berry · cocoa / almond lotion bar",
    subtitle: "Heart Lotion Bars project · 6.4 : 4.8 : 4.8 weight-ounce base",
    type: "Supplier recipe",
    url: "https://www.brambleberry.com/projects/body-care/lotions-and-butters/heart-lotion-bars-project/PS000035.html",
    limit:
      "The preset omits fragrance and petals. Percentages use the remaining 16 weight ounces. No skin-benefit or melting tests were supplied.",
  },
  {
    id: "balm-whipped-shea",
    title: "Humblebee & Me · two-ingredient whipped shea butter",
    subtitle: "Marie Rayma · January 16, 2023 · room-temperature texture observations",
    type: "Author formulation",
    url: "https://www.humblebeeandme.com/perfectly-pillowy-whipped-shea-butter/",
    limit:
      "Author observations concern indoor temperatures around 23°C and 19°C. Transport, shelf-life, microbial quality, and tolerance tests were not supplied.",
  },
];

export const lotions: LotionPreset[] = [
  {
    id: "nf",
    name: "Emulsifying Wax NF / CCT",
    source: "lotion-nf",
    basis: "Project calculation example",
    summary: "A five-ingredient lotion with 10% liquid oil.",
    ingredients: [
      {
        id: "water",
        catalogId: "water",
        name: "Distilled water",
        percent: 81.5,
        role: "Water",
        phase: "Heated water",
        color: "#589acb",
      },
      {
        id: "glycerin",
        catalogId: "glycerin",
        name: "Glycerin",
        percent: 5,
        role: "Humectant",
        phase: "Heated water",
        color: "#279d96",
      },
      {
        id: "emulsifier",
        catalogId: "nf",
        name: "Emulsifying Wax NF",
        percent: 3,
        role: "Emulsifier",
        phase: "Heated oil",
        color: "#a181cc",
      },
      {
        id: "oil",
        catalogId: "cct",
        name: "Fractionated coconut oil (CCT)",
        percent: 10,
        role: "Oil",
        phase: "Heated oil",
        color: "#e2a143",
      },
      {
        id: "preservative",
        catalogId: "lgp",
        name: "Liquid Germall Plus",
        percent: 0.5,
        role: "Preservative blend",
        phase: "Cool down",
        color: "#c96398",
      },
    ],
    process:
      "Track water loss before combining phases. Check the linked method and supplier instructions for preservative addition.",
    constraints:
      "Keep the named emulsifier and preservative. Beeswax serves a different function and cannot replace Emulsifying Wax NF.",
  },
  {
    id: "scg",
    name: "Ritamulse SCG / sunflower oil",
    source: "lotion-scg",
    basis: "Project calculation example",
    summary: "A sunflower-oil lotion. Its pH-adjusting solution stays fixed.",
    ingredients: [
      {
        id: "water",
        catalogId: "water",
        name: "Distilled water",
        percent: 70.5,
        role: "Water",
        phase: "Heated water",
        color: "#589acb",
      },
      {
        id: "glycerin",
        catalogId: "glycerin",
        name: "Glycerin",
        percent: 8,
        role: "Humectant",
        phase: "Heated water",
        color: "#279d96",
      },
      {
        id: "arginine",
        catalogId: "arginine-stock",
        name: "10% L-arginine stock solution",
        percent: 1,
        role: "pH stock solution",
        phase: "Heated water",
        color: "#a1a4b7",
      },
      {
        id: "emulsifier",
        catalogId: "scg",
        name: "Ritamulse SCG",
        percent: 4.5,
        role: "Emulsifier",
        phase: "Heated oil",
        color: "#a181cc",
      },
      {
        id: "oil",
        catalogId: "sunflower",
        name: "Sunflower seed oil",
        percent: 15,
        role: "Oil",
        phase: "Heated oil",
        color: "#e2a143",
      },
      {
        id: "preservative",
        catalogId: "ect",
        name: "Geogard ECT",
        percent: 1,
        role: "Preservative blend",
        phase: "Cool down",
        color: "#c96398",
      },
    ],
    process:
      "Track water loss before combining phases. Consult the linked reference for its sample preparation method and measure actual pH.",
    constraints:
      "The fixed arginine input is a stock solution. The calculator retains the cited 25% heated-oil cap. The sample quantities cannot predict final pH.",
  },
  {
    id: "easy-scg",
    name: "Ritamulse / MCT / sodium lactate",
    source: "lotion-easy-scg",
    basis: "Project calculation example",
    summary: "A lotion with sodium lactate to help hold moisture.",
    ingredients: [
      {
        id: "water",
        catalogId: "water",
        name: "Distilled water",
        percent: 75,
        role: "Water",
        phase: "Heated water",
        color: "#589acb",
      },
      {
        id: "lactate",
        catalogId: "lactate-stock",
        name: "60% sodium lactate solution",
        percent: 4,
        role: "Humectant stock solution",
        phase: "Heated water",
        color: "#a1a4b7",
      },
      {
        id: "emulsifier",
        catalogId: "scg",
        name: "Ritamulse SCG",
        percent: 5,
        role: "Emulsifier",
        phase: "Heated oil",
        color: "#a181cc",
      },
      {
        id: "oil",
        catalogId: "cct",
        name: "Caprylic/capric triglyceride (MCT)",
        percent: 15,
        role: "Oil",
        phase: "Heated oil",
        color: "#e2a143",
      },
      {
        id: "preservative",
        catalogId: "k903",
        name: "Euxyl k 903",
        percent: 1,
        role: "Preservative blend",
        phase: "Cool down",
        color: "#c96398",
      },
    ],
    process:
      "Track the heated water and oil phases separately and record measured pH. See the linked reference for its method.",
    constraints:
      "Sodium lactate is entered as a stock solution and stays fixed. The calculator retains the cited 1:3–5 emulsifier-to-emollients ratio check. Euxyl k 903 supplier ranges remain unverified.",
  },
  {
    id: "rich-nf",
    name: "Apricot / shea / cetyl body cream",
    source: "lotion-rich-nf",
    basis: "Project calculation example",
    summary: "A shea-butter cream thickened with cetyl alcohol.",
    ingredients: [
      {
        id: "water",
        catalogId: "water",
        name: "Distilled water",
        percent: 64.5,
        role: "Water",
        phase: "Heated water",
        color: "#589acb",
      },
      {
        id: "glycerin",
        catalogId: "glycerin",
        name: "Glycerin",
        percent: 8,
        role: "Humectant",
        phase: "Heated water",
        color: "#279d96",
      },
      {
        id: "emulsifier",
        catalogId: "nf",
        name: "Emulsifying Wax NF",
        percent: 4,
        role: "Emulsifier",
        phase: "Heated oil",
        color: "#a181cc",
      },
      {
        id: "oil",
        catalogId: "apricot",
        name: "Apricot kernel oil",
        percent: 13,
        role: "Oil",
        phase: "Heated oil",
        color: "#e2a143",
      },
      {
        id: "butter",
        catalogId: "shea",
        name: "Refined shea butter",
        percent: 7,
        role: "Butter",
        phase: "Heated oil",
        color: "#e4cc9d",
      },
      {
        id: "cetyl",
        catalogId: "cetyl",
        name: "Cetyl alcohol",
        percent: 3,
        role: "Fatty thickener",
        phase: "Heated oil",
        color: "#be7b30",
      },
      {
        id: "preservative",
        catalogId: "lgp",
        name: "Liquid Germall Plus",
        percent: 0.5,
        role: "Preservative blend",
        phase: "Cool down",
        color: "#c96398",
      },
    ],
    process:
      "Record water loss, mixing, measured pH, cooling, and package behavior. See the linked reference for its method.",
    constraints: "Include the fixed shea butter and cetyl alcohol in the heated oil phase.",
  },
];

export const balmIngredients: Ingredient[] = [
  {
    id: "oil",
    catalogId: "sunflower",
    name: "Sunflower seed oil",
    role: "Liquid oil",
    phase: "Melt and mix",
    color: "#e2a143",
  },
  {
    id: "wax",
    catalogId: "beeswax",
    name: "Beeswax",
    role: "Wax",
    phase: "Melt and mix",
    color: "#be7b30",
  },
  {
    id: "butter",
    catalogId: "shea",
    name: "Shea butter",
    role: "Butter",
    phase: "Melt and mix",
    color: "#e4cc9d",
  },
];
export const balms: BalmPreset[] = [
  {
    id: "wax3",
    name: "Beeswax : sunflower oil 1 : 3",
    source: "wax-study",
    percentages: { wax: 25, oil: 75, butter: 0 },
    basis: "Project calculation example",
    observation: "A project-selected mixture with the highest wax fraction in this comparison.",
  },
  {
    id: "wax4",
    name: "Beeswax : sunflower oil 1 : 4",
    source: "wax-study",
    percentages: { wax: 20, oil: 80, butter: 0 },
    basis: "Project calculation example",
    observation: "A project-selected midpoint for comparing wax levels.",
  },
  {
    id: "wax6",
    name: "Beeswax : sunflower oil 1 : 6",
    source: "wax-study",
    percentages: { wax: 100 / 7, oil: 600 / 7, butter: 0 },
    basis: "Project calculation example",
    observation: "A project-selected mixture with the lowest wax fraction in this comparison.",
  },
  {
    id: "cocoa-bar",
    name: "Cocoa / almond lotion bar base",
    source: "balm-cocoa-bar",
    basis: "Adapted base",
    percentages: { oil: 40, wax: 30, butter: 30 },
    ingredients: [
      { ...balmIngredients[0], catalogId: "almond", name: "Sweet almond oil" },
      { ...balmIngredients[1], catalogId: "beeswax", name: "White beeswax" },
      { ...balmIngredients[2], catalogId: "cocoa", name: "Cocoa butter" },
    ],
    original:
      "Base weight ounces: sweet almond oil 6.4, white beeswax 4.8, cocoa butter 4.8. Source also adds fragrance and petals.",
    adaptation:
      "Normalize the 16 weight-ounce base without fragrance or petals. It is 40% almond oil, 30% wax and 30% cocoa butter.",
    process:
      "See the linked supplier method for preparation and cooling. Record the cooling conditions when comparing bars.",
    observation: "Wax, liquid oil, and firm butter for comparing solid bars.",
    constraints:
      "The base omits fragrance and petals from the original. Cocoa butter and shea have different crystallization behavior; use the named butter when reproducing this recipe.",
  },
  ...[
    { id: "whipped40", butter: 45, oil: 55 },
    { id: "whipped35", butter: 50, oil: 50 },
  ].map((r) => ({
    id: r.id,
    name: `Whipped shea / apricot ${r.butter} : ${r.oil}`,
    source: "balm-whipped-shea",
    basis: "Project calculation example",
    percentages: { oil: r.oil, wax: 0, butter: r.butter },
    ingredients: [
      { ...balmIngredients[0], catalogId: "apricot", name: "Apricot kernel oil" },
      { ...balmIngredients[1] },
      { ...balmIngredients[2], catalogId: "shea", name: "Refined shea butter" },
    ],
    process:
      "Track the cooling and whipping stages. Record room temperature and the time between whipping and checking texture.",
    observation: "An example for comparing whipped butter without added wax.",
    constraints:
      "Room temperature and whipping history affect texture. See the linked author’s recipe for their original formula and method.",
  })),
];

export const lotionEvidence = [
  {
    tag: "CONCLUSION / TARGETED REVIEW",
    title: "Different structures need different comparisons.",
    finding:
      "The recipes use different emulsifiers, preservatives, stock solutions, and fatty thickeners. Compare composition first, then record separation, spread, and pH under consistent conditions.",
    limit: "No trial directly comparing these finished lotions was found in the targeted review.",
    refs: ["lotion-nf", "lotion-scg"],
  },
  {
    tag: "HUMAN TRIAL / ABSTRACT",
    title: "Hydration and water loss are separate outcomes.",
    finding:
      "A randomized, double-blind crossover study in 51 adults with dry skin compared a cream, its vehicle, and glycerol- or petrolatum-containing variants. Over 12 hours, the complete cream improved hydration and reduced water loss relative to relevant controls.",
    limit:
      "Short-term forearm measurements; industry involvement. This supports measuring both outcomes, not assigning predicted hydration scores to these DIY lotions.",
    refs: ["emollient-rct"],
  },
  {
    tag: "FORMULATION AUDIT",
    title: "Name the denominator in an emulsifier ratio.",
    finding:
      "For example, 4% emulsifier with 12% oil is a 1:3 ratio to oil alone, or 25% of their combined phase.",
    limit:
      "If butter or fatty thickeners are also in that phase, include them in the denominator for the full phase.",
    refs: ["lotion-nf", "lotion-scg"],
  },
  {
    tag: "PRESERVATION / GUIDANCE",
    title: "A preservative percentage does not establish shelf life.",
    finding:
      "FDA identifies water, materials, and handling as contamination routes. ISO 11930 describes evaluation of antimicrobial protection. Geogard ECT’s manufacturer lists 0.6–1.0% use and pH 3–8.",
    limit:
      "Preservative concentrations stay fixed when you adjust oil or glycerin. It does not test compatibility, microbial protection, or storage duration.",
    refs: ["fda-micro", "iso-preservation", "geogard", "fda-shelf"],
  },
];
export const balmEvidence = [
  {
    tag: "MATERIAL EXPERIMENT",
    title: "Wax fraction is a useful first texture variable.",
    finding:
      "The linked experiment used weighed beeswax and pomace olive oil. The calculator uses sunflower oil in its own wax comparisons.",
    limit:
      "Subjective observations from one author. Oil identity, wax grade, temperature, and cooling history can change the result. The comparison used wax and oil, rather than finished balm products.",
    refs: ["wax-study"],
  },
  {
    tag: "HUMAN STUDY / PRIMARY PAPER",
    title: "Plant oils should not be treated as equivalent.",
    finding:
      "Danby et al. studied 19 adults in two forearm-controlled cohorts. Repeated neat olive-oil treatment reduced skin-barrier integrity; the studied sunflower oil preserved integrity and improved hydration.",
    limit:
      "Four- to five-week adult studies, specified oil compositions, and neat oils. These findings do not establish the effects of a waxed balm or every sunflower-oil grade, and did not test infants.",
    refs: ["oil-study", "oil-paper"],
  },
  {
    tag: "RESEARCH INTERPRETATION",
    title: "A balm changes the experiment’s questions.",
    finding:
      "These mixtures contain no added water. Compare structure, spread, oil release, and changes with temperature. Hydration and water loss are separate measurements.",
    limit: "Texture observations alone do not establish a skin-barrier benefit.",
    refs: ["emollient-rct"],
  },
  {
    tag: "MICROBIAL RISK / GUIDANCE",
    title: "No added water is a formulation fact, not a risk assessment.",
    finding:
      "ISO 29621 bases low microbial risk on the finished product and intended use. FDA discusses contamination during handling and changes during storage.",
    limit:
      "Wet fingers, water-containing additions, and package use change the assessment. Rancidity and microbial spoilage are different failure modes; visual inspection cannot validate storage life.",
    refs: ["iso-low-risk", "fda-micro", "fda-shelf"],
  },
];
