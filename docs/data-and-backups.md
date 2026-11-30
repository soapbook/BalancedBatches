# Data and backups

Research records are stored locally in the browser and site origin where you save them. There is no
account, server database, or automatic synchronization between devices. Clearing browser data can
remove saved work. Download backups regularly.

## Move to a new site address

Saved work and theme preferences follow the browser origin (scheme, hostname, and port).
Different paths on the same origin share saved work. Drafts follow the current tab and site path,
so save or download them before changing either the origin or the path.

1. At the old address, save the formulas, notes, batches, and comparisons you want to keep.
   Use the [individual downloads](#choose-an-export) for scent trials, guide progress, and
   unfinished work you want to keep separate.
2. Open **Formula library → Backup & import** and choose **Download workspace backup**.
3. If the origin changed, open the same screen at the new address and select **Choose backup JSON**.
   Review the preview and choose **Import additions**.
4. Restore individual downloads in their own tools.

## Drafts and saved work

The [first-batch guide](first-batch.md) keeps its working quantities, readings, notes, and checklist
progress through reloads in session storage for the current tab and site path. Save a batch record
to keep its readings and notes after closing the tab, or download first-batch JSON and restore it in
the guide. Those downloads preserve checklist progress too; workspace backups include saved records.

Scent studio also keeps its current blend, concentration, trial name, and notes through reloads in
the same tab and site path. Under **Trial files**, download trial JSON before closing the tab to
keep an editable copy, including partial entries. Restore trial JSON previews the file and offers
Undo restore after applying it. Breakdown CSV is for review and cannot be restored. Scent trials
and drafts are separate from workspace backups.

Calculators, formula workbench edits, simple comparison observations, all working batch records,
purchase-price calculations, repeated comparison drafts and results, unsaved notebook edits, and
formula-save dialogs also survive refresh in the current tab and site path. Partial entries,
including blank number fields, are retained. Switching recipes or working records keeps their
other drafts available. These are temporary working copies: save or download before closing the
tab. If browser draft storage is unavailable or full, the site displays a message to save or download
before refreshing.

Each tab keeps its own drafts. You can work on different batches, comparisons, formulas, or notes
in multiple tabs; saving merges unrelated records into the shared workspace. A new tab starts with
its own working copies. Browser duplication may initially copy the originating tab’s drafts, after
which the tabs are independent. Refresh keeps the original saved version used for conflict checks;
it does not silently replace your work with a newer version from another tab.

The formula notebook keeps multiple working notes for each formula. New note and the saved-note
Edit buttons preserve other drafts; use Working note to switch between them. Saving updates only
the submitted note. Text entered while it waits to save stays unsaved in that note, and switching
to a different working note does not let the earlier save replace the editor.

A batch-specific URL points to a record in this browser. Saved records can be reopened by that
address after reload. Unsaved records can be reopened in their original tab after refresh; other tabs require a saved record. Use a backup to open records on another browser
or device. A missing record link returns to the batch list without replacing current work.

Explicit saves retain formula versions, notebook entries, batch records, and repeated comparisons. Workspace backups contain these saved entries and their associations, not current drafts. Save first, or download the individual working batch/comparison JSON to retain changes that have not been saved. Download simple recipe comparison notes as CSV to keep them after closing the tab.

Page reading positions, ingredient filters, side-by-side selections, source filters and open notes,
glossary searches and topics, and expanded comparison design/measurement sections are remembered in
session storage for the current tab and site path. Formula-library sections, comparison choices,
and note filters are retained separately for each formula version. They survive reloads, are separate
from workspace backups, and do not form part of saved research records. If session storage is
unavailable, these controls still work for the visit.

Formula versions retain their recipe and method. Editing a version creates a draft; saving a revision appends a new version. Archiving a formula keeps its history. Removing a saved batch or comparison leaves its working measurements available as an unsaved copy and detaches notebook links to that record without deleting the notes or their formula-version association.

## Choose an export

| Download               | Contents                                                                                | How to bring it back                                  |
| ---------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Workspace backup JSON  | All saved formulas, versions, notes, batches, and comparisons                           | Choose backup JSON in Formula library                 |
| First-batch notes JSON | One learning batch's quantities, readings, notes, and progress                          | Restore notes in First batch guide                    |
| Scent trial JSON       | One scent trial, including partial entries, optional families, and notes                | Restore trial JSON in Scent studio                    |
| Batch JSON             | One current working batch, including measurements and notes                             | Import record JSON opens a new unsaved copy           |
| Comparison JSON        | One current repeated comparison and its results                                         | Import comparison JSON opens a new unsaved comparison |
| All saved records JSON | An archive of saved batch records only                                                  | Restore saved archive merges saved batches            |
| CSV sheets             | Weights, version differences, preparation plans, observations, or coded reviewer sheets | Review in a spreadsheet; CSV is not a restore format  |

Use a workspace backup to move all saved records together. Its filename follows
`balanced-batches-workspace-YYYY-MM-DD.json` using the browser's local date. Individual JSON files let you
exchange working copies. Printed records are for review.

### Recover drafts from earlier recipe sets

Earlier lotion and balm calculator drafts use keys tied to their former recipe sets. Earlier
unsaved First batch drafts and notes files refer to the former presets by ID. Open the earlier
application version in the original browser, site, and tab to recover an unsaved draft, or open an
earlier notes file in that version. Save the formula or batch there before moving it into the
current workspace. Saved formulas and records carry their composition in the workspace backup.

## Imports and conflicts

**Backup & import** in Formula library shows how much work is saved in this browser. Choose backup
JSON to preview its formulas, versions, notebook notes, batches, and comparisons, with separate
counts for entries that will be added. Nothing is saved until you click **Import additions**.
Files that are already fully saved need no import. Other project JSON formats link to their own
restore controls; choose the file again there.

Import previews up to 500,000 characters are kept through refresh in the current tab when session
storage is available. Larger previews stay available until refresh, protecting space for working
drafts. The preview states whether it was retained. Dismiss preview removes it without importing.
Other tabs update its addition counts when they save; importing checks the latest saved workspace
again while holding the storage lock.

Workspace import validates the full file and proposed merged result before writing once. Matching entries are accepted. Formula histories can extend a matching version-history prefix; differing formula details, divergent versions, changed notes, or conflicting batch/comparison records reject the whole import. Archive restoration similarly rejects conflicting saved batches rather than partially restoring the file.

Saved mutations use the browser's Web Locks API to serialize cooperating tabs. A save reads the latest workspace, retains unrelated entries, and rejects stale changes to the same record, formula history, or notebook entry. If another tab changed a batch or comparison, **Keep draft & open saved copy** opens the latest saved entry and retains this tab's work as a separate unsaved copy in the batch list or working-comparison selector. If the saved entry was removed, **Keep as a new record/comparison** gives the draft a new identity so it can be saved again. You can also download its JSON. Refresh retains the stale-edit protection. Saving and restore operations have no unlocked-write fallback; use downloads if browser locking is unavailable.

While a formula version is waiting to save, further edits stay in the save form. The completed save uses the entries present when you clicked Save version; later edits remain available for the next save. Canceling or opening a different save form does not let a pending save replace that form.

Notes offer the same recovery through **Keep draft & open saved note**, or **Keep as a new note**
if the saved entry was removed. The preserved draft remains in Working note until you save it or
close the tab.

Invalid files, unreadable storage, quota failures, and rejected conflicts leave existing saved bytes intact. Backup controls can download unreadable stored text for recovery, but such a file is not necessarily importable. Avoid editing storage directly.

## Format and storage details

The rename from Cosmetics Research to Balanced Batches kept the storage keys and backup formats.
Saved work remains available on the same site origin. Existing workspace backups still import
under their original filenames.

The current workspace uses `kind: "cosmetics-research-workspace"`, `schemaVersion: 1`, and local-storage key `cosmetics-research-workspace-v1`. Limits are 100 formulas, 100 batches, and 100 comparisons; each formula allows 100 versions and 500 notes. Imports require the current formats. Older storage formats are not migrated.

Theme preference is separate under `cosmetics-research-theme`; workspace backups do not include it. See [architecture](architecture.md), [workspace validation](../site/library-model.ts), and [storage operations](../site/storage.ts) for implementation details.

CSV quotes fields and prefixes formula-like text with an apostrophe while keeping complete numeric literals numeric. Spreadsheet behavior after resaving can differ. JSON preserves original text and is the backup format. Return to the [user guide](user-guide.md) or [project overview](../README.md).
