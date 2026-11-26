# Comparison interface simplification

Reviewed October 24, 2026. Batch comparisons had accumulated a persistent record-management panel
and a planning form that presented everyday choices, run-order options, and measurement setup at
once. This pass simplified that workflow without changing the comparison models or file formats.

Plan now groups the recipe, ingredient ranges, batch size, and repeats. Each ingredient selector
sits beside its low/high percentages. Design options and Measurement setup use native disclosures
with closed summaries, retaining their expanded state per tab. Invalid hidden balancing or
shuffle settings reveal Design options. A live total shows fresh batch count, mass per batch, and
total material, with a direct action to review the test recipes.

The heading identifies the working comparison and keeps Save visible. More actions contains New
comparison and Remove saved copy; the Working comparison selector appears only when there are
multiple choices. Screen labels now use Plan, Test recipes, Ingredients, Run sheet, Results, and
Files, retaining their existing routes. Imported comparisons open their plan as a new unsaved copy.
Compact phone headings and wrapping controls leave more room for the task.

## Verification

`npm run check` passed formatting, TypeScript, lint, and all 187 existing tests. `npm run build`
passed with the existing large-bundle advisory. This pass changed interface code and documentation;
it did not add tests that duplicate the markup or alter calculation and storage models.

Chromium server-browser checks used isolated incognito tabs on the loopback development origin:

- One-ingredient and two-ingredient plans produced the expected live totals and test recipes.
  Batch size, repeats, comparison name, selected method, and open/closed sections survived real
  reloads. A blank batch size stayed blank after refresh and disabled saving until corrected.
- Selecting a conflicting balancing ingredient revealed Design options and the correction message.
  A blank shuffle key also disabled saving and showed its error; correcting it restored the plan.
- Applying the indentation checklist updated its fields and closed summary. A run result remained
  separate while changing the measurement and returned with the original method after reload.
- Save, New comparison, draft switching, and Remove saved copy worked. Removal retained the
  working copy. A second tab received another saved comparison without replacing its own editor
  or producing a conflict for unrelated work.
- Comparison JSON downloaded and reimported through the native file-input tool, opening a new
  unsaved plan. The OS file-picker dialog itself was not tested.
- More actions closed on Escape, outside clicks, navigation, and actions. Escape returned focus to
  its summary. Keyboard Enter toggled Design options.
- Layouts were inspected at 320, 800, and 1280 CSS pixels in light and dark themes. Controls stayed
  within the page width, including the expanded phone menu. No application console errors or
  failed requests were observed. These are Chromium viewport checks, not physical-device or
  complete accessibility tests. Test-owned saved data was removed afterward.
