import type { Formula } from "./types.ts";
import { referenceFormulas } from "./production-data.ts";
import { readWorkspace, workspaceKey } from "./library-model.ts";
export const workspaceEvent = "cosmetics-workspace-changed";
export function workspaceChanged() {
  window.dispatchEvent(new Event(workspaceEvent));
}
export function onWorkspaceChange(listener: () => void) {
  window.addEventListener(workspaceEvent, listener);
  window.addEventListener("storage", (event) => {
    if (event.key === workspaceKey || event.key === null) listener();
  });
}
export function formulaChoices(): (Formula & { choiceLabel?: string })[] {
  const references = referenceFormulas();
  try {
    return [
      ...references,
      ...readWorkspace(localStorage.getItem(workspaceKey))
        .formulas.filter((f) => !f.archived)
        .flatMap((f) =>
          f.versions.map((v) => ({
            ...structuredClone(v.formula),
            key: v.id,
            choiceLabel: `${f.title} · V${v.number} · ${v.formula.name}`,
          })),
        ),
    ];
  } catch {
    return references;
  }
}

export function libraryBasis(formula: Formula) {
  if (!formula.libraryRef) return "";
  try {
    const family = readWorkspace(localStorage.getItem(workspaceKey)).formulas.find(
      (f) => f.id === formula.libraryRef?.formulaId,
    );
    const version = family?.versions.find((v) => v.id === formula.libraryRef?.versionId);
    return family && version
      ? `Based on ${family.title} · V${version.number}`
      : "Based on an external formula version";
  } catch {
    return "Based on a saved formula version";
  }
}

export function libraryHref(formula: Formula) {
  const ref = formula.libraryRef;
  return ref ? `#library/${ref.formulaId}/${ref.versionId}` : "#library";
}
export function savedFormulaPlan(formula: Formula) {
  const ref = formula.libraryRef;
  if (!ref) return null;
  try {
    return (
      readWorkspace(localStorage.getItem(workspaceKey))
        .formulas.find((f) => f.id === ref.formulaId)
        ?.versions.find((v) => v.id === ref.versionId) ?? null
    );
  } catch {
    return null;
  }
}
