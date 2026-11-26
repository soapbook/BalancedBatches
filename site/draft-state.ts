import { tabStorage, tabStateKey } from "./tab-state.ts";

// Working copies live in sessionStorage: reloads retain them, other tabs cannot
// overwrite them. Shared workspace records still go through storage.ts.
const tag = "$cosmeticsDraft";
export function encodeDraft(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) => {
    if (entry instanceof Map) return { [tag]: "map", entries: [...entry] };
    if (typeof entry === "number" && !Number.isFinite(entry))
      return { [tag]: "number", value: String(entry) };
    return entry;
  });
}

export function decodeDraft(raw: string): unknown {
  return JSON.parse(raw, (_key, entry: unknown) => {
    if (!entry || typeof entry !== "object" || !Object.hasOwn(entry, tag)) return entry;
    const tagged = entry as Record<string, unknown>;
    if (tagged[tag] === "map" && Array.isArray(tagged.entries)) {
      if (!tagged.entries.every((pair) => Array.isArray(pair) && pair.length === 2))
        throw new Error("Invalid draft map");
      return new Map(tagged.entries as [unknown, unknown][]);
    }
    if (tagged[tag] === "number" && ["NaN", "Infinity", "-Infinity"].includes(String(tagged.value)))
      return Number(tagged.value);
    throw new Error("Unknown draft format");
  });
}

// A template checks the shape, not the validity of the work. Invalid numbers,
// blank names, and incomplete measurements are legitimate draft contents.
export function draftMatches(value: unknown, template: unknown): boolean {
  if (typeof template === "function") return template(value) === true;
  if (template === null) return true; // Nullable domain fields can hold a working value.
  if (template instanceof Map)
    return (
      value instanceof Map &&
      (!template.size ||
        [...value].every(([key, entry]) => {
          const [sampleKey, sampleValue] = template.entries().next().value!;
          return draftMatches(key, sampleKey) && draftMatches(entry, sampleValue);
        }))
    );
  if (Array.isArray(template))
    return (
      Array.isArray(value) && (!template.length || value.every((v) => draftMatches(v, template[0])))
    );
  if (template && typeof template === "object")
    return (
      !!value &&
      typeof value === "object" &&
      !(value instanceof Map) &&
      !Array.isArray(value) &&
      Object.entries(template).every(
        ([key, sample]) =>
          Object.hasOwn(value, key) &&
          draftMatches((value as Record<string, unknown>)[key], sample),
      )
    );
  return typeof value === typeof template;
}

export const draftNullable = (template: unknown) => (value: unknown) =>
  value === null || draftMatches(value, template);
export const draftDictionary = (template: unknown) => (value: unknown) =>
  !!value &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  !(value instanceof Map) &&
  Object.values(value).every((entry) => draftMatches(entry, template));

export function readDraft<T>(
  storage: Pick<Storage, "getItem"> | null,
  key: string,
  fallback: T,
  template: unknown = fallback,
): T {
  try {
    const raw = storage?.getItem(key);
    if (raw) {
      const value = decodeDraft(raw);
      if (draftMatches(value, template)) return value as T;
    }
  } catch {
    // A damaged or older draft must not prevent access to saved work.
  }
  return fallback;
}

export const workingKey = (name: string) => tabStateKey("working-" + name);
export const workingDraft = <T>(name: string, fallback: T, template: unknown = fallback): T =>
  readDraft(tabStorage(), workingKey(name), fallback, template);

/** Raw header fields preserve edits that have not produced a valid model yet. */
export function draftFields(root: ParentNode, selector: string): Record<string, string> {
  return Object.fromEntries(
    [...root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(selector)]
      .filter((input) => input.id && input.type !== "file")
      .map((input) => [input.id, input.value]),
  );
}
export function restoreDraftFields(root: ParentNode, fields: Record<string, string>) {
  for (const [id, value] of Object.entries(fields)) {
    const input = root.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      `#${CSS.escape(id)}`,
    );
    if (input && typeof value === "string" && input.type !== "file") input.value = value;
  }
}

export function writeDraft(
  storage: Pick<Storage, "getItem" | "setItem"> | null,
  key: string,
  value: unknown,
) {
  if (!storage) throw new Error("Session storage is unavailable");
  const raw = encodeDraft(value);
  if (storage.getItem(key) !== raw) storage.setItem(key, raw);
}

const captures = new Map<string, { root: HTMLElement; capture: () => unknown }>();
const pending = new Set<string>();
let listening = false;
let scheduled = false;
let reported = false;
export function queueDraftSave() {
  for (const name of captures.keys()) pending.add(name);
  schedule();
}
function schedule() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(flushDrafts);
}
function flushDrafts() {
  scheduled = false;
  if (!pending.size) return;
  let failed = false;
  for (const name of pending) {
    try {
      writeDraft(tabStorage(), workingKey(name), captures.get(name)!.capture());
    } catch {
      failed = true;
    }
  }
  pending.clear();
  if (failed && !reported) window.dispatchEvent(new Event("cosmetics-draft-storage-error"));
  reported = failed;
}
export function persistDraft(name: string, root: HTMLElement, capture: () => unknown) {
  captures.set(name, { root, capture });
  if (listening) return;
  listening = true;
  for (const type of ["input", "change"])
    document.addEventListener(type, (event) => {
      for (const [name, entry] of captures)
        if (event.target instanceof Node && entry.root.contains(event.target)) pending.add(name);
      schedule();
    });
  // Actions can transfer a formula into another screen's working copy.
  document.addEventListener("click", queueDraftSave);
  window.addEventListener("cosmetics-workspace-changed", queueDraftSave);
  window.addEventListener("hashchange", () => {
    // Navigation clears route-specific notices. Report an ongoing failure again
    // on the destination, and capture changes made by route handlers.
    reported = false;
    queueDraftSave();
  });
  window.addEventListener("pagehide", () => {
    queueDraftSave();
    flushDrafts();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      queueDraftSave();
      flushDrafts();
    }
  });
}
