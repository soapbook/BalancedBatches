import type { ResearchSource } from "./types.ts";

export const ingredientGoals = {
  spread: "Spread & glide",
  structure: "Body & firmness",
  lowOdor: "Low scent & color",
  moisture: "Moisture comparisons",
} as const;

export interface IngredientUse {
  goals: (keyof typeof ingredientGoals)[];
  cases: { name: string; reason: string }[];
  evidence: {
    kind: "Human study" | "Laboratory study" | "Supplier data" | "Recipe observation";
    finding: string;
    refs: string[];
  }[];
  trial: string;
}

export const oilUseSources: ResearchSource[] = [
  {
    id: "coconut-mineral-trial",
    title: "Agero & Verallo-Rowell · coconut versus mineral oil",
    subtitle: "Dermatitis 2004 · DOI 10.2310/6620.2004.04006",
    type: "Human trial",
    url: "https://pubmed.ncbi.nlm.nih.gov/15724344/",
    limit:
      "Abstract inspected: 34 participants with mild to moderate dry skin, negative initial patch tests, oils applied to legs twice daily for two weeks. Not a trial of formulated lotions, deodorants, or every coconut-oil grade.",
  },
  {
    id: "oil-emollient-screen",
    title: "Spaulding & Baki · emollient screening and cosmetic substitutions",
    subtitle: "International Journal of Cosmetic Science 2026; online 2025 · DOI 10.1111/ics.70020",
    type: "Laboratory formulation study",
    url: "https://onlinelibrary.wiley.com/doi/full/10.1111/ics.70020",
    limit:
      "Primary full text inspected, including Tables 2, 5, and 7. Apricot, jojoba, and mineral oils were screened instrumentally; jojoba was selected for the finished cream. Apricot screening is not an apricot-cream trial. No clinical sensitive-skin comparison or life-cycle assessment.",
  },
  {
    id: "coconut-hallstar",
    title: "Hallstar · virgin organic coconut oil",
    subtitle: "VOCO grade: emollient function, semi-solid texture, and 22–26°C melting range",
    type: "Manufacturer data",
    url: "https://www.hallstarbeauty.com/product/biochemica-coconut-oil-virgin-organic/",
    limit:
      "Physical properties and natural aroma for this grade; not a finished-product melting point or evidence of deodorant odor control.",
  },
  {
    id: "shea-hallstar",
    title: "Hallstar · refined shea butter",
    subtitle: "Low-odor grade for lotions, creams, and balms",
    type: "Manufacturer data",
    url: "https://www.hallstarbeauty.com/products/biochemica-shea-butter/",
    limit:
      "Supplier descriptions distinguish refined, natural, organic, and high-melting grades. Texture and scent guidance used; therapeutic and sun-protection claims not adopted.",
  },
  {
    id: "cocoa-hallstar",
    title: "Hallstar · refined cocoa butter",
    subtitle: "Relatively hard, deodorized butter for body care",
    type: "Manufacturer data",
    url: "https://www.hallstarbeauty.com/product/biochemica-cocoa-butter-refined/",
    limit:
      "Supplier description supports bodying, emolliency, and reduced odor. The page's grade-specific properties do not predict the finished balm's transport stability.",
  },
  {
    id: "almond-croda",
    title: "Croda · Cropure Almond",
    subtitle: "Sweet almond oil for spreading in creams, lotions, and bath oils",
    type: "Manufacturer data",
    url: "https://www.crodabeauty.com/en-gb/products/product/226-cropure_1_almond",
    limit:
      "Applications and sensory description for a highly purified grade. Does not establish a clinical sensitive-skin advantage or equivalence with unrefined almond oil.",
  },
  {
    id: "cct-croda",
    title: "Croda · Crodamol GTCC",
    subtitle: "Liquid CCT grade with low color and odor",
    type: "Manufacturer data",
    url: "https://www.crodabeauty.com/en-gb/products/product/765-crodamol_1_gtcc",
    limit:
      "Product page inspected. Describes this grade, not all oils sold as MCT or fractionated coconut oil.",
  },
  {
    id: "cct-croda-route",
    title: "Croda · GTCC composition overview",
    subtitle: "Fully saturated C8/C10 triglyceride from coconut or palm feedstocks",
    type: "Manufacturer data",
    url: "https://www.crodabeauty.com/en-gb/resources/technical-library/resource-finder/resource/8403-crodamol-gtcc",
    limit:
      "Public overview inspected; the full data-sheet download requires login. No quantitative shelf-life or universal dose inferred.",
  },
  {
    id: "hallstar-oil-examples",
    title: "Hallstar · squalane, jojoba, and dimethicone formulation examples",
    subtitle: "Lovely Pink booklet, November 2022 · ingredient functions and methods",
    type: "Manufacturer formulations",
    url: "https://www.hallstarbeauty.com/webfoo/wp-content/uploads/Lovely-Pink.pdf",
    limit:
      "Formulation tables inspected: squalane appears as an emollient in a cream and a biphasic product, jojoba in both, and 5 cSt dimethicone in a cream. Mechanical mixing and complete systems are specified. These examples do not isolate each oil's benefit or identify the squalane feedstock.",
  },
];

/** Use cases are formulation choices; evidence retains its material and study context. */
export const ingredientUses: Record<string, IngredientUse> = {
  mango: {
    goals: ["structure", "lowOdor"],
    cases: [
      { name: "Body balms", reason: "Adds a semi-solid fat for body and spread." },
      {
        name: "Fragrance-free creams",
        reason: "A refined butter to compare with shea; check its own scent.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Hallstar lists the Ultra grade for balms, creams, and lotions, with a 34–42°C material melting range and slight fatty odor.",
        refs: ["mango-hallstar"],
      },
    ],
    trial:
      "Compare equal-weight shea/mango replacements at fixed total butter, wax, and cooling method. Record texture after the same resting time.",
  },
  castor: {
    goals: ["spread"],
    cases: [
      {
        name: "Lip balms & oil blends",
        reason: "Adds a thicker liquid-oil component to compare with lighter carriers.",
      },
      {
        name: "Powder-carrying blends",
        reason:
          "Try it as a partial carrier change and observe settling; this is a project trial idea.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Croda describes cold-expressed castor oil as a viscous, slightly scented liquid. Koster Keunen uses it with other oils and waxes in a lip-oil example.",
        refs: ["castor-croda", "castor-koster-formula"],
      },
    ],
    trial:
      "Replace part of a lighter oil by equal weight. Compare spread and tack at fixed wax content; for powder blends, also record settling over time.",
  },
  coconut: {
    goals: ["structure", "moisture"],
    cases: [
      {
        name: "Deodorant pastes",
        reason: "Carries powders and gives a soft base that melts during application.",
      },
      {
        name: "Body balms",
        reason: "Adds emolliency and some body when cool; warmth can turn it liquid.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Hallstar's virgin grade melts at 22–26°C and retains a coconut scent. Its texture changes near room temperature.",
        refs: ["coconut-hallstar"],
      },
      {
        kind: "Human study",
        finding:
          "In a two-week trial with 34 participants, virgin coconut and mineral oils both improved dry-skin hydration, with comparable results. These were oils applied alone.",
        refs: ["coconut-mineral-trial"],
      },
    ],
    trial:
      "Replace part of coconut oil with CCT at equal weight. Keep powders and wax fixed; compare firmness and oil separation at recorded cool and warm temperatures.",
  },
  shea: {
    goals: ["structure", "lowOdor"],
    cases: [
      {
        name: "Body butters & balms",
        reason: "Adds a creamy, semi-solid base instead of relying entirely on wax for body.",
      },
      {
        name: "Richer lotions",
        reason:
          "Contributes butter to the oil phase; refined grades reduce the ingredient's own scent.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Hallstar describes refined shea as a smooth, low-odor butter for creams and balms. Its high-melting shea is a separate grade.",
        refs: ["shea-hallstar"],
      },
      {
        kind: "Recipe observation",
        finding:
          "The whipped-butter reference combines shea and liquid oil. Its indoor texture observations do not establish warm-shipping performance.",
        refs: ["balm-whipped-shea"],
      },
    ],
    trial:
      "Swap part of shea for cocoa butter while holding liquid oil constant. Use the same cooling method; compare scoopability and graininess after several days.",
  },
  olive: {
    goals: ["spread"],
    cases: [
      {
        name: "Wax balms",
        reason:
          "Supplies the liquid portion of a wax-and-oil base; the reference ratios use pomace oil.",
      },
      {
        name: "Oil substitution trials",
        reason: "Provides a familiar liquid-oil baseline for comparing spread and residue.",
      },
    ],
    evidence: [
      {
        kind: "Recipe observation",
        finding:
          "One author varied beeswax with pomace olive oil and observed texture near 20°C. The observations support a starting comparison, not a universal wax ratio.",
        refs: ["wax-study"],
      },
      {
        kind: "Human study",
        finding:
          "In a study of 19 adults, repeated neat olive-oil use impaired barrier measures and caused mild redness. That oil and application differ from pomace oil in a balm.",
        refs: ["oil-study"],
      },
    ],
    trial:
      "Make matching wax balms with pomace olive and sunflower oils. Compare spread, residue, and firmness; do not interpret feel as a skin-barrier measurement.",
  },
  sunflower: {
    goals: ["spread", "moisture"],
    cases: [
      {
        name: "Lotion oil phases",
        reason:
          "Adds liquid emollient oil; the Ritamulse reference provides a concrete starting formula.",
      },
      {
        name: "Balm oil blends",
        reason:
          "Offers a triglyceride-oil alternative to olive or apricot for comparing application feel.",
      },
    ],
    evidence: [
      {
        kind: "Human study",
        finding:
          "The 19-adult olive/sunflower study found maintained barrier integrity and improved hydration with the tested sunflower oil. It does not validate high-oleic grades or finished lotions.",
        refs: ["oil-study"],
      },
      {
        kind: "Recipe observation",
        finding:
          "A source lotion uses sunflower oil with Ritamulse SCG. Its emulsifier and heated-phase constraints travel with that recipe.",
        refs: ["lotion-scg"],
      },
    ],
    trial:
      "Compare sunflower and apricot at the same lotion oil percentage. Record the sunflower fatty-acid grade; keep emulsifier, preservation, and mixing fixed.",
  },
  almond: {
    goals: ["spread"],
    cases: [
      {
        name: "Lotions & body oils",
        reason:
          "Adds a spreading liquid emollient; useful when application glide is the variable to study.",
      },
      {
        name: "Cocoa-butter bars",
        reason: "Softens the solid-fat base and helps it spread; used in the source bar recipe.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Croda lists spreading and skin conditioning for its purified almond grade in creams, lotions, and bath oils. This is supplier sensory guidance.",
        refs: ["almond-croda"],
      },
      {
        kind: "Recipe observation",
        finding:
          "The cocoa-bar recipe pairs cocoa butter with sweet almond oil; it is a formulation example rather than a skin-tolerance trial.",
        refs: ["balm-cocoa-bar"],
      },
    ],
    trial:
      "Compare almond and apricot in the same cocoa-butter bar. Keep butter mass and cooling fixed; record glide, surface oil, and firmness.",
  },
  apricot: {
    goals: ["spread"],
    cases: [
      {
        name: "Whipped body butter",
        reason: "Supplies liquid oil to soften shea and adjust scoopability.",
      },
      {
        name: "Lotion oil comparisons",
        reason:
          "A triglyceride candidate for studying spread and tack against jojoba or mineral oil.",
      },
    ],
    evidence: [
      {
        kind: "Laboratory study",
        finding:
          "Instrumental screening found similar firmness for apricot, jojoba, and mineral oils. Apricot was screened, but jojoba was chosen for the finished cream; skin tolerance was not tested.",
        refs: ["oil-emollient-screen"],
      },
      {
        kind: "Recipe observation",
        finding:
          "The whipped-shea reference uses apricot as its liquid oil. Its reported consistency depends on the butter/oil ratio and preparation.",
        refs: ["balm-whipped-shea"],
      },
    ],
    trial:
      "Replace apricot with jojoba in matching shea butters. Hold the butter fraction fixed and compare scoopability, spread, and residue after settling.",
  },
  cocoa: {
    goals: ["structure", "lowOdor"],
    cases: [
      {
        name: "Lotion bars & firm balms",
        reason: "Adds solid-fat body, making it a useful alternative to softer butter.",
      },
      {
        name: "Low-scent body care",
        reason: "Deodorized grades reduce the chocolate scent while retaining a butter base.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Hallstar describes refined cocoa butter as relatively hard and deodorized, with a steep melting curve. Grade matters; this does not set a balm's melting point.",
        refs: ["cocoa-hallstar"],
      },
      {
        kind: "Recipe observation",
        finding:
          "The cocoa/almond bar reference supplies a wax-free comparison for studying butter firmness.",
        refs: ["balm-cocoa-bar"],
      },
    ],
    trial:
      "Compare cocoa/shea blends at constant total butter and liquid oil. Record firmness, rub-off, and deformation under the same warm-storage conditions.",
  },
  cct: {
    goals: ["spread", "lowOdor"],
    cases: [
      {
        name: "Low-scent lotions",
        reason:
          "Adds liquid emollient oil with little scent or color in documented cosmetic grades.",
      },
      {
        name: "Softening oil blends",
        reason: "Adjusts a butter or coconut-oil base without adding another solid fat.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Croda's GTCC is liquid at 25°C with low color and odor. Its C8/C10 triglycerides are fully saturated; these are grade properties, not a shelf-life prediction.",
        refs: ["cct-croda", "cct-croda-route"],
      },
    ],
    trial:
      "Replace part of coconut oil with CCT in a balm. Compare firmness, spread, and scent; record the supplied INCI rather than relying on an MCT label.",
  },
  jojoba: {
    goals: ["spread", "lowOdor"],
    cases: [
      {
        name: "Lotion emollient blends",
        reason: "Introduces liquid wax esters as an alternative to triglyceride oils.",
      },
      {
        name: "Low-scent oil phases",
        reason: "A deodorized grade can add emolliency while reducing the oil's own scent.",
      },
    ],
    evidence: [
      {
        kind: "Laboratory study",
        finding:
          "Jojoba was selected after emollient screening for a comparison cream. Changes to the complete cream matter; this is not proof that jojoba feels better in every formula.",
        refs: ["oil-emollient-screen"],
      },
      {
        kind: "Supplier data",
        finding:
          "Hallstar includes deodorized jojoba as an emollient in cream and biphasic examples. These are formulation examples, not isolated clinical results.",
        refs: ["hallstar-oil-examples"],
      },
    ],
    trial:
      "Compare jojoba and apricot at equal weight in one base. Measure spread and rate residue at a fixed time after applying equal amounts.",
  },
  squalane: {
    goals: ["spread"],
    cases: [
      {
        name: "Cream oil phases",
        reason: "Adds a hydrocarbon emollient for comparison with wax esters and triglycerides.",
      },
      {
        name: "Oil-rich blends",
        reason: "A candidate liquid emollient when exploring a different application feel.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Hallstar uses squalane as an emollient in cream and biphasic examples. The tables establish uses, not a skin-benefit ranking; the squalane feedstock is unspecified.",
        refs: ["hallstar-oil-examples"],
      },
    ],
    trial:
      "Replace part of jojoba with squalane at equal weight. Compare glide and residue while keeping the rest of the oil blend unchanged.",
  },
  dimethicone: {
    goals: ["spread", "lowOdor"],
    cases: [
      {
        name: "Slip comparator",
        reason: "Provides a synthetic benchmark for spreading and a less greasy application feel.",
      },
      {
        name: "Low-scent lotions",
        reason:
          "Low-viscosity grades add lubrication with little odor; the fluid is not an emulsifier.",
      },
    ],
    evidence: [
      {
        kind: "Supplier data",
        finding:
          "Dow describes its 5–20 cSt fluids as spreading easily with a non-greasy feel. Hallstar also gives a cream example with 5 cSt dimethicone. Sensory results remain formula-dependent.",
        refs: ["dimethicone-dow", "hallstar-oil-examples"],
      },
    ],
    trial:
      "Compare a fixed dimethicone grade against jojoba or squalane at equal weight. Record spreading, drag, and residue using the same application amount.",
  },
  "mineral-oil": {
    goals: ["spread", "moisture"],
    cases: [
      {
        name: "Lotion baseline",
        reason: "Provides a petroleum-derived liquid emollient to compare with plant oils.",
      },
      {
        name: "Moisture comparisons",
        reason: "Offers a documented dry-skin comparator alongside virgin coconut oil.",
      },
    ],
    evidence: [
      {
        kind: "Human study",
        finding:
          "Both mineral and virgin coconut oils improved hydration in a two-week dry-skin trial. That finding concerns the tested oils, not lotions made with them.",
        refs: ["coconut-mineral-trial"],
      },
      {
        kind: "Laboratory study",
        finding:
          "Mineral oil was the emollient control in the jojoba/apricot screening study. Viscosity and the complete emulsion affect a substitution.",
        refs: ["oil-emollient-screen"],
      },
    ],
    trial:
      "Compare a cosmetic white-mineral-oil grade and jojoba in one lotion base. Keep oil mass fixed and record the grade's viscosity, spread, and tack.",
  },
  petrolatum: {
    goals: ["structure", "moisture"],
    cases: [
      {
        name: "Moisture-retaining balms",
        reason: "Provides a semisolid surface-film comparator for butter-and-wax systems.",
      },
      {
        name: "Richer cream comparisons",
        reason:
          "Allows separate study of a moisture-loss barrier and a water-binding ingredient such as glycerin.",
      },
    ],
    evidence: [
      {
        kind: "Human study",
        finding:
          "A 51-adult crossover study associated petrolatum in a tested cream with lower water loss and glycerol with greater hydration. It did not establish equivalent effects for a homemade balm.",
        refs: ["emollient-rct"],
      },
    ],
    trial:
      "Compare the spread and lasting residue of a petrolatum blend with a butter/wax balm. Match application amounts; home feel tests cannot measure water-loss reduction.",
  },
};
