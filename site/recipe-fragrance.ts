import { required } from "./dom.ts";
import { summaryNumber } from "./methods-model.ts";
import {
  recipeFragrances,
  recipeFragranceOptions,
  type RecipeFragranceChoice,
} from "./recipe-fragrance-model.ts";
import { readTabState, tabStateKey, tabStorage, writeTabState } from "./tab-state.ts";
import type { Formula, SharedViewOptions } from "./types.ts";

export function initRecipeFragrance(
  root: HTMLElement,
  getBatch: () => { formula: Formula; batch: number } | null,
  openBatch: (formula: Formula, batch: number, choice: RecipeFragranceChoice) => void,
  link: SharedViewOptions["link"],
) {
  const key = tabStateKey(root.id);
  root.innerHTML = `<h3>Optional fragrance</h3>
    <label class="field">Fragrance oil<select>
      <option value="">No added fragrance</option>
      ${recipeFragrances.map((entry) => `<option value="${entry.sourceId}">${entry.name} · ${entry.notes}</option>`).join("")}
    </select></label>
    <div data-fragrance-options></div>`;
  const select = required(root.querySelector("select"));
  const output = required(root.querySelector<HTMLElement>("[data-fragrance-options]"));
  select.value = readTabState(
    tabStorage(),
    key,
    "",
    (value) => recipeFragrances.find((entry) => entry.sourceId === value)?.sourceId ?? null,
  );

  function refresh() {
    if (!select.value) {
      output.innerHTML =
        '<p class="caption">Choose an oil to plan a scented batch. <a href="#practice/scents">Research on fragrance and skin</a>.</p>';
      return;
    }
    const current = getBatch();
    const options = current && recipeFragranceOptions(current.formula, current.batch, select.value);
    if (!options || !options.levels.length) {
      output.textContent = current
        ? "The recipe needs enough carrier oil for a suggested trial."
        : "Correct the recipe inputs to see fragrance amounts.";
    } else {
      output.innerHTML = `<p class="caption">Compare these amounts off skin. Confirm the exact SKU and current supplier documents before making the batch. ${link(select.value)}</p>
        <p class="caption">Review scale precision on the weighing sheet and follow the supplier’s addition instructions.</p>
        <div class="button-row">${options.levels
          .map(
            ({ choice, grams }) =>
              `<button type="button" class="button" data-fragrance-percent="${choice.percent}">Open batch at ${choice.percent.toFixed(2)}% · ${summaryNumber(grams)} g</button>`,
          )
          .join("")}</div>
        <p class="caption" data-fragrance-carrier></p>`;
      const carrier = required(output.querySelector<HTMLElement>("[data-fragrance-carrier]"));
      carrier.textContent = `Each amount replaces the same weight of ${options.carrier.name}.`;
    }
  }

  select.addEventListener("change", () => {
    writeTabState(tabStorage(), key, select.value);
    refresh();
  });
  output.addEventListener("click", (event) => {
    const button =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>("button[data-fragrance-percent]")
        : null;
    if (!button) return;
    const current = getBatch();
    if (!current) return;
    const option = recipeFragranceOptions(
      current.formula,
      current.batch,
      select.value,
    )?.levels.find(({ choice }) => choice.percent === Number(button.dataset.fragrancePercent));
    if (option) openBatch(current.formula, current.batch, option.choice);
  });
  refresh();
  return refresh;
}
