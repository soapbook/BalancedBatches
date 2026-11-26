# Interface review history

These are completed-review snapshots. See the [review index](README.md) for shared evidence limits and current documentation.

## October 7: wording, branding, and TypeScript

The early cleanup removed the sidebar's scope list, repeated review date, and report download. The original report moved to the deodorant findings page; the source library retained one review date, and exports retained provenance dates. One SVG supplied both logo and favicon, navigation icons became consistent, and direct links centered the active mobile item.

Recipe descriptions, calculator instructions, and batch/comparison labels were shortened. Recipe methods and source limits became expandable. Generic disclaimers and empty measurement notices were removed while material constraints, preservation comparisons, scale flags, invalid-input errors, and save behavior remained. The overview used the actual seven-recipe count.

The cleanup passed 52 tests. Chromium checked nine views at 1280 and 390 px, shared logo/favicon URLs and MIME type, expandable notes, calculator handoffs, and empty/entered actual-weight summaries. A 5 g batch correctly flagged a 0.025 g preservative target. A stylesheet editing error was caught, restored, and followed by a complete view recheck.

The TypeScript migration introduced Oxc checks, strict TypeScript, checked DOM helpers, and Vite. Runtime imports remained validated; custom formulas could retain source IDs outside the library. Responsive changes added horizontal mobile/tablet navigation, narrower chart reference panels, three-column research grids, section shortcuts opening collapsed sheets, keyboard table scrolling, fixed first columns, 16 px mobile form text, wrapped chart controls, and searchable sources with result/empty states.

The migration passed 54 tests and 90 checks: nine views at 320, 390, 699, 700, 768, 1024, 1025, 1280, 1920, and 2560 px. Checks exercised breakpoint boundaries, resize centering, source search, shortcuts, handoffs, valid/malformed JSON round trips, custom sources, and all 17 weighing presets. A missing outside-plan message lookup was corrected before checking empty, complete, outside-plan, and recovered summaries. The remaining checks used a separate Playwright session. Published checks covered nine views at 390/1280/2560 px.

## October 8: themes and design

The theme update added persistent Auto/Light/Dark selection, early theme resolution, browser-preference tracking, storage-event support, and light printing. The palette evolved to lavender, pink, fuchsia, and cream; dark backgrounds became subdued charcoal. Teal distinguished secondary controls, focus, and selection. Shadows separated panels, cards, controls, and navigation; print styles removed them. Light sidebar navigation and secondary labels measured 10.8:1 and 7.5:1; selected items met 4.5:1 in both themes.

At the recorded 93-test stage, Chromium checked 11 routes in two themes at 320/1280/2560 px: 66 combinations without page overflow or low-contrast direct text. Additional 390/768/1100 px checks covered selected cards, keyboard focus, and populated mean/SD plots. Auto followed live browser-preference changes without losing responses. Cross-tab preference events and OS printing were not exercised in that update.

A navigation update made page-section controls track reading position, kept unavailable sections inactive, and centered current controls on mobile. Short desktop sidebars scrolled links separately, keeping brand/theme controls visible. Numeric fields and sliders gained larger hit areas; textareas, action spacing, empty notices, and numeric alignment were refined. Ingredient lists became alphabetical without historical addition badges.

That review repeated 66 combinations with a saved formula on an isolated preview and added 22 short-screen checks at 1025 × 600 and 1280 × 720. It checked first saving, filter recovery, desktop shortcuts, keyboard sliders, invalid-comparison recovery, mobile scroll tracking, and populated summaries. Mobile pointer automation was inconsistent outside the initially visible navigation area; that tap path remained unverified. Temporary records and preview were removed.

## October 8: concise tools and glossary

The glossary update shortened labels and instructions, replaced comparison prose with checklists, and concentrated origin, ratios, rounding, and interpretation in Research & practice. It added 48 glossary definitions with alias/example search, combined topic filters, focused term links, and research-section links. Help navigation retained working edits without changing algorithms or storage formats.

Validation passed 96 tests and checked all 12 routes in both themes at 320/1280/2560 px using managed Chromium. Search aliases, filters, empty-state recovery, keyboard navigation, every rendered help link, retained deodorant/lotion edits, and 390 px term navigation passed. The tests ran against the development preview. Imports and printing were not retested; direct-text contrast checks were not a full accessibility certification.

## Ingredient browsing

The ingredient library now starts with empty comparison slots and an optional oil example. Visible
selection controls and a counted section shortcut reduce trips through the full library. Extra
filters collapse with an active-filter count; material-type filters, reset, and hidden-match recovery
help narrow and recover searches. Search previews open the matching notes, and expanded notes
survive filtering. Comparisons offer topic choices, readable text alignment, pinned property labels,
and a single-material layout that fits narrow screens.

Chromium checks covered search recovery, note reopening, material filtering, selection removal,
the three-material limit, comparison topics, and mobile scrolling. Responsive checks used 320,
390, 1280, and 1920 px; both themes were reviewed. Table-label stacking stays within the table,
and selected names wrap above the review button on narrow screens. All 102 tests passed.
Pure-model regressions cover
catalog classification and hidden-search explanations, including multiword searches where the
material name is already visible.
