import type { Formula } from "./types.ts";
import { requiresExplicitDose } from "./formula-roles.ts";
import { formulaDifferences } from "./library-model.ts";
import {
  explorationRange,
  exploreProportion,
  proportions,
  proportionHistory,
  recordProportions,
  moveProportions,
  type ProportionHistory,
} from "./workbench-exploration-model.ts";

const esc = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const fmt = (value: number) =>
  value === 0
    ? "0"
    : Math.abs(value) < 0.0001
      ? value.toExponential(2)
      : Number(value.toFixed(4)).toString();

export function initWorkbenchExploration(
  root: HTMLElement,
  get: () => {
    formula: Formula | null;
    working: Formula;
    starting: Formula;
    balanceId: string;
    batch: number;
    draftId: string;
  },
  apply: (formula: Formula) => void,
) {
  root.innerHTML = `<div class="workbench-explore-heading"><h3>Explore proportions</h3><div class="button-row"><button type="button" class="button" data-explore-undo disabled>Undo adjustment</button><button type="button" class="button" data-explore-redo disabled>Redo</button></div></div><p class="caption">Exchange one ingredient with the balance. Other percentages stay fixed; the slider respects available mass and recorded source constraints, not a recommended use range.</p><div class="workbench-explore-layout"><div><label class="field">Ingredient to adjust<select data-explore-ingredient></select></label><div class="explore-current"><output data-explore-current></output><span data-explore-mass></span></div><input type="range" class="recipe-range" data-explore-range min="0" max="100" step="0.1" aria-label="Ingredient proportion" aria-describedby="workbench-explore-help"><p class="caption" id="workbench-explore-help"></p><p class="caption" data-explore-unavailable hidden></p></div><div class="workbench-explore-changes"><h4>Against the starting recipe</h4><div data-explore-changes></div></div></div><p class="caption explore-history-note">Undo keeps up to 30 proportion changes per draft while this page is open. Changing ingredients or the balance starts a new history. Current proportions still stay in your tab through refresh.</p>`;
  const select = root.querySelector<HTMLSelectElement>("[data-explore-ingredient]")!;
  const slider = root.querySelector<HTMLInputElement>("[data-explore-range]")!;
  const undo = root.querySelector<HTMLButtonElement>("[data-explore-undo]")!;
  const redo = root.querySelector<HTMLButtonElement>("[data-explore-redo]")!;
  const histories = new Map<
    string,
    { signature: string; history: ProportionHistory; selected: string }
  >();
  const signatureFor = (formula: Formula, balanceId: string) =>
    JSON.stringify([balanceId, formula.items.map((item) => [item.id, item.catalogId, item.role])]);
  let adjusting = false;
  let optionKey = "";
  function sync() {
    const { formula, working, starting, balanceId, batch, draftId } = get();
    select.disabled = !formula;
    undo.disabled = true;
    undo.textContent = "Undo adjustment";
    redo.disabled = true;
    const unavailable = root.querySelector<HTMLElement>("[data-explore-unavailable]")!;
    unavailable.hidden = true;
    if (!formula) {
      slider.disabled = true;
      const entry = histories.get(draftId);
      if (entry && entry.signature !== signatureFor(working, balanceId)) histories.delete(draftId);
      if (
        entry &&
        entry.signature === signatureFor(working, balanceId) &&
        working.items.some((item) => item.percent !== entry.history.present[item.id])
      ) {
        undo.disabled = false;
        undo.textContent = "Restore last valid proportions";
        entry.history.future = [];
      }
      unavailable.hidden = false;
      unavailable.textContent = "Correct the formula inputs to explore proportions.";
      root.querySelector("[data-explore-current]")!.textContent = "—";
      root.querySelector("[data-explore-mass]")!.textContent = "";
      root.querySelector("[data-explore-changes]")!.textContent =
        "Comparison is available for a complete formula.";
      root.querySelector("#workbench-explore-help")!.textContent = "";
      return;
    }
    const signature = signatureFor(formula, balanceId);
    let entry = histories.get(draftId);
    if (!entry || entry.signature !== signature) {
      entry = { signature, history: proportionHistory(proportions(formula)), selected: "" };
      histories.set(draftId, entry);
    } else if (!adjusting) recordProportions(entry.history, proportions(formula));
    undo.disabled = entry.history.past.length === 0;
    redo.disabled = entry.history.future.length === 0;
    const eligible = formula.items.filter(
      (item) => item.id !== balanceId && !requiresExplicitDose(item),
    );
    const key = JSON.stringify([draftId, eligible.map((item) => [item.id, item.name])]);
    if (key !== optionKey) {
      select.replaceChildren(...eligible.map((item) => new Option(item.name, item.id)));
      optionKey = key;
    }
    if (!eligible.some((item) => item.id === entry.selected))
      entry.selected = eligible[0]?.id ?? "";
    select.value = entry.selected;
    select.disabled = !eligible.length;
    const item = formula.items.find((item) => item.id === entry.selected);
    if (item) {
      const range = explorationRange(formula, balanceId, item.id);
      slider.min = String(range.min);
      slider.max = String(range.max);
      slider.value = String(item.percent);
      slider.disabled = range.max <= range.min;
      slider.setAttribute("aria-label", `Adjust ${item.name} percent by weight`);
      slider.setAttribute("aria-valuetext", `${fmt(item.percent)}% by weight`);
      slider.style.setProperty(
        "--range-fill",
        `${range.max > range.min ? ((item.percent - range.min) / (range.max - range.min)) * 100 : 0}%`,
      );
      root.querySelector("[data-explore-current]")!.textContent = `${fmt(item.percent)}%`;
      root.querySelector("[data-explore-mass]")!.textContent =
        `${fmt((batch * item.percent) / 100)} g in this batch`;
      root.querySelector("#workbench-explore-help")!.textContent =
        `${fmt(range.min)}–${fmt(range.max)}% available by exchanging with ${formula.items.find((item) => item.id === balanceId)!.name}. Recorded source constraints also apply. Materials requiring an explicit dose stay in the numeric editor.`;
    } else {
      slider.disabled = true;
      root.querySelector("[data-explore-current]")!.textContent = "—";
      root.querySelector("[data-explore-mass]")!.textContent = "";
      root.querySelector("#workbench-explore-help")!.textContent =
        "Add another base ingredient to explore an exchange. Keep fixed-dose materials in the numeric editor.";
    }
    const changes = formulaDifferences(starting, formula).filter(
      (row) => Math.abs(row.delta) > 1e-8,
    );
    root.querySelector("[data-explore-changes]")!.innerHTML = changes.length
      ? `<p class="caption">${changes.length} ingredients changed · both scaled to ${fmt(batch)} g</p><div class="explore-table-scroll" role="region" aria-label="Changes from starting recipe" tabindex="0"><table><thead><tr><th>Ingredient</th><th>Start %</th><th>Now %</th><th>Change (g)</th></tr></thead><tbody>${changes.map((row) => `<tr><th scope="row">${esc(row.name)}</th><td>${fmt(row.a)}</td><td>${fmt(row.b)}</td><td class="explore-delta">${row.delta > 0 ? "+" : ""}${fmt((row.delta * batch) / 100)}</td></tr>`).join("")}</tbody></table></div>`
      : '<p class="explore-unchanged">Proportions match the starting recipe. Choose an ingredient and move the slider to explore a variation.</p>';
  }
  function finish() {
    adjusting = false;
    sync();
  }
  select.addEventListener("change", () => {
    const selected = select.value;
    finish();
    const entry = histories.get(get().draftId);
    if (entry) entry.selected = selected;
    sync();
  });
  slider.addEventListener("input", () => {
    const { formula, balanceId } = get();
    if (!formula) return;
    adjusting = true;
    apply(exploreProportion(formula, balanceId, select.value, slider.valueAsNumber));
  });
  for (const event of ["change", "blur", "pointercancel"]) slider.addEventListener(event, finish);
  for (const [button, direction] of [
    [undo, "undo"],
    [redo, "redo"],
  ] as const)
    button.addEventListener("click", () => {
      finish();
      const { formula, working, draftId } = get();
      const entry = histories.get(draftId);
      if (!entry) return;
      if (!formula) {
        if (direction !== "undo") return;
        apply({
          ...working,
          items: working.items.map((item) => ({
            ...item,
            percent: entry.history.present[item.id]!,
          })),
        });
        (undo.disabled ? select : undo).focus({ preventScroll: true });
        return;
      }
      if (!moveProportions(entry.history, direction)) return;
      adjusting = true;
      apply({
        ...formula,
        items: formula.items.map((item) => ({ ...item, percent: entry.history.present[item.id]! })),
      });
      adjusting = false;
      sync();
      // Keep a focus target when the last undo/redo disables the clicked button.
      (button.disabled ? select : button).focus({ preventScroll: true });
    });
  return sync;
}
