import type { BatchRecord, BatchSettings, ResearchSource, CsvRows } from "./types.ts";
import { useCategories } from "./production-data.ts";
import {
  validateRecord,
  planBatch,
  fragranceFormula,
  weighingRows,
  checkFragrance,
  checkActualFragrance,
  formulationNotes,
  costEstimate,
} from "./production-model.ts";
import { actualComposition, preservativeCheck } from "./methods-model.ts";
import { processMassLabels } from "./record-fields.ts";
import { ingredientProfile, originLabels, processLabels } from "./ingredient-data.ts";
import { ingredientAdvice } from "./ingredient-model.ts";
import { purchaseNoteKey } from "./purchase-price.ts";

export function recordNoteLabel(key: string, record: BatchRecord): string {
  if (Object.hasOwn(noteLabels, key)) return noteLabels[key];
  const prefix = purchaseNoteKey("");
  if (key.startsWith(prefix)) {
    const id = key.slice(prefix.length);
    const name =
      record.formula.items.find((i) => i.id === id)?.name ??
      record.oils.find((o) => o.id === id)?.name ??
      id;
    return "Purchase price · " + name;
  }
  return key;
}

export const settingLabels: Record<keyof BatchSettings, string> = {
  units: "Planned containers",
  fill: "Net fill target per container (g)",
  extra: "Extra fill per container (g)",
  retain: "Retained sample mass (g)",
  loss: "Expected transfer loss (%)",
  resolution: "Scale display increment (g)",
  tolerance: "Chosen half-step rounding bound (%)",
  minimumWeight: "Entered minimum net weight (g)",
  pHValue: "Recorded pH",
  preservativeTemperature: "Preservative addition temperature (°C)",
  eo: "Total added fragrance (% finished product)",
  packaging: "Packaging cost per container (USD)",
  minutes: "Hands-on labor (minutes)",
  hourly: "Labor rate (USD / hour)",
  overhead: "Other batch costs (USD)",
};
export const noteLabels: Record<string, string> = {
  batchId: "Batch / experiment ID",
  version: "Batch variation / revision note",
  date: "Production date",
  operator: "Operator",
  methodVersion: "Method version",
  equipment: "Scale ID, checks, and mixing equipment",
  cleaning: "Equipment and workspace cleaning record",
  mixing: "Mixing order, duration, and tool",
  temperatures: "Phase and addition temperatures (°C)",
  cooling: "Cooling time, temperature, and stirring",
  pH: "Additional pH observations",
  pHMethod: "pH method, temperature, and meter checks",
  packagingLot: "Container / closure supplier and lot",
  retainedSample: "Retained sample ID and storage conditions",
  ...processMassLabels,
  oilStorage: "Fragrance material opening dates and storage / retest instructions",
  policy: "Ingredient-policy decisions and supplier evidence",
  assessment: "Stability, preservation, packaging, and safety-evidence references",
  observations: "Deviations, observations, and follow-up actions",
  scaleMinimumDocument: "Minimum-weight document / scale / conditions",
  preservativeDocument: "Preservative grade / lot / document revision",
  comparisonProtocol: "Transferred comparison protocol",
};

export function batchExportRows(
  record: BatchRecord,
  source: (id: string) => Pick<ResearchSource, "url"> | undefined,
): CsvRows {
  validateRecord(record);
  const plan = planBatch(record.settings),
    items = fragranceFormula(record.formula, record.settings.eo, record.oils, record.replacement),
    valid = {
      plan,
      items,
      rows: weighingRows(
        items,
        plan.batch,
        record.settings.resolution,
        record.settings.tolerance,
        record.settings.minimumWeight,
      ),
    };
  const material = (id: string) => record.materials[id] || { lot: "", actual: null, price: null };
  const materialName = (id: string) =>
    record.formula.items.find((i) => i.id === id)?.name ||
    record.oils.find((i) => i.id === id)?.name ||
    "Recorded material " + id;
  const outsideRows = () =>
    Object.entries(record.materials).filter(
      ([id, m]) =>
        !valid.rows.some((i) => i.id === id) &&
        (m.actual !== null || m.price !== null || m.lot.trim() !== ""),
    );
  const cost = costEstimate(
      valid.rows,
      Object.fromEntries(valid.rows.map((i) => [i.id, material(i.id).price])),
      record.settings,
    ),
    checks = checkFragrance(record.settings.eo, record.oils, record.constituents, record.category);
  const costRows = [
    [
      "Cost basis",
      cost.complete
        ? "All ingredient prices entered; expenses included only as recorded"
        : "Incomplete: missing ingredient costs excluded",
    ],
    ["Ingredient subtotal (USD)", cost.ingredients],
    ["Packaging (USD)", cost.pack],
    ["Labor (USD)", cost.labor],
    ["Other (USD)", cost.overhead],
    ["Known batch cost / subtotal (USD)", cost.total],
    ["Known cost / subtotal per planned container (USD)", cost.perUnit],
  ];
  const checkRows = [
    [
      "Entered fragrance material / constituent check",
      "Finished-product %",
      "Entered limit %",
      "Outcome",
    ],
    ...[...checks.oils, ...checks.constituents].map((c) => [
      c.name,
      c.percent ?? "Unknown",
      c.limit ?? "Not entered",
      c.assessed ? (c.over ? "Exceeds entered limit" : "Within entered limit") : "Unassessed",
    ]),
    [
      "Most restrictive entered arithmetic ceiling (% total fragrance)",
      checks.knownCeiling ?? "Not calculated",
    ],
    [
      "Restriction interpretation",
      "Entered restrictions only; no safe-dose or complete IFRA assessment. Half-step rounding checks do not establish scale accuracy.",
    ],
  ];
  const composition = actualComposition(valid.rows, record.materials),
    preservative = preservativeCheck(
      record.formula,
      Object.fromEntries(valid.items.map((i) => [i.id, i.percent])),
      composition.percentages,
      record.settings,
      record.notes.preservativeDocument || "",
    );
  const actual = checkActualFragrance(
    composition,
    record.oils,
    record.constituents,
    record.category,
  );
  const actualRows = [
    [
      "Actual weighed-input fragrance checks",
      composition.complete
        ? "Complete weighed inputs before processing losses"
        : "Unresolved: incomplete or outside-plan weights",
    ],
    ["Actual total entered fragrance (%)", actual?.total ?? "Unresolved"],
    ...(actual
      ? [...actual.oils, ...actual.constituents].map((c) => [
          c.name,
          c.percent ?? "Unknown",
          c.limit ?? "Not entered",
          c.assessed ? (c.over ? "Exceeds entered limit" : "Within entered limit") : "Unassessed",
        ])
      : []),
    ["Source formulation notes", formulationNotes(record.formula).join(" ")],
  ];
  const materialRows = [
    ["Named preservative window", preservative.profile?.name || "No verified profile"],
    [
      "Supplier reference",
      preservative.profile
        ? source(preservative.profile.doseSource)?.url || preservative.profile.doseSource
        : "",
    ],
    [
      "Actual composition basis",
      composition.complete
        ? "Complete weighed inputs before evaporation and transfer losses"
        : "Unresolved: incomplete or outside-plan weights",
    ],
    ...preservative.rows.map((r) => [r.name, r.value ?? "", r.unit, r.status]),
  ];
  return [
    ["Balanced Batches batch record", "Schema version 1"],
    ["Reference", record.formula.name],
    ["Library formula ID", record.formula.libraryRef?.formulaId ?? ""],
    ["Library version ID", record.formula.libraryRef?.versionId ?? ""],
    ["Category", record.formula.category],
    ["Source", source(record.formula.source)?.url || record.formula.source],
    ["Reference method", record.formula.method],
    ["Intended use", useCategories.find((c) => c.id === record.category)?.name],
    ["Fragrance replacement ingredient", record.replacement],
    ["Setting", "Value"],
    ...Object.entries(settingLabels).map(([key, label]) => [
      label,
      record.settings[key as keyof BatchSettings] ?? "",
    ]),
    ["Planned starting bulk (g)", valid.plan.batch],
    ["Planned packed mass (g)", valid.plan.packed],
    ["Retained mass (g)", valid.plan.retained],
    ["Assumed transfer loss (g)", valid.plan.lost],
    [
      "Ingredient",
      "Phase",
      "Mass %",
      "Target g",
      "Display-rounded g",
      "Half-step rounding bound %",
      "Supplier / lot",
      "Below entered minimum weight",
      "Actual g",
      "USD / kg",
      "Catalog ID",
      "INCI",
      "Origin category",
      "Feedstock",
      "Estimated processing",
      "Processing route",
      "Evidence basis",
      "Ingredient sources",
    ],
    ...valid.rows.map((i) => [
      i.name,
      i.phase,
      i.percent,
      i.target,
      i.rounded,
      i.bound,
      material(i.id).lot,
      i.minimumWeightFlag ? "Yes" : "No / not entered",
      material(i.id).actual ?? "",
      material(i.id).price ?? "",
      i.catalogId ?? "Unclassified",
      ingredientProfile(i.catalogId)?.inci ?? "Unclassified",
      originLabels[ingredientProfile(i.catalogId)?.origin ?? "unknown"],
      ingredientProfile(i.catalogId)?.feedstock ?? "Unknown",
      processLabels[ingredientProfile(i.catalogId)?.processing ?? "unknown"],
      ingredientProfile(i.catalogId)?.route ?? "Unknown",
      ingredientProfile(i.catalogId)?.basis ?? "Unclassified material",
      ingredientProfile(i.catalogId)
        ?.refs.map((id) => source(id)?.url ?? id)
        .join("; ") ?? "",
    ]),
    [
      "Ingredient classification basis",
      "Whole supplied-material research categories; not a certified natural-origin percentage or an environmental score.",
    ],
    ...ingredientAdvice(record.formula).map((note) => ["Ingredient research note", note]),
    ...outsideRows().map(([id, m]) => [
      materialName(id),
      "Outside current plan",
      0,
      0,
      0,
      "",
      m.lot,
      "Unassessed",
      m.actual ?? "",
      m.price ?? "",
    ]),
    [
      "Fragrance material identity",
      "Blend share %",
      "Finished-product limit %",
      "Document category",
      "Document reference",
    ],
    ...record.oils.map((o) => [o.name, o.share, o.limit ?? "", o.docCategory, o.document]),
    [
      "Constituent",
      "% in fragrance material 1",
      "% in fragrance material 2",
      "% in fragrance material 3",
      "Finished-product limit %",
      "Document category",
      "Document reference",
    ],
    ...record.constituents.map((c) => [
      c.name,
      ...record.oils.map((o) => c.fractions[o.id] ?? ""),
      c.limit ?? "",
      c.docCategory,
      c.document,
    ]),
    ...costRows,
    ...checkRows,
    ...actualRows,
    ...materialRows,
    ["Note", "Value"],
    ...Object.entries(noteLabels).map(([k, label]) => [label, record.notes[k] || ""]),
    ...Object.entries(record.notes)
      .filter(([key]) => !Object.hasOwn(noteLabels, key))
      .map(([key, value]) => [
        key.startsWith(purchaseNoteKey("")) ? recordNoteLabel(key, record) : "Custom note · " + key,
        value,
      ]),
    ["Container", "Tare g", "Gross g", "Net g"],
    ...record.fills.map((f, n) => [
      n + 1,
      f.tare ?? "",
      f.gross ?? "",
      f.tare !== null && f.gross !== null ? f.gross - f.tare : "",
    ]),
    [
      "Interpretation",
      "Arithmetic and manual records only; no validated tolerance, preservation, shelf life, or regulatory compliance.",
    ],
  ];
}
