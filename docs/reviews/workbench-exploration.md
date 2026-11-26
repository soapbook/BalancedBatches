# Workbench exploration

[Review index](README.md) · November 16, 2026

The formula workbench now puts direct proportion adjustment beside a live comparison with the
starting recipe. Choose a base ingredient and move its slider to exchange mass with the balancing
ingredient. Percentage squares, numeric rows, gram targets, and the comparison update together.
Materials requiring an explicit dose remain in the numeric editor. Available slider bounds enforce
mass conservation and the existing source constraints; they are not recommended use ranges.

The comparison shows only changed ingredients, aggregating matching catalog materials. Both recipes
use the current batch size for the signed gram differences. It describes composition changes, not
predicted performance. Numeric editing remains available without changing its precision.

Each working draft has up to 30 proportion changes available for undo/redo during the page visit.
A continuous pointer drag is one adjustment. Valid numeric edits also enter that history. Blank or
oversized numeric percentages offer a restore-last-valid action. Undo changes proportions without
reverting the formula name, method, or batch size. Changing ingredient identities, the ingredient
list, or the balancing ingredient starts a new history. Copying a draft starts an independent one.
Refresh retains the current draft through the existing tab storage, but starts a fresh undo history.
Saved formulas, versions, workspace backups, and draft storage schemas are unchanged.

## Verification

`npm run check` passed with 194 tests, and `npm run build` passed. New regressions cover every
maintained reference formula's exploration bounds, total mass, unchanged other doses, rejected
inputs, snapshot isolation, bounded history, and undo/redo branching. The source ceiling is tested
with both an oil adjustment and a heated-oil balancer imposing a lower water bound.

Managed Chromium used a loopback development server and isolated synthetic data. Checks covered ingredient selection,
keyboard bounds, pointer dragging, one-step drag undo/redo, numeric-edit undo, blank and oversized
input recovery, independent draft switching/copying, balance changes, and refresh retention. The
SCG oil maximum and water minimum remained valid; explicit-dose materials were absent from the
slider selector. Adjusted quantities reached saved formula versions and batch weighing targets.
Undo retained separately edited names, methods, and batch sizes.

A single-material formula disabled exploration and explained how to enable an exchange. A final
smoke check covered the recipe screens, scent studio, ingredient screens, batch list, formula
library, practice, sources, and glossary with no page errors or document-width overflow.

Both themes at 390 and 1440 pixels had no document-width overflow or page errors. Wide light and
narrow dark screenshots were visually inspected. Browser review caught and fixed a temporary
disabled state that interrupted native pointer drags, and aligned wrapped mobile action buttons.
Checks cover Chromium viewport emulation, not physical devices or other browser engines. The
original research report remains unchanged.
