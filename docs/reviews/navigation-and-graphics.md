# Navigation and learning graphics

This October 10, 2026 review covers scroll behavior and explanatory graphics.

## Changes

- Pages retain their reading positions in per-tab session storage. First visits start at the top;
  research-detail links take priority over a remembered position. Heading focus no longer moves
  the viewport on its own.
- Start here keeps its step bar visible. Step-button changes preserve the viewport, including
  protection against browser scroll anchoring when content is replaced. Footer Next and Back
  reveal an offscreen heading smoothly. Reduced-motion preferences use immediate scrolling.
- Explicit section, ingredient, glossary, and workbench links use the same scrolling helper.
- Original SVG sketches summarize the three cited learning methods. A 100-square diagram shows
  exact recipe percentages, including partial-square doses. Batch-size changes update gram targets;
  pointing to ingredients or focusing their links highlights the corresponding area.
- Numeric legends, visible process labels, and an accessible diagram description accompany colors.
  The process sketches use theme colors; print retains the light palette.

## Verification

Formatting, TypeScript, lint, all 133 tests, and the production build pass. New tests cover known
workspace routes, bounded restored offsets, complete percentage areas, fractional doses, and
invalid diagram inputs. The original deodorant report hash remains unchanged.

Chromium checks used 390, 1280, and 1920 px layouts in both themes. The guide's former 229 px jump
from the page top was removed. Switching away from Ingredients and returning restored its
850 px position, including a reload. Pointer clicks at snapshot coordinates on the emulated mobile step controls
retained a 488 px position; locator automation itself could scroll a sticky target before clicking,
so snapshot-based coordinates distinguished that behavior from application scrolling. Footer Next
revealed the next heading below the step bar. Checked layouts had no horizontal page overflow.

Doubling the lotion batch doubled both water and preservative targets at fixed percentages. Keyboard
Tab highlighted water, glycerin, and the preservative's half-square without changing the formula.
Glossary detail navigation focused its requested term.

Late in the check, the collaborative preview stopped delivering animation frames and screenshots,
although DOM reads still worked. The initial workbench-link check was therefore incomplete. Physical devices, other browser engines, print output, and
OS-level reduced-motion settings were not exercised. No research records were saved by these checks.

The managed publication passed its health check. All five hosted files matched the final build
byte-for-byte over trusted HTTPS, and the hosted page's DOM contained the new 100-square graphic.

See [interface conventions](../interface.md), [the first-batch guide](../first-batch.md), and the
[review index](README.md).
