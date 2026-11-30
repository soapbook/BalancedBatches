import type { ResearchSource } from "./types.ts";

export const scentSources: ResearchSource[] = [
  {
    id: "fo-ray-of-sunshine",
    title: "Bramble Berry · Ray of Sunshine fragrance oil",
    subtitle: "SKU V001351 · 51st Amendment statement · assessed July 3, 2024",
    type: "Supplier documentation",
    url: "https://www.brambleberry.com/on/demandware.static/-/Sites-brambleberry-master-catalog/default/dwea3a4917/specs/ifra_eu_prop65/ifra51_eu_prop65_V001351_RAY_OF_SUNSHINE_FRAGRANCE_OIL.pdf",
    limit:
      "The first page lists category-specific maxima for this supplier’s mixture. The separate allergen statement has an earlier assessment date and is not a complete composition. Neither section measures scent strength or tolerance.",
  },
  {
    id: "fo-sandalwood-mint",
    title: "Bramble Berry · Sandalwood Mint fragrance oil",
    subtitle: "SKU V002038 · 51st Amendment statement · assessed January 22, 2026",
    type: "Supplier documentation",
    url: "https://www.brambleberry.com/on/demandware.static/-/Sites-brambleberry-master-catalog/default/dw4ea53850/specs/ifra_eu_prop65/ifra51_eu_prop65_V002038_SANDALWOOD_MINT_FRAGRANCE_OIL.pdf",
    limit:
      "The usage statement lists category-specific maxima for this supplier’s mixture. The name describes a scent and does not identify sandalwood or mint essential oil. Check the document for the material you actually buy.",
  },
  {
    id: "fo-body-cream",
    title: "Bramble Berry · Relaxing Body Cream",
    subtitle: "Supplier recipe · Wild Heather and Thyme fragrance oil",
    type: "Supplier recipe",
    url: "https://www.brambleberry.com/projects/body-care/lotions-and-butters/relaxing-body-cream-project/PS000374.html",
    limit:
      "The supplier lists 1% fragrance oil in the cool-down phase of its own cream. This is a formula example, without a controlled scent-intensity or tolerance study.",
  },
  {
    id: "fo-supplier-dosing",
    title: "Bramble Berry · fragrance calculator guide",
    subtitle: "Supplier scent-strength guidance for different bases",
    type: "Supplier guidance",
    url: "https://www.brambleberry.com/bath-and-body/using-fragrance-calculator.html",
    limit:
      "Its general medium-strength lotion example is 0.2 weight oz per lb (1.25% by mass). That usage example is not a dermal limit or a recommendation for every fragrance or any underarm formula.",
  },
  {
    id: "scent-axillary-reactions",
    title: "Johansen et al. · reactions to scented deodorants",
    subtitle: "Contact Dermatitis 1998 · PMID 9817220",
    type: "Human provocation study",
    url: "https://pubmed.ncbi.nlm.nih.gov/9817220/",
    limit:
      "Abstract inspected. Fourteen fragrance-mix-sensitive eczema patients used deodorants previously associated with their rash. The selected group and products cannot establish population risk, a tolerable dose, or results for these recipes.",
  },
  {
    id: "scent-eczema-care",
    title: "AAD · atopic dermatitis skin care",
    subtitle: "Fragrance-free moisturizers for eczema-prone skin",
    type: "Clinical guidance",
    url: "https://www.aad.org/public/diseases/eczema/types/atopic-dermatitis/atopic-dermatitis-coping",
    limit:
      "Care guidance for people with atopic dermatitis, with no testing of the project formulas.",
  },
  {
    id: "scent-phototoxicity",
    title: "IFRA · expressed bergamot and phototoxicity",
    subtitle: "Standards library · expressed bergamot oil entry",
    type: "Industry standard",
    url: "https://ifrafragrance.org/standards-library?query=bergamot",
    limit:
      "The expressed oil has a phototoxicity restriction. Its identity, extraction method and furocoumarin content matter. Confirm the supplied grade and any other phototoxic materials in the formula.",
  },
  {
    id: "scent-emulsions",
    title: "AOCS · emulsions: making oil and water mix",
    subtitle: "Emulsifier function and why a temporary mix may separate",
    type: "Technical organization",
    url: "https://www.aocs.org/resource/emulsions-making-oil-and-water-mix/",
    limit:
      "General emulsion principles and personal-care context, not a compatibility or stability test for a particular essential oil or finished formula.",
  },
  {
    id: "scent-pairing-examples",
    title: "Young Living · essential-oil diffuser blend recipes",
    subtitle: "Supplier-published examples and drop-count recipes for room diffusion",
    type: "Supplier blend examples",
    url: "https://www.youngliving.com/blog/essential-oil-diffuser-recipe-blends/",
    limit:
      "Examples are supplier-authored diffuser ideas, not independent consumer-preference evidence, skin-use formulas, or safe use levels. Drop counts are not weight ratios; some recipes also include proprietary blends.",
  },
  {
    id: "scent-pairing-guide",
    title: "Young Living · creating custom essential-oil diffuser blends",
    subtitle: "Supplier guidance on familiar pairings, scent notes, and personal preference",
    type: "Supplier blending guidance",
    url: "https://www.youngliving.com/blog/creating-custom-essential-oil-diffuser-blends/",
    limit:
      "Supplier advice, not a controlled preference study or a topical formulation guide. Note labels are a loose descriptive convention; the source discusses diffuser use.",
  },
  {
    id: "scent-preference-study",
    title: "Lenochová et al. · Perception of individual odor and perfume blends",
    subtitle: "PLOS ONE 2012 · DOI 10.1371/journal.pone.0033810",
    type: "Human sensory study",
    url: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0033810",
    limit:
      "Three experiments found person-specific interactions between perfume and body odor. Study 3 used 12 male odor donors and 21 female odor raters; it does not identify universally liked essential-oil mixtures or establish product safety.",
  },
  {
    id: "scent-lime-pine-recipe",
    title: "School of Natural Skincare · kaolin, shea and lime deodorant",
    subtitle: "Author formula · lime, pine and tea tree by weight",
    type: "Author recipe",
    url: "https://www.schoolofnaturalskincare.com/mens-natural-deodorant-recipe/",
    limit:
      "The preset extracts only the fragrance ratio from the w/w table, not the deodorant base or its use level. Lime extraction is unspecified. The recipe's naturalness, tolerance and antimicrobial claims are not evidence for a new blend or finished product.",
  },
  {
    id: "scent-citrus-butter-recipe",
    title: "Humblebee & Me · Whipped Shea Citrus Body Butter",
    subtitle: "Marie Rayma · essential-oil version with lemon, orange and grapefruit",
    type: "Author recipe",
    url: "https://www.humblebeeandme.com/whipped-shea-citrus-body-butter/",
    limit:
      "Only the essential-oil version's fragrance proportions are extracted. The body-butter base and concentration are not copied; extraction methods and exact supplier grades need checking. Author observations are not a safety or stability assessment of another product.",
  },
  {
    id: "scent-solstice-recipe",
    title: "Humblebee & Me · Winter Solstice Facial Gel Cream",
    subtitle: "Marie Rayma · 2019 formula with lavender and cardamom",
    type: "Author recipe",
    url: "https://www.humblebeeandme.com/winter-solstice-facial-gel-cream/",
    limit:
      "Extracts only the two essential-oil proportions. The rose hydrosol and cream base also affect the original scent and are omitted. This is the 2019 two-oil version, not the older spruce-containing formula; its concentration is not a general use limit.",
  },
  {
    id: "scent-pemberley-recipe",
    title: "Humblebee & Me · Pemberley Hand Lotion",
    subtitle: "Marie Rayma · weighed cardamom, pink grapefruit and benzoin",
    type: "Author recipe",
    url: "https://www.humblebeeandme.com/pemberley-hand-lotion/",
    limit:
      "Extracts the three weighed fragrance ingredients. Rose hydrosol and the lotion base are omitted, so this is not the complete original scent. Benzoin resinoid grade, dilution and solubility matter; the source's product concentration is not transferred.",
  },
  {
    id: "scent-body-oil-recipe",
    title: "School of Natural Skincare · Heavenly Body Oil",
    subtitle: "Author recipe · orange, patchouli, frankincense and ylang ylang by weight",
    type: "Author recipe",
    url: "https://www.schoolofnaturalskincare.com/how-to-make-body-oil/",
    limit:
      "The preset keeps the relative weights of the four essential oils and omits the carrier oils, vitamin E and product concentration. The recipe does not establish efficacy or tolerance for the blend.",
  },
  {
    id: "scent-cedarwood-recipe",
    title: "Humblebee & Me · Soothing Cedarwood Ointment",
    subtitle: "Marie Rayma · five essential oils with explicit gram weights",
    type: "Author recipe",
    url: "https://www.humblebeeandme.com/soothing-cedarwood-ointment/",
    limit:
      "Extracts only the five essential oils using the gram weights, not the different drop counts. Bisabolol, vitamin E and the ointment base are omitted. The author's healing and antibacterial descriptions do not establish efficacy, safety or shelf life for these presets.",
  },
  {
    id: "fda-aromatherapy",
    title: "FDA · aromatherapy and essential-oil products",
    subtitle: "Cosmetic claims, skin exposure, and essential-oil cautions",
    type: "U.S. regulator guidance",
    url: "https://www.fda.gov/cosmetics/cosmetic-products/aromatherapy",
    limit:
      "Consumer guidance; it does not provide an essential-oil dose for a particular formula. Natural or organic origin is not proof of safety.",
  },
  {
    id: "fda-fragrance-cosmetics",
    title: "FDA · fragrances in cosmetics",
    subtitle: "Safety obligations and fragrance sensitivity context",
    type: "U.S. regulator guidance",
    url: "https://www.fda.gov/cosmetics/cosmetic-ingredients/fragrances-cosmetics",
    limit:
      "General U.S. cosmetic guidance; not a formula-specific safety assessment or a substitute for current supplier documentation.",
  },
];

// Ingredient names remain available to earlier drafts and new trials.
export const diffuserReferenceMaterials = [
  "Lavender",
  "Bergamot",
  "Cedarwood",
  "Frankincense",
  "Rose",
];
