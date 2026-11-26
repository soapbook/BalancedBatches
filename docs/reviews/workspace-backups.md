# Workspace backup workflow

Reviewed October 24, 2026. This pass focused on recovering and moving saved work, after the earlier
formulation and batch-weighing refinements.

Choosing workspace JSON previously merged it immediately. Backup & import now shows the current
saved inventory and previews file contents beside counts of new entries. Import additions is an
explicit action. Matching or older backups do not duplicate entries, and other project JSON formats
link to their appropriate restore screen. The file must be chosen again at that destination.

Previews up to 500,000 characters survive refresh in their current tab when session storage is
available. Larger previews remain in memory, with a visible recovery message. Dismiss preview does
not modify saved work. The import path validates the proposed merge both before enabling the action
and against the latest saved workspace after obtaining the browser storage lock.

## Verification

`npm run check` passed formatting, TypeScript, lint, and 183 tests. Three new model regressions cover
addition counts, unchanged older histories, nonmutating previews, merge conflicts, workspace limits,
and routing other export formats. `npm run build` passed. Vite still reports its existing large
JavaScript chunk advisory; this pass does not split the application bundle.

Chromium server-browser checks used isolated incognito tabs and project-generated fixtures:

- File selection made no workspace write; a real reload restored the pending preview.
- A second tab started with its own preview state. Its unrelated saved batch survived importing
  formulas, versions, notes, a batch, and a comparison in the first tab.
- Matching backups disabled Import additions; an extended history offered only its new version.
- An import waiting on a held storage lock rejected a batch changed in the other tab. Saved bytes
  after the other save were preserved, and the new formula version was not partially imported.
- A simulated storage quota error preserved saved bytes and allowed retry from the preview.
- Scent JSON linked to its restore screen. Malformed JSON and empty files did not write saved work.
- A large preview displayed its refresh limitation and was absent after reload, while saved work
  remained available. Workspace download contained all saved entries. A recovery download preserved
  unreadable saved text unchanged.
- Keyboard Tab and Enter applied an import; successful import and preview dismissal returned focus
  to the file control. Layouts were checked at 320, 800, and 1280 CSS pixels, in light and dark themes,
  without page-level horizontal overflow. These are Chromium checks, not physical-device testing.
