# Scent studio workflow refinement

Reviewed October 19, 2026. This follows the [initial UX pass](scent-studio-ux.md).

## Behavior

Scent studio is a single planner. The decorative circle, promotional headings, and separate Blend
ideas and Testing & safety screens were removed. Useful background reading is now in Research &
practice → Scent formulation. Previously published reference routes redirect there; Start here
remains the homepage and workspace navigation retains its order.

Compact material rows show blend shares beside their relative weight parts. Optional family labels,
notes, and file controls expand separately. Batch settings sit beside the blend on desktop. Invalid
or unfinished batch entries retain independently calculated blend shares. Positive trace quantities
use scientific notation when fixed decimal places would display zero.

Trial JSON retains all draft fields, including unfinished entries and notes. Restore validates the
format and size, previews the incoming trial, and offers Undo restore after applying it. Clear plan
retains its undo action. CSV contains entered context, blend shares, and available batch targets;
it explicitly identifies ratio-only exports. Trial files remain separate from workspace backups.

## Verification

- `npm run check` passed formatting, strict TypeScript, lint, and 146 tests. Regressions cover
  independent blend shares, mass conservation, blank versus zero concentration, positive trace
  display, trial-file round trips and malformed files, and relocated reference routes.
- `npm run build` and `git diff --check` passed.
- Chromium checks covered desktop and
  320/375 px mobile layouts in light and dark themes. Long material identities wrap in results;
  the table scrolls within its own region at narrow widths. No page overflow or browser errors
  were observed in the changed views.
- Exercised a 2:1 blend at 0.75% in 60 g, zero concentration, blank concentration, missing batch
  mass, trace weights, the eight-material limit, removal focus, mobile shortcuts, and reloads.
- Downloaded real trial JSON and CSV files and inspected their contents. Uploaded the downloaded
  JSON, previewed it, applied it, and undid the replacement. Checked cancellation, partial entries,
  notes, family labels, invalid and oversized files, and names containing HTML-like text.
- Injected unreadable draft data and a storage quota failure into the test-owned tab. Earlier bytes
  remained downloadable and were restored by undo; storage failure left calculation and JSON export
  available. Test patches were removed by reload.
- Both old reference addresses opened the relocated reading screen. No saved formulas, batches,
  or comparisons were changed during testing.

Viewport emulation does not establish physical-device or Safari behavior. Source references were
relocated and condensed; this pass did not perform new scientific or regulatory research.
