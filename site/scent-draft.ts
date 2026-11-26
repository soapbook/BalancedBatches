import { scentFamilies, type ScentFamily } from "./scent-model.ts";

export interface ScentDraft {
  version: 1;
  name: string;
  notes: string;
  category: string;
  batch: string;
  total: string;
  materials: { name: string; family: ScentFamily; parts: string }[];
}

export interface ScentUndo {
  draft: ScentDraft;
  action: "clear" | "restore" | "preset" | "removal";
  earlierRaw: string | null;
}

const numericText = (value: unknown) =>
  typeof value === "string" &&
  value.length <= 32 &&
  (value === "" ||
    (/^-?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i.test(value) && Number.isFinite(Number(value))));

export function freshScentDraft(): ScentDraft {
  return {
    version: 1,
    name: "",
    notes: "",
    category: "2",
    batch: "100",
    total: "",
    materials: Array.from({ length: 2 }, () => ({
      name: "",
      family: "Other / not set",
      parts: "",
    })),
  };
}

/** Keep partial entries as text so reloading never turns a blank concentration into zero. */
export function parseScentDraft(value: unknown, categories: readonly string[]): ScentDraft {
  const draft = value as ScentDraft;
  const text = (value: unknown, max: number) => typeof value === "string" && value.length <= max;
  if (
    !draft ||
    draft.version !== 1 ||
    !text(draft.name, 120) ||
    !text(draft.notes, 4000) ||
    !categories.includes(draft.category) ||
    !numericText(draft.batch) ||
    !numericText(draft.total) ||
    !Array.isArray(draft.materials) ||
    draft.materials.length < 1 ||
    draft.materials.length > 8 ||
    !draft.materials.every(
      (material) =>
        material &&
        text(material.name, 120) &&
        scentFamilies.includes(material.family) &&
        numericText(material.parts),
    )
  )
    throw new Error("This scent draft could not be restored.");
  return {
    version: 1,
    name: draft.name,
    notes: draft.notes,
    category: draft.category,
    batch: draft.batch,
    total: draft.total,
    materials: draft.materials.map(({ name, family, parts }) => ({ name, family, parts })),
  };
}

/** Optional recovery fields share one write with the draft; older drafts need no migration. */
export function parseScentSession(value: unknown, categories: readonly string[]) {
  const draft = parseScentDraft(value, categories);
  const stored = value as { undo?: ScentUndo; mixUndo?: string[] };
  let undo: ScentUndo | null = null;
  try {
    const prior = stored.undo;
    if (
      prior &&
      ["clear", "restore", "preset", "removal"].includes(prior.action) &&
      (prior.earlierRaw === null || typeof prior.earlierRaw === "string")
    )
      undo = {
        draft: parseScentDraft(prior.draft, categories),
        action: prior.action,
        earlierRaw: prior.earlierRaw,
      };
  } catch {
    // A damaged optional undo must not prevent recovery of the current blend.
  }
  const mixUndo =
    Array.isArray(stored.mixUndo) &&
    stored.mixUndo.length === draft.materials.length &&
    stored.mixUndo.every(numericText)
      ? [...stored.mixUndo]
      : null;
  return { draft, undo, mixUndo };
}

export function scentTrialFile(draft: ScentDraft) {
  return { kind: "cosmetics-scent-trial", schemaVersion: 1, draft: structuredClone(draft) };
}

export function parseScentTrialFile(value: unknown, categories: readonly string[]): ScentDraft {
  if (
    !value ||
    typeof value !== "object" ||
    !("kind" in value) ||
    value.kind !== "cosmetics-scent-trial" ||
    !("schemaVersion" in value) ||
    value.schemaVersion !== 1 ||
    !("draft" in value)
  )
    throw new Error("Choose a Scent studio trial JSON file.");
  return parseScentDraft(value.draft, categories);
}
