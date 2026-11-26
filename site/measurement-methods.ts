import type { Study, TrialResponse } from "./types.ts";

export interface MeasurementMethod {
  id: string;
  name: string;
  endpoint: string;
  unit: string;
  protocol: string;
}

/** Home-comparison checklists, not validated specifications or pass/fail limits. */
export const measurementMethods: MeasurementMethod[] = [
  {
    id: "spread",
    name: "Spread · lotion, balm, or deodorant",
    endpoint: "Spread diameter after fixed load",
    unit: "mm",
    protocol: [
      "Sample ID and age: [fill in]",
      "Sample mass (g): [fill in]",
      "Sample temperature (°C): [fill in]",
      "Surface and top plate: [fill in]",
      "Total applied load, including the top plate (g): [fill in]",
      "Wait after applying load (seconds): [fill in]",
      "Measure two perpendicular spread diameters and report their mean in mm.",
      "Record both readings and sample IDs in the run notes. Use the same setup for every batch.",
    ].join("\n"),
  },
  {
    id: "indentation",
    name: "Indentation · firm balm or stick",
    endpoint: "Indentation depth under fixed load",
    unit: "mm",
    protocol: [
      "Sample ID and age: [fill in]",
      "Sample temperature (°C): [fill in]",
      "Container, fill depth, and distance from its edge: [fill in]",
      "Flat-ended probe material and diameter (mm): [fill in]",
      "Total applied load, including the probe (g): [fill in]",
      "Time under load (seconds): [fill in]",
      "Measure penetration from the original surface in mm. Use fresh, undisturbed locations.",
      "Readings per batch and how to combine them: [fill in]",
      "Record individual depths and sample IDs in the run notes. Keep load and setup fixed.",
    ].join("\n"),
  },
  {
    id: "separation",
    name: "Visible separation · lotion",
    endpoint: "Height of visibly separated layer after storage",
    unit: "mm",
    protocol: [
      "Sample ID and age at the start: [fill in]",
      "Clear container, closure, and initial fill height (mm): [fill in]",
      "Storage temperature (°C) and duration: [fill in]",
      "Container orientation and light exposure: [fill in]",
      "Read without shaking or remixing. Measure the visibly separated layer in mm.",
      "If several layers separate, define which layer to measure: [fill in]",
      "Readings per batch and how to combine them: [fill in]",
      "Record appearance, individual heights, and sample IDs in the run notes.",
    ].join("\n"),
  },
];

/** Method and design changes cannot inherit measurements made under other conditions. */
export function comparisonContextKey(study: Study): string {
  return JSON.stringify([
    study.formula,
    study.config,
    study.notes.endpoint,
    study.notes.unit,
    study.notes.protocol,
  ]);
}

/** Blank run sheets need no history entry while a design or method is being edited. */
export function rememberResponses(
  contexts: Map<string, Record<string, TrialResponse>>,
  key: string,
  responses: Record<string, TrialResponse>,
): void {
  if (
    Object.values(responses).some(
      (response) => response.value !== null || response.preparation !== "" || response.note !== "",
    )
  )
    contexts.set(key, structuredClone(responses));
  else contexts.delete(key);
}

export function compactResponseContexts(contexts: Map<string, Record<string, TrialResponse>>) {
  for (const [key, responses] of contexts) rememberResponses(contexts, key, responses);
}
