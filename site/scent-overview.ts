import type { ScentMaterial } from "./scent-model.ts";
import { scentNumber } from "./scent-model.ts";

// Position colors identify material rows, rather than implying aroma or safety ratings.
const colors = [
  "#9272c6",
  "#279d96",
  "#e2a143",
  "#c96398",
  "#589acb",
  "#be7b30",
  "#78c9a1",
  "#a1a4b7",
];

export function initScentOverview(root: HTMLElement, rows: HTMLElement) {
  const strip = document.createElement("div");
  strip.className = "scent-mix-strip";
  strip.setAttribute("aria-hidden", "true");
  const choices = document.createElement("div");
  choices.className = "scent-mix-choices";
  root.append(strip, choices);
  let signature = "";
  let active: string | null = null;
  function highlight() {
    for (const segment of strip.querySelectorAll<HTMLElement>("[data-mix-index]"))
      segment.classList.toggle("mix-muted", active !== null && segment.dataset.mixIndex !== active);
  }
  function focusMaterial(target: EventTarget | null) {
    active =
      target instanceof Element
        ? (target.closest<HTMLElement>("[data-scent-row], [data-mix-index]")?.dataset.scentRow ??
          target.closest<HTMLElement>("[data-mix-index]")?.dataset.mixIndex ??
          null)
        : null;
    highlight();
  }
  for (const container of [rows, choices]) {
    container.addEventListener("focusin", (event) => focusMaterial(event.target));
    container.addEventListener("focusout", (event) => focusMaterial(event.relatedTarget));
  }
  return function render(materials: ScentMaterial[], valid: boolean) {
    const total = materials.reduce((sum, material) => sum + material.parts, 0);
    root.hidden = !valid || total <= 0;
    materials.forEach((_, index) => {
      rows
        .querySelector<HTMLElement>(`[data-scent-row="${index}"]`)
        ?.style.setProperty("--mix-color", colors[index]!);
    });
    if (root.hidden) return;
    const nextSignature = JSON.stringify(materials.map((material) => material.name.trim()));
    if (nextSignature !== signature) {
      strip.replaceChildren();
      choices.replaceChildren();
      materials.forEach((material, index) => {
        if (!material.name.trim()) return;
        const segment = document.createElement("span");
        segment.dataset.mixIndex = String(index);
        segment.style.background = colors[index]!;
        strip.append(segment);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "scent-mix-choice";
        button.dataset.mixIndex = String(index);
        button.style.setProperty("--mix-color", colors[index]!);
        button.addEventListener("click", () => {
          const slider = rows.querySelector<HTMLInputElement>(`[data-scent-range="${index}"]`);
          const control =
            slider && !slider.disabled
              ? slider
              : rows.querySelector<HTMLSelectElement>(`[data-scent-choice="${index}"]`);
          control?.focus({ preventScroll: true });
          control?.scrollIntoView({ block: "nearest", behavior: "instant" });
        });
        choices.append(button);
      });
      signature = nextSignature;
    }
    for (const segment of strip.querySelectorAll<HTMLElement>("[data-mix-index]")) {
      const index = Number(segment.dataset.mixIndex);
      segment.style.width = `${(materials[index]!.parts / total) * 100}%`;
    }
    for (const button of choices.querySelectorAll<HTMLButtonElement>("[data-mix-index]")) {
      const material = materials[Number(button.dataset.mixIndex)]!;
      const text = `${material.name.trim()} · ${scentNumber((material.parts / total) * 100, 1)}%`;
      if (button.textContent !== text) button.textContent = text;
      button.setAttribute("aria-label", `Edit ${text} of blend`);
    }
    highlight();
  };
}
