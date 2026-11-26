# Scent studio and navigation UX pass

This records the initial pass. The later [workflow refinement](scent-studio-workflow.md) supersedes
the three-screen scent layout and adds restorable trial files.

Reviewed October 19, 2026. The published build initially predated Scent studio and opened Start here
for its route. The current source placed the scent calculator below lengthy reference sections;
its weighing and essential-oil links used worksheet IDs where routes were needed.

## Changes

Scent studio opens to Plan a blend, with separate Blend ideas and Testing & safety screens. Relative
weight parts precede optional finished-product concentration. Empty, incomplete, and ratio-only
states explain the next action; invalid fields are identified beside their inputs. Results show
total scent, remaining base, and individual weights, with optional aroma-family shares. Supplier
limits and sensory evaluation remain separate from these calculations.

Trial names, notes, and partial entries survive reloads in the current tab. Clear plan offers Undo
clear. Unreadable earlier draft data remains downloadable and is preserved when clearing is undone;
storage-write failures leave the calculator usable and explain that the draft was not retained.
Trial CSV exports contain the active blend, context, notes, and targets, and are review files rather
than a restore format.

A phone Workspace selector lists every destination using the desktop navigation as its source.
Keyboard changes keep focus in the selector. Start here and the batch essential-oil worksheet link
to Scent studio, and its links now open the correct weighing and essential-oil worksheets.

## Verification

- `npm run check`: formatting, TypeScript, lint, and 142 tests passed. New scent tests cover mass
  conservation, equivalent ratios, blank versus zero concentration, invalid inputs, and draft
  restoration boundaries. `npm run build` passed.
- Chromium checks covered the planner in light and dark themes, desktop widths of 1280/1440 px,
  and narrow widths of 320/375 px. The weight table scrolls within its region when
  needed; material names remain fixed while scrolling.
- Checked all 14 workspace routes and 37 worksheet routes at 375 px for page overflow. Checked
  the combined 51 destinations at 1440 px. These are default-state layout checks, not exhaustive
  interaction coverage for every worksheet.
- Exercised ratio-only planning, a 2:1 blend at 0.75% in 60 g (0.3000 g + 0.1500 g), invalid batch
  size, CSV download and contents, a full reload, screen switching, clear/undo, keyboard navigation,
  mobile result shortcuts, and the links between scent planning and batch essential-oil checks.
- Final Playwright checks covered the eight-material limit, removal and focus recovery,
  a long oil identity at 375 px, the Start here entry point, and the result shortcut
  with reduced motion. No browser errors were recorded.
- Injected corrupt draft data and a storage quota failure in test-owned browser contexts; verified
  recovery access, retained original bytes after undo, and continued ratio calculation.
- The first published revision matched all six served artifacts to its clean source build over
  trusted HTTPS. The final navigation revision
  uses the same publication workflow and URL.

Viewport emulation does not establish physical-device or Safari behavior. No user research records
were saved, removed, or replaced during these checks.
