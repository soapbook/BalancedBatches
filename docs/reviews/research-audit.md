# Research and algorithms audit

_Initial review October 13, 2026; follow-ups October 14 and October 19, 2026_

## Scope and result

Reviewed the maintained deodorant formulas, research findings and source records; ingredient
guidance; spray and mass-conversion calculators; cosmetic percentage balancing; production and
fragrance checks; the repeated-comparison planner; and the advice exposed in the report and research
panels. The corrected user-facing summary is the [current deodorant report](../research/deodorant-report.md).
The August 31 report remains byte-for-byte preserved as an archive, now labeled as superseded.

The principal defects were advice to choose a soda-free clay recipe for reactive skin without
evidence of finished-product tolerance, a one-time 48-hour “patch test” description that did not
match current AAD home-testing guidance, unsupported dose-response and “gentler” conclusions, and
an outdated primary report download. These have been corrected or clearly marked as historical.
Recipe ratings remain explicitly attributed to the source and review date; page-level ratings are
not presented as formula performance. The source library now records IFRA’s pending 52nd-Amendment
status and links the current NCI summary on deodorants and breast cancer.

## Source and conclusion audit

- Reopened all six deodorant source pages and checked recipe-card quantities, author reports, vote
  attribution, and observed page ratings. Seven presets remain distinct; the two Wellness Mama
  formulas are not conflated. Almost Zero Waste’s 4.6/5, 33-review page card is not assigned as a
  rating of its soda-free variant.
- Checked AAD’s home spot-testing guidance: use the normal amount on a quarter-sized area that is
  not rubbed or washed away, twice daily for 7–10 days; wash off and discontinue if a reaction
  develops. The site now distinguishes this general consumer check from diagnostic patch testing
  and from evidence of underarm tolerance.
- Rechecked NCI’s July 2024 summary: it says the best studies found no evidence linking chemicals
  typically found in antiperspirants and deodorants with breast-tissue changes. Recipe-blog cancer,
  detox, and adjustment-period claims are not adopted as findings.
- Rechecked IFRA’s October 7, 2026 update: the 52nd-Amendment consultation had ended and formal
  notification of final Standards was expected in January 2027. The site retains the 51st guidance
  as a dated category reference and warns users to confirm current supplier documents and dates.
- Reconfirmed the historical bicarbonate report, forearm pH study, and supplier-sponsored magnesium
  blend study are not direct comparative trials of these finished recipes and do not set a safe DIY
  dose. No controlled head-to-head efficacy, tolerance, stability, or shelf-life evidence was found.

## Algorithm inspection

- **Deodorant mass model:** normalizes known nonnegative ingredient weights to 100%; rejects unknown
  IDs, non-finite values, and zero totals. Batch scaling preserves mass fractions. Recipe conversions
  use editable spoon factors but keep stated gram and weight-ounce inputs fixed. The soda:starch and
  powder:carrier denominators match the displayed labels; undefined denominators remain undefined.
  Paired substitutions preserve total mass and reject levels beyond the available pair.
- **Spray dilution:** calculates a 2:1 spirit-to-vinegar volume split and scales the entered ABV and
  vinegar acidity by the one-third vinegar/two-thirds spirit fractions. This is mathematically
  consistent under the visible additive-volume assumption; it does not estimate pH, efficacy, or
  skin safety. The interface now states these limits.
- **Cosmetic formulas:** enforces percentages totaling 100%, calculates water as the balance, rejects
  negative water, and applies the source-specific Ritamulse heated-oil-phase cap. Named emulsifier
  ratios and reference ranges are not treated as proof of stability.
- **Production worksheet:** yield and transfer-loss arithmetic, entered-density volume purchases,
  NIST customary-unit factors, ingredient rounding bounds, fills, costs, and actual-input fractions
  follow their documented definitions. Fragrance checks sum entered oil and shared-constituent
  contributions against user-provided limits and document categories; they do not infer a generic
  safe dose or complete IFRA assessment. Preservation windows remain unresolved where references do
  not provide them.
- **Repeated comparisons:** the planner holds non-adjustable functional additives fixed, balances
  recipe changes through a selected base ingredient, applies source caps, and creates equal fresh
  batch repeats. Seeded Fisher–Yates shuffling makes corner-run order reproducible; midpoint
  checkpoints are inserted at planned fixed positions. Group summaries use means, ranges, and sample
  standard deviations. Contrasts match the one-factor and two-factor designs and are shown only when
  the regular comparison groups are complete. No p-values, blocking adjustment, optimized formula,
  or validated test result is implied.

No arithmetic defect was found in the inspected paths. After these edits, formatting, type checking,
lint, all 138 existing tests, and the production build passed. The tests also check unique source IDs
and that finding, formula, and ingredient references resolve after the IFRA source addition.

## Changes

- Added a maintained current report and made it the primary download; retained the original snapshot
  with its documented SHA-256 and an explicit historical warning.
- Corrected prior-reaction guidance, clarified ratings and home testing, refreshed NCI attribution,
  and added IFRA amendment status.
- Added the review date to the research page and deodorant calculation exports.
- Added an explicit safety and scope notice to the alcohol-and-vinegar dilution panel.

## Follow-up — October 14, 2026

- Clarified that aqueous lotions need finished-product microbial protection, while a preservative-free
  route depends on a documented low-microbial-risk assessment of the finished product and its use.
  ISO 29621 allows this assessment-based low-risk route; FDA guidance identifies ineffective
  preservation among contamination risks. [ISO 29621](https://www.iso.org/standard/68310.html) ·
  [FDA microbiological safety](https://www.fda.gov/cosmetics/potential-contaminants-cosmetics/microbiological-safety-and-cosmetics).
- Made the comparison-page rating notice visible and date-specific: October 13 source-page ratings
  are popularity signals, not efficacy or safety evidence. Renamed the 4.6/5 card as page-level in
  the formula detail so its shared four-recipe attribution is clear.
- Updated the maintained review date to October 14, 2026. The rating observations retain their
  October 13 date.

## Follow-up — October 19, 2026

- Added a 2023 review of deodorant mechanisms and an EEMCO methods reference. The research notes now
  separate direct odor outcomes from indirect microbiology or chemical measures and distinguish
  odor control from sweat reduction.
- Added one small randomized trial of 1.1% zinc oxide in a specific oil-in-water emulsion (30
  healthy volunteers, 13 days). Its reported odor and microbiology findings remain specific to that
  study; they do not establish a dose or validate any workspace recipe.
- Updated the scent-studio evidence note: laboratory antimicrobial findings for particular
  essential oils do not demonstrate finished-product odor efficacy, tolerance, or a safe skin dose.
- Updated the maintained deodorant review date. The source-recipe rating observations retain their
  October 13, 2026 date.
