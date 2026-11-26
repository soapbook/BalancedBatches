# Formula library simplification

Reviewed October 24, 2026. Saved-formula details previously displayed version-analysis controls,
difference tables, batch records, and comparisons above the notebook. This pass made those views
optional and reduced the common note-writing form.

Compare versions now opens on demand, with the selected versions and mass in its closed summary.
Ingredient mass ratio expands within it. Linked batches and comparisons groups both record tables
and shows their counts while closed. A formula with only one version omits version analysis.
Working note appears only when multiple drafts are available. Related batch/comparison selectors
expand separately and are absent when the formula has no records. Dates, version scope, note text,
saving, and conflict recovery remain directly available. Phone headings use less space, and
disclosure labels wrap beside their indicator.

Expanded sections, comparison fields, ratio selections, and the saved-note filter are retained for
each formula/version in the current tab. This includes incomplete mass entries. A separate draft
key leaves existing notebook text and conflict baselines compatible. On the two-version test
workspace at 1280 CSS pixels, the note textarea moved from about 2130 to 1076 pixels below the
document top with the optional sections closed.

## Verification

`npm run check` passed formatting, TypeScript, lint, and all 187 existing tests. Changes use the
existing draft and formula models; no calculation, saved-record schema, or storage-lock behavior
changed. The production build passed with the existing large-bundle advisory.

Chromium server-browser checks used an isolated incognito workspace imported through the normal
backup preview/apply flow:

- Both versioned and single-version formulas displayed the expected controls and record counts.
  Version changes retained keyboard focus. Another formula or version used its own settings and
  returning restored the earlier view.
- Recipe, analysis, ratio, linked-record, and note-association disclosures survived real reloads.
  The selected comparison mass, inverted ratio ingredients, saved-note filter, unfinished note,
  and its batch/comparison links survived too.
- Changing a note's version cleared its incompatible links while retaining view choices and text.
  New note, draft switching, and saving linked notes worked. The saved note retained both record
  associations, and the unrelated draft remained available.
- A second tab started with independent closed sections, default comparison mass, and a blank
  working note. Shared saved notes remained available.
- The comparison CSV retained the selected 125 g mass, expected ingredient weights, and chosen
  ratio. A blank mass stayed blank after refresh, showed a closed-summary correction prompt, and
  disabled export; entering a valid value restored the table and export.
- Linked batch and comparison actions opened the expected saved records. Keyboard Enter toggled
  a disclosure. Layouts were inspected at 320, 800, and 1280 CSS pixels in light and dark themes;
  tables stayed inside their scrolling regions and the page did not overflow horizontally.
  No application console errors or failed requests were observed.

These are Chromium viewport checks, not physical-device or complete accessibility tests. No OS
file-picker or print dialog was exercised. Test-owned browser data is removed after verification.
