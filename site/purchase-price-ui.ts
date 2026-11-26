import { workingDraft, persistDraft } from "./draft-state.ts";
import { element, required, optionalNumber, errorMessage } from "./dom.ts";
import { glossaryLink } from "./glossary-data.ts";
import {
  purchaseUnits,
  purchasePrice,
  purchasePriceNote,
  type PurchaseUnit,
} from "./purchase-price.ts";

interface PurchaseDraft {
  paid: string;
  quantity: string;
  unit: PurchaseUnit;
  density: string;
}
let purchases: Map<string, { active: string; drafts: Map<string, PurchaseDraft> }> | null = null;
const empty = (): PurchaseDraft => ({ paid: "", quantity: "", unit: "g", density: "" });

export function initPurchasePrices({
  draftKey,
  getItems,
  getPrevious,
  apply,
}: {
  draftKey: string;
  getItems: () => { id: string; name: string }[];
  getPrevious: (id: string) => string;
  apply: (id: string, price: number, note: string) => void;
}) {
  purchases ??= workingDraft(
    "purchases",
    new Map<string, { active: string; drafts: Map<string, PurchaseDraft> }>(),
    new Map([
      [
        "batch",
        {
          active: "",
          drafts: new Map([
            [
              "material",
              {
                ...empty(),
                unit: (value: unknown) =>
                  typeof value === "string" && Object.hasOwn(purchaseUnits, value),
              },
            ],
          ]),
        },
      ],
    ]),
  );
  const remembered = purchases.get(draftKey);
  const root = element("production-purchase-helper");
  root.innerHTML = `<details class="reference-notes"><summary>Convert a purchase price</summary><div class="production-grid two"><label class="field">Ingredient<select id="purchase-ingredient"></select></label><label class="field">Total paid ($)<input id="purchase-paid" type="number" min="0" max="1000000000" step="any"></label></div><div class="production-grid two"><label class="field">Net quantity purchased<input id="purchase-quantity" type="number" min="0" max="1000000000" step="any"></label><label class="field">Purchase unit<select id="purchase-unit">${Object.entries(
    purchaseUnits,
  )
    .map(([id, unit]) => `<option value="${id}">${unit.label}</option>`)
    .join(
      "",
    )}</select></label></div><label class="field" id="purchase-density-field" hidden>Density (g/mL)<input id="purchase-density" type="number" min="0" max="100" step="any" aria-describedby="purchase-density-help"><span class="caption" id="purchase-density-help">Enter the supplier’s value or a measured value for this material. ${glossaryLink("density", "About density")}.</span></label><p class="caption">Use the net amount of the supplied material and include allocated delivery costs.</p><p id="purchase-result" class="caption" role="status"></p><button class="button" id="purchase-apply" disabled>Use price in this record</button><p class="caption" id="purchase-previous" hidden></p></details>`;
  const ingredient = element<HTMLSelectElement>("purchase-ingredient"),
    paid = element<HTMLInputElement>("purchase-paid"),
    quantity = element<HTMLInputElement>("purchase-quantity"),
    unit = element<HTMLSelectElement>("purchase-unit"),
    density = element<HTMLInputElement>("purchase-density"),
    button = element<HTMLButtonElement>("purchase-apply"),
    result = element("purchase-result"),
    drafts = remembered?.drafts ?? new Map<string, PurchaseDraft>();
  let active = remembered?.active ?? "";
  function remember() {
    if (active)
      drafts.set(active, {
        paid: paid.value,
        quantity: quantity.value,
        unit: unit.value as PurchaseUnit,
        density: density.value,
      });
    purchases!.set(draftKey, { active, drafts });
  }
  function read() {
    return {
      paid: optionalNumber(paid),
      quantity: optionalNumber(quantity),
      unit: unit.value as PurchaseUnit,
      density: optionalNumber(density),
    };
  }
  function update() {
    button.disabled = true;
    element("purchase-density-field").hidden = !purchaseUnits[unit.value as PurchaseUnit].volume;
    const previous = getPrevious(active);
    element("purchase-previous").hidden = !previous;
    element("purchase-previous").textContent = previous
      ? "Last purchase calculation: " + previous
      : "";
    result.classList.remove("error");
    try {
      const price = purchasePrice(read());
      result.textContent = price
        ? `${Number(price.grams.toPrecision(7))} g supplied material · $${price.perKg.toFixed(2)} / kg`
        : "Enter the quantity, cost, and any required density.";
      button.disabled = !price || !active;
    } catch (error) {
      result.textContent = errorMessage(error);
      result.classList.add("error");
    }
    remember();
  }
  function load() {
    const draft = drafts.get(active) ?? empty();
    paid.value = draft.paid;
    quantity.value = draft.quantity;
    unit.value = draft.unit;
    density.value = draft.density;
    update();
  }
  function refresh() {
    remember();
    const items = getItems();
    ingredient.replaceChildren(...items.map((item) => new Option(item.name, item.id)));
    if (items.some((item) => item.id === active)) ingredient.value = active;
    active = ingredient.value;
    ingredient.disabled = !items.length;
    load();
  }
  ingredient.addEventListener("change", () => {
    remember();
    active = ingredient.value;
    load();
  });
  for (const input of [paid, quantity, unit, density]) input.addEventListener("input", update);
  button.addEventListener("click", () => {
    try {
      const input = read(),
        price = required(purchasePrice(input));
      apply(active, price.perKg, purchasePriceNote(input));
      update();
      result.textContent = "Price applied: " + result.textContent;
    } catch (error) {
      result.textContent = errorMessage(error);
      result.classList.add("error");
    }
  });
  // Fill choices before remembering, so initialization cannot replace restored fields.
  const items = getItems();
  ingredient.replaceChildren(...items.map((item) => new Option(item.name, item.id)));
  if (items.some((item) => item.id === active)) ingredient.value = active;
  active = ingredient.value;
  load();
  persistDraft("purchases", element("view-production"), () => {
    remember();
    return purchases;
  });
  return { refresh, remember };
}
