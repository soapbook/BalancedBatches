# Calculation review history

These are completed-review snapshots. See the [review index](README.md) for shared evidence limits and current documentation.

## October 7: original algorithm and site review

The initial workspace incorporated the October 7 review. Forty-seven arithmetic/data tests passed, including 16 review regressions for source caps, normalization, imported controls, custom comparison defaults, actual oil composition, storage conflicts, CSV escaping, exports, numerical labels, and unsupported document categories. Earlier tests covered conservation, randomized runs, balanced contrasts, n−1 sample SD, scale bounds/minimums, costs, tares, and preservative comparisons.

Fixes removed a CSV/print crash from a shadowed material lookup and extracted shared export calculations. They closed source-limit bypasses in records/imports, rejected unknown normalization keys and identical low/high levels, validated inactive imported controls, escaped attributes, and gave custom ingredient IDs valid comparison defaults. Central CSV escaping covered whitespace-prefixed expressions, newlines, fullwidth operators, and quotes while preserving complete numeric literals. Mean/SD bars stopped intercepting point selection; skip links retained the current view. Small nonzero axes, ranges, summaries, and labels no longer collapsed under fixed decimals.

Browser evidence included yield, actual fractions, incomplete/complete costs, water-phase differences, individual tares, save/reload, switching, accepted/rejected batch imports, exact quoted/newline exports, and all calculator handoffs. An earlier print PDF showed the record and hid controls. Hypothetical EO documents tested shared constituents, category mismatch, missing evidence, and rounding. A planned 0.2% addition satisfied an entered 0.3% limit while actual inputs reached 0.66357%; renaming retained mass/lot/price, and removal retained outside-plan mass while suppressing incomplete composition conclusions.

The methods review checked an 11-run/330 g budget, midpoint positions, known synthetic means/SD, balanced contrasts, response separation/restoration after unit or mass changes, save/reload, reviewer/formulation exports, and exact run handoffs. An out-of-range response blocked CSV. Complete actual inputs triggered preservative, pH, and author-temperature comparisons; Geogard ECT temperature remained unresolved. SCG ratio notes survived handoff, over-cap designs disabled preparation/export, and invalid deodorant inputs disabled handoff/export.

Two tabs verified record/study conflicts, new-copy recovery, independent-record merging, and a three-record backup. Final 1280/390 px checks covered small/single-point axes and point-to-field focus. Batch upload/printing were not repeated; comparison upload lacked a native file tool. WebMCP was feature-detected but unavailable, leaving runtime registration unverified. Historical inventories were 44 sources and 13 production/method findings.

## October 7: recipe additions

Seven source-based additions brought the snapshot to 17 presets: seven deodorants, four lotions/creams, and six balms/bars/butters; sources reached 48. Additions used beginner lotion, emulsified body butter, cocoa/almond bars, two whipped-shea ratios, and two spoon-based deodorants. They were unscented adaptations with explicit omissions and exact material identities; source votes, health claims, shelf life, and transport stability were not inferred.

Checks distinguished sodium-lactate stock from active content, fixed the stock dose in comparisons, and disabled absent glycerin. The cream checks distinguished the heated oil phase from its oil-only denominator. Wax-free comparisons avoided undefined wax ratios.

At 52 tests, browser checks covered all additions, 30 g tables, substitutions/reset, actual JSON/CSV contents, a whipped-butter six-run/180 g budget, and per-run preparation. Lotion/balm views passed 1280/390 checks. Sodium lactate was excluded from adjustable/balancing choices; unresolved Euxyl guidance remained visible. Upload and printing were not repeated.

## October 8: phase, record, and precision fixes

The phase calculation update counted all declared heated-oil ingredients, including butter/thickener, even with renamed emulsifier IDs. The author's SCG reference retained its 25% cap and 20–25% emulsifier share: a 29.5% imported phase was rejected; a 25% phase passed with its 18% emulsifier share flagged. Charts and checks shared this calculation. Invalid fills cleared stale net results. Custom notes were editable/exportable with escaped names/text; unknown settings were rejected and all typed settings labeled.

That 61-test review exercised phase boundaries, fills, imports, and quoted/HTML-like custom notes; nine views passed 320/768/1280/2560 checks. Managed fallback checked published 390/1280 views after explicit native unavailability. `npm audit` reported zero installed-tree vulnerabilities at that time.

The process-mass update unified recovered bulk, preheat/postheat, and replacement-water validation: blank stayed unrecorded, zero survived, and finite decimal/scientific values had a 0–15,000 g range. Unexpected increases/imperfect water replacement remained observations; dates required valid YYYY-MM-DD or blank. The 69-test review checked mass/date boundaries, focus, saves, and exports through actual import handlers.

A later update added a precision regression: summaries began at six significant digits, expanding up to 15 to distinguish nearby values, with longer hover values. Raw observations, chart coordinates, and exports retained precision. The suite then contained 93 tests; populated summaries, invalid-comparison recovery, and both-theme plots were browser-checked.
