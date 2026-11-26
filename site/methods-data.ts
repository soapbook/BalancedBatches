import type { ResearchSource } from "./types.ts";
export const methodsSources: ResearchSource[] = [
  {
    id: "deodorant-efficacy",
    title: "Piérard et al. · efficacy assessment of deodorants and antiperspirants",
    subtitle: "EEMCO guidance on sensory odor assessment and indirect measures",
    type: "Methods review",
    url: "https://pubmed.ncbi.nlm.nih.gov/12907837/",
    limit:
      "Abstract inspected. It describes expert sensory panels for deodorant efficacy and microbiology or chromatography as indirect evidence. This is older methods guidance, not a home-use or safety protocol.",
  },
  {
    id: "zinc-oxide-trial",
    title: "Ågren et al. · zinc oxide and axillary malodour",
    subtitle: "2020 randomized, double-blind, placebo-controlled trial",
    type: "Primary human study",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9137363/",
    limit:
      "Thirty healthy adult volunteers were assigned 1.1% zinc oxide in a specific oil-in-water emulsion versus vehicle on opposite axillae for 13 days; one participant withdrew. Self-perceived malodour and some bacterial counts decreased, while skin-surface pH rose. This single small study does not establish efficacy or safety for the site's formulas, other zinc grades, or essential-oil blends.",
  },
  {
    id: "deodorant-review",
    title: "Teerasumran et al. · new deodorant actives and testing methods",
    subtitle: "International Journal of Cosmetic Science, 2023; 45:426–443",
    type: "Systematic review",
    url: "https://onlinelibrary.wiley.com/doi/full/10.1111/ics.12852",
    limit:
      "Full text inspected. The review describes antimicrobial, fragrance, and odor-absorbing approaches and reports laboratory studies of particular essential oils. In-vitro activity or ammonia removal is not evidence of odor control, tolerance, or a safe dose in a finished skin product.",
  },
  {
    id: "nist-blocks",
    title: "NIST · randomized block designs",
    subtitle: "Controlling preparation-day, operator, and room-condition differences",
    type: "Statistical methods",
    url: "https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm",
    limit:
      "Official handbook page inspected, including its definition and worked example. Blocking requires each tested level within each block; recording a day label alone does not create a blocked design. Our planner shuffles runs globally and reports descriptive summaries without block adjustment.",
  },
  {
    id: "nist-mixtures",
    title: "NIST · mixture experiments",
    subtitle: "Composition constraints and the distinction between mixture and process variables",
    type: "Statistical methods",
    url: "https://www.itl.nist.gov/div898/handbook/pri/section5/pri54.htm",
    limit:
      "Official handbook inspected. The planner explores selected substitution paths within a 100% budget; it does not fit a validated mixture-response surface or find an optimum.",
  },
  {
    id: "nist-random",
    title: "NIST · randomized repeated comparisons",
    subtitle: "Run order, equal replication, and one-factor comparisons",
    type: "Statistical methods",
    url: "https://www.itl.nist.gov/div898/handbook/pri/section3/pri331.htm",
    limit:
      "Official handbook inspected. Repeated measurements of one batch are not independent batch preparations. Randomized order does not remove every source of process variation.",
  },
  {
    id: "nist-factorial",
    title: "NIST · two-level factorial designs",
    subtitle: "Crossed factor levels, independent repetitions, and interaction effects",
    type: "Statistical methods",
    url: "https://www.itl.nist.gov/div898/handbook/pri/section3/pri3331.htm",
    limit:
      "Official handbook inspected. In this planner, two ingredient changes share a balancing ingredient. Contrasts describe those substitutions within the selected region, not independent ingredient effects in all mixtures.",
  },
  {
    id: "nist-centers",
    title: "NIST · midpoint checkpoints",
    subtitle: "Repeated center points for process stability and possible curvature",
    type: "Statistical methods",
    url: "https://www.itl.nist.gov/div898/handbook/pri/section3/pri337.htm",
    limit:
      "Official handbook inspected. Midpoint checkpoints are interspersed at fixed positions, while corner trials are shuffled. A midpoint gap is descriptive and is not a statistical significance test.",
  },
  {
    id: "balance-minimum",
    title: "Mettler Toledo · minimum weight and readability",
    subtitle:
      "Manufacturer metrology guidance: uncertainty, repeatability, and installed conditions",
    type: "Equipment guidance",
    url: "https://www.mt.com/us/en/home/products/Laboratory_Weighing_Solutions/analytical-balances.html",
    limit:
      "Technical FAQ inspected. Minimum net weight depends on installed performance and the required accuracy. The website cannot qualify a kitchen scale from its display digits.",
  },
  {
    id: "ashland-lgp",
    title: "Ashland · Liquid Germall Plus",
    subtitle: "Manufacturer Chinese-language product page: supplied blend, dose, and pH",
    type: "Manufacturer data",
    url: "https://www.ashlandchina.com/html/article/1018article.html",
    limit:
      "Product page inspected: 0.1–0.5% suggested use and pH 3–8. Confirm current grade, regional use conditions, and supplier documentation. Below-50°C addition guidance on this site comes from the original lotion author, not this product page.",
  },
  {
    id: "arxada-guide",
    title: "Arxada · personal-care solutions guide",
    subtitle: "Manufacturer catalogue, page 10: Geogard ECT use level and pH range",
    type: "Manufacturer data PDF",
    url: "https://explore.arxada.com/hubfs/HPC/PC%20Solutions%20%281%29.pdf?hsLang=en",
    limit:
      "Catalogue table inspected: 0.6–1.0% typical use and pH 3–8 for Geogard ECT. This is supplied-blend guidance; the catalogue does not establish an addition-temperature ceiling or preservation of the formulas here.",
  },
];

export const preservativeProfiles = [
  {
    catalogId: "lgp",
    name: "Liquid Germall Plus",
    min: 0.1,
    max: 0.5,
    pHMin: 3,
    pHMax: 8,
    temperatureMax: 50,
    temperatureExclusive: true,
    doseSource: "ashland-lgp",
    temperatureSource: "lotion-nf",
    inci: "Propylene Glycol, Diazolidinyl Urea, Iodopropynyl Butylcarbamate",
  },
  {
    catalogId: "ect",
    name: "Geogard ECT",
    min: 0.6,
    max: 1,
    pHMin: 3,
    pHMax: 8,
    temperatureMax: null,
    temperatureExclusive: false,
    doseSource: "arxada-guide",
    temperatureSource: null,
    inci: "Benzyl Alcohol, Salicylic Acid, Glycerin, Sorbic Acid",
  },
  {
    catalogId: "pe9010",
    name: "Euxyl PE 9010",
    min: 0.5,
    max: 1,
    pHMin: null,
    pHMax: null,
    temperatureMax: null,
    temperatureExclusive: false,
    doseSource: "pe9010-ashland",
    temperatureSource: null,
    inci: "Phenoxyethanol, Ethylhexylglycerin",
  },
];

export const methodsFindings = [
  {
    tag: "DEODORANT / ODOR-OUTCOME TESTING",
    title: "Measure odor directly; keep lab proxies and sweat results separate.",
    text: "Deodorants may mask odor with fragrance, absorb odorants, or inhibit odor-forming bacteria; antiperspirants target sweat. EEMCO guidance describes sensory odor ratings as a direct deodorant outcome, while microbial and chemical measurements provide indirect evidence. One small controlled trial found lower self-perceived malodour after 13 days with 1.1% zinc oxide in a particular oil-in-water emulsion, compared with its vehicle. The treatment also raised skin-surface pH.",
    limit:
      "The zinc-oxide result applies to that specific base, material, population, and study period; it does not validate a site recipe or establish a generally safe level. Essential-oil antimicrobial results from laboratory studies do not establish odor benefit or skin safety in a finished formula. These research summaries are not a protocol for human testing or a basis for efficacy claims.",
    refs: ["deodorant-efficacy", "zinc-oxide-trial", "deodorant-review"],
  },
  {
    tag: "PREPARATION / DAY-TO-DAY VARIATION",
    title: "Keep recipe changes separate from changes in the room or process.",
    text: "NIST describes blocking to control known nuisance factors such as operator, time, and temperature. For home batches, our practical interpretation is to record preparation day and room conditions and avoid making only the low recipe on one day and only the high recipe on another. A planned day block should include every tested recipe level.",
    limit:
      "The current planner does not create blocks or estimate day-adjusted effects. For a comparison spanning different conditions, plan the grouping separately and keep it in the method and preparation notes. A physical change cannot be attributed solely to the recipe when its preparation conditions also changed.",
    refs: ["nist-blocks"],
  },
  {
    tag: "MEASUREMENT / MATCHED CONDITIONS",
    title: "Define the physical test before preparing batches.",
    text: "Our starter checklists cover spread diameter, indentation depth, and visible lotion separation. Choose and record the sample amount, geometry, age, temperature, load or storage conditions, and reading time. Keep individual readings and sample IDs in the run notes; enter one consistently combined result for each fresh batch.",
    limit:
      "These are home-comparison planning aids, not validated test standards or universal quality scores. Indentation depth under fixed load and force at fixed depth are different measurements. Visible separation does not assess microbial preservation or establish shelf life.",
    refs: ["nist-random", "fda-shelf", "iso-preservation"],
  },
  {
    tag: "RATIOS / CONSTRAINED MIXTURES",
    title: "An ingredient change also changes its replacement.",
    text: "Ingredients total 100%. Raising wax while holding butter fixed removes oil; raising lotion oil while holding the preservative fixed removes water. The planner keeps that balance explicit and rejects combinations with a negative remainder.",
    limit:
      "These are selected substitution paths. An effect cannot be attributed to one ingredient while ignoring the ingredient removed, or generalized beyond the tested materials and conditions.",
    refs: ["nist-mixtures", "nist-factorial"],
  },
  {
    tag: "REPEATS / PREPARATION ORDER",
    title: "Compare independent preparations, not just aliquots.",
    text: "The repeat planner creates equal numbers of freshly weighed and mixed trials at each selected level. A saved seed reproduces shuffled run order and coded sample labels. Each trial has one response value under a defined measurement protocol.",
    limit:
      "Two containers from the same batch share its preparation history. Extra readings of one container also do not become independent formulation trials. Means and sample SD describe the entered batch responses; no p-values are reported.",
    refs: ["nist-random"],
  },
  {
    tag: "INTERACTIONS / MIDPOINT CHECKS",
    title: "Two variables can act differently together.",
    text: "A two-by-two comparison crosses low and high levels of two ingredients. Midpoint checkpoints run at the beginning, end, and intermediate positions. The analysis compares substitution effects at both levels and the midpoint mean with the corner mean.",
    limit:
      "A difference between slopes may merit a larger experiment. A midpoint gap may reflect curvature or process drift; it does not identify a global optimum or validate shelf life.",
    refs: ["nist-factorial", "nist-centers"],
  },
  {
    tag: "WEIGHING / INSTRUMENT PERFORMANCE",
    title: "Display resolution is only one weighing limit.",
    text: "Instrument guidance distinguishes readability from minimum net weight at a stated accuracy. The batch sheet compares targets with an entered documented minimum and shows the bulk mass needed to clear that check and the chosen rounding bound.",
    limit:
      "A declared minimum must apply to the actual scale, environment, and procedure. The arithmetic checks cover rounding and entered minimum weights; calibration and repeatability need equipment measurements.",
    refs: ["balance-minimum"],
  },
  {
    tag: "PRESERVATIVES / SUPPLIER WINDOWS",
    title: "Check the supplied blend, pH, and source method.",
    text: "Ashland lists Liquid Germall Plus at 0.1–0.5% and pH 3–8. Arxada lists Geogard ECT at 0.6–1.0% and pH 3–8. The production view checks matching named materials against these reference windows and distinguishes planned dose from complete actual input weights.",
    limit:
      "Confirm the exact material and document revision. A percentage of a supplied preservative blend is not a percentage of its individual actives. pH methods and processing conditions must match the assessment; being inside these windows does not establish preservation.",
    refs: ["ashland-lgp", "arxada-guide", "iso-preservation"],
  },
];
