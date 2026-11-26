export type Amounts = Record<string, number>;
export type Category = "deodorant" | "lotion" | "balm";
export interface Ingredient {
  id: string;
  catalogId: string | null;
  name: string;
  color?: string;
  role: string;
  phase: string;
}
export interface FormulaItem extends Ingredient {
  percent: number;
}
export interface Formula {
  libraryRef: FormulaRef | null;
  key: string;
  name: string;
  category: Category;
  source: string;
  method: string;
  replacement: string;
  items: FormulaItem[];
}
export interface CosmeticPreset {
  id: string;
  name: string;
  source: string;
  ingredients?: (Ingredient & { percent?: number })[];
  percentages?: Amounts;
  summary?: string;
  observation?: string;
  basis?: string;
  original?: string;
  adaptation?: string;
  process?: string;
  constraints?: string;
}
export interface DeodorantIngredient {
  id: string;
  catalogId: string | null;
  name: string;
  color: string;
  group: string;
  factor: number;
  basis: string;
  source: string | null;
}
export interface DeodorantRecipe {
  id: string;
  number: string;
  name: string;
  short: string;
  format: string;
  source: string;
  measures: Record<string, { tbsp?: number; grams?: number }>;
  rating: string;
  evidence: string;
  note: string;
  tradeoff: string;
  original: string;
  method: string;
}
export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  type: string;
  subtitle: string;
  limit: string;
}
export type CsvCell = string | number | boolean | null | undefined;
export type CsvRows = CsvCell[][];
export interface SharedViewOptions {
  link: (id: string) => string;
  source: (id: string) => ResearchSource | undefined;
  csvDownload: (name: string, rows: CsvRows) => void;
}
export interface YieldSettings {
  units: number;
  fill: number;
  extra: number;
  retain: number;
  loss: number;
}
export interface CostSettings {
  units: number;
  packaging: number;
  minutes: number;
  hourly: number;
  overhead: number;
}
export interface BatchSettings extends YieldSettings, CostSettings {
  resolution: number;
  tolerance: number;
  eo: number;
  minimumWeight: number | null;
  pHValue: number | null;
  preservativeTemperature: number | null;
}
export interface Restriction {
  name: string;
  limit: number | null;
  docCategory: string;
  document: string;
}
export interface Oil extends Restriction {
  id: string;
  share: number;
}
export interface Constituent extends Restriction {
  fractions: Record<string, number | null>;
}
export interface Material {
  lot: string;
  actual: number | null;
  price: number | null;
}
export type Notify = (message: string, options?: { persistent?: boolean }) => void;

export interface Fill {
  tare: number | null;
  gross: number | null;
}
export interface BatchRecord {
  schemaVersion: 1;
  id: string;
  formula: Formula;
  replacement: string;
  category: string;
  settings: BatchSettings;
  oils: Oil[];
  constituents: Constituent[];
  materials: Record<string, Material>;
  notes: Record<string, string>;
  fills: Fill[];
}
export interface Archive {
  version: 1;
  active: string | null;
  records: BatchRecord[];
}
export interface ComparisonConfig {
  mode: string;
  batch: number;
  repeats: number;
  centers: number;
  seed: string;
  a: string;
  b: string;
  replacement: string;
  lowA: number;
  highA: number;
  lowB: number;
  highB: number;
}
export interface TrialResponse {
  value: number | null;
  preparation: string;
  note: string;
}
export interface Study {
  id: string;
  kind: "cosmetics-comparison";
  schemaVersion: 1;
  formula: Formula;
  config: ComparisonConfig;
  notes: { studyId: string; endpoint: string; unit: string; protocol: string };
  responses: Record<string, TrialResponse>;
}
export interface FormulaRef {
  formulaId: string;
  versionId: string;
}
export interface FormulaVersion {
  id: string;
  number: number;
  createdAt: string;
  changeNote: string;
  formula: Formula;
  balanceId: string;
  batch: number;
}
export interface FormulaNote {
  id: string;
  date: string;
  versionId: string | null;
  recordId: string | null;
  studyId: string | null;
  text: string;
}
export interface LibraryFormula {
  id: string;
  title: string;
  category: Category;
  createdAt: string;
  archived: boolean;
  versions: FormulaVersion[];
  notes: FormulaNote[];
}
export interface Workspace {
  kind: "cosmetics-research-workspace";
  schemaVersion: 1;
  formulas: LibraryFormula[];
  records: BatchRecord[];
  studies: Study[];
  activeRecord: string | null;
  activeStudy: string | null;
}
export interface TrialGroup {
  id: string;
  a: number;
  b: number | null;
  percentages: Amounts;
}
export interface TrialRun extends TrialGroup {
  replicate: number;
  order: number;
  code: string;
  grams: Amounts;
}
export interface TrialPlan {
  groups: TrialGroup[];
  runs: TrialRun[];
  totalMass: number;
  materials: Amounts;
  config: ComparisonConfig;
}
export interface ActualComposition {
  mass: number;
  complete: boolean;
  known: number;
  missing: number;
  unplanned: { id: string; actual: number }[];
  percentages: Amounts | null;
}
export interface CheckRow {
  name: string;
  percent: number | null;
  limit: number | null;
  assessed: boolean;
  over?: boolean;
  share?: number;
  reason?: string;
  known?: boolean;
  ceiling?: number | null;
}

export interface LotionPreset extends CosmeticPreset {
  ingredients: FormulaItem[];
}
export interface BalmPreset extends CosmeticPreset {
  percentages: Amounts;
}
