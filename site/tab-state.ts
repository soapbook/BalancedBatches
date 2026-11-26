/** Optional per-tab browsing preferences, separate from saved research records. */
export function tabStorage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export const tabStateKey = (name: string) => `cosmetics.tab.v1:${window.location.pathname}:${name}`;

export function readTabState<T>(
  storage: Pick<Storage, "getItem"> | null,
  key: string,
  fallback: T,
  parse: (value: unknown) => T | null,
): T {
  try {
    const raw = storage?.getItem(key);
    return raw ? (parse(JSON.parse(raw)) ?? fallback) : fallback;
  } catch {
    return fallback;
  }
}

export function writeTabState(
  storage: Pick<Storage, "setItem"> | null,
  key: string,
  value: unknown,
): void {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // Browsing still works when session storage is restricted or full.
  }
}
