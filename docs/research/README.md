# Research and evidence

[Documentation index](../../README.md#documentation) · [Calculations](../calculations.md)

## Reading the research

The website's Research & practice, Deodorant findings, ingredient profiles, and recipe notes contain
current findings. Scent formulation reference reading is in Research & practice → Scent formulation;
Scent studio contains the working calculator. Sources identifies inspected evidence and its limits; the Glossary defines terms.

The project distinguishes author recipes/observations, human studies, manufacturer data, regulatory
guidance, and public standard scopes. Reader votes are popularity signals, not controlled trials.
Findings about a studied product or oil are not results for these mixtures. This is targeted
research rather than a systematic review or ranking.

Use this index to find the [current deodorant report](#current-report),
[maintained source data](#source-of-truth), [recipe families](#recipe-families), or
[dated source checks](#source-checks). The [user guide](../user-guide.md) explains the tools.

## Current report

[Current deodorant report](deodorant-report.md) summarizes the maintained findings and is published
as `deodorant-research.md`. The original August 31, 2026 report is preserved in the earlier private
development repository. It contains superseded advice and stays outside site builds and
[public source exports](../development.md#export-source-for-a-new-public-repository). The public
snapshot carries the current report, citations, and maintained research data.

Preserved SHA-256:

```text
45cc2c9e00054d6afcf70956239c4d0c9e2d79ca0571ff8732f7aa24e259dd88
```

[Review records](../reviews/README.md) describe earlier additions and verification limits.

## Source of truth

| Topic                                               | Maintained data                                                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Deodorant quantities, conversions, and corrections  | [data.ts](../../site/data.ts)                                                                                      |
| Lotion/balm presets and findings                    | [cosmetics-data.ts](../../site/cosmetics-data.ts)                                                                  |
| Ingredient identities, origin, processing, and use  | [ingredient-data.ts](../../site/ingredient-data.ts)                                                                |
| Oil use cases, supporting findings, and batch ideas | [ingredient-uses.ts](../../site/ingredient-uses.ts)                                                                |
| Conditional concerns, mixing, and purchasing notes  | [ingredient-guidance.ts](../../site/ingredient-guidance.ts)                                                        |
| Production, oils, Missouri/U.S. references          | [production-data.ts](../../site/production-data.ts)                                                                |
| Scent blend examples, source limits, and arithmetic | [scent-data.ts](../../site/scent-data.ts), [scent-model.ts](../../site/scent-model.ts)                             |
| Loadable scent presets and source adaptations       | [scent-preset-data.ts](../../site/scent-preset-data.ts), [scent-preset-model.ts](../../site/scent-preset-model.ts) |
| Comparison methods, weighing, preservative windows  | [methods-data.ts](../../site/methods-data.ts)                                                                      |
| Plain-language definitions                          | [glossary-data.ts](../../site/glossary-data.ts)                                                                    |

The app assembles source records without treating every record as a separate study. Source IDs
connect findings, recipes, saved formulas, and exports. New evidence should identify exact materials,
context, inspected scope, and open questions; preserve attribution when adapting recipes.

## Scent studio

[Fragrance oils in leave-on cosmetics](fragrance-oils.md) covers supplier documentation, skin
reactions, and low-level sensory comparisons for these product families. Sources were checked
November 30, 2026.

The Scent studio reports a ratio within the essential-oil concentrate separately from its total
percentage of a finished batch. Its outputs are mass arithmetic, not an odor-intensity model, a
preference prediction, or a safety limit. Users choose broad aroma-family labels, so the family
summary reflects those labels rather than chemical analysis. Drop-count examples are kept distinct
from weight-based calculations because drop sizes vary by oil and dispenser.

The preset library contains six fragrance portions derived from author recipes with gram weights or
weight percentages, plus two project-selected lavender/cedarwood comparison ratios. Source ratios
and omissions are visible in the preview and Research & practice. Loading copies the attribution,
starting ratio, and source URLs into trial notes. The scent portions omit base ingredients, rose
hydrosols, bisabolol, and vitamin E. Loading keeps the current batch size and intended use, clears
concentration, and provides undo for all prior entries. The recipe proportions and project
comparisons do not establish safety, odor control or consumer preference. No drop counts are
converted into mass.

The linked supplier drop-count examples are room-diffuser recipes. They illustrate combinations that a
supplier presents as familiar ideas, not independent evidence that a population prefers them and not
skin-use formulas. The preference study cited in the page found person-specific fragrance/body-odor
interactions in a small experiment; it does not identify universally liked essential-oil blends.
IFRA instructions require finished-product category limits and consideration of restrictions on the
natural complex substance and its constituents. A supplier certificate does not replace a finished
product safety assessment. The planner intentionally does not generate an essential-oil loading
recommendation; use current supplier documentation and the separate batch-record check for the exact
material, lot, and product use. Physical compatibility is separate: an added fragrance may affect an
emulsion, and a water-based spray needs a compatible dispersion system and its own preservation
assessment. The arithmetic planner cannot assess product stability or preservation.

Sources can also be filtered by ingredient and searched using linked ingredient names or INCI.
Reverse links identify where a reference is cited; they do not make every claim in that reference
evidence for the finished formula.

## Measurements and preparation conditions

The spread, indentation, and visible-separation checklists are home-comparison planning aids.
Users choose conditions and keep individual readings/sample IDs in run notes; repeated readings of
one batch do not become independently prepared batches. The site does not convert these observations
into shelf-life, preservation, or universal quality scores.

For deodorant performance, odor ratings are a direct outcome; microbiology and chemical analysis
are indirect evidence. One small placebo-controlled axillary study reported lower self-perceived
malodor with 1.1% zinc oxide in a particular emulsion, but that is ingredient-level evidence and
does not validate the site's formulas. The 2023 review's essential-oil antimicrobial examples are
laboratory findings, not finished-product efficacy or safety evidence. The workspace contains no
human efficacy protocol. See the [current deodorant report](deodorant-report.md) and searchable
sources for the EEMCO guidance, zinc oxide study, and review.

[NIST's randomized-block guidance](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm)
covers operator, time, and room temperature as possible sources of preparation-day variation.
Our planner shuffles globally, so grouped day comparisons require a separately documented plan;
its summaries do not adjust for blocks.

## Oil use cases

The ingredient library puts common uses and reasons for choosing an oil ahead of processing details.
Filter by formulation goal, search uses such as glide or body butter, and compare evidence side by
side. Research notes distinguish human studies of neat oils, laboratory material screening,
supplier descriptions, and source-recipe observations. Suggested batch trials are project ideas,
not protocols or results from those references.

The oil-screening paper includes apricot in material tests but selects jojoba for its finished
cream. The olive/sunflower study and coconut/mineral trial concern tested oils applied alone.
Neither establishes performance or sensitive-skin suitability for a homemade formula. Low-scent
notes describe particular refined or deodorized grades, not every material with the same INCI.

## Conditional ingredient choices

All catalog materials include mixing and purchasing notes and circumstances for choosing an alternative.
Search these notes or use Things to check; the same information appears in side-by-side comparisons.
Evidence labels separate human and laboratory studies, case reports, ingredient assessments, supplier guidance,
recipe observations, formulation inferences, and missing evidence. These notes inform choices;
they do not create new validated dose limits or automatic tolerance checks.

New references cover almond sensitization, beeswax contact allergy, cocoa-butter pore plugs,
finished-product comedogenicity, formaldehyde-releaser reactions, bentonite assessment,
sunflower-grade oxidation differences, and sodium lactate functions. Clinical findings retain
population and material limits; accelerated food-oil storage does not set cosmetic shelf life.
The magnesium hydroxide reference now points to the final January 2016 CIR report rather than
the earlier draft package. Olivem 1000 notes include the supplier's pH stability window.

## Additional material options

The catalog also includes refined mango butter, castor oil, rice bran wax, vegetable mixed
tocopherols, sugar-beet betaine, sodium gluconate, zinc lactate, and neat D-panthenol. The first
seven appear in the natural-focused set; panthenol is a synthetic comparator. Each entry includes
grade-specific references, a batch idea, purchasing notes, and conditional reasons to choose an alternative.

Manufacturer guidance supports texture, solubility, origin, and documented application ranges.
The panthenol trial supplies human hydration evidence but its abstract provides no dose for the
calculator. The zinc-lactate panel was a supplier questionnaire study, not an additional sniff test;
its gel-specific preservation results remain separate from a new formula's assessment.
Tocopherols are oil antioxidants; sodium gluconate is a metal-ion chelator. Neither is counted as a
preservative. See [dose and balancing rules](../calculations.md#substitutions-and-recipe-constraints).

## Skin-care additives

Liquid honey, colloidal oatmeal, niacinamide, and urea are available as separate catalog additions.
Honey is animal-derived and contains water; its botanical source and composition vary. Honey powder
and extracts are different materials. Honey does not establish microbial protection for a finished
product. Oat grade and dispersion matter. The cited oat, niacinamide, and urea studies used specific
finished products and populations; their concentrations are not recommended doses for new recipes.
Supplier specifications, compatibility, preservation, and finished-product testing remain necessary.
The library also includes freeze-dried aloe leaf juice powder, ectoin, a 50% sodium PCA solution,
synthetic racemic bisabolol, allantoin, and sodium hyaluronate. Supplied forms and grades matter;
evidence for a tested material or formula cannot be generalized to all others. These additions
have explicit doses and cannot be used as automatic balancing ingredients. The
[20-candidate screening](additive-screening.md) records additions and reasons for deferring or
excluding other candidates. Sources were inspected November 3, 2026.

## Recipe families

| Area               | Examples and adaptations                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| Deodorants         | Coconut pastes, shea creams, a waxed stick, soda-free clay cream; spoon weights are estimates      |
| Lotions/creams     | Emulsifying Wax NF, sunflower/arginine Ritamulse, MCT/sodium-lactate Ritamulse, apricot/shea cream |
| Balms/bars/butters | Beeswax/sunflower examples, cocoa/almond bar base, whipped shea/apricot examples                   |

Presets start without added fragrance. Lotion and most balm presets are project calculation
examples. Their linked references give the published methods. Names, amounts, constraints, and
source links travel into records and exports. Cocoa, almond, and apricot retain their identities. Indoor whipped-butter
observations do not establish transport stability. Stock strengths, phase denominators, and source
constraints are in [calculations](../calculations.md#substitutions-and-recipe-constraints).

## Ingredient policy and open questions

Natural-focused materials are the default; synthetic and petroleum-derived alternatives support
comparison. No formal natural standard is adopted. Origin and processing are separate descriptors,
including mixed, grade-dependent, and unclassified materials. Processing bands describe routes,
not energy, waste, cost, or carbon footprints. Whole-material shares are not certification or an
ISO natural-origin index; an INCI match does not establish supplier origin.

Keep material-specific limits visible. The triethyl citrate supplier example includes a gel's
mould-preservation failure. ICT blend-level zinc ricinoleate guidance does not set a dose for raw
zinc ricinoleate. Supplier ranges apply to their documented context. Unconfirmed preservative
windows and multi-preservative systems remain unresolved; see [worksheet assumptions](../calculations.md#production-worksheets).

## Guided learning recipes

The [first-batch guide](../first-batch.md) uses project calculation examples to show the wax/oil,
whipped-shea, and five-ingredient lotion workflows. It links to published methods for further
reading. The examples have no measured shelf life, skin tolerance, or commercial suitability.

## Source checks

### Maintenance spot-check — November 1, 2026

Rechecked [IFRA's October announcement](https://ifrafragrance.org/latest-updates/ifra-news/ifra-52nd-amendment-global-cosmetics-regulations-2026): the 52nd Amendment's final notification was still expected in January 2027. This is a forecast, so recheck the applicable standards and supplier documentation before use.
[FDA's MoCRA overview](https://www.fda.gov/cosmetics/cosmetics-laws-regulations/modernization-cosmetics-regulation-act-2022-mocra) continues to describe conditional small-business exemptions and serious adverse-event reporting. FDA issued [final guidance on mandatory cosmetic recalls](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/questions-and-answers-regarding-mandatory-cosmetics-recalls-guidance-industry) in October 2026. These checks do not constitute a complete regulatory or literature review.

### Preset source review — November 26, 2026

- Checked the ingredient amounts for the seven unscented deodorant adaptations against six
  author pages. The preset data keeps the original units and identifies any selection within a range,
  ingredient choice, or fragrance omission. [Preset data](../../site/data.ts) · [Deodorant report](deodorant-report.md#sources-and-scope).
- Checked the four lotion examples and the balm references. The lotion, wax/oil, and whipped-butter
  examples use project-selected proportions. The cocoa/almond bar uses the supplier's unscented
  base proportions and links to its preparation method. [Lotion and balm data](../../site/cosmetics-data.ts) · [Bramble Berry source](https://www.brambleberry.com/projects/body-care/lotions-and-butters/heart-lotion-bars-project/PS000035.html).
- Checked the six source-derived scent ratios. The app records only relative fragrance proportions,
  omissions, and citations. Finished-product amounts and full methods are available at the source
  links. [Scent preset data](../../site/scent-preset-data.ts) · [Source records](../../site/scent-data.ts).

This review treats ingredient quantities and ratios as factual reference data. The U.S. Copyright
Office distinguishes ingredient lists from expressive directions, illustrations, and recipe
collections. Publisher policies also matter for republication. Humblebee & Me asks sites to link
to its full formulations, and Wellness Mama restricts republication of its material. The project's
code and artwork licenses do not grant rights to either publisher's content. [U.S. Copyright Office, §313.4(F)](https://www.copyright.gov/comp3/chap300/ch300-copyrightable-authorship.pdf) · [Humblebee & Me reuse policy](https://www.humblebeeandme.com/faqs/id-like-feature-recipes-blog-can/) · [Wellness Mama reuse policy](https://wellnessmama.com/contact/) · [Project notice](../../NOTICE).
