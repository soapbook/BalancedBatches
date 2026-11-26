import type { Workspace } from "./types.ts";
import { navigationKey } from "./navigation-model.ts";

export const workKinds = {
  formula: "Formula",
  batch: "Batch record",
  comparison: "Comparison",
} as const;
export type WorkKind = keyof typeof workKinds;
export interface SavedWork {
  kind: WorkKind;
  id: string;
  title: string;
  detail: string;
  search: string;
  href: string | null;
}
const product = { deodorant: "Deodorant", lotion: "Lotion", balm: "Balm / butter" };
const normalize = (value: string) => value.toLocaleLowerCase().normalize("NFKC");

/** Search saved evidence together without changing or copying the underlying records. */
export function findSavedWork(workspace: Workspace, query = "", kind = "all"): SavedWork[] {
  const entries: SavedWork[] = [
    ...workspace.formulas.map((family): SavedWork => {
      const latest = family.versions.at(-1)!;
      return {
        kind: "formula",
        id: family.id,
        title: family.title,
        detail: `${product[family.category]} · V${latest.number}${family.archived ? " · Archived" : ""}`,
        search: [
          ...family.versions.flatMap((v) => [
            v.formula.name,
            v.changeNote,
            ...v.formula.items.map((i) => i.name),
          ]),
          ...family.notes.map((note) => note.text),
        ].join(" "),
        href: `#library/${family.id}/${latest.id}`,
      };
    }),
    ...workspace.records.map((record): SavedWork => ({
      kind: "batch",
      id: record.id,
      title: record.notes.batchId?.trim() || record.formula.name,
      detail: `${record.formula.name} · ${record.notes.date || "Undated"}`,
      search: [...record.formula.items.map((i) => i.name), ...Object.values(record.notes)].join(
        " ",
      ),
      href: `#production/overview/${record.id}`,
    })),
    ...workspace.studies.map((study): SavedWork => ({
      kind: "comparison",
      id: study.id,
      title: study.notes.studyId.trim() || study.formula.name,
      detail: `${study.formula.name} · ${study.notes.endpoint}${study.notes.unit ? ` (${study.notes.unit})` : ""}`,
      search: [
        study.notes.protocol,
        ...study.formula.items.map((i) => i.name),
        ...Object.values(study.responses).flatMap((r) => [r.preparation, r.note]),
      ].join(" "),
      href: null,
    })),
  ];
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return entries
    .filter((entry) => {
      const text = normalize(
        `${entry.title} ${entry.detail} ${workKinds[entry.kind]} ${entry.search}`,
      );
      return (kind === "all" || entry.kind === kind) && words.every((word) => text.includes(word));
    })
    .sort(
      (a, b) =>
        a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }) ||
        a.kind.localeCompare(b.kind),
    );
}

const toolNames: Record<string, string> = {
  start: "First batch guide",
  lab: "Deodorant calculator",
  "lotions/recipes": "Lotion recipes",
  "lotions/calculator": "Lotion calculator",
  "lotions/comparison": "Lotion comparison",
  "lotions/observations": "Lotion observations",
  "balms/recipes": "Balm recipes",
  "balms/calculator": "Balm calculator",
  "balms/comparison": "Balm comparison",
  "balms/observations": "Balm observations",
  "scents/planner": "Scent studio",
  "ingredients/library": "Ingredient library",
  "ingredients/comparison": "Ingredient comparison",
  "ingredients/workbench": "Formula workbench",
  "production/batches": "Browse batches",
  "production/overview": "Batch overview",
  "production/plan": "Batch plan",
  "production/weighing": "Batch weighing",
  "production/fragrance": "Batch fragrance",
  "production/costs": "Batch costs",
  "production/process": "Batch process",
  "experiments/design": "Comparison design",
  "experiments/recipes": "Comparison recipes",
  "experiments/materials": "Comparison materials",
  "experiments/order": "Comparison run order",
  "experiments/results": "Comparison results",
};
export const toolName = (path: string) => (Object.hasOwn(toolNames, path) ? toolNames[path] : null);
export function recentTools(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (path): path is string => typeof path === "string" && toolName(path) !== null,
          ),
        ),
      ].slice(0, 4)
    : [];
}
export function rememberTool(current: string[], hash: string) {
  const path = navigationKey(hash);
  return toolName(path) ? recentTools([path, ...current]) : current;
}
