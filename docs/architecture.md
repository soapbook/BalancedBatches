# Architecture

[Documentation index](../README.md#documentation) · [Calculations](calculations.md) ·
[Data and backups](data-and-backups.md)

## Application structure

The site is a static Vite build with TypeScript and ordinary DOM controls. Research data,
calculations, and page rendering are separate modules. Calculations run in the browser; the app has
no server API for formulas or observations. Browser storage holds explicitly saved work.

[app.ts](../site/app.ts) assembles sources and selects hash routes. [index.html](../site/index.html)
contains the shared shell, workspace home, and static deodorant sections. Home and the deodorant
tools initialize at startup. Other tools build their views on first visit or when another tool
transfers work to them.
Lotions and balms share one initializer. Once mounted, a view keeps its controls and draft in memory.
Route changes show one view, mark its navigation link, and focus its heading or the requested detail.
Working drafts survive reloads in per-tab session storage. The First batch guide uses the shared
batch-record model and storage lock for explicit workspace saves.

## Module map

| Area                             | Research and calculations                                                                                                                                                                                        | Interface                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Workspace home                   | [home-model.ts](../site/home-model.ts)                                                                                                                                                                           | [home.ts](../site/home.ts)                                                       |
| Guided learning batches          | [starter-data.ts](../site/starter-data.ts), [starter-model.ts](../site/starter-model.ts)                                                                                                                         | [starter.ts](../site/starter.ts)                                                 |
| Deodorants                       | [data.ts](../site/data.ts), [model.ts](../site/model.ts)                                                                                                                                                         | [app.ts](../site/app.ts)                                                         |
| Lotions and balms                | [cosmetics-data.ts](../site/cosmetics-data.ts), [cosmetics-model.ts](../site/cosmetics-model.ts)                                                                                                                 | [cosmetics.ts](../site/cosmetics.ts)                                             |
| Scent planning                   | [scent-data.ts](../site/scent-data.ts), [scent-model.ts](../site/scent-model.ts), [scent-draft.ts](../site/scent-draft.ts)                                                                                       | [scents.ts](../site/scents.ts), [scent-reference.ts](../site/scent-reference.ts) |
| Ingredients and working formulas | [ingredient-data.ts](../site/ingredient-data.ts), [ingredient-uses.ts](../site/ingredient-uses.ts), [ingredient-guidance.ts](../site/ingredient-guidance.ts), [ingredient-model.ts](../site/ingredient-model.ts) | [ingredients.ts](../site/ingredients.ts)                                         |
| Batch records                    | [production-data.ts](../site/production-data.ts), [production-model.ts](../site/production-model.ts), [record-fields.ts](../site/record-fields.ts), [batch-summary.ts](../site/batch-summary.ts)                 | [production.ts](../site/production.ts)                                           |
| Repeated comparisons             | [methods-data.ts](../site/methods-data.ts), [methods-model.ts](../site/methods-model.ts)                                                                                                                         | [experiments.ts](../site/experiments.ts)                                         |
| Formula versions and notes       | [library-model.ts](../site/library-model.ts), [storage.ts](../site/storage.ts)                                                                                                                                   | [library.ts](../site/library.ts), [workspace.ts](../site/workspace.ts)           |
| Workspace backup and import      | [backup-model.ts](../site/backup-model.ts), [library-model.ts](../site/library-model.ts), [storage.ts](../site/storage.ts)                                                                                       | [workspace-files.ts](../site/workspace-files.ts)                                 |
| Glossary                         | [glossary-data.ts](../site/glossary-data.ts)                                                                                                                                                                     | [glossary.ts](../site/glossary.ts)                                               |

[scent-materials.ts](../site/scent-materials.ts) builds Scent studio's choices directly from the
ingredient library and scent-reference names. Trials continue to store exact names and parts;
selectors recognize exact matches when rendering existing drafts or files.
[scent-preset-data.ts](../site/scent-preset-data.ts) holds the sourced mass ratios and explicit
project comparisons. [scent-preset-model.ts](../site/scent-preset-model.ts) searches presets and
creates a dose-free draft with provenance in the notes; [scent-presets.ts](../site/scent-presets.ts)
handles preview and selection. Whole-trial undo remains in the main scent view. The current draft,
full-trial undo, and mix undo share one session-storage write. Optional recovery fields are validated
independently, so damaged history does not discard a valid current blend. Trial files contain only
the active draft.

Shared modules:

- [types.ts](../site/types.ts): formula, ingredient, record, comparison, and workspace types.
- Workspace home reads the shared workspace for combined search without writing records. Formula
  and batch results use their existing addresses; comparison results use the existing draft-aware
  open callback. Workspace events refresh saved results across tabs. Recent tool paths and home
  filters use optional per-tab preferences and are excluded from backups.
  [Home styles](../site/home.css) use the visibility of the saved-work filters to compact the
  shortcuts. The layout stays compact even when a search returns no matches.
- [formula-roles.ts](../site/formula-roles.ts): shared explicit-dose rules for the workbench,
  comparison planner, and saved-formula validation.
- [comparison-runs.ts](../site/comparison-runs.ts) and [comparison-runs-model.ts](../site/comparison-runs-model.ts):
  focused sample entry and full-table views over the same response fields, recorded-result progress,
  and preparation-order navigation. Only the view preference uses optional per-tab storage.
- [measurement-methods.ts](../site/measurement-methods.ts): home-comparison checklists and response
  context keys that separate measurements made under different methods or designs.
- [purchase-price.ts](../site/purchase-price.ts) and [purchase-price-ui.ts](../site/purchase-price-ui.ts):
  delivered purchase quantity/price conversion, explicit volume density, and recorded calculation notes.
- [dom.ts](../site/dom.ts): required-element checks, errors, and optional numeric input.
- [navigation.ts](../site/navigation.ts) and [navigation-model.ts](../site/navigation-model.ts):
  screen routes and visibility, per-screen reading positions, sticky-table focus visibility, and
  navigation centering. Screen targets are sibling boundaries: content up to the next target belongs
  to that screen. Shared controls precede the first target; printable output stays outside wrappers.
  Route changes update screen navigation for the destination. Renderers that replace navigation or
  change screen availability update their own view. Production screen addresses include a record ID;
  canonical screen keys still govern visibility and reading positions. Record lookup preserves
  working drafts and handles missing browser-local records.
- [starter-graphics.ts](../site/starter-graphics.ts): original recipe-process SVGs and a percentage
  grid with exact fractional cells, matching legends, and pointer/keyboard highlighting.
- [tab-state.ts](../site/tab-state.ts) and [ingredient-browse.ts](../site/ingredient-browse.ts):
  bounded, optional per-tab browsing preferences, separate from saved workspace data.
- [source-model.ts](../site/source-model.ts) and [source-browser.ts](../site/source-browser.ts):
  reference search, ingredient/document filters, reverse links built from actual ingredient citations,
  retained disclosures, and source detail links. Document groups use existing declared types for
  browsing; they do not grade evidence. Source and glossary links temporarily reveal filtered-out
  entries without changing stored filters. Those visits are represented by their hash routes.
  Source cards stay in the document while the browser defers offscreen layout. The source list
  remembers a visible card and its viewport offset so changes in estimated card heights do not
  displace the reader after reload.
- [theme.ts](../site/theme.ts), [styles.css](../site/styles.css), and [mark.svg](../site/mark.svg):
  appearance preference, responsive styles, and shared logo/favicon.
- [csv.ts](../site/csv.ts), [download-name.ts](../site/download-name.ts), and
  [record-export.ts](../site/record-export.ts): spreadsheet escaping, bounded filenames, and shared
  CSV/print calculations.
- [vite.config.ts](../vite.config.ts) bundles the site and emits the maintained research report and
  licensing files into `dist/`. It also serves the report at the same path during development.
- [tests](../tests): model, validation, source integrity, storage, export, and glossary regressions.

## Boundaries worth preserving

Runtime validation checks imported JSON and browser storage independently of TypeScript types.
Catalog identities drive ingredient guidance; display names do not acquire research evidence.
Unknown materials keep an explicit unclassified identity. Shared models enforce source constraints
across calculator, record, comparison, and import paths.

All saved formulas, notes, records, and comparisons share one workspace. The storage layer validates
and merges before writing, preserves unrelated entries, and checks the saved version a draft was
based on. The UI acquires a browser storage lock for writes. See [data and backups](data-and-backups.md)
for file formats and conflict behavior. Workspace import previews use the same merge validation
as the final write, then recheck the latest workspace under the lock. Small file previews use a
separate per-tab session key; large previews stay in memory to reserve space for working drafts.

Exports share record validation and worksheet calculations. Preserve raw observations and numerical
values when changing display formatting. Keep source notes and method text with saved versions and
transferred batches.

## Working drafts

Working copies use [draft-state.ts](../site/draft-state.ts) and required-field templates in
[draft-shapes.ts](../site/draft-shapes.ts). Session keys include the site path. Captures run after
input and actions, after shared saves, and before page hiding; unchanged snapshots avoid writes.
Maps and non-finite numeric inputs are encoded explicitly so incomplete work is not converted to
zero or null. Workbench headers also retain raw input values before validation succeeds. Production
and comparison snapshots retain all working records, result contexts, and original saved baselines;
notebook drafts and pending formula saves retain their conflict baselines too.
The comparison planner keeps its optional-section visibility in a separate `comparison-view`
working draft, so adding interface preferences does not invalidate existing comparison drafts.
The library's `library-views` working draft retains section visibility, raw version-comparison
fields, and notebook filters by formula/version address. Capturing the rendered address before
replacement keeps each view's settings separate when changing formulas or versions. Notebook text
and saved conflict baselines remain in the existing library draft.
The [workbench model](../site/workbench-model.ts) retains separate formula drafts and one closed draft
for undo, and restores earlier single-draft snapshots. Optional history is validated separately
from the active editor. The [notebook model](../site/notebook-model.ts) retains per-formula collections of working notes and
their active editor, and restores the older single-note draft format. Pending note saves update
only the submitted draft's baseline. Restoring does not
readjust those baselines to current shared data. Workspace exports remain limited to explicit saves.

## Optional browser integration

The app feature-detects `document.modelContext` to register the read-only
`calculate_deodorant_batch` tool. It uses reference recipes and current spoon factors with a 5–500 g
batch range. Registration ends on `pagehide` and restarts after a back-forward cache restore. The ordinary interface works without it; browser
support and runtime registration were not established by historical checks.
