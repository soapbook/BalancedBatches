# Workflow review history

These are completed-review snapshots. See the [review index](README.md) for shared evidence limits and current documentation.

## October 8: records and comparison drafts

The first record format update removed legacy defaults and optional record fields. Current imports required `minimumWeight`, `pHValue`, and `preservativeTemperature`, with null for unentered measurements; malformed files, reserved IDs, invalid ranges, and nonexistent active record IDs remained rejected. There was no migration or unlocked-save fallback.

Drafts retained the saved revision they opened. Refreshing a list could no longer authorize stale overwrites. Archive restoration and removal validated latest storage under one lock/write; conflicts and failed writes preserved saved bytes. Removing a saved record retained measurements and notes in a new unsaved draft. Recorded zero remained distinct from missing data, partial numbers such as `1e` stayed invalid, hidden comparison shortcuts were disabled, and imported materials had consistent chart colors.

The 58-test review reproduced cross-tab stale conflicts, conflicting restores, missing-field rejection, restoration without replacing drafts, removal, completed-write controls, and partial/zero/blank entry behavior. Synthetic files used real handlers; OS file pickers were not automated. Nine views passed 36 checks at 320/768/1280/2560 px, followed by published 390/1280 checks.

The draft update retained separate comparison drafts and response contexts across new recipes, imports, and handoffs. Saved-study removal retained an unsaved measured copy. Fill readings gained removal/undo, immediate totals and numbering, predictable focus, and mobile cards. Errors persisted until dismissed; successes lasted six seconds with hover/focus pauses, and dismissal restored field focus. The 61-test UX review checked draft recovery, independent responses, save replacement, JSON/reload, undo, persistent import errors, and mobile fills at 320/390 px. Nine views passed 27 checks at 320/1280/2560 px.

The weighing update grouped mobile weighing targets, flags, lots, masses, and prices, including outside-plan materials. Enter/Shift+Enter moved between weights; invalid input held focus. New record retained formula, yield/scale/cost/oil setup, prices, method/operator/policy references, and storage/minimum-weight documents; it cleared batch measurements, lots, fills, pH, addition temperature, and batch notes. Copy retained everything. Outside-plan costs remained editable and exportable without an actual weight. Filenames gained identity/date/mass context, safe character handling, reserved-name protection, and bounded UTF-8 length.

The 66-test review checked all 17 presets on narrow screens, the card/table boundary, keyboard weights, repeated EO batches, clear/retain behavior, outside-plan cost recovery, and five tools' CSV/JSON names and contents. Fifteen layout checks used 320/1280/2560 px.

The recipe calculator update preserved per-recipe lotion/balm percentages, mass, comparison settings, and matching observations until reload. Reset restored reference proportions/ranges while keeping batch mass; charts still displayed reference proportions. Duplicate batches gained numbered selector labels. Selector/chart focus was retained, copy focused batch ID, failed operations revealed invalid fields, and navigation cleared old notifications while retaining destination messages. The 69-test review checked these paths, CSV recovery, and mass/date import validation; nine published views passed 320/1280/2560 checks.

## October 8: ingredients and working formulas

The ingredient library update added 35 material profiles, 16 sources, natural-focused filtering, and three-material comparisons. Origin and processing remained separate descriptors with unresolved supplier grades; matching INCI did not establish feedstock. Formulas had nullable catalog identities, and exports retained identity/research fields. Additions began at zero, one explicit balancer supplied the remainder, fixed-dose materials could not balance, and handoffs retained the selected balancer/current levels. Single-material unscented batches could be prepared but could not start substitution comparisons.

The 81-test stage covered source/identity integrity, mass conservation, unresolved shares, contextual/aggregated dose guidance, invalid IDs, preservative identity, renamed emulsifiers, trial transfers, single materials, and balancing defaults. Chromium checked search, selection persistence/limits, additions/substitutions, over-budget recovery, quoted CSV names, batch identity exports, fixed-dose substitutions, out-of-range preservative feedback, and exact run handoffs. Ten published views passed 320/1280/2560 checks with visible active navigation and focused headings.

## October 8: reusable formula library

The formula library update introduced immutable recipe versions, dated version/formula notes, linked batches/studies, archiving, common-mass percentage/gram comparisons, ratios, and CSV. Catalog identities matched materials; unknowns used local IDs. Different protocols were not pooled. Method editing avoided nested provenance, reopened formulas avoided ID collisions, and exports retained formula/version IDs.

One workspace backup included saved formulas, notes, batches, and studies; drafts remained excluded. Imports merged matching entries and compatible history prefixes atomically, rejecting divergent histories, notes, and records. Locks and stale-edit detection preserved unrelated data and failed-write bytes. Removing saved records detached notebook links while retaining notes/version associations and working copies.

The 92-test review used managed Chromium to check V1 links after V2, unchanged methods, notebook/batch links, multiple studies after reload, removal with retained responses, cross-tab note conflicts, fresh-context/idempotent backups, malformed imports, live selectors, exact-version links, zero-denominator ratios, and CSV controls. Forty-four route checks used 320/390/1280/2560 px. Published library/batch/study checks used 390/1280/2560 px; the workbench shortcut focused its editor. Isolated contexts kept the published workspace empty; Safari, physical devices, and OS print dialogs were not repeated.
