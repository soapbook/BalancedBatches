# Whole-project review checklist

_Review completed October 14, 2026_

This review checks the current project against earlier review records. Those records remain
historical snapshots; this checklist records what was rechecked and where earlier coverage is
carried forward. The August 31 deodorant report is an intentionally preserved archive, not current
advice. This is a targeted audit, not a systematic review of all cosmetic research.

## Checklist

- [x] Map the project and existing review records; distinguish prior completed checks from areas
      needing fresh review.
- [x] Recheck research and advice beyond the deodorant report: ingredient identities and use cases,
      conditional warnings, lotion/balm sources, production guidance, measurement methods, and glossary.
- [x] Trace formula, measurement, batch, and study models through boundary cases and handoffs,
      using the earlier calculation and research reviews for already-tested paths.
- [x] Review saved drafts, local persistence, conflict handling, JSON imports/backups, CSV/print
      exports, and identifiers as one data-integrity path, using the earlier workflow review for its
      multi-tab and save-conflict checks.
- [x] Review navigation, search/filter behavior, record-specific URLs, and draft preservation
      across screens against the existing navigation and workflow reviews.
- [x] Review user-facing preparation and formulation advice against cited evidence, stated limits,
      and current source guidance.
- [x] Review current interface semantics, keyboard focus, labels, responsive layouts, themes, and
      print behavior against previous interface reviews; recheck current routes and theme behavior in
      the development preview.
- [x] Reconcile documentation and source references, confirm the archived report hash, review
      automated coverage, and run the repository checks and production build.
- [x] Commit and push the completed review.

## Findings

- **Ingredient identity:** The Ritamulse SCG INCI had a wrong surfactant name in the buying note,
  and the catalog order differed from the manufacturer's stated order. The [official product
  page](https://www.ritacorp.com/products/ritamulse-scg/) identifies _Glyceryl Stearate, Cetearyl
  Alcohol, Sodium Stearoyl Lactylate_. The catalog and
  buying note now match it and link to that page. Users should still confirm the exact supplier
  grade they buy.
- **Definitions:** Density now means mass per unit volume, with the example described as mass.
  “Anhydrous” now means formulated without added water; the definition also says that this alone
  establishes neither low microbial risk nor shelf life.
- **Other advice and algorithms:** No additional substantiated content or calculation defect was
  found in the reviewed ingredient uses, warnings, source recipes, preparation guidance, production
  records, measurement methods, and repeated-comparison boundaries. Earlier review records retain
  the detailed arithmetic, algorithm, persistence, import/export, and workflow checks; this pass
  checked their coverage against the current modules and docs.
- **Current interface:** The current app rendered all 13 workspace routes at desktop and 390 px
  mobile widths without horizontal page overflow or new console errors. The corrected ingredient
  record appeared in the interface. Light, dark, and automatic themes applied and the original
  preference was restored. Current form controls had labels; route changes focused the destination
  heading. Earlier records document broader keyboard, responsive, print, and multi-step workflow
  coverage.
- **Evidence and records:** Source IDs and cross-references are covered by the existing integrity
  tests. The preserved original report still has SHA-256
  `45cc2c9e00054d6afcf70956239c4d0c9e2d79ca0571ff8732f7aa24e259dd88`.
- **Repository checks:** `npm run check` passed formatting, strict type checking, lint, and all 138
  existing tests. `npm run build` passed. A separate scan resolved all 152 local Markdown links;
  `git diff --check` found no whitespace errors.

## Limits and unresolved evidence

Some supplier documents and journal full texts are restricted or unavailable; source cards identify
those limits. Current unresolved material windows, including Euxyl k 903 details and PE 9010 pH or
temperature conditions, remain labeled unresolved in the app rather than inferred. Formula-specific
preservation, shelf life, finished-product tolerance, and efficacy are not established by this
review. Browser checks use Chromium emulation rather than physical devices or Safari; earlier
records also identify OS file-picker and other omitted workflow checks.
