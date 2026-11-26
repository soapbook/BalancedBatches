# Interaction character

Reviewed November 16, 2026. The existing lavender, pink, and teal notebook design remains the basis
for the interface. Wording, formulation calculations, saved-data formats, and research content are
unchanged.

- The sidebar's **Find a tool** opens a searchable dialog using the same 15 destinations as workspace
  navigation. Ctrl/Command K also opens it; Tab, arrow keys, Enter, and Escape support keyboard use.
- Deodorant comparison legend buttons isolate an ingredient's share across all seven recipe bars.
  Selecting the same ingredient again restores the full composition. Sorting and recipe selection
  retain the highlight.
- The first-batch guide shows checked reminder/step counts and a progress track. These reflect
  checklist entries, not formula validation or product safety. Changing batch size still clears
  preparation reminders according to the existing behavior.
- Buttons and selectable controls have brief press feedback. Checked guide rows have an accent
  edge, home tool links respond on hover/focus, and tool screens and notifications enter subtly.
  Reduced-motion preferences disable animation and transitions.
- Deodorant parts sliders use the shared recipe-control styling and expose a filled track while
  exact numeric entry remains available.

## Verification

`npm run check` passed all 191 tests; `npm run build` passed. Managed Chromium on a loopback development server
visited every top-level destination at 390 × 844 in both themes: each had one visible page heading,
no document-width overflow, and no page errors. A 1440 × 1000 comparison screenshot and narrow dark
search-dialog screenshot were visually inspected. Search filtering, arrow-key selection, Enter
navigation, Escape, ingredient highlighting/reset, and preparation reminder update/reset were
exercised using an isolated synthetic browser context. No saved user records were used.

This is Chromium viewport emulation, not physical-device, Safari, or assistive-technology testing.

## Follow-up review

The final pass visited 50 top-level and nested destinations at 1440 and 390 pixels wide (100 route /
viewport checks), with no missing page headings, document overflow, or page errors. Keyboard checks
covered empty search results, reopening with Ctrl K, Escape from a populated search field, returning
focus to the launcher, and moving focus to the destination heading after selection. Reduced-motion
emulation returned zero transition duration. Checklist counts survived reload in the isolated tab.

Review findings addressed: the older calculator track selectors overrode the shared slider style;
explicit matching selectors now expose the filled track and larger thumb. Checklist updates now
retain their fill element and only change the live-region label when the checked count changes.
Escape explicitly closes the tool dialog even when Chromium would otherwise consume the key to
clear a populated search input. The updated slider and home layout were also visually inspected.

## Workbench and weighing follow-up

The formula workbench now uses the same exact percentage-square diagram as the first-batch guide.
Its colors match the ingredient rows; pointing to or focusing a row highlights its share. Editing
percentages updates the diagram without losing focus. Invalid or incomplete formulas hide the
preview, and unrelated method edits do not rebuild it. Existing draft and backup formats remain
unchanged.

Batch weighing now has an accessible entry-progress track and an accent edge on recorded rows.
Zero counts as a recorded weight; invalid readings remain uncounted and retain priority for the
correction button. Progress represents recorded entries, not agreement with targets or validation.
The narrow-layout review found a stripe overlapping ingredient text; the stripe now follows the
outer card edge at mobile widths.

Managed Chromium on loopback verified keyboard highlighting through percentage edits, invalid-input
hiding, recipe loading, copied-draft refresh, and both themes at 390 and 1440 pixels wide. Balm,
lotion, and deodorant previews were exercised. Isolated synthetic weighing checks covered blank,
zero, negative, and complete entries, correction focus, and reload restoration. No page errors or
horizontal document overflow were observed. Reduced-motion emulation disabled diagram transitions.
Screenshots of the wide workbench and narrow dark weighing sheet were visually inspected.
The percentage-area regression now also covers every maintained reference formula.

## Browsing and comparison follow-up

Ingredient, source, and glossary browsing now show removable chips for active constraints. Removing
one keeps the other constraints and returns focus to its input; collapsed advanced ingredient
controls are revealed before receiving focus. Removing the ingredient-scope chip shows all materials,
while the existing reset action still restores the natural-focused default. Chips render user text
as text, including markup-like queries.

Ingredient comparisons show three slots, a selection count, and accent borders on selected cards.
Empty slots are omitted on narrow screens. Picks retain the existing three-material limit and remain
available when filters hide their cards. The tray stays in document flow so it cannot cover research
notes. No saved-record or browsing-preference schema changed.

Managed Chromium checks used isolated synthetic data and a loopback development server. Verified independent chip
removal, keyboard activation and focus return, folded advanced filters, linked sources outside
filters, three-pick enforcement, removal after filtering, selection reload, and comparison navigation.
All three browsing screens were checked at 390 and 1440 pixels in both themes with no page errors or document
width overflow, including a 300-character unbroken search. Wide and narrow dark tray screenshots
were inspected. `npm run check` and `npm run build` passed; physical devices and other engines were
not tested.

## Recipe exploration follow-up

Lotion and balm recipe legends now highlight matching ingredient groups across their reference bars,
as in the deodorant chart. Selecting the same group restores the full composition. Recipe selection
and chart-mode changes retain the selected group. The legend groups use the maintained chart colors,
including stock solutions with distinct identities; quantities and ratio denominators are unchanged.
Keyboard buttons expose their pressed state. Opacity transitions respect reduced motion.

Managed Chromium verified both charts at 390 and 1440 pixels in both themes: keyboard selection,
pressed state, ingredient dimming, recipe-change retention, reset, and no page errors or document
width overflow. `npm run check` (191 tests) and `npm run build` passed.

## Scent overview follow-up

The scent planner now shows a live share strip and labeled material buttons. Colors identify row
positions, not aroma families or safety ratings. Clicking a label focuses its share slider; focusing
a material dims the other segments. Sliders, Even mix, Undo mix change, and reload update the same
preview. Invalid parts hide it. Exact parts, concentration, batch calculations, and trial file formats
are unchanged; named zero-share materials remain available to edit.

Managed Chromium in an isolated context verified preset loading, keyboard share adjustment, label
focus, equalization, undo, reload, and invalid-parts hiding. The preview matched 0.1/99.9 and 50/50
shares. Both themes at 390 and 1440 pixels had no document overflow or page errors. A wide dark
screenshot was inspected. `npm run check` (191 tests) and `npm run build` passed.

## Saved-formula browsing follow-up

Saved-formula cards now preview the latest version with a proportional composition strip and the
first three positive ingredients (with a remaining count for longer formulas). The strip is decorative;
the text identifies the latest version, and opening a card still opens the existing version tools.
Cards have hover, focus, and press feedback with reduced-motion support. Library filters now use the
same removable chips as reference browsing; removing one preserves the others. Empty libraries keep
their original starting guidance. Saved formulas, versions, and backup schemas are unchanged.

Managed Chromium used an isolated context to save two synthetic formulas and a second version of
one formula. The cards showed V1 and V2 with the latest 75/25 composition; keyboard opening reached
version details. Removing a search chip preserved product filtering and returned focus. Both themes
at 390 and 1440 pixels had no document overflow or page errors. A wide dark library screenshot was
inspected. `npm run check` (191 tests) and `npm run build` passed.

## Final review of the three follow-ups

A single-material scent label now focuses the material selector when its share slider is disabled.
Chromium verified that fallback, eight-material blends with long custom names, equal 12.5% segments,
last-label focus, and zero transition duration under reduced motion. Empty formula libraries retained
their starting guidance and hid filter chips. Switching the lotion chart to ratios and back retained
its ingredient spotlight; its rendered legend and chart were visually inspected. No page errors or
mobile document overflow were observed in these edge checks. The new overview and library previews
use existing data only, without modifying research claims or saved-record formats.

The rendered lotion review also exposed the working-recipe context line crowding the screen
navigation. Added spacing before navigation in both lotion and balm workspaces.
