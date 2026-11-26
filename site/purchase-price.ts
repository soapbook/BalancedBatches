export const purchaseUnits = {
  g: { label: "g · weight", factor: 1, volume: false },
  kg: { label: "kg · weight", factor: 1000, volume: false },
  oz: { label: "oz · weight", factor: 453.59237 / 16, volume: false },
  lb: { label: "lb · weight", factor: 453.59237, volume: false },
  mL: { label: "mL · volume", factor: 1, volume: true },
  L: { label: "L · volume", factor: 1000, volume: true },
  usFloz: { label: "US fluid oz · volume", factor: 29.57353, volume: true },
} as const;
export type PurchaseUnit = keyof typeof purchaseUnits;
export interface PurchasePrice {
  paid: number | null;
  quantity: number | null;
  unit: PurchaseUnit;
  density: number | null;
}
export const purchaseNoteKey = (id: string) => "purchase-price-" + id;
const number = (value: number, label: string, max = 1e9) => {
  if (!Number.isFinite(value) || value < 0 || value > max)
    throw new Error(`${label}: enter a number from 0 to ${max.toLocaleString("en-US")}.`);
};

export function purchasePrice(input: PurchasePrice): { grams: number; perKg: number } | null {
  if (!Object.hasOwn(purchaseUnits, input.unit)) throw new Error("Choose a purchase unit.");
  const unit = purchaseUnits[input.unit];
  if (input.paid !== null) number(input.paid, "Total paid");
  if (input.quantity !== null) {
    number(input.quantity, "Net quantity");
    if (input.quantity === 0) throw new Error("Net quantity must be greater than zero.");
  }
  if (unit.volume && input.density !== null) {
    number(input.density, "Density", 100);
    if (input.density === 0) throw new Error("Density must be greater than zero.");
  }
  if (input.paid === null || input.quantity === null || (unit.volume && input.density === null))
    return null;
  const grams = input.quantity * unit.factor * (unit.volume ? input.density! : 1);
  const perKg = (input.paid / grams) * 1000;
  if (!Number.isFinite(grams) || grams <= 0 || !Number.isFinite(perKg) || perKg > 1e9)
    throw new Error("This purchase cannot be represented as a price from $0 to $1 billion per kg.");
  return { grams, perKg };
}

export function purchasePriceNote(input: PurchasePrice): string {
  const result = purchasePrice(input);
  if (!result) throw new Error("Complete the purchase quantity, cost, and any required density.");
  const unit =
    input.unit === "usFloz" ? "US fl oz" : input.unit === "oz" ? "oz by weight" : input.unit;
  return `Net purchase: ${input.quantity} ${unit}; paid $${input.paid} including allocated delivery.${purchaseUnits[input.unit].volume ? ` Density used: ${input.density} g/mL.` : ""} ${Number(result.grams.toPrecision(10))} g supplied material; $${result.perKg.toFixed(2)}/kg.`;
}
