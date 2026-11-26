# Guided learning batches

This October 10, 2026 review covers the beginner workflow added after the sister-project comparison.

## Changes

- Start here is the default page, with Choose, Prepare, Make, and Learn steps. Existing research,
  formula, and production tools remain available.
- Three existing references teach melting a wax/oil mixture, chilling and whipping shea butter,
  and making a five-ingredient lotion. Reference proportions and material identities stay fixed;
  the lotion's synthetic functional ingredients are identified.
- Preparation combines an equipment checklist, exact ingredient targets, plain-language ingredient
  purposes, research links, and a live percentage example. Shared rounding and documented-minimum
  checks precede the making view; a larger-batch suggestion keeps doses unchanged.
- Making records actual net ingredient weights and step progress. Lotion readings use the existing
  preservative windows and water-loss subtraction, with results beside the relevant controls.
- Learn offers short observation and next-question prompts. Extra making notes and next-batch tools
  use expandable sections. Shared batch saves, library capture, and comparison planning avoid a
  separate database; opening Batch records creates a new working copy retaining weights and notes.
- Per-tab drafts survive reloads. Dedicated first-batch JSON retains progress and accepts only the
  current format. Restores use new record identities, replacement asks before discarding progress,
  and unreadable stored text has a recovery download. Stale workspace saves retain shared conflict
  checks and the guide reports changed or removed saved copies.

## Verification

Formatting, TypeScript, lint, all 128 tests, and the production build pass. Nine learning-model
tests cover cited recipe identities, fixed doses, scale feasibility, exact targets, actual inputs,
partial drafts, invalid imports, new identities, missing-versus-zero measurements, preservative
windows, water readings, and lossless note conversion at allowed lengths. The original deodorant report remains unchanged.

Chromium checks used 390, 1280, and 1920 px layouts
in light and dark appearances. Checks exercised source selection, preparation gates, a larger-batch
suggestion, checkboxes, net weights, multiline notes, saving, same-tab reload restoration, working
record transfer, ingredient links, keyboard focus, and cancelled/confirmed replacement. Deliberate
lotion overshoot, pH, and temperature readings produced reference-range messages; water readings
produced the expected subtraction. Checked layouts did not overflow the page horizontally.

The test-owned saved record was removed through the interface; other records were untouched.
Import validation has model coverage. Native file pickers, download
delivery, printing, physical devices, other browser engines, and actual manufacturing were not
tested. These examples provide process guidance and recordkeeping, not product validation.

See the [first-batch guide](../first-batch.md), [data and backups](../data-and-backups.md), or
[review index](README.md).
