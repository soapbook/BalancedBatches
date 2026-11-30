# Calculations and model assumptions

[Documentation index](../README.md#documentation) · [Architecture](architecture.md) ·
[Research](research/README.md)

## Weights, percentages, and ratios

Ingredient weight `w` in total weight `W` gives `100 × w / W` percent. Batch mass `B` uses
`B × percentage / 100` grams. Deodorant controls normalize parts by weight; other formula inputs
require percentages totaling 100%.

Spoon conversions use editable grams per U.S. tablespoon. Published weight quantities remain fixed;
1 cup = 16 tablespoons and 1 tablespoon = 3 teaspoons. The spray example uses a 2:1 spirit-to-vinegar
volume ratio and assumes additive volumes. Its alcohol and acid fractions estimate dilution, not
measured final volume or pH.

Scent studio share sliders set one named material to `p` percent and distribute `100 − p` among
the other named materials in proportion to their current parts. If all those parts are zero, the
remainder is split equally. An even mix assigns `100 / material count` to each named material.
Naming a new material with blank parts initializes its share to that same fraction. Slider changes
store parts out of 100; exact parts and existing trial files retain their original values until
adjusted. Batch and concentration sliders change only those batch settings, not the blend ratio.
Concentration control scales do not define material-use limits.

Workbench exploration exchanges the selected ingredient with the balancing ingredient, leaving all
other doses fixed. Its 0.1-percentage-point slider is bounded by their combined share and existing
source constraints, including the SCG recipe's heated-oil-phase ceiling in either exchange direction.
These bounds are not recommended ingredient-use ranges. Materials requiring an explicit dose stay
in the numeric editor. Numeric entries retain their precision until adjusted with the slider.
The starting-recipe comparison aggregates matching catalog ingredients and shows percentage-point
differences multiplied by the current batch mass divided by 100 as gram changes.

| Display                                     | Numerator / denominator                                            |
| ------------------------------------------- | ------------------------------------------------------------------ |
| Deodorant soda : starch                     | Baking soda / (arrowroot + cornstarch); clay excluded              |
| Deodorant powder : oil + butter             | (Starch + soda + clay) / (coconut oil + shea butter); wax excluded |
| Lotion emulsifier : oil                     | Emulsifier / named liquid oil; butter and thickener excluded       |
| Lotion emulsifier share in heated oil phase | Emulsifier / all ingredients assigned to `Heated oil`              |
| Balm wax : oil                              | Displayed as `1 : liquid oil / wax`; butter excluded               |
| Library ingredient ratio                    | First selected ingredient / second selected ingredient             |

Zero denominators give an undefined ratio, displayed as a dash; wax-free balm references also show
a dash. Calculators and repeated trials support 5–500 g; workbench, production, and saved formula batch sizes support 5–5,000 g.

## Substitutions and recipe constraints

Increasing a test ingredient removes the same weight from its balancing ingredient. Other
percentages and batch size stay fixed. Negative remainders are rejected; fixed additives are not
diluted by renormalizing. Emulsifiers, preservatives, stock solutions, antioxidants, chelators, and
skin-conditioning additives cannot be automatic balancing ingredients. The repeated-trial planner also holds their doses fixed;
deliberate dose changes belong in separate formula versions with a documented method.

Supplier dose checks retain their application context and add up duplicate rows of the same
material. For example, mango butter's lotion range is not applied to balms. Water-phase additions
in oil-only mixtures prompt a method review; antioxidants and chelators do not satisfy preservative checks.

Lotion controls change oil and glycerin where present; water fills the remainder. Balm controls
change wax and butter; the named oil fills the remainder. Butter added to an oil-and-wax reference
creates a new experimental mixture. Wax-free recipes compare butter and oil without a wax ratio.

Source-specific checks:

- The sunflower/arginine Ritamulse example (`lotion-scg`) caps the complete heated oil phase at 25%
  while its SCG catalog ingredient is present. Emulsifier, butter, thickener, and other ingredients
  assigned to that phase count. Its 20–25% emulsifier share is advisory, not proof of stability.
  Arginine is a stock solution. Consult the cited source for its pH measurement method.
- The sodium-lactate Ritamulse example (`lotion-easy-scg`) flags oil-phase emollients : Ritamulse outside
  the author's 3–5:1 guidance. Sodium lactate is entered at the supplied stock strength.
  Glycerin is absent. The app has no verified numerical preservation window for Euxyl k 903.
- The sodium PCA catalog entry represents a 50% aqueous solution. Its full supplied weight counts
  toward the formula; for example, 2% solution contributes 1% sodium PCA and 1% water. The
  workbench does not automatically split the stock or calculate its active content. Other stock
  strengths are different materials and require separate accounting.
- The apricot/shea cream example includes butter and cetyl alcohol in the heated oil phase.
  The calculator keeps both fixed. Use the workbench for deliberate substitutions.

[Cosmetic data](../site/cosmetics-data.ts) retains quantities, omissions, methods, and source links;
[production-model.ts](../site/production-model.ts) implements shared source checks.

## Production worksheets

| Calculation               | Meaning and boundary                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| Packed weight             | `containers × (target fill + extra fill)`                                                        |
| Starting batch            | `(packed weight + retained sample) / (1 − loss / 100)`; loss has the mixture's composition       |
| Scale target              | Target rounded to the nearest display increment; original target stays unrounded                 |
| Rounding bound            | `100 × (display increment / 2) / ingredient target`; rounding only                               |
| Minimum batch suggestions | Clear the rounding bound and optional documented minimum net weight; do not qualify the scale    |
| Actual concentrations     | Complete recorded inputs, including recalculated oil-blend shares, before processing losses      |
| Cost per container        | Planned ingredients, packaging, labor, and other costs / planned containers                      |
| Net fill                  | Filled gross weight minus that container's own tare; compared with the entered target            |
| Heating loss              | Water-phase gross weight before minus after heating, same container and no intervening additions |

Blank prices are unknown; zero is an explicit zero cost. Missing prices yield a known subtotal.
Only positive target masses require an ingredient price. The purchase helper calculates
`price/kg = total paid × 1000 / net grams`; volume quantities use entered density in g/mL. Pounds
convert using 453.59237 g, weight ounces use one sixteenth of that, and US fluid ounces use
29.57353 mL (NIST's rounded factor). Supplied solutions are priced by their whole purchased mass.
The stored price remains unrounded; receipt inputs and the calculation are retained as a batch note.
Actual composition requires all planned weights, positive total mass, and no positive outside-plan
input. Outside-plan materials remain visible and exportable. Fractions describe weighed inputs,
not finished-product assays.

Process masses accept finite decimal/scientific-notation values from 0 to 15,000 g; blank is
unrecorded. Unexpected heating mass increases and imperfect top-ups remain recordable observations.
Production dates must be calendar-valid `YYYY-MM-DD` or blank. These checks apply to live feedback,
saved/imported records, and exports.

Added fragrance replaces the same mass of carrier oil, leaving fixed recipe percentages unchanged.
Material and constituent checks use entered limits, composition data, and use categories. Candidate
trial masses use the same finished-mass percentage calculation. Applying a positive comparison level
requires a single named fragrance at 100% blend share, matching documentation for entered restrictions
and enough carrier oil. The table checks the scale at the candidate mass and lets you apply one level
before recording weights. Preservative checks follow catalog identity and compare planned
and complete actual doses, pH, and documented addition conditions. Multiple active preservative
entries remain unresolved. PE 9010 has dose guidance but unconfirmed pH/temperature windows.
These checks do not establish preservation or a generic safe fragrance dose.

## Repeated comparisons

One-ingredient plans use low, middle, and high amounts. Two-ingredient plans cross both low/high
amounts, optionally adding three or five midpoint checkpoints. Each regular level has equal fresh
batch repeats. A seed reproduces shuffled regular-run order and coded samples; checkpoints occupy
fixed positions. Material budgets include every run; handoffs retain weights, code, and protocol.

Record one response per freshly weighed and mixed batch. Extra jars/readings are not independent
repeats. Each group shows mean, range, and sample SD using `n − 1`; SD requires at least two results.
Contrasts require complete regular groups:

- One ingredient: high minus low; middle minus the average of low and high.
- Two ingredients: averaged A and B substitutions, A's difference at each B level, and the
  difference between those differences. Midpoint gaps require all checkpoint results too.

Both changes share a balancing ingredient, so these describe substitution paths. There are no
significance tests, fitted response surfaces, rankings, or automatic optima. Different recipe or
measurement settings keep separate response contexts during a visit.

Spread, indentation, and visible-separation checklists supply method fields, not numerical predictions
or acceptance limits. The user specifies the conditions and combines readings consistently within
each fresh batch. Applying a checklist leaves recipe percentages and preparation settings unchanged.

Summaries start at six significant digits and expand to distinguish nearby values, up to 15 digits.
Hover text, observations, chart coordinates, and exports retain longer/raw values. See
[methods-model.ts](../site/methods-model.ts) and the [calculation review record](reviews/calculations.md).
