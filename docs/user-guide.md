# Using Balanced Batches

For a guided first use, open the [First batch guide](first-batch.md). For your own batch, start with
a recipe, adjust it by weight, and open a batch record to enter actual measurements. Save the
formula first if you want to keep versions and link several batches to it.

[Run locally](../README.md#run-locally) · [Find a tool](#find-the-right-page) ·
[Adjust a recipe](#choose-and-adjust-a-recipe) · [Save formulas and notes](#save-formulas-and-notes) ·
[Record a batch](#make-and-record-a-batch) · [Compare batches](#compare-fresh-batches) ·
[Back up work](data-and-backups.md)

## Find the right page

Use the sidebar or **Find a tool** to open a page. On a phone, tap the magnifying glass to
search or choose a page from the menu beside it. Use **Screen** to switch worksheets when
available. You can also append a route from the table to the workspace URL.

**Find a tool** also opens individual screens. Try “workbench”, “weigh”, “backup” or “lotion
calculator”. Search looks at tool and screen names and common tasks. To find your own formulas,
batches, or notes, use **Saved work** on Workspace home. Press Ctrl+K or ⌘K to open tool search,
use the arrow keys to move through results, and press Enter to open one or Esc to close.

| Page                 | Route          | Use it for                                          |
| -------------------- | -------------- | --------------------------------------------------- |
| Workspace home       | `#home`        | Find saved work and return to recent tools          |
| First batch guide    | `#start`       | Prepare, make, and learn from a guided batch        |
| Deodorant recipes    | `#compare`     | Compare source recipes and ingredient ratios        |
| Deodorant calculator | `#lab`         | Adjust parts by weight and size a batch             |
| Lotions              | `#lotions`     | Explore lotion recipes and three-level changes      |
| Balms & butters      | `#balms`       | Explore wax, butter, and oil proportions            |
| Scent studio         | `#scents`      | Adjust blend proportions and calculate scent trials |
| Ingredients          | `#ingredients` | Research materials and build working formulas       |
| Formula library      | `#library`     | Save versions, notes, and related records           |
| Batch records        | `#production`  | Plan fills and record actual production             |
| Batch comparisons    | `#experiments` | Repeat batches and compare measured results         |
| Research & practice  | `#practice`    | Read calculation, process, and evidence notes       |
| Deodorant findings   | `#audit`       | Review corrections to the original research         |
| Glossary             | `#glossary`    | Look up terms and examples                          |
| Sources              | `#sources`     | Search references and evidence limits               |

Workspace home opens by default. Start with the **First batch guide** or go straight to the
**Formula workbench**, **Scent studio**, or **Ingredient library**. After your first save,
these shortcuts take up less space to bring **Saved work** closer to the top.

Search **Saved work** by name, ingredient, or notes, and filter
by formula, batch record, or comparison. The search includes earlier formula versions, formula
notebook entries, and comparison observations. Archived formulas are labelled and remain findable.
Results open the latest saved formula version or the selected record, retaining any working copy
already open in this tab. **Recent tools in this tab** returns to the tools you visited; it does
not mean their drafts have been saved. Home search, filters, and recent tools survive refresh in
the current tab. Explicit saves in another tab update the saved-work list.

## Choose and adjust a recipe

### Deodorants, lotions, and balms

Select a chart row to see the ingredients and their percentages by weight. On narrow screens,
choose **View ingredients** under the selected bar to jump to the list. **Use this recipe** loads
a deodorant in its calculator. **Open calculator** returns to the working lotion or balm, including
any adjustments. The chart and its ingredient list always show the reference proportions.

Set the batch size, adjust ingredients, and inspect the weight table. The deodorant calculator
uses parts by weight. To update a spoon-based estimate, choose **Edit conversions** in
**Deodorant recipes** and enter your grams per tablespoon.

Lotion and balm edits stay with each recipe through refresh in this tab. **Reset reference**
restores proportions and suggested comparison levels while keeping batch size.

Use the lotion and balm sliders to adjust batch size or ingredient percentages, or choose a
10, 30, 60, or 100 g batch. Exact numeric fields remain available. Ingredient sliders leave the
other amounts fixed and adjust the remaining water or oil; their bounds retain fixed ingredients
and any enforced source limit. An incomplete numeric entry stays intact until you change it.
**Save to Formula library** saves the current mixture through the usual name and change-note form.
**Edit in workbench** opens a separate draft for additions or substitutions, retaining the recipe's
material names, percentages, method, and batch size. **Open base batch record** prepares the current base mixture.
On the Comparison screen, **Open sample A/B/C batch** prepares that sample directly without
retyping its proportions. The comparison settings and observations stay in place.

### Add or substitute ingredients

Open **Ingredients → Formula workbench** (`#ingredients/workbench`). Load a reference and enter
percentages for your materials. Added ingredients begin at 0%. Choose one balancing ingredient to
supply the remainder. Emulsifiers, preservatives, stock solutions, antioxidants, and chelators need
explicit amounts. Read the material notes before selecting a dose.

Use **Explore proportions** to trade weight between one ingredient and the balance while holding
other percentages fixed. **Against the starting recipe** shows each change at the current batch
size. **Undo adjustment** and **Redo** are available while the page is open. The current mixture
survives a refresh in the same tab.

**Load recipe** and **Edit in workbench** from the Formula library open separate workbench drafts.
Use **Working draft** to return to an earlier mixture, including incomplete quantities and notes.
**New copy** keeps the current mixture as a starting point for a variation. **Close draft** removes
it from the selector; **Undo close** brings back the last closed draft, including after a refresh.
These drafts stay in the current tab. Save each mixture to the Formula library to retain it after
closing the tab and share it with other tabs. Adding an ingredient from the ingredient library
opens its amount field in the workbench; adding one already present returns to its existing row.
Comparison plans support up to 500 g per test batch. Larger workbench mixtures open a comparison at
500 g while retaining their original workbench batch size.

### Choose fragrance from a recipe

The deodorant, lotion, and balm calculators offer **Optional fragrance** beside the base weights.
Choose a documented fragrance oil, then select a suggested amount to open a separate batch record
at the current recipe size. Its weighing sheet includes the fragrance and deducts the same
weight from the carrier. The supplier document, exact product identity, and use category travel
with the batch. Base CSVs and ingredient comparisons use the no-added-fragrance recipe. Use the
scented batch record to export the variation or enter another documented fragrance.

### Plan a scent trial

Scent studio's **Material** selectors offer the project's ingredient library and scent names from
its references. Choose **Custom material** to enter a supplier-specific name or another material.
Selecting a material starts its share automatically; replacing a selection retains its existing
parts. Earlier trials keep their exact names and ratios, with unmatched names shown as custom.

Drag a material's share slider to change its
balance; the other named materials rebalance to keep the blend at 100%, preserving their relative
proportions. **Even mix** gives them equal shares. **Undo mix change** restores the mix before the
last adjustment, including after a refresh. Removing a material offers **Undo removal** for the
whole previous blend. The sliders also support arrow keys, Home, and End. For a specific ratio, open
**Exact parts by weight** and enter values such as 2 and 1; parts do not need to add to 100.
Zero-part rows are omitted from calculated weights and can be brought back with their slider.

Use the batch slider or a batch-size button, then adjust a documented concentration to calculate
scent weights and the remaining base mass. Exact numeric fields remain available. **Slider range**
changes the concentration control's scale without changing the entered dose; it does not specify a
use limit. **Clear concentration** returns to blend shares only. A blank concentration means
ratio-only planning; zero is an explicit zero dose. Invalid batch entries retain the blend shares.
Slider ranges and expanded sections stay as you left them after refreshing this tab. A range
automatically expands when an exact entry needs more room, without changing the entered quantity.

The preset library remembers its search, preview selection, and open source notes in this tab.
Clearing a search with no matches returns to the previous selection. Loading a preset closes the
library so the blend controls remain in view.

Optional aroma families, trial notes, and **Trial files** expand below the blend. The draft survives
reloads in this tab. Under Trial files, **Download trial JSON** keeps all entries, including partial
work and notes. **Restore trial JSON** previews a file before replacing your entries and offers
**Undo restore**. **Clear plan** similarly offers **Undo clear**. Full-trial undo survives a refresh
in this tab; the next preset, restore, clear, or removal replaces that undo point.
**Download breakdown CSV** exports the active blend and any calculated weights for a spreadsheet;
CSV is not a restore format. Scent trials are separate from workspace backups.

Use **Research & practice → Scent formulation** for background on proportions, comparisons,
compatibility, and material limits. Scent studio does not predict intensity or choose a safe dose.
Check supplier documents for the exact materials and intended product use. Enter the plan separately
in Batch records → Fragrance to check the entered limits and calculate the weighing sheet.

### Find ingredient notes and sources

Search the ingredient library, or open Refine results to filter by product, material type, oil goal,
and things to check. Matches inside closed notes include a preview that opens the relevant section.
If filters hide search matches, Show all search matches keeps your query and broadens the search;
Reset filters returns to the natural-focused library. Open ingredient notes survive filter changes.

Select up to three materials; selected names above the cards let you remove them even when filtered
out. Review comparison jumps to the table. Compare uses and batch ideas, choosing and handling,
origin and processing, or all details. Try an oil comparison loads an example into an empty selection.
On smaller screens, property labels stay visible as you scroll across the table.

Cards explain what ingredients contribute. Research & a batch to try includes references and an
experiment idea; When to choose something else explains conditional concerns; Mixing & buying
covers method and grade details.

The Sources page combines text, ingredient, and document-type filters. Find recipes, studies,
supplier documents, guidance, or other references without typing a document's exact type. The
original type and Evidence notes stay with each entry. Formula and ingredient citation links open
the relevant entry here; Open original source opens the external document in a new tab. Source
headings have their own shareable links. Cited in ingredient notes links back to the relevant
material and opens its research notes, including materials hidden by your previous filters.

Ingredient filters, comparison selections, source filters and open notes, and glossary searches and
topics survive reloads in the current tab. Linked sources and glossary terms are revealed without
changing your filters. Return to filtered results hides an entry outside those filters and returns
to the search field. Editing a filter ends the linked-entry visit.

## Save formulas and notes

Save a workbench mixture or a batch record's base formula to the **Formula library**. Give it a
name and a change note. Each revision adds a numbered version and preserves the previous
proportions and methods.

Select a version to prepare a batch, plan a comparison, or edit a draft. **Compare versions** opens
the percentage and weight differences at a common batch mass; expand **Ingredient mass ratio**
when you want to compare two materials. **Linked batches and comparisons** shows the formula's
saved records, with counts visible while closed. Archive a formula to hide it from default lists
without deleting its history.

The library remembers expanded sections, version-comparison choices, mass, ratios, and note filter
for each formula version in the current tab, including through refresh. Changing the selected
version keeps keyboard focus. A formula with one saved version has no version-comparison controls.

In the Formula notebook, **New note** starts a separate draft. **Working note** returns to earlier
drafts when there is more than one, including unfinished edits to saved notes. A note can describe
the whole formula or one version. Expand **Link to a batch or comparison** to associate a saved
record; these controls appear when the formula has records to link. Switching formulas and
refreshing keep these working copies in the current tab. Save each note to include it in workspace backups and share it
with other tabs. If another tab changes the same note, **Keep draft & open saved note** preserves
your text as a separate unsaved note before opening the latest saved entry.

## Make and record a batch

In Batch records, use **All batches** to search by name, recipe, date, or notes. Filter saved batches
or unsaved drafts, then choose **Open record**. The search stays in place when you return to the list.
The record header keeps the batch name, recipe, date, save status, and **Save record** together
as you switch screens. **More actions** includes copying the current record and starting a new one.
Open record starts with an **Overview** of planned and weighed quantities, recovered product,
container fills, and observations. Its links open the relevant worksheet. Use the screen links
(or the mobile Screen selector) for Batch plan, Weigh ingredients, Making notes & fills, Costs,
Fragrance, or Files.

Each record screen has a batch-specific address. Reloading a saved record returns to that batch;
the address opens data stored in this browser, so use JSON backups to move records elsewhere.
Unsaved drafts also survive refresh in their original tab; save a record to open it in another tab.

In **Batch plan**, enter the container count, target fill, kept samples, and expected transfer loss.
Check the weighing sheet against your scale. Record actual weights, supplier lots, process
conditions, recovered bulk, and container tare and gross weights. Add costs or fragrance supplier
restrictions when relevant.

In **Fragrance**, choose the intended use and carrier oil to replace. For one fragrance oil,
enter its exact supplier identity at 100% blend share, with the other shares at zero. Enter its
finished-product maximum, the category on the supplier document, and the document reference.
The low-level table shows a control and candidate masses for body and oil-based underarm formulas.
Use an available level to update this plan before recording weights. Use a fresh record for each
comparison sample. A scale warning means you should review the weighing settings and sample mass.
Compare equal amounts off skin. For a blend, enter its materials and any documented constituent
contributions. Ask the supplier to assess the exact blend when its composition is unavailable.
[Fragrance oils in leave-on cosmetics](research/fragrance-oils.md)

In **Weigh ingredients**, open **Scale settings** to set your scale's display step, rounding limit,
and any documented minimum weight. The compact sheet keeps the scale target beside the actual
reading and supplier lot. **Show calculation details** reveals percentages, unrounded targets,
and rounding bounds. Rounding and minimum-weight warnings stay visible in either view.
Targets are individual ingredient amounts; tare the scale for each ingredient as appropriate to
your method. **Next missing weight** focuses the next reading; invalid entries take priority.
Enter moves to the next actual-weight field, and Shift+Enter moves back. A recorded zero counts as
an entry; blanks stay unmeasured. Detail and scale-settings choices survive refresh in this tab.

In **Costs**, enter each ingredient's price per kilogram and review its planned line cost.
Blank prices remain unknown; zero means free or excluded. The worksheet retains these prices
when you return to weighing, switch records, or refresh.

In **Convert a purchase price**, choose the ingredient, enter the net quantity and total paid
including its share of delivery costs, then select the weight or volume unit. For volume, enter
the supplied material's density. **Use price in this record** updates the price per kg and keeps
the calculation in notes and exports. **New record** carries those notes along with the prices.

Choose **Save record** to keep your batch. Under **More actions**, **New record** starts with the
same setup and prices and clears measurements and lots. **Copy record** carries over every entry.
Working records survive refresh in this tab. Save or download them before closing it.

## Compare fresh batches

In Batch comparisons → Plan, choose a starting recipe and one or two ingredients to change.
Set each ingredient's low and high percentages beside its selector, then choose batch size and
fresh batches per level. One ingredient uses low/middle/high levels; two ingredients use low/high
combinations with optional midpoint checkpoints. The live total shows how many fresh batches and
how much material the plan requires. Review test recipes opens the ingredient weights for each level.

Open Design options to change the balancing ingredient, midpoint checkpoints, or shuffle key.
Measurement setup contains the optional comparison name, measurement, unit, and test conditions,
plus checklists for spread, firm-balm indentation, and visible lotion separation. Use checklist
replaces the measurement, unit, and method; fill in the conditions before making batches. Both
sections show their current settings while closed and remember their expanded state in this tab.

Follow the shuffled run order and prepare a fresh batch for each run. The reviewer sheet hides
recipe details behind sample codes. Keep individual readings and sample IDs in each run's notes.
Changing the method or design uses separate results; returning to the earlier settings restores
its results, including after refresh in this tab.

Save comparison keeps the current comparison in the shared browser workspace. More actions contains
New comparison and Remove saved copy; removing a saved entry retains its working copy. Working
comparison appears when there are multiple saved or working comparisons to switch between. Import
comparison JSON in Files opens a new unsaved comparison on Plan.

On **Run sheet**, choose **One run** for focused entry or **All runs** for the full sheet. Use
**Next unrecorded result** to resume, or choose a sample code. Enter and Shift+Enter move between
results in preparation order.

Record one result per fresh batch and review points, means, and variation. Use each run's
**Prepare** button to open its batch record. Save the comparison and link observations in the
formula notebook. Results describe the batches entered. [Calculation notes](calculations.md) ·
[Research documentation](research/README.md)

Preparation and observation fields accept multiple lines, including individual readings and sample
IDs. The planner still uses the single result entered for that fresh batch. On narrow screens,
focused fields scroll beside the fixed sample-code column.

Search the glossary or follow field help links for unfamiliar terms. See the [interface guide](interface.md) for navigation and appearance, or return to the [project overview](../README.md).
