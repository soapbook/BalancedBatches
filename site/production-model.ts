import { required } from "./dom.ts";
import { ingredientProfile } from "./ingredient-data.ts";
import { processMasses, validateProductionDate } from "./record-fields.ts";
import { purchaseNoteKey } from "./purchase-price.ts";
import type {
  Formula,
  FormulaItem,
  YieldSettings,
  Oil,
  Constituent,
  Restriction,
  CheckRow,
  ActualComposition,
  CostSettings,
  Ingredient,
  Amounts,
  Fill,
  BatchRecord,
} from "./types.ts";
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const object = (value: unknown) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const reservedId = (id: string) => id === "prototype" || Object.hasOwn(Object.prototype, id);
function number(value: unknown, label: string, min = 0, max = Infinity) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max)
    throw new Error(
      `${label} must be ${min}–${max === Infinity ? "a finite positive value" : max}.`,
    );
  return value;
}
export function heatedOilPercent(items: Pick<Ingredient, "id" | "phase">[], p: Amounts) {
  return sum(
    items
      .filter((item) => item.phase === "Heated oil")
      .map((item) => number(p[item.id], `Oil-phase percentage (${item.id})`, 0, 100)),
  );
}
type SourceFormula = Pick<Formula, "source"> & {
  items: (Omit<FormulaItem, "percent"> & { percent?: number })[];
};
export function sourceHeatedOilLimit(formula: SourceFormula) {
  return formula.source === "lotion-scg" && formula.items.some((i) => i.catalogId === "scg")
    ? 25
    : null;
}
export function sourceLimit(
  formula: SourceFormula,
  p = Object.fromEntries(formula.items.map((i) => [i.id, required(i.percent)])),
) {
  const limit = sourceHeatedOilLimit(formula);
  if (limit !== null && heatedOilPercent(formula.items, p) > limit + 1e-8)
    return "The source caps the heated oil phase, including Ritamulse SCG, at 25%. Reduce the oil-phase ingredients.";
  return "";
}
export function formulationNotes(
  formula: Pick<Formula, "source"> & {
    items: (Omit<FormulaItem, "percent"> & { percent?: number })[];
  },
  p = Object.fromEntries(formula.items.map((i) => [i.id, required(i.percent)])),
) {
  const emulsifier = formula.items.find((i) => i.catalogId === "scg");
  if (formula.source === "lotion-easy-scg" && emulsifier) {
    const emollients = sum(
      formula.items
        .filter((i) => i.phase === "Heated oil" && i.id !== emulsifier.id)
        .map((i) => p[i.id]),
    );
    const ratio = p[emulsifier.id] > 0 ? emollients / p[emulsifier.id] : null;
    return ratio === null || ratio < 3 - 1e-8 || ratio > 5 + 1e-8
      ? [
          `Oil-phase emollients : Ritamulse is ${ratio === null ? "undefined" : ratio.toFixed(2) + " : 1"}, outside the author’s suggested 3–5 : 1 range.`,
        ]
      : [];
  }
  if (formula.source !== "lotion-scg" || !emulsifier) return [];
  const phase = heatedOilPercent(formula.items, p),
    ratio = phase > 0 ? (p[emulsifier.id] / phase) * 100 : null;
  return ratio !== null && (ratio < 20 - 1e-8 || ratio > 25 + 1e-8)
    ? [
        `Emulsifier is ${ratio.toFixed(2)}% of the heated oil phase, outside this author’s suggested 20–25% range.`,
      ]
    : [];
}
export function validateFormula(value: unknown): Formula {
  const f = value as Formula; // Every persisted field is checked below before use.
  if (
    !object(f) ||
    !["deodorant", "lotion", "balm"].includes(f.category) ||
    !Array.isArray(f.items) ||
    !f.items.length ||
    f.items.length > 40
  )
    throw new Error("Invalid formula record.");
  for (const field of ["key", "name", "source", "method", "replacement"] as const)
    if (typeof f[field] !== "string" || f[field].length > 4000)
      throw new Error("Invalid formula metadata.");
  if (
    f.libraryRef !== null &&
    (!object(f.libraryRef) ||
      typeof f.libraryRef.formulaId !== "string" ||
      !/^[-a-zA-Z0-9_]{1,100}$/.test(f.libraryRef.formulaId) ||
      typeof f.libraryRef.versionId !== "string" ||
      !/^[-a-zA-Z0-9_]{1,100}$/.test(f.libraryRef.versionId))
  )
    throw new Error("Invalid formula library reference.");
  const ids = new Set();
  for (const i of f.items) {
    if (
      !object(i) ||
      typeof i.id !== "string" ||
      !/^[-a-zA-Z0-9_]{1,60}$/.test(i.id) ||
      reservedId(i.id) ||
      ["eo1", "eo2", "eo3"].includes(i.id) ||
      ids.has(i.id)
    )
      throw new Error("Ingredient IDs must be unique and reserved IDs cannot be used.");
    ids.add(i.id);
    if (
      i.catalogId !== null &&
      (typeof i.catalogId !== "string" || !ingredientProfile(i.catalogId))
    )
      throw new Error(
        "Ingredient catalog identity must be a known ID or null for an unclassified material.",
      );
    for (const field of ["name", "phase", "role"] as const)
      if (typeof i[field] !== "string" || i[field].length > 300)
        throw new Error("Invalid ingredient description.");
    number(i.percent, "Ingredient percentage", 0, 100);
  }
  if (!ids.has(f.replacement) || Math.abs(sum(f.items.map((i) => i.percent)) - 100) > 1e-7)
    throw new Error("Formula percentages must total 100%, with a valid replacement ingredient.");
  const warning = sourceLimit(f);
  if (warning) throw new Error(warning);
  return f;
}
export function planBatch({ units, fill, extra, retain, loss }: YieldSettings) {
  number(units, "Units", 1, 1000);
  if (!Number.isInteger(units)) throw new Error("Units must be a whole number.");
  number(fill, "Net fill", 0.1, 5000);
  number(extra, "Extra fill", 0, 1000);
  number(retain, "Retain mass", 0, 10000);
  number(loss, "Transfer loss", 0, 90);
  const packed = units * (fill + extra),
    recovered = packed + retain,
    batch = recovered / (1 - loss / 100);
  if (batch < 5 || batch > 5000)
    throw new Error("This hand-batch planner supports a 5–5,000 g starting batch.");
  return {
    batch,
    packed,
    recovered,
    retained: retain,
    lost: batch - recovered,
    perUnit: fill + extra,
  };
}
export function fragranceFormula(
  base: Formula,
  total: number,
  components: Oil[],
  replacement = base.replacement,
) {
  validateFormula(base);
  number(total, "Fragrance concentration", 0, 100);
  const items = base.items.map((i) => ({ ...i })),
    carrier = items.find((i) => i.id === replacement);
  if (!carrier) throw new Error("Select a replacement ingredient.");
  if (total === 0) return items.filter((i) => i.percent > 0);
  if (!isFragranceCarrier(carrier))
    throw new Error("Select a carrier oil for fragrance replacement.");
  if (total > carrier.percent)
    throw new Error("Fragrance exceeds the available replacement ingredient.");
  const active = components.filter((c) => c.share > 0);
  if (
    !active.length ||
    components.some((c) => !Number.isFinite(c.share) || c.share < 0 || c.share > 100) ||
    Math.abs(sum(active.map((c) => c.share)) - 100) > 1e-8
  )
    throw new Error("Fragrance blend shares must total 100%.");
  carrier.percent -= total;
  for (const c of active) {
    if (!c.name.trim())
      throw new Error("Name every fragrance material with a positive blend share.");
    items.push({
      id: c.id,
      catalogId: null,
      name: c.name,
      role: "Fragrance",
      phase: "Confirm addition stage in method",
      color: "#c96398",
      percent: (total * c.share) / 100,
    });
  }
  return items.filter((i) => i.percent > 0);
}
export function isFragranceCarrier(item: Pick<FormulaItem, "role">) {
  return ["carrier", "Oil", "Liquid oil", "oil"].includes(item.role);
}
export function weighingRows<T extends Pick<FormulaItem, "percent">>(
  items: T[],
  batch: number,
  resolution: number,
  tolerance: number,
  minimumWeight: number | null = null,
) {
  number(batch, "Batch mass", 5, 5000);
  number(resolution, "Scale increment", 0.0001, 10);
  number(tolerance, "Rounding tolerance", 0.01, 100);
  if (minimumWeight !== null) number(minimumWeight, "Documented minimum net weight", 0.0001, 5000);
  return items.map((i) => {
    const target = (i.percent * batch) / 100,
      rounded = Math.round(target / resolution) * resolution,
      bound = (resolution / 2 / target) * 100;
    return {
      ...i,
      target,
      rounded,
      bound,
      minimumBatch: resolution / 2 / (tolerance / 100) / (i.percent / 100),
      netMinimumBatch: minimumWeight ? minimumWeight / (i.percent / 100) : null,
      minimumWeightFlag: minimumWeight !== null && target < minimumWeight - 1e-9,
      flag: rounded === 0 || bound > tolerance + 1e-9,
    };
  });
}
export function checkFragrance(
  total: number,
  components: Oil[],
  constituents: Constituent[],
  category: string,
) {
  number(total, "Fragrance concentration", 0, 100);
  if (total === 0) return { oils: [], constituents: [], knownCeiling: null, complete: true };
  for (const c of components) {
    number(c.share, "Blend share", 0, 100);
    if (c.limit !== null) number(c.limit, "Fragrance material limit", 0, 100);
  }
  if (Math.abs(sum(components.map((c) => c.share)) - 100) > 1e-8)
    throw new Error("Fragrance blend shares must total 100%.");
  for (const c of constituents) {
    if (c.limit !== null) number(c.limit, "Constituent limit", 0, 100);
    for (const o of components)
      if (c.fractions[o.id] !== null && c.fractions[o.id] !== undefined)
        number(c.fractions[o.id], "Constituent fraction", 0, 100);
  }
  const active = components.filter((c) => c.share > 0),
    validDocument = (c: Restriction) =>
      c.limit !== null &&
      Number.isFinite(c.limit) &&
      c.limit >= 0 &&
      c.limit <= 100 &&
      c.docCategory === category &&
      c.document.trim();
  const oils: CheckRow[] = active.map((c) => ({
    name: c.name,
    percent: (total * c.share) / 100,
    limit: c.limit,
    share: c.share,
    assessed: !!validDocument(c),
    reason:
      c.docCategory && c.docCategory !== category
        ? "Category mismatch"
        : !c.document.trim()
          ? "Document missing"
          : c.limit === null
            ? "Limit missing"
            : "Category missing",
  }));
  const values: CheckRow[] = constituents
    .filter((c) => c.name.trim())
    .map((c) => {
      const known = active.every(
        (o) =>
          Number.isFinite(c.fractions[o.id]) &&
          required(c.fractions[o.id]) >= 0 &&
          required(c.fractions[o.id]) <= 100,
      );
      const percent = known
        ? sum(active.map((o) => (((total * o.share) / 100) * required(c.fractions[o.id])) / 100))
        : null;
      return {
        name: c.name,
        percent,
        limit: c.limit,
        assessed: !!(known && validDocument(c)),
        known,
        ceiling:
          known && percent !== null && percent > 0 && validDocument(c)
            ? required(c.limit) / (percent / total)
            : null,
      };
    });
  for (const row of [...oils, ...values])
    row.over = row.assessed && required(row.percent) > required(row.limit) + 1e-10;
  const ceilings = [
    ...oils.filter((o) => o.assessed).map((o) => required(o.limit) / (required(o.share) / 100)),
    ...values.map((c) => c.ceiling).filter((c): c is number => typeof c === "number"),
  ];
  return {
    oils,
    constituents: values,
    knownCeiling: ceilings.length ? Math.min(...ceilings) : null,
    complete: oils.every((o) => o.assessed) && values.every((c) => c.assessed),
  };
}
export function checkActualFragrance(
  composition: Pick<ActualComposition, "complete" | "percentages">,
  components: Oil[],
  constituents: Constituent[],
  category: string,
) {
  if (!composition.complete || !composition.percentages) return null;
  const p = composition.percentages;
  const total = sum(components.map((o) => p[o.id] || 0));
  const actual = components.map((o) => ({
    ...o,
    share: total > 0 ? ((p[o.id] || 0) / total) * 100 : 0,
  }));
  return { ...checkFragrance(total, actual, constituents, category), total };
}

export function fragranceTrialLevels(category: "2" | "5A") {
  return category === "2" ? [0, 0.1, 0.25] : [0, 0.1, 0.25, 0.5];
}

/** Planning levels for an off-skin comparison of one supplied fragrance oil. */
export function fragranceTrials(record: BatchRecord, batch: number) {
  const { formula, category, oils, constituents, settings } = record;
  if (category !== (formula.category === "deodorant" ? "2" : "5A")) return null;
  const carrier = formula.items.find((item) => item.id === record.replacement);
  if (!carrier || !isFragranceCarrier(carrier) || carrier.percent === 0) return null;

  const single = oils.find((oil) => oil.share === 100 && oil.name.trim());
  const checks =
    single && oils.every((oil) => oil === single || oil.share === 0)
      ? checkFragrance(1, oils, constituents, category)
      : null;
  const ceiling = checks?.knownCeiling ?? null;
  const unnamedRestriction = constituents.some(
    (c) =>
      !c.name.trim() &&
      (c.limit !== null ||
        c.docCategory ||
        c.document.trim() ||
        Object.values(c.fractions).some((v) => v !== null)),
  );
  const recordedWeights = Object.values(record.materials).some(
    (material) => material.actual !== null,
  );
  return fragranceTrialLevels(category).map((percent) => {
    let reason = "";
    let scaleNote = "";
    let grams = 0;
    if (percent > 0) {
      reason = !checks
        ? "Enter one named fragrance at 100% blend share."
        : unnamedRestriction
          ? "Name the entered constituent."
          : !checks.complete || ceiling === null
            ? "Enter the maximum and matching category documents."
            : percent > ceiling
              ? "Exceeds an entered limit."
              : percent > carrier.percent
                ? "Exceeds the available carrier oil."
                : "";
      const [weight] = weighingRows(
        [{ percent }],
        batch,
        settings.resolution,
        settings.tolerance,
        settings.minimumWeight,
      );
      grams = weight.target;
      const warnings = [];
      if (weight.flag) warnings.push("Check scale increment");
      if (weight.minimumWeightFlag) warnings.push("Below entered scale minimum");
      scaleNote = warnings.join(" · ");
    }
    const status =
      reason || (percent === settings.eo ? "In plan" : recordedWeights ? "Use a fresh record" : "");
    return { percent, grams, status, scaleNote, canApply: !status };
  });
}
export function costEstimate(
  rows: { id: string; target: number }[],
  prices: Record<string, number | null>,
  { units, packaging, minutes, hourly, overhead }: CostSettings,
) {
  for (const [k, v] of Object.entries({ units, packaging, minutes, hourly, overhead }))
    number(v, k, k === "units" ? 1 : 0, 1e9);
  for (const row of rows) number(row.target, "Costed ingredient mass", 0, 1e9);
  const used = rows.filter((r) => r.target > 0);
  const known = used.filter((r) => prices[r.id] !== null && prices[r.id] !== undefined);
  for (const r of known) number(prices[r.id], "Ingredient price", 0, 1e9);
  const ingredients = sum(known.map((r) => (r.target * required(prices[r.id])) / 1000)),
    pack = units * packaging,
    labor = (minutes / 60) * hourly,
    total = ingredients + pack + labor + overhead;
  return {
    ingredients,
    pack,
    labor,
    overhead,
    total,
    perUnit: total / units,
    known: known.length,
    lines: used.length,
    complete: known.length === used.length,
  };
}
export function fillSummary(fills: Fill[], target: number) {
  number(target, "Fill target", 0.1, 5000);
  const nets: number[] = [];
  for (const f of fills) {
    if (f.tare !== null) number(f.tare, "Container tare", 0, 10000);
    if (f.gross !== null) number(f.gross, "Gross fill", 0, 15000);
    if (f.tare === null || f.gross === null) continue;
    number(f.tare, "Container tare", 0, 10000);
    number(f.gross, "Gross fill", 0, 15000);
    if (f.gross < f.tare) throw new Error("Gross fill cannot be lower than the container tare.");
    nets.push(f.gross - f.tare);
  }
  return {
    nets,
    total: sum(nets),
    mean: nets.length ? sum(nets) / nets.length : null,
    min: nets.length ? Math.min(...nets) : null,
    below: nets.filter((n) => n < target - 1e-9).length,
  };
}
export function waterTopUp(before: number, after: number) {
  number(before, "Preheat gross mass", 0, 15000);
  number(after, "Postheat gross mass", 0, 15000);
  if (after > before)
    throw new Error("The postheat reading is higher; check additions, container, and readings.");
  return before - after;
}
export function validateRecord(value: unknown): BatchRecord {
  const record = value as BatchRecord; // Imported data remains subject to the runtime checks below.
  if (
    !object(record) ||
    record.schemaVersion !== 1 ||
    typeof record.id !== "string" ||
    !/^[-a-zA-Z0-9_]{1,80}$/.test(record.id) ||
    typeof record.replacement !== "string" ||
    !record.formula ||
    !object(record.settings) ||
    !Array.isArray(record.oils) ||
    record.oils.length !== 3 ||
    !Array.isArray(record.constituents) ||
    record.constituents.length !== 2
  )
    throw new Error("Unsupported batch-record format.");
  validateFormula(record.formula);
  const required = [
    "units",
    "fill",
    "extra",
    "retain",
    "loss",
    "resolution",
    "tolerance",
    "eo",
    "packaging",
    "minutes",
    "hourly",
    "overhead",
  ] as const;
  const measurements = [
    ["minimumWeight", 0.0001, 5000],
    ["pHValue", 0, 14],
    ["preservativeTemperature", -20, 150],
  ] as const;
  const settingKeys = new Set<string>([...required, ...measurements.map(([key]) => key)]);
  if (Object.keys(record.settings).some((key) => !settingKeys.has(key)))
    throw new Error("Unsupported batch setting.");
  for (const key of required)
    if (!Object.hasOwn(record.settings, key) || !Number.isFinite(record.settings[key]))
      throw new Error(`Invalid ${key} setting.`);
  for (const [key, min, max] of measurements)
    if (!Object.hasOwn(record.settings, key)) throw new Error(`Missing ${key} setting.`);
    else if (record.settings[key] !== null) number(record.settings[key], key, min, max);
  if (!["2", "5A", "5B", "5C"].includes(record.category))
    throw new Error("Invalid intended-use category.");
  for (const [n, c] of record.oils.entries()) {
    if (!object(c) || c.id !== `eo${n + 1}`) throw new Error("Invalid essential-oil row.");
    for (const key of ["name", "document", "docCategory"] as const)
      if (typeof c[key] !== "string" || c[key].length > 2000)
        throw new Error("Invalid fragrance documentation.");
    if (!["", "2", "5A", "5B", "5C"].includes(c.docCategory))
      throw new Error("Unsupported oil document category.");
    number(c.share, "Blend share", 0, 100);
    if (c.limit !== null) number(c.limit, "Oil limit", 0, 100);
  }
  for (const c of record.constituents) {
    if (!object(c)) throw new Error("Invalid constituent row.");
    for (const key of ["name", "document", "docCategory"] as const)
      if (typeof c[key] !== "string" || c[key].length > 2000)
        throw new Error("Invalid constituent documentation.");
    if (!["", "2", "5A", "5B", "5C"].includes(c.docCategory))
      throw new Error("Unsupported constituent document category.");
    if (!object(c.fractions)) throw new Error("Invalid constituent fractions.");
    if (c.limit !== null) number(c.limit, "Constituent limit", 0, 100);
    for (const oil of record.oils)
      if (c.fractions[oil.id] !== null) number(c.fractions[oil.id], "Constituent fraction", 0, 100);
  }
  if (
    !record.materials ||
    typeof record.materials !== "object" ||
    Array.isArray(record.materials) ||
    !record.notes ||
    typeof record.notes !== "object" ||
    Array.isArray(record.notes) ||
    !Array.isArray(record.fills) ||
    record.fills.length > 1000
  )
    throw new Error("Invalid batch records.");
  for (const [id, m] of Object.entries(record.materials)) {
    if (!/^[-a-zA-Z0-9_]{1,60}$/.test(id) || reservedId(id))
      throw new Error("Invalid material ID.");
    if (!object(m) || typeof m.lot !== "string" || m.lot.length > 2000)
      throw new Error("Invalid material lot.");
    if (m.actual !== null) number(m.actual, "Actual ingredient mass", 0, 10000);
    if (m.price !== null) number(m.price, "Ingredient price", 0, 1e9);
  }
  for (const value of Object.values(record.notes))
    if (typeof value !== "string" || value.length > 10000)
      throw new Error("Invalid process notes.");
  processMasses(record.notes);
  validateProductionDate(record.notes.date);
  for (const f of record.fills) {
    if (
      !object(f) ||
      (f.tare !== null && !Number.isFinite(f.tare)) ||
      (f.gross !== null && !Number.isFinite(f.gross))
    )
      throw new Error("Invalid fill record.");
  }
  const plan = planBatch(record.settings),
    items = fragranceFormula(record.formula, record.settings.eo, record.oils, record.replacement);
  weighingRows(
    items,
    plan.batch,
    record.settings.resolution,
    record.settings.tolerance,
    record.settings.minimumWeight,
  );
  costEstimate(
    items.map((i) => ({ ...i, target: (i.percent * plan.batch) / 100 })),
    Object.fromEntries(Object.entries(record.materials).map(([id, m]) => [id, m.price])),
    record.settings,
  );
  fillSummary(record.fills, record.settings.fill);
  return record;
}

/** Start another batch with the same plan, without copying evidence from its production run. */
export function nextBatchRecord(previous: BatchRecord): BatchRecord {
  const next = newRecord(previous.formula);
  next.settings = { ...previous.settings, pHValue: null, preservativeTemperature: null };
  next.replacement = previous.replacement;
  next.category = previous.category;
  next.oils = structuredClone(previous.oils);
  next.constituents = structuredClone(previous.constituents);
  next.materials = Object.fromEntries(
    Object.entries(previous.materials).map(([id, material]) => [
      id,
      { lot: "", actual: null, price: material.price },
    ]),
  );
  for (const key of [
    "version",
    "operator",
    "methodVersion",
    "policy",
    "assessment",
    "oilStorage",
    "scaleMinimumDocument",
  ])
    if (Object.hasOwn(previous.notes, key)) next.notes[key] = previous.notes[key];
  for (const [id, material] of Object.entries(previous.materials)) {
    const key = purchaseNoteKey(id);
    if (material.price !== null && Object.hasOwn(previous.notes, key))
      next.notes[key] = previous.notes[key];
  }
  return next;
}

export function newRecord(formula: Formula): BatchRecord {
  validateFormula(formula);
  const now = new Date(),
    date = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return {
    schemaVersion: 1,
    id: "batch-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10),
    formula: structuredClone(formula),
    replacement: formula.replacement,
    category: formula.category === "deodorant" ? "2" : "5A",
    settings: {
      units: 6,
      fill: 30,
      extra: 0,
      retain: 10,
      loss: 5,
      resolution: 0.01,
      tolerance: 5,
      minimumWeight: null,
      pHValue: null,
      preservativeTemperature: null,
      eo: 0,
      packaging: 0,
      minutes: 0,
      hourly: 0,
      overhead: 0,
    },
    oils: [1, 2, 3].map((n) => ({
      id: "eo" + n,
      name: "",
      share: n === 1 ? 100 : 0,
      limit: null,
      docCategory: "",
      document: "",
    })),
    constituents: [1, 2].map(() => ({
      name: "",
      fractions: { eo1: null, eo2: null, eo3: null },
      limit: null,
      docCategory: "",
      document: "",
    })),
    materials: {},
    notes: { date },
    fills: [],
  };
}
