import { newId, same } from "./library-model.ts";
import { newRecord, validateRecord, weighingRows, waterTopUp } from "./production-model.ts";
import { processMasses } from "./record-fields.ts";
import { starterRecipe } from "./starter-data.ts";
import { actualComposition, pFor, preservativeCheck } from "./methods-model.ts";
import type { BatchRecord } from "./types.ts";

export interface StarterDraft {
  kind: "cosmetics-first-batch";
  schemaVersion: 2;
  recipe: string;
  recordId: string;
  stage: number;
  batch: string;
  resolution: string;
  minimumWeight: string;
  ready: boolean[];
  steps: boolean[];
  weights: Record<string, string>;
  notes: Record<string, string>;
  savedVersion: BatchRecord | null;
}

export const starterNoteFields = [
  "batchId",
  "date",
  "conditions",
  "appearance",
  "making",
  "question",
  "waterBefore",
  "waterAfter",
  "waterAdded",
  "bulkYield",
  "pH",
  "temperature",
] as const;
export const starterNoteLimit = (key: string) =>
  ["conditions", "appearance", "making", "question"].includes(key)
    ? 2000
    : key === "date"
      ? 10
      : 100;
export function freshStarterDraft(recipe = "balm"): StarterDraft {
  const reference = starterRecipe(recipe);
  const record = newRecord(reference.formula);
  return {
    kind: "cosmetics-first-batch",
    schemaVersion: 2,
    recipe,
    recordId: newId("batch"),
    stage: 0,
    batch: String(reference.batch),
    resolution: "",
    minimumWeight: "",
    ready: Array.from({ length: reference.equipment.length + 2 }, () => false),
    steps: reference.steps.map(() => false),
    weights: {},
    notes: Object.fromEntries(
      starterNoteFields.map((key) => [key, key === "date" ? record.notes.date : ""]),
    ),
    savedVersion: null,
  };
}

const numeric = (raw: string, label: string, min: number, max: number): number => {
  const value = raw.trim() === "" ? NaN : Number(raw);
  if (
    !/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  )
    throw new Error(`${label}: enter ${min}–${max}.`);
  return value;
};
export function starterPlan(draft: StarterDraft) {
  const recipe = starterRecipe(draft.recipe);
  const batch = numeric(draft.batch, "Batch size (g)", 5, 500);
  const resolution = numeric(draft.resolution, "Smallest scale display step (g)", 0.0001, 10);
  const minimum =
    draft.minimumWeight.trim() === ""
      ? null
      : numeric(draft.minimumWeight, "Documented minimum weight (g)", 0.0001, 5000);
  const rows = weighingRows(
    recipe.formula.items.filter((i) => i.percent > 0),
    batch,
    resolution,
    5,
    minimum,
  );
  const suggestedBatch = Math.max(
    batch,
    ...rows.map((r) => Math.max(r.minimumBatch, r.netMinimumBatch ?? 0)),
  );
  return {
    batch,
    resolution,
    minimum,
    rows,
    suggestedBatch,
    flags: rows.filter((r) => r.flag || r.minimumWeightFlag),
  };
}

export function hasStarterMeasurements(draft: StarterDraft) {
  return (
    draft.steps.some(Boolean) ||
    Object.values(draft.weights).some((s) => s.trim() !== "") ||
    ["waterBefore", "waterAfter", "waterAdded", "bulkYield", "pH", "temperature"].some(
      (k) => draft.notes[k].trim() !== "",
    )
  );
}
export function starterRecord(draft: StarterDraft): BatchRecord {
  const plan = starterPlan(draft);
  const record = newRecord(starterRecipe(draft.recipe).formula);
  record.id = draft.recordId;
  Object.assign(record.settings, {
    units: 1,
    fill: plan.batch,
    retain: 0,
    loss: 0,
    resolution: plan.resolution,
    minimumWeight: plan.minimum,
  });
  record.notes = {
    batchId: draft.notes.batchId,
    date: draft.notes.date,
    observations: [
      draft.notes.conditions && `Conditions / sample age: ${draft.notes.conditions}`,
      draft.notes.appearance && `Appearance / texture: ${draft.notes.appearance}`,
      draft.notes.making && `Making notes: ${draft.notes.making}`,
      draft.notes.question && `Next question: ${draft.notes.question}`,
    ]
      .filter(Boolean)
      .join("\n\n"),
    starterProgress: `${draft.steps.filter(Boolean).length}/${draft.steps.length} making steps checked`,
    ...Object.fromEntries(
      ["waterBefore", "waterAfter", "waterAdded", "bulkYield"].map((k) => [k, draft.notes[k]]),
    ),
  };
  for (const [id, text] of Object.entries(draft.weights)) {
    if (text.trim() === "") continue;
    record.materials[id] = {
      lot: "",
      price: null,
      actual: numeric(text, "Actual net weight (g)", 0, 10000),
    };
  }
  record.settings.pHValue =
    draft.notes.pH.trim() === "" ? null : numeric(draft.notes.pH, "Measured pH", 0, 14);
  record.settings.preservativeTemperature =
    draft.notes.temperature.trim() === ""
      ? null
      : numeric(draft.notes.temperature, "Preservative addition temperature (°C)", -20, 150);
  return validateRecord(record);
}

export function starterReadings(draft: StarterDraft) {
  const record = starterRecord(draft);
  const composition = actualComposition(
    record.formula.items.filter((i) => i.percent > 0),
    record.materials,
  );
  const preservative = preservativeCheck(
    record.formula,
    pFor(record.formula),
    composition.percentages,
    record.settings,
  );
  const water = processMasses(record.notes);
  const waterLoss =
    water.waterBefore !== null && water.waterAfter !== null
      ? waterTopUp(water.waterBefore, water.waterAfter)
      : null;
  return { composition, preservative, waterLoss, waterAdded: water.waterAdded };
}

export function parseStarterDraft(value: unknown): StarterDraft {
  const d = value as StarterDraft;
  const text = (v: unknown, max = 10000): v is string => typeof v === "string" && v.length <= max;
  const object = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === "object" && !Array.isArray(v);
  if (
    !object(d) ||
    d.kind !== "cosmetics-first-batch" ||
    d.schemaVersion !== 2 ||
    !text(d.recipe, 20)
  )
    throw new Error("Unsupported first-batch file.");
  const recipe = starterRecipe(d.recipe);
  const booleans = (v: unknown, length: number) =>
    Array.isArray(v) && v.length === length && v.every((b) => typeof b === "boolean");
  if (
    !text(d.recordId, 80) ||
    !/^[-a-zA-Z0-9_]+$/.test(d.recordId) ||
    !Number.isInteger(d.stage) ||
    d.stage < 0 ||
    d.stage > 3 ||
    ![d.batch, d.resolution, d.minimumWeight].every((v) => text(v, 100)) ||
    !booleans(d.ready, recipe.equipment.length + 2) ||
    !booleans(d.steps, recipe.steps.length) ||
    !object(d.weights) ||
    !Object.entries(d.weights).every(
      ([k, v]) => recipe.formula.items.some((i) => i.id === k && i.percent > 0) && text(v, 100),
    ) ||
    !object(d.notes) ||
    Object.keys(d.notes).length !== starterNoteFields.length ||
    !starterNoteFields.every((k) => text(d.notes[k], starterNoteLimit(k))) ||
    !Object.hasOwn(d, "savedVersion")
  )
    throw new Error("Invalid first-batch notes or progress.");
  if (d.savedVersion !== null) {
    const saved = validateRecord(d.savedVersion);
    if (saved.id !== d.recordId || !same(saved.formula, recipe.formula))
      throw new Error("Invalid saved first-batch reference.");
  }
  if (hasStarterMeasurements(d))
    numeric(d.batch, "Batch size (g) for recorded measurements", 5, 500);
  return structuredClone(d);
}

/** File imports start a new record; the file never authorizes replacing a saved batch. */
export function importStarterDraft(value: unknown): StarterDraft {
  const draft = parseStarterDraft(value);
  draft.recordId = newId("batch");
  draft.savedVersion = null;
  return draft;
}
