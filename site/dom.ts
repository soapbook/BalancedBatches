/** Required markup is an application invariant; fail at its source if it changes. */
export function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}
export function required<T>(value: T | null | undefined, message = "Missing required value"): T {
  if (value === null || value === undefined) throw new Error(message);
  return value;
}
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** A partially typed number is invalid, rather than an unentered measurement. */
export function optionalNumber(input: HTMLInputElement): number | null {
  if (input.validity.badInput) return NaN;
  return input.value.trim() === "" ? null : input.valueAsNumber;
}
