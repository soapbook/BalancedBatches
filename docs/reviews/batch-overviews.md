# Batch overviews and record addresses

This October 10, 2026 follow-up makes previous batches easier to inspect and checks the screen
navigation introduced in [Focused screens](focused-screens.md).

## Changes

- Open record starts with an overview: planned mass, entered ingredient weights, recovered product,
  measured container fills, observations, and an ingredient table. Links open the relevant worksheet.
- Missing measurements remain unentered; zero stays zero. Partial or unplanned ingredient weights
  cannot produce weighed percentages. Invalid planning or process entries do not hide unrelated evidence.
- Record screens include a batch ID in their address. A saved record reopens after reload even when
  another record was saved as active. Missing records return to All batches with a persistent explanation.
  Working drafts remain available across screen and record changes during the visit.
- Mobile record headings leave more room for data. Screen selectors retain keyboard focus. More actions
  has ordinary-height buttons and closes on Escape, outside clicks, or navigation.
- Library screens preserve comparison settings and version-select focus. Details refresh after saved
  workspace changes. Save confirmations appear after opening the saved version.

## Verification

Formatting, strict TypeScript, lint, all 138 tests, and the production build pass. New model tests cover
missing and zero readings, essential-oil replacement, unplanned weights, and independently invalid
planning/process fields. Routing tests cover record IDs and malformed record addresses.

Chromium browser checks exercised two test-owned records on the development origin. A partial
39.8 g wax entry showed no percentages; entering 160 g oil produced 199.8 g of weighed inputs.
The overview displayed a 195 g recovery, one 30 g net fill, and multiline observations. An unsaved
39.7 g edit stayed with its record while opening the other batch and returning. Reloading batch A's
address reopened A while B remained the saved active record. Validation revealed and focused a blank
scale-step field or a negative recovery field on the appropriate screen, keeping the record ID.

390, 1280, and 1920 px layouts were checked with light and dark appearances. No horizontal page
overflow occurred. Mobile menu buttons measured approximately 44 px after the correction. The Screen
selector retained focus across successive keyboard changes. Browser Back/Forward controls, physical
hardware, other engines, print output, and file pickers were not exercised.

A test-owned formula exercised three versions, older-version addresses, the mobile Screen selector,
and a 75 g comparison setting retained across library screens. A new saved batch appeared in its
formula's related-record table, and opening it led to its own overview. Formula save confirmations
remained visible. All three test-owned batches were removed through the UI; a reload confirmed no
saved development batches or comparisons remained. The test formula was archived on that origin.
Hosted browser research data was unaffected.
