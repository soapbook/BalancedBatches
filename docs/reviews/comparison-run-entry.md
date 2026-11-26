# Focused comparison run entry

[Review index](README.md) · November 16, 2026

Batch comparison run sheets now open with one sample's fields at a time. A code list follows the
existing shuffled preparation order. Each sample identifies whether its result is unentered,
entered, or needs correction. Selecting a code reveals its original row and focuses its result.
Previous/Next and Enter/Shift+Enter move through that same order. Next unrecorded result skips
entered results and wraps to earlier unfinished entries. Textarea Enter behavior is unchanged.

The progress strip counts finite measured results within the existing recorded-response bounds.
Zero and negative results count; blanks, non-finite values, and out-of-bounds values do not.
Preparation and observation notes alone do not count as a measured result. This progress describes
entry, not preparation, measurement quality, or review. It does not change the analysis rules for
regular runs and midpoint checkpoints.

All runs restores the complete table. Both views use the same mounted fields and response model;
switching views does not copy, round, or replace measurements and notes. The view preference stays
in optional per-tab storage, separately from comparison drafts and workspace backups. A fresh
render selects the first unfinished result, or the first run when every result is entered.

The sample list scrolls within a bounded height for longer plans. Selected codes stay visible when
the list resizes. Result-chart points reveal the corresponding run sheet and focus its result,
including when another run was selected in the focused view. Preparing a sample still transfers
the original run formula, order, repeat, protocol, and preparation notes to a batch record.
Calculation, comparison, draft, and backup schemas are unchanged.

## Verification

`npm run check` passed with 196 tests, and `npm run build` passed. New regressions cover the result
entry boundaries, zero and negative values, invalid values, shuffled-code navigation, wrapping,
completion, empty lists, and preservation of response data.

Managed Chromium used a loopback development server and isolated synthetic data. Verified sample selection,
Enter/Shift+Enter, next-unrecorded navigation, invalid-entry feedback, completion, view switching,
view-preference reload, preparation/observation retention, exact numeric retention, saving and
reloading, and chart-point navigation back to a visible result field. Switching measurement setup
showed a separate empty context; restoring it recovered the earlier values and notes. A selected
midpoint from a 25-run plan transferred its sample code and run metadata to the batch plan.

Six-run and 25-run sheets were exercised. Both themes at 390 and 1440 pixels had no document-width
overflow or page errors; the complete table also stayed within the narrow page's scroll region.
Wide light and narrow dark screenshots were visually inspected. Reduced-motion emulation disabled
the progress transition. Review fixed selected-code visibility after resizing and included the
measurement unit in the result field's accessible name. These checks cover Chromium viewport
emulation, not physical devices, other browser engines, or a complete assistive-technology audit.
The original research report remains unchanged.
