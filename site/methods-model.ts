import type {
  Formula,
  Amounts,
  ComparisonConfig,
  TrialGroup,
  TrialPlan,
  TrialResponse,
  Material,
  ActualComposition,
  BatchSettings,
  Study,
} from "./types.ts";
import { required } from "./dom.ts";
import { validateFormula, sourceLimit } from "./production-model.ts";
export { sourceLimit } from "./production-model.ts";
import { preservativeProfiles } from "./methods-data.ts";
import { requiresExplicitDose } from "./formula-roles.ts";

export const pFor = (formula: Formula) =>
  Object.fromEntries(formula.items.map((i) => [i.id, i.percent]));
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const responseNumber = (value: number | null) =>
  typeof value === "number" && Number.isFinite(value) ? String(Number(value.toPrecision(15))) : "—";
/** Compact computed summaries without merging distinct values shown together. */
export function summaryNumber(value: number | null, peers: readonly (number | null)[] = []) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const nearby = peers.filter(
    (peer): peer is number => typeof peer === "number" && Number.isFinite(peer) && peer !== value,
  );
  for (let digits = 6; digits < 15; digits++) {
    const rounded = Number(value.toPrecision(digits));
    if (nearby.every((peer) => Number(peer.toPrecision(digits)) !== rounded))
      return String(rounded);
  }
  return responseNumber(value);
}
export function axisNumber(value: number, step: number) {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0)
    throw new Error("Axis values and positive tick spacing must be finite.");
  if (value === 0) return "0";
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)) + 1);
  if (Math.abs(value) >= 1e6 || Math.abs(value) < 1e-4 || decimals > 8) {
    const digits = Math.max(
      0,
      Math.min(16, Math.ceil(Math.log10(Math.abs(value)) - Math.log10(step)) + 1),
    );
    return value.toExponential(digits);
  }
  return value.toFixed(decimals);
}
function finite(n: unknown, label: string, min: number, max: number) {
  if (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max)
    throw new Error(`${label} must be between ${min} and ${max}.`);
}
export function adjustableIngredients(formula: Formula) {
  return formula.items.filter((i) => !requiresExplicitDose(i) && i.role !== "Water");
}
export function comparisonDefaults(formula: Formula, balanceId?: string) {
  validateFormula(formula);
  const preferred =
    formula.category === "lotion"
      ? { a: "oil", b: "glycerin", replacement: "water", lowA: 5, highA: 15, lowB: 2, highB: 5 }
      : formula.category === "balm"
        ? { a: "wax", b: "butter", replacement: "oil", lowA: 15, highA: 25, lowB: 0, highB: 5 }
        : {
            a: "soda",
            b: "shea",
            replacement: "arrowroot",
            lowA: 0,
            highA: 10,
            lowB: 5,
            highB: 15,
          };
  const p = pFor(formula),
    variables = adjustableIngredients(formula),
    balancers = formula.items.filter((i) => !requiresExplicitDose(i));
  if (formula.category === "balm" && p.wax === 0 && p.butter > 0)
    Object.assign(preferred, {
      a: "butter",
      b: "wax",
      lowA: Math.max(0, p.butter - 5),
      highA: Math.min(100, p.butter + 5),
      lowB: 0,
      highB: 5,
    });
  let replacement =
    balancers.find((i) => i.id === preferred.replacement)?.id ||
    balancers.find((i) => i.id === formula.replacement)?.id ||
    balancers[0]?.id;
  if (balanceId !== undefined) {
    if (!balancers.some((i) => i.id === balanceId))
      throw new Error(
        "Choose a base material as the balancing ingredient; keep functional additives at explicit doses.",
      );
    replacement = balanceId;
  }
  if (
    balanceId === undefined &&
    formula.category === "deodorant" &&
    p.soda + p.arrowroot < 10 &&
    Object.hasOwn(p, "coconut")
  )
    replacement = "coconut";
  const candidates = variables.filter((i) => i.id !== replacement),
    a =
      candidates.find((i) => i.id === preferred.a && p[i.id] + p[replacement] > 0) ||
      candidates.find((i) => p[i.id] + p[replacement] > 0) ||
      candidates[0] ||
      variables[0];
  const b =
    candidates.find((i) => i.id === preferred.b && i.id !== a?.id) ||
    candidates.find((i) => i.id !== a?.id) ||
    a;
  if (!a || !b || !replacement || a.id === replacement)
    throw new Error("This formula needs a variable ingredient and a balancing ingredient.");
  const pair = p[a.id] + p[replacement];
  if (pair <= 0)
    throw new Error("The variable and balancing ingredients need a positive combined percentage.");
  let lowA = preferred.lowA,
    highA = Math.min(preferred.highA, pair);
  if (
    a.id !== preferred.a ||
    lowA >= highA ||
    formula.key === "working-formula" ||
    formula.libraryRef !== null
  ) {
    lowA = Math.max(0, p[a.id] - 5);
    highA = Math.min(pair, p[a.id] + 5);
  }
  const lowB =
    formula.key === "working-formula" || formula.libraryRef !== null
      ? Math.max(0, p[b.id] - 5)
      : preferred.lowB;
  const highB =
    formula.key === "working-formula" || formula.libraryRef !== null
      ? Math.min(p[b.id] + p[replacement], p[b.id] + 5)
      : preferred.highB;
  return { ...preferred, a: a.id, b: b.id, replacement, lowA, highA, lowB, highB };
}
export function mixtureAt(formula: Formula, changes: Amounts, replacement: string) {
  validateFormula(formula);
  const p = pFor(formula),
    targets = Object.keys(changes);
  if (!Object.hasOwn(p, replacement) || targets.includes(replacement) || !targets.length)
    throw new Error("Select a distinct balancing ingredient.");
  if (requiresExplicitDose(required(formula.items.find((i) => i.id === replacement))))
    throw new Error("A fixed functional ingredient cannot be the balancing ingredient.");
  const allowed = new Set(adjustableIngredients(formula).map((i) => i.id));
  if (targets.some((id) => !allowed.has(id) || !Object.hasOwn(p, id)))
    throw new Error("Keep fixed-dose functional additives unchanged in this experiment.");
  let delta = 0;
  for (const [id, value] of Object.entries(changes)) {
    finite(value, "Ingredient level (%)", 0, 100);
    delta += value - p[id];
    p[id] = value;
  }
  p[replacement] -= delta;
  if (p[replacement] < -1e-8)
    throw new Error("A trial exceeds the shared ingredient budget. Reduce the high levels.");
  p[replacement] = Math.max(0, p[replacement]);
  const warning = sourceLimit(formula, p);
  if (warning) throw new Error(warning);
  return p;
}
// Seeded Fisher–Yates order is reproducible, rather than rerandomized on every keystroke.
export function randomGenerator(seed: string) {
  let h = 2166136261;
  for (const c of String(seed)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(rows: T[], random: () => number): T[] {
  const a = [...rows];
  for (let n = a.length - 1; n > 0; n--) {
    const k = Math.floor(random() * (n + 1));
    [a[n], a[k]] = [a[k], a[n]];
  }
  return a;
}
export function trialPlan(formula: Formula, c: ComparisonConfig): TrialPlan {
  validateFormula(formula);
  if (!["single", "grid"].includes(c.mode)) throw new Error("Select a supported design.");
  finite(c.batch, "Mass per independently prepared trial (g)", 5, 500);
  finite(c.repeats, "Repeats per level", 1, 5);
  if (!Number.isInteger(c.repeats)) throw new Error("Repeats must be a whole number.");
  if (typeof c.seed !== "string" || !c.seed.trim() || c.seed.length > 120)
    throw new Error("Enter a seed of 1–120 characters.");
  for (const [lo, hi] of [[c.lowA, c.highA], ...(c.mode === "grid" ? [[c.lowB, c.highB]] : [])]) {
    finite(lo, "Low level", 0, 100);
    finite(hi, "High level", 0, 100);
    if (hi <= lo) throw new Error("High levels must exceed low levels.");
  }
  if (c.mode === "grid" && c.a === c.b)
    throw new Error("Choose two different variable ingredients.");
  const midpointA = (c.lowA + c.highA) / 2,
    midpointB = (c.lowB + c.highB) / 2;
  const groups: TrialGroup[] =
    c.mode === "single"
      ? [
          { id: "L", a: c.lowA, b: null, percentages: {} },
          { id: "M", a: midpointA, b: null, percentages: {} },
          { id: "H", a: c.highA, b: null, percentages: {} },
        ]
      : [
          { id: "LL", a: c.lowA, b: c.lowB, percentages: {} },
          { id: "HL", a: c.highA, b: c.lowB, percentages: {} },
          { id: "LH", a: c.lowA, b: c.highB, percentages: {} },
          { id: "HH", a: c.highA, b: c.highB, percentages: {} },
        ];
  if (c.mode === "grid") {
    if (![0, 3, 5].includes(c.centers))
      throw new Error("Choose zero, three, or five midpoint checkpoints.");
    if (c.centers) groups.push({ id: "C", a: midpointA, b: midpointB, percentages: {} });
  }
  for (const group of groups)
    group.percentages = mixtureAt(
      formula,
      { [c.a]: group.a, ...(c.mode === "grid" ? { [c.b]: required(group.b) } : {}) },
      c.replacement,
    );
  const corners = groups
    .filter((g) => g.id !== "C")
    .flatMap((g) => Array.from({ length: c.repeats }, (_, n) => ({ ...g, replicate: n + 1 })));
  const random = randomGenerator(c.seed),
    rows = shuffle(corners, random);
  if (c.mode === "grid" && c.centers) {
    const center = required(groups.find((g) => g.id === "C")),
      length = rows.length + c.centers;
    for (let n = 0; n < c.centers; n++)
      rows.splice(Math.round((n * (length - 1)) / (c.centers - 1)), 0, {
        ...center,
        replicate: n + 1,
      });
  }
  const codes = shuffle(
    Array.from({ length: 999 }, (_, n) => "S" + String(n + 1).padStart(3, "0")),
    random,
  );
  const runs = rows.map((row, n) => ({
    ...row,
    order: n + 1,
    code: codes[n],
    grams: Object.fromEntries(
      Object.entries(row.percentages).map(([id, p]) => [id, (p * c.batch) / 100]),
    ),
  }));
  const materials = Object.fromEntries(
    formula.items.map((i) => [i.id, sum(runs.map((r) => r.grams[i.id]))]),
  );
  return { runs, groups, totalMass: runs.length * c.batch, materials, config: { ...c } };
}
export function responseSummary(plan: TrialPlan, responses: Record<string, TrialResponse>) {
  const summaries = plan.groups.map((g) => {
    const runs = plan.runs.filter((r) => r.id === g.id),
      values = runs
        .map((r) => responses[r.code]?.value)
        .filter((v) => v !== null && v !== undefined);
    for (const v of values) finite(v, "Response", -1e9, 1e9);
    const n = values.length,
      mean = n ? sum(values) / n : null,
      sd = n > 1 ? Math.sqrt(sum(values.map((v) => (v - required(mean)) ** 2)) / (n - 1)) : null;
    return {
      ...g,
      n,
      planned: runs.length,
      mean,
      sd,
      min: n ? Math.min(...values) : null,
      max: n ? Math.max(...values) : null,
    };
  });
  const byId = Object.fromEntries(summaries.map((g) => [g.id, g])),
    cornerIds = plan.config.mode === "single" ? ["L", "M", "H"] : ["LL", "HL", "LH", "HH"];
  const complete = cornerIds.every((id) => byId[id].n === byId[id].planned),
    contrasts: Amounts = {};
  if (complete) {
    if (plan.config.mode === "single") {
      contrasts.highMinusLow = required(byId.H.mean) - required(byId.L.mean);
      contrasts.midpointGap =
        required(byId.M.mean) - (required(byId.L.mean) + required(byId.H.mean)) / 2;
    } else {
      const { LL, HL, LH, HH, C } = byId;
      contrasts.aEffect =
        (required(HL.mean) + required(HH.mean) - required(LL.mean) - required(LH.mean)) / 2;
      contrasts.bEffect =
        (required(LH.mean) + required(HH.mean) - required(LL.mean) - required(HL.mean)) / 2;
      contrasts.aAtLowB = required(HL.mean) - required(LL.mean);
      contrasts.aAtHighB = required(HH.mean) - required(LH.mean);
      contrasts.differenceOfDifferences = contrasts.aAtHighB - contrasts.aAtLowB;
      if (C && C.n === C.planned)
        contrasts.midpointGap =
          required(C.mean) -
          (required(LL.mean) + required(HL.mean) + required(LH.mean) + required(HH.mean)) / 4;
    }
  }
  return { groups: summaries, complete, contrasts, count: sum(summaries.map((g) => g.n)) };
}
export function actualComposition(
  rows: { id: string }[],
  materials: Record<string, Pick<Material, "actual">>,
): ActualComposition {
  const known = rows.filter(
    (i) => materials[i.id]?.actual !== null && materials[i.id]?.actual !== undefined,
  );
  const ids = new Set(rows.map((i) => i.id)),
    recorded = Object.entries(materials).filter(
      ([, m]) => m.actual !== null && m.actual !== undefined,
    );
  for (const [, m] of recorded) finite(m.actual, "Actual ingredient weight", 0, 10000);
  const unplanned = recorded
    .filter(([id, m]) => !ids.has(id) && required(m.actual) > 0)
    .map(([id, m]) => ({ id, actual: required(m.actual) }));
  const mass = sum(recorded.map(([, m]) => required(m.actual))),
    complete = known.length === rows.length && mass > 0 && unplanned.length === 0;
  return {
    mass,
    complete,
    known: known.length,
    missing: rows.length - known.length,
    unplanned,
    percentages: complete
      ? Object.fromEntries(rows.map((i) => [i.id, (required(materials[i.id].actual) / mass) * 100]))
      : null,
  };
}
export function preservativeCheck(
  formula: Formula,
  planned: Amounts,
  actual: Amounts | null,
  settings: Pick<BatchSettings, "pHValue" | "preservativeTemperature">,
  document = "",
) {
  const blends = formula.items.filter((i) => i.role === "Preservative blend");
  const active = blends.filter((i) => (planned[i.id] ?? i.percent) > 0);
  const entries = active.length ? active : blends;
  const item = entries.length === 1 ? entries[0] : undefined,
    profile = preservativeProfiles.find((p) => p.catalogId === item?.catalogId);
  if (!profile || !item) return { profile: null, rows: [] };
  const plannedDose = planned[item.id] ?? (item.percent === 0 ? 0 : null),
    actualDose = actual === null ? null : (actual[item.id] ?? 0);
  for (const [value, label, min, max] of [
    [settings.pHValue, "Recorded pH", 0, 14],
    [settings.preservativeTemperature, "Addition temperature", -20, 150],
    [plannedDose, "Planned dose", 0, 100],
    [actualDose, "Actual dose", 0, 100],
  ] as const)
    if (value !== null) finite(value, label, min, max);
  const window = (value: number | null, min: number | null, max: number | null) =>
    min === null || max === null
      ? "Reference window unresolved"
      : value === null
        ? "Missing measurement"
        : value < min - 1e-9
          ? "Below reference range"
          : value > max + 1e-9
            ? "Above reference range"
            : "Within reference range";
  const rows = [
    {
      name: "Planned supplied-blend dose",
      value: plannedDose,
      unit: "%",
      status: window(plannedDose, profile.min, profile.max),
    },
    {
      name: "Actual weighed-input dose",
      value: actualDose,
      unit: "%",
      status: window(actualDose, profile.min, profile.max),
    },
    {
      name: "Recorded pH",
      value: settings.pHValue,
      unit: "",
      status: window(settings.pHValue, profile.pHMin, profile.pHMax),
    },
  ];
  if (profile.temperatureMax !== null) {
    const temp = settings.preservativeTemperature;
    rows.push({
      name: "Recorded addition temperature",
      value: temp,
      unit: "°C",
      status:
        temp === null
          ? "Missing measurement"
          : temp >= profile.temperatureMax
            ? "Above author’s addition window"
            : "Below author’s addition ceiling",
    });
  }
  return { profile, rows, documented: !!document.trim() };
}

export function validateStudy(value: unknown): Study {
  const study = value as Study; // Runtime validation is required before restoring imported data.
  if (
    !study ||
    study.kind !== "cosmetics-comparison" ||
    study.schemaVersion !== 1 ||
    typeof study.id !== "string" ||
    !/^[-a-zA-Z0-9_]{1,100}$/.test(study.id) ||
    !study.formula ||
    !study.config ||
    !study.notes ||
    typeof study.notes !== "object" ||
    Array.isArray(study.notes) ||
    !study.responses ||
    typeof study.responses !== "object" ||
    Array.isArray(study.responses)
  )
    throw new Error("Unsupported comparison file.");
  const plan = trialPlan(study.formula, study.config),
    codes = new Set(plan.runs.map((r) => r.code));
  // Inactive controls are still rendered and must never accept unvalidated imported values.
  for (const key of ["lowB", "highB"] as const) finite(study.config[key], key, 0, 100);
  if (
    ![0, 3, 5].includes(study.config.centers) ||
    !adjustableIngredients(study.formula).some((i) => i.id === study.config.b)
  )
    throw new Error("Invalid inactive comparison controls.");
  for (const [key, max] of [
    ["endpoint", 500],
    ["unit", 40],
    ["protocol", 10000],
    ["studyId", 500],
  ] as const)
    if (typeof study.notes[key] !== "string" || study.notes[key].length > max)
      throw new Error("Invalid comparison notes.");
  for (const [code, response] of Object.entries(study.responses)) {
    if (
      !codes.has(code) ||
      !response ||
      typeof response.preparation !== "string" ||
      typeof response.note !== "string" ||
      response.preparation.length > 2000 ||
      response.note.length > 2000
    )
      throw new Error("Invalid comparison run.");
    if (response.value !== null) finite(response.value, "Response", -1e9, 1e9);
  }
  responseSummary(plan, study.responses);
  return study;
}
