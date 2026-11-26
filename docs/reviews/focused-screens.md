# Focused screens and batch browsing

This October 10, 2026 review addresses feedback on the learning graphics, checklist, batch history,
and scrolling section controls.

## Changes

- Process sketches use cleaner, consistent vessel and tool outlines. The firmness sketch now shows
  a probe rather than an eye. Recipe labels and exact percentage areas remain unchanged.
- The ratio grid ignores pointer movement. Only ingredient-list rows and keyboard focus highlight
  an ingredient, avoiding repeated changes as a pointer crosses colored cells.
- Preparation reminders are optional. Check all & start making completes them in one action after
  the scale checks pass. Directly opening Make does not require ticking reminders.
- Tool sections are separate screens with URL navigation and independent reading positions. Hidden
  screens retain controls and entries. Desktop uses links; mobile uses a Screen selector.
- Batch records opens to cards showing name, recipe, date, planned mass, recorded-weight count, and
  saved/draft state. Search, status filters, and sorting help find prior batches. Open record leads to
  the editor; returning to All batches retains the search. Secondary record actions use More actions.
- Recipe calculators keep the selected recipe and batch size visible across screens.
- Formula-version links retain the chosen family and version. Helpers open the relevant screen;
  validation can reveal a field on another screen. A calculation error remains visible while editing,
  with a Review inputs action explaining why Save is unavailable.

## Verification

Formatting, strict TypeScript, lint, all 134 tests, and the production build pass. Route tests cover
screen defaults, independent position keys, material links, and formula/version links. The original
research report retains its recorded SHA-256.

Chromium browser checks exercised 390, 1280, and 1920 px layouts in light and dark appearances.
Seven tool destinations each displayed a single screen, with the appropriate title and no horizontal
page overflow. The mobile Screen selector opened All batches and reduced navigation height.
The workbench and calculation-research links opened their intended screens.

Two test-owned batches exercised naming, saving, searching, opening, editing, switching records,
and reloading. An unsaved 159.8 g weight remained with its batch across navigation; saved records
survived reload. Search remained after opening and returning. Cleanup used Remove saved copy for both test records. These checks ran on the development origin;
hosted browser records were unaffected.

An empty scale step kept the guide in Prepare without ticking reminders. Entering 0.01 g allowed
one action to check all six reminders and open Make. Pointer clicks at two positions across the
ratio grid's bottom row left every square unchanged; pointing to the preservative's list row
highlighted only its half-square.

The preview client disconnected during the final pass. The final More actions menu, validation-focus
shortcut, and formula-version navigation and recipe-context refinements therefore received code and automated checks
but could not be rechecked interactively. Browser Back/Forward controls, physical touch hardware,
other browser engines, print output, and OS file pickers were not exercised.

The managed publication passes its health check, and all hosted build files match over trusted HTTPS.

See [interface conventions](../interface.md), [the user guide](../user-guide.md), and the
[review index](README.md).
