import type { FormulaItem } from "./types.ts";

const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const fmt = (value: number) => value.toFixed(3).replace(/\.?0+$/, "");

/** A square represents exactly 1% by weight, including partial-square additive doses. */
export function percentageCells(items: readonly FormulaItem[]) {
  if (
    items.some((item) => !Number.isFinite(item.percent) || item.percent < 0) ||
    Math.abs(items.reduce((sum, item) => sum + item.percent, 0) - 100) > 1e-6
  )
    throw new Error("A percentage diagram needs a complete 100% formula.");
  let offset = 0;
  return items.flatMap((item) => {
    const end = offset + item.percent;
    const cells = [];
    for (let cell = Math.floor(offset); cell < Math.min(100, Math.ceil(end)); cell++) {
      const start = Math.max(offset, cell),
        stop = Math.min(end, cell + 1);
      if (stop > start)
        cells.push({
          id: item.id,
          cell,
          start: start - cell,
          share: stop - start,
          color: item.color,
        });
    }
    offset = end;
    return cells;
  });
}

export function ingredientSquares(items: readonly FormulaItem[], batch: number) {
  const label = `Recipe by weight: ${items
    .filter((item) => item.percent > 0)
    .map((item) => `${item.name} ${fmt(item.percent)}%`)
    .join(", ")}.`;
  const squares = percentageCells(items)
    .map(
      (part) =>
        `<rect data-ratio-ingredient="${esc(part.id)}" x="${(part.cell % 20) * 20 + 2 + part.start * 16}" y="${Math.floor(part.cell / 20) * 20 + 2}" width="${part.share * 16}" height="16" fill="${esc(part.color ?? "currentColor")}"/>`,
    )
    .join("");
  return `<figure class="starter-ratio"><svg viewBox="0 0 400 100" role="img" aria-label="${esc(label)}" focusable="false">${squares}</svg><figcaption class="caption">100 squares = the whole batch. Each square is 1% (${fmt(batch / 100)} g).<span>Point to an ingredient in the list, or use Tab, to see its share.</span></figcaption></figure>`;
}

export function initIngredientSquares(root: HTMLElement) {
  let hovered: string | null = null,
    focused: string | null = null;
  const ingredient = (target: EventTarget | null) =>
    target instanceof Element && root.contains(target)
      ? (target.closest<HTMLElement>("[data-ratio-row], li[data-ratio-ingredient]")?.dataset
          .ratioIngredient ?? null)
      : null;
  const highlight = () => {
    const id = hovered ?? focused;
    root
      .querySelectorAll<SVGElement>("svg [data-ratio-ingredient]")
      .forEach((square) =>
        square.classList.toggle(
          "ratio-muted",
          id !== null && square.dataset.ratioIngredient !== id,
        ),
      );
  };
  root.addEventListener("pointerover", (event) => {
    hovered = ingredient(event.target);
    highlight();
  });
  root.addEventListener("pointerleave", () => {
    hovered = null;
    highlight();
  });
  root.addEventListener("focusin", (event) => {
    focused = ingredient(event.target);
    highlight();
  });
  root.addEventListener("focusout", (event) => {
    focused = ingredient(event.relatedTarget);
    highlight();
  });
  return () => {
    focused = ingredient(document.activeElement);
    highlight();
  };
}

const vessel = (fill: string) =>
  `<path class="${fill}" d="M-16 2H16L14 21Q14 24 10 24H-10Q-14 24-14 21Z"/><path d="M-22-20H-18L-16 22Q-16 28-10 28H10Q16 28 16 22L19-20H14M-14-9H-9M-14-2H-9"/>`;
const jar = (whipped = false) =>
  `${whipped ? '<path class="sketch-pink" d="M-18-8C-18-16-12-20-6-20C-6-28 6-28 6-20C12-20 18-16 18-8Z"/>' : '<rect class="sketch-pink" x="-21" y="-17" width="42" height="9" rx="3"/>'}<rect class="sketch-oil" x="-18" y="-8" width="36" height="33" rx="5"/><path d="M-18 3H18"/>`;
const warm =
  '<path class="sketch-heat" d="M-9-29c-5-6 5-8 0-14m9 14c-5-6 5-8 0-14m9 14c-5-6 5-8 0-14"/>';
const snow =
  '<g transform="translate(20 -24)"><path class="sketch-cool" d="M-8 0H8M-4-7L4 7M-4 7L4-7"/></g>';
const thermometer =
  '<g class="sketch-cool"><path d="M25-27a2 2 0 0 1 4 0v17a4 4 0 1 1-4 0ZM27-23V-8"/></g>';
const arrows = '<path class="sketch-arrow" d="M74 50H96m-5-5 5 5-5 5M174 50H196m-5-5 5 5-5 5"/>';
const processes: Record<string, { labels: string[]; drawings: string[] }> = {
  balm: {
    labels: ["Melt & stir", "Cool", "Check firmness"],
    drawings: [
      vessel("sketch-oil") + warm + '<path d="M1 13 12-24m-5 27 4 1"/>',
      jar() + thermometer,
      '<rect class="sketch-pink" x="-18" y="-8" width="36" height="33" rx="5"/><path d="M-18 3H18M-12-8H-4q4 4 8 0h14"/><path class="sketch-oil" d="M-2-29a2 2 0 0 1 4 0v17a2 2 0 0 1-4 0Z"/>',
    ],
  },
  butter: {
    labels: ["Melt together", "Chill & whip", "Settle"],
    drawings: [
      vessel("sketch-oil") + warm,
      '<g transform="rotate(24)"><path d="M0-35V-17M0-17C-11-8-11 8 0 12C11 8 11-8 0-17ZM0-17C-4-8-4 8 0 12C4 8 4-8 0-17Z"/></g><path class="sketch-pink" d="M-23 8H23C21 22 14 29 0 29C-14 29-21 22-23 8Z"/>' +
        snow,
      jar(true),
    ],
  },
  lotion: {
    labels: ["Heat two phases", "Blend & cool", "Add preservative"],
    drawings: [
      `<g transform="translate(-15 7) scale(.64)">${vessel("sketch-water")}</g><g transform="translate(15 7) scale(.64)">${vessel("sketch-oil")}</g>${warm}`,
      vessel("sketch-pink") +
        '<rect class="sketch-water" x="-4" y="-32" width="8" height="17" rx="3"/><path d="M0-15V10m-6 0H6M-6 10v4H6v-4"/>' +
        thermometer,
      vessel("sketch-pink") +
        '<g transform="translate(17 -34)"><path d="M-10-7H10M-7-7V2H7V-7"/><rect class="sketch-water" x="-12" y="2" width="24" height="12" rx="2"/><path d="M-3 8H3"/></g><path d="M8-17Q0-17 0-9m-3-3 3 3 3-3"/>',
    ],
  },
};

/** Original vector sketches summarize the cited methods; the making checklist supplies detail. */
export function recipeProcess(id: string) {
  const process = processes[id];
  if (!process) throw new Error("Unknown recipe process diagram.");
  return `<figure class="starter-process"><svg viewBox="0 0 280 100" aria-hidden="true" focusable="false"><g class="sketch-line">${arrows}${process.drawings.map((drawing, i) => `<g transform="translate(${40 + i * 100} 52)">${drawing}</g>`).join("")}</g></svg><figcaption>${process.labels.map((label) => `<span>${label}</span>`).join("")}</figcaption></figure>`;
}
