# Reference browsing

Reviewed October 24, 2026. This pass connected formulation work with the source notes already kept
in the project and retained reference-reading context through refresh.

Shared formula, batch, ingredient, and research citation links now open a source entry in the site.
Source headings have shareable `#sources/<id>` links; the original external document remains
available through Open original source. Following a source link reveals the entry and opens its
evidence notes without resetting the current search, ingredient, or document filters.

The source library adds five broad document groups, derived from existing source types. These
describe documents rather than grading their evidence; each entry retains its original type and
limits. Ingredient, group, and text filters combine. Source filters and expanded evidence and
ingredient disclosures survive refresh in their current tab, and older source preferences retain
their search and ingredient selections.

Glossary search and topic filters also survive refresh. Linked terms remain accessible outside the
current filters. Sources and glossary both label that case and offer Return to filtered results,
which preserves the filters and focuses Search. Changing a filter ends the linked-entry visit.

## Verification

`npm run check` passed formatting, TypeScript, lint, and 187 tests. Four new regressions cover source
grouping and combined filters, preference compatibility and validation, bounded source disclosures,
and glossary preferences. `npm run build` passed with the existing large-bundle advisory.

Chromium server-browser checks used isolated incognito tabs:

- Ingredient, manufacturer-text, and supplier-document filters combined to find the expected
  tocopherol document. Evidence and ingredient links stayed expanded after a real reload.
- A recipe citation revealed its source outside those filters, opened the evidence notes, and
  focused the source card. Reload preserved the original filters and the linked target. Returning
  to filtered results restored the prior result set and focused Search.
- Glossary search and topic survived reload. A linked term outside the topic appeared alongside the
  matching term; returning retained both filters and focused Search.
- Empty source search and Reset filters recovered correctly. Keyboard selection retained focus in
  Document type; a source heading opened the expected note and keyboard Tab reached its link.
- A second tab began with independent default source preferences. Its document-type edits left the
  first tab's filters and open notes intact. Reference browsing made no saved-workspace writes.
- Source and glossary layouts were inspected at 320, 800, and 1280 CSS pixels, in dark and light
  themes. Controls and linked-entry notices stayed within the page width. No application console
  errors or failed requests were observed. These are Chromium checks, not physical-device tests.
