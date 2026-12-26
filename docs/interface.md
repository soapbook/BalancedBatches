# Interface conventions

Use these conventions when changing the workspace. The [user guide](user-guide.md) describes the
tools, and [data and backups](data-and-backups.md) explains what each tool saves and restores.

## Wording and help

Use familiar labels that explain the action or quantity, such as “% by weight,” “What to measure,”
and “Smallest scale display step.” Put units beside inputs and instructions next to the decision
they affect. Keep material-specific constraints, invalid-input messages, and unsaved-work behavior
visible. Reserve longer methods and evidence notes for disclosures and Research & practice.

Define recurring technical terms in the [glossary](../site/glossary-data.ts) and link to them from
the tools. Source filters describe document types. Keep each source's original type and evidence
limits visible. Keep the source detail link distinct from the external original.

## Navigation and layout

- Group workspace, formulation, and reference tools consistently in the sidebar and the narrow
  **Workspace** selector. On short screens, let the sidebar links scroll independently between
  tool search and the theme selector. On phones, the magnifying glass opens **Find a tool**.
- Give a screen its own shareable route and update the document title on navigation. Keep shared
  controls mounted when switching screens. Preserve screen-specific reading positions through
  reload and Back/Forward navigation.
- Keep keyboard focus in **Workspace** or **Screen** when their selection changes. For other
  navigation, focus the destination heading or detail and respect the stored reading position.
  Explicit source, glossary, and ingredient links reveal their destination through any filters.
  A linked entry outside its filters should explain how to return to the filtered list.
- Keep the First batch guide's step controls available while scrolling. **Next** and **Back**
  reveal the new heading when needed. Respect reduced motion when revealing any destination.
- Let form and action groups wrap. Keep wide data tables in their own scroll regions and retain
  row context where inputs scroll past pinned columns.
- Distinguish an empty workspace, a search with no matches, and unreadable saved data. Offer the
  next relevant action, such as clearing filters or downloading unreadable saved data.

## Tool behavior

- **First batch guide.** Keep scale checks before the making view and let users complete
  preparation reminders individually or together. Keep detailed process notes and next-batch
  actions in disclosures.
- **Recipe calculators and Formula workbench.** Pair sliders with exact inputs. Preserve
  incomplete numeric entries and keep focused controls mounted during edits. Apply the
  configured balance and material constraints. Transfers retain the current proportions,
  materials, source notes, and batch size. Loading a reference or saved version preserves the
  previous working draft. Adding an ingredient reveals its amount field, including when it
  already exists.
- **Formula library.** Keep preparation and editing actions above the notebook. Use disclosures
  for version analysis and linked records, with the comparison settings or counts visible in their
  summaries. Show version comparison when there are two or more versions, and a working-note
  picker when there are multiple drafts. Keep per-version view state and invalid input text
  separate from note drafts and shared records.
- **Scent studio.** Keep planning on one screen and reference reading in Research & practice.
  Pair share, batch, and concentration sliders with exact inputs. Keep the concentration slider
  range separate from its value and retain exact names and proportions on restore. Show custom
  name fields as needed. Preview presets, carry their sources and omissions into notes, and
  provide undo for full-trial changes. Loading a preset clears concentration while preserving
  the batch size and product use. Allow ratio-only planning and show positive trace amounts as
  positive.
- **Batch records.** Keep **Save record** visible and group secondary actions in **More actions**.
  Close the menu on Escape, outside clicks, or navigation. Keep calculated targets, actual
  weights, and supplier lots together. The calculation details toggle reveals supporting
  columns without replacing inputs. Keep scale warnings visible in either view. Explicit zero
  counts as a recorded reading. Never fill actual readings from targets. Keep prices and purchase
  conversions on **Costs** so users can update them independently of weighing.
- **Batch comparisons.** Keep ingredient ranges beside their selectors on **Plan**. Summarize
  optional design and measurement settings while closed, and reveal invalid inputs for
  correction. Put the live batch count and total mass near **Review test recipes**. Preserve
  per-method result contexts, unsaved responses, and conflict baselines when changing layout.
- **Working copies.** Keep raw input and tab-local view settings through reload. Keep drafts
  independent between tabs and share explicitly saved records. Surface an unavailable or full
  draft store with a persistent message. [Storage and drafts](architecture.md#working-drafts)

## Appearance

The Theme selector offers **Auto**, **Light**, and **Dark**. **Auto** follows the browser
preference during a visit. A manual choice persists separately from workspace records. The
document head applies the initial preference before styles load. [Theme code](../site/theme.ts)

Use the shared color variables and component styles. Violet marks primary actions and the current
workspace. Teal marks focus, the current screen, and the active guide step. The site serves
DM Sans locally with a system fallback. Use light colors and omit shadows in print.
The same SVG balance mark serves as the sidebar icon and favicon.
Keep the Balanced Batches name as text in the home link. [Styles](../site/styles.css) ·
[Logo](../site/mark.svg)

Create and edit artwork in Inkscape. Keep the SVG shapes and layers editable and avoid embedded
bitmaps. The [workspace illustration](../site/first-batch.svg) adapts the beaker, whisk, bowl,
and jar from the [guide sketches](../site/starter-graphics.ts). Check the illustration at both
the full and compact sizes in light and dark themes.

The First batch guide's original SVG sketches and percentage grid link recipe quantities to
making steps. Match the ingredient legend and chart colors, and convey weights and percentages
in text. Keep illustrations responsive with visible labels or accessible descriptions.

## Accessibility and review

Preserve field labels, visible keyboard focus, the skip link, semantic headings, and current-page
indicators. Keep each control's visible wording in its accessible name and convey selection and
errors in text. Give horizontally scrolling tables a keyboard focus stop and an accessible name.
Use row and column headers for values that need both labels.

Keep live status regions mounted before updating them. Notifications announce through a separate
status region. The deodorant calculator announces a short calculation summary or the current
error. **Edit conversions** focuses the expanded settings and respects reduced motion.

The base text size follows the browser's font preference. Test keyboard use, long names, empty and
invalid states, text enlargement and spacing, and narrow and wide layouts in both themes.
[Development checks](development.md#verify-a-change) · [Review archive](reviews/README.md)
