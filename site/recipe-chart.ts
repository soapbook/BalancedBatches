import { required } from "./dom.ts";
import { scrollToSection } from "./navigation.ts";
import type { Amounts, Ingredient } from "./types.ts";

/** Use the chart's reference amounts and ingredient order, independent of calculator edits. */
export function referenceComposition(
  ingredients: Pick<Ingredient, "id" | "name" | "color">[],
  percentages: Amounts,
  label: string,
) {
  const rows = ingredients
    .filter(({ id }) => percentages[id] > 0)
    .map(
      ({ id, name, color }) =>
        `<div><dt><i class="dot" style="background:${color}"></i>${name}</dt><dd>${percentages[id].toFixed(2)}%</dd></div>`,
    );
  return `<div class="reference-composition"><h3>${label}</h3><dl>${rows.join("")}</dl></div>`;
}

/** When the panels stack, give keyboard and touch users a shortcut past the other recipes. */
export function linkRecipeDetail(chart: HTMLElement, detail: HTMLElement) {
  const selected = required(chart.querySelector<HTMLButtonElement>(".chart-row.selected"));
  const jump = document.createElement("button");
  jump.type = "button";
  jump.className = "text-button recipe-jump";
  jump.textContent = "View ingredients ↓";
  jump.setAttribute("aria-controls", detail.id);
  jump.addEventListener("click", () => {
    const heading = required(detail.querySelector("h2"));
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    scrollToSection(detail);
  });
  selected.after(jump);
}
