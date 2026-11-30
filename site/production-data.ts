import type { Amounts, CosmeticPreset, Formula, Ingredient } from "./types.ts";
import { required } from "./dom.ts";
import type { ResearchSource } from "./types.ts";
import { ingredients, formulas } from "./data.ts";
import { normalize, recipeWeights } from "./model.ts";
import { lotions, balms, balmIngredients } from "./cosmetics-data.ts";

export const productionSources: ResearchSource[] = [
  {
    id: "nist-purchase-units",
    title: "NIST · customary mass and volume conversion factors",
    subtitle: "SP 811 Appendix B.8; weight ounces, pounds, and US fluid ounces",
    type: "Measurement reference",
    url: "https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8",
    limit:
      "Mass and volume entries inspected, with footnote 22 for the exact pound definition. The helper derives a weight ounce as one sixteenth of a pound and uses NIST’s rounded 29.57353 mL per US fluid ounce. These factors do not supply a material density; volume purchases require an entered value for the supplied grade.",
  },
  {
    id: "ifra-use",
    title: "IFRA · applying fragrance standards",
    subtitle: "Finished-product concentrations, natural complex substances, and supplier documents",
    type: "Industry standard guidance",
    url: "https://ifrafragrance.org/using-the-standards",
    limit:
      "Supplier declarations and IFRA-issued guidance are different documents. The calculator uses the limits you enter.",
  },
  {
    id: "ifra-categories",
    title: "IFRA · product-use categories",
    subtitle: "51st amendment guidance, including axillary, body, face, and hand uses",
    type: "Official guidance PDF",
    url: "https://d3t14p1xronwr0.cloudfront.net/docs/Standards-Documentation/ifra-51st-amendment-guidance-for-the-use-of-ifra-standards.pdf",
    limit:
      "Category definitions inspected. This named edition is a classification reference, not a claim that it is the latest applicable amendment. Verify current standards and implementation dates with the supplier.",
  },
  {
    id: "ifra-52-status",
    title: "IFRA · 52nd Amendment status",
    subtitle: "Post-consultation; final Standards notification expected January 2027",
    type: "Industry association update",
    url: "https://ifrafragrance.org/latest-updates/ifra-news/ifra-52nd-amendment-global-cosmetics-regulations-2026",
    limit:
      "IFRA's October 7, 2026 announcement forecasts final notification; it is not the final Standards text. Confirm the applicable edition, restrictions, and implementation dates with the supplier.",
  },
  {
    id: "eo-oxidation",
    title: "Dittmar & Schuttelaar · oxidized fragrance terpenes",
    subtitle: "Contact Dermatitis 2019 · DOI 10.1111/cod.13137",
    type: "Human patch-test study",
    url: "https://pure.rug.nl/ws/portalfiles/portal/78600809/Dittmar_et_al_2019_Contact_Dermatitis.pdf",
    limit:
      "Methods and results inspected: 821 patients referred with suspected allergic contact dermatitis. Positive reactions to the limonene and linalool hydroperoxide test preparations occurred in 9.4% and 11.7% respectively. These figures are specific to this referral group and test preparations.",
  },
  {
    id: "fda-allergens",
    title: "FDA · cosmetic allergens and claims",
    subtitle: "Fragrance, ingredient disclosure, and sensitivity claims",
    type: "Regulator guidance",
    url: "https://www.fda.gov/cosmetics/cosmetic-ingredients/allergens-cosmetics",
    limit:
      "No U.S. federal definition governs “hypoallergenic,” “fragrance-free,” or “for sensitive skin.” Ingredient review and finished-product evidence remain necessary.",
  },
  {
    id: "fda-gmp",
    title: "FDA · cosmetic manufacturing records",
    subtitle: "Guidance covering materials, equipment, production, testing, and traceability",
    type: "Production guidance",
    url: "https://www.fda.gov/cosmetics/cosmetics-guidance-documents/good-manufacturing-practice-gmp-guidelinesinspection-checklist-cosmetics",
    limit:
      "Production and recordkeeping sections used. This guidance contains historical registration references; use current MoCRA information for registration obligations, rather than those legacy sections.",
  },
  {
    id: "fda-mocra",
    title: "FDA · MoCRA overview",
    subtitle:
      "Safety substantiation, serious adverse events, and conditional small-business exemptions",
    type: "U.S. federal reference",
    url: "https://www.fda.gov/cosmetics/cosmetics-laws-regulations/modernization-cosmetics-regulation-act-2022-mocra",
    limit:
      "Overview of federal duties and conditional exemptions. Eligibility depends on the business and product types.",
  },
  {
    id: "mo-adulteration",
    title: "Missouri · RSMo 196.110",
    subtitle: "When a cosmetic is deemed adulterated",
    type: "Missouri statute",
    url: "https://revisor.mo.gov/main/OneSection.aspx?section=196.110",
    limit: "Covers harmful ingredients, insanitary conditions, decomposition, and containers.",
  },
  {
    id: "mo-labels",
    title: "Missouri · RSMo 196.115",
    subtitle: "When a cosmetic is deemed misbranded",
    type: "Missouri statute",
    url: "https://revisor.mo.gov/main/OneSection.aspx?section=196.115",
    limit:
      "Covers misleading labeling, business identification, contents declarations, and packaging.",
  },
  {
    id: "cosmos-materials",
    title: "COSMOS · approved raw-material database",
    subtitle: "Optional ingredient-policy reference for future certification research",
    type: "Certification-body reference",
    url: "https://www.cosmos-standard.org/en/databases/approved-raw-materials/",
    limit:
      "Non-exhaustive database; verification depends on exact manufacturer material and the current year. Approved raw materials do not automatically certify a finished product.",
  },
  {
    id: "aad-sensitive",
    title: "AAD · fragrance-free care and contact dermatitis",
    subtitle: "Dermatology guidance on fragrance-triggered reactions",
    type: "Clinical guidance",
    url: "https://www.aad.org/public/everyday-care/itchy-skin/rash/itchy-rash-contact-dermatitis",
    limit:
      "General clinical guidance, not a demonstration that a DIY formula is non-irritating or appropriate for every person with sensitive skin.",
  },
];

export const useCategories = [
  { id: "2", name: "Underarm deodorant · category 2" },
  { id: "5A", name: "Body lotion / body balm · category 5A" },
  { id: "5B", name: "Face moisturizer · category 5B" },
  { id: "5C", name: "Hand cream · category 5C" },
];

export function referenceFormulas() {
  return [
    ...formulas.map((f) => deodorantFormula(f.id, normalize(recipeWeights(f.id)))),
    ...lotions.map((f) => cosmeticFormula(f, "lotion")),
    ...balms.map((f) => cosmeticFormula(f, "balm")),
  ];
}
export function cosmeticFormula(
  reference: CosmeticPreset,
  category: "lotion" | "balm",
  percentages?: Amounts,
): Formula {
  const items: (Ingredient & { percent?: number })[] = reference.ingredients || balmIngredients;
  const p =
    percentages ||
    (category === "lotion"
      ? Object.fromEntries(items.map((i) => [i.id, required(i.percent)]))
      : reference.percentages);
  const method = [
    reference.process ||
      "Melt and mix the same beeswax and oil lots; record the temperatures and cooling procedure.",
    reference.basis && "Preset basis: " + reference.basis + ".",
    reference.original && "Source quantities: " + reference.original,
    reference.adaptation && "Preset adaptation: " + reference.adaptation,
    reference.constraints,
  ]
    .filter(Boolean)
    .join(" ");
  return {
    key: category + "-" + reference.id,
    libraryRef: null,
    name: reference.name,
    category,
    source: reference.source,
    method,
    items: items.map((i) => ({ ...i, percent: required(p)[i.id] })),
    replacement: "oil",
  };
}
export function deodorantFormula(id: string, p: Amounts, name?: string): Formula {
  const f = required(
    formulas.find((f) => f.id === id),
    "Unknown deodorant recipe",
  );
  return {
    key: "deodorant-" + id,
    libraryRef: null,
    name: name || f.name,
    category: "deodorant",
    source: f.source,
    method: [
      f.method,
      "Source quantities: " + f.original,
      "Preset notes: " + f.note,
      "Optional source scent is omitted.",
    ].join(" "),
    replacement: "coconut",
    items: ingredients.map((i) => ({
      id: i.id,
      catalogId: i.catalogId,
      name: i.name,
      color: i.color,
      role: i.group,
      phase: i.group === "powder" ? "Disperse powder" : "Carrier / structure",
      percent: required(p)[i.id],
    })),
  };
}

export const practiceFindings = [
  {
    tag: "PURCHASES / COSTS",
    title: "Price the supplied material using its net quantity.",
    text: "The purchase helper converts a delivered purchase cost into dollars per kilogram. Weight ounces and US fluid ounces use different conversions; a volume purchase also needs the supplied material’s density. Stock solutions are priced as purchased, including their carrier, rather than by active-ingredient mass.",
    limit:
      "The density is entered from supplier information or measurement; it is not predicted from an ingredient name. Packaging weight is excluded from the net quantity. A calculated unit price is retained with the purchase calculation in batch notes; labor, testing, and other expenses stay in the cost worksheet.",
    refs: ["nist-purchase-units"],
  },
  {
    tag: "SENSITIVE-SKIN PRODUCT DEVELOPMENT",
    title: "Keep the fragrance-free reference distinct.",
    text: "AAD advises fragrance-free care when fragrance triggers contact dermatitis. An essential-oil variant introduces additional exposures, even if its smell is faint. Keep its formula version and batch record separate from the fragrance-free baseline.",
    limit:
      "“Mild,” “natural,” and “for sensitive skin” do not establish tolerance. Validate claims against the finished product; a home spot check does not substantiate a business-wide sensitivity claim.",
    refs: ["aad-sensitive", "fda-allergens", "aad-test"],
  },
  {
    tag: "HUMAN STUDY / ABSTRACT",
    title: "Oxidation matters for fragrance storage.",
    text: "A study of 821 referred patients found positive patch tests to limonene and linalool hydroperoxides in 9.4% and 11.7%, respectively. These oxidation products are relevant fragrance sensitizers.",
    limit:
      "This was a selected clinical population, not a consumer-incidence study. Record supplier lot, opening date, storage instructions, and discard/retest guidance; no shelf-life prediction is made here.",
    refs: ["eo-oxidation", "fda-shelf"],
  },
  {
    tag: "FRAGRANCE LIMITS / ARITHMETIC",
    title: "Check fragrance materials and shared constituents.",
    text: "IFRA restrictions concern concentrations in the finished consumer product. Fragrance oils and essential oils can contribute the same restricted constituents. The workspace sums the entered contributions and identifies category or documentation gaps.",
    limit:
      "No generic safe dilution is supplied. Phototoxicity, sensitization, specifications, other sources of a constituent, and regional rules may require additional assessment. Raw-material declarations differ from fragrance-mixture certificates.",
    refs: ["ifra-use", "ifra-categories", "ifra-52-status"],
  },
  {
    tag: "INGREDIENT POLICY",
    title: "Define your natural-product policy in writing.",
    text: "An ingredient policy can document what “natural” means for this business. Record each ingredient’s identity, source, processing, purpose, and supplier evidence. FDA has no regulatory definition of “natural” in cosmetic labeling; safety and truthful labeling obligations still apply.",
    limit:
      "COSMOS approval applies to a specific manufacturer’s material. Finished-product certification is a separate process.",
    refs: ["fda", "cosmos-materials", "iso-preservation"],
  },
  {
    tag: "HAND PRODUCTION / RECORDS",
    title: "Make the process repeatable before enlarging a batch.",
    text: "FDA production guidance covers documented formulas, material lots and quantities, equipment, processing, filling, and testing. Record a method version, tool, mixing duration, addition temperatures, and cooling history alongside weights.",
    limit:
      "Hand stirring and an immersion blender provide different mixing conditions. A scaled recipe alone does not establish that a larger emulsion will perform the same way. Qualify the process and packaging together.",
    refs: ["fda-gmp", "lotion-nf", "lotion-scg"],
  },
  {
    tag: "PRESERVATION / FINISHED PRODUCT",
    title: "Assess each final formula and package.",
    text: "Water-containing lotions need effective microbial protection for the finished formula and package. This usually requires a suitable preservative system; a preservative-free route needs a documented finished-product low-microbial-risk assessment. Essential-oil changes, pH adjustments, botanical additions, and packaging can change the assessment. ISO 11930 addresses antimicrobial protection; ISO 29621 addresses low-risk assessment.",
    limit:
      "Essential oils or an antioxidant are not treated as preservation substitutes in the tools. The oil-and-wax balm references contain no added water; that fact alone does not establish a storage period.",
    refs: ["iso-preservation", "iso-low-risk", "fda-micro"],
  },
  {
    tag: "U.S. FEDERAL",
    title: "Small-business exemptions are conditional.",
    text: "FDA describes exemptions from certain GMP, registration, and listing requirements for qualifying small businesses. Safety-substantiation duties remain relevant. Responsible persons must report serious cosmetic adverse events to FDA within 15 business days.",
    limit:
      "Check eligibility against current FDA guidance. Keep safety evidence and a process for handling complaints.",
    refs: ["fda-mocra"],
  },
  {
    tag: "MISSOURI / U.S.",
    title: "Recordkeeping and truthful quantities matter locally.",
    text: "RSMo 196.110 addresses harmful or contaminated cosmetics and insanitary manufacture or storage. RSMo 196.115 addresses misleading labels and packaging, business identification, and accurate contents declarations.",
    limit:
      "The fill log compares measurements with your chosen target. Local licensing and labeling requirements need a separate review.",
    refs: ["mo-adulteration", "mo-labels", "fda"],
  },
];
