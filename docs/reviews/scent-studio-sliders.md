# Scent studio mixing controls

Reviewed October 19, 2026. Follows the [workflow refinement](scent-studio-workflow.md).

## Behavior

Each named material has a share slider and a visible percentage. Adjusting one material
rebalances the others proportionally. Naming a material with blank parts initializes its share;
restored trials retain their existing parts. Even mix gives all named materials equal shares.
Undo mix change restores the exact parts from before the last adjustment, including a complete
pointer drag. A drag retains the starting proportions of the other materials when passing through
100% and back. Editing a name as focus moves to a slider does not interrupt that undo boundary.

Exact parts move into expandable details. Batch weight and concentration have synchronized
sliders and numeric fields. Batch buttons select 10, 30, 60, or 100 g; larger entered weights
expand the batch slider to 5,000 g. Concentration scale choices change control resolution without
changing the dose, and cannot silently clamp an existing value. Concentration remains blank until
entered or adjusted; Clear concentration restores ratio-only planning. Explicitly choosing the
slider minimum sets zero. Material sliders use 0.1 percentage-point steps; concentration uses
0.01-point steps. Exact fields retain finer entries until the corresponding slider is moved.

The controls use native range inputs with keyboard support, visible focus, and 44 px interaction
height. Status announcements do not move the controls during adjustments. Trial JSON remains
schema version 1; no file or draft migration is needed.

## Verification

- `npm run check` passed formatting, strict TypeScript, lint, and 148 tests. New model checks cover
  conservation, proportional rebalancing, zero shares, equal mixes, repeated changes, extreme
  starting ratios, invalid inputs, and input immutability.
- `npm run build` and `git diff --check` passed.
- Chromium checks exercised native pointer dragging and keyboard adjustment,
  endpoint shares, even mix, undo after a name edit, proportional initialization of a new material,
  exact entry, batch presets, expanded ranges, and blank versus zero concentration.
- A 2:1 blend at 0.75% in 60 g produced 0.3000 g and 0.1500 g targets. Invalid parts disabled
  share adjustment and opened exact entry for correction. Checked eight-material limits, removal
  focus, notes, draft reloads, actual JSON/CSV downloads, restore preview, and Undo restore.
- Reviewed 1280/1440 px desktop and 320/375 px phone layouts in light and dark themes. Long
  material names stay within the page and narrow tables scroll in their own region.

The published LAN build is verified against the committed artifacts after publication.

## Ingredient selection follow-up

Material selectors now offer all 43 ingredient-library entries and five distinct scent names
already used in the project's references. Options are derived from those data modules, with a
Custom material choice for supplier identities and other entries. Selecting an empty row initializes
its share; replacing a material retains its parts and clears the previous aroma-family assignment.
Custom selection focuses the name field. Phone selectors span the row width, with the percentage
and remove button above them.

Earlier trials remain name-based and use schema version 1. Exact known names select the matching
option; other names remain custom without rewriting their text or ratios. Reference selection
copies no drop counts, concentration, or use limits.

Checks: `npm run check` passed all 150 tests, including catalog coverage and custom-name matching;
`npm run build` and `git diff --check` passed. Collaborative Chromium checks covered native
keyboard selection, custom-name focus, replacement proportions, family reset, adding rows,
slider adjustment and undo, reloads, and restoration of an earlier JSON file with exact 2:1:1
parts. Reviewed 1440 px desktop and 320/375 px phone layouts in light and dark themes. No page
overflow was observed; mobile selectors retain 44 px interaction height.
