import type { TrialResponse, TrialRun } from "./types.ts";

export type ResultEntryState = "empty" | "entered" | "invalid";

/** Match the recorded-response bounds without treating blank or invalid input as a result. */
export function resultEntryState(value: number | null | undefined): ResultEntryState {
  if (value === null || value === undefined) return "empty";
  return Number.isFinite(value) && Math.abs(value) <= 1e9 ? "entered" : "invalid";
}

export function runEntries(
  runs: readonly Pick<TrialRun, "code">[],
  responses: Readonly<Record<string, TrialResponse>>,
) {
  return runs.map((run) => ({
    code: run.code,
    state: resultEntryState(responses[run.code]?.value),
  }));
}

/** Continue in preparation order, then wrap to earlier unrecorded results. */
export function nextUnrecordedRun(
  entries: readonly { code: string; state: ResultEntryState }[],
  current: string,
) {
  const start = entries.findIndex((entry) => entry.code === current);
  for (let step = 1; step <= entries.length; step++) {
    const entry = entries[(start + step) % entries.length];
    if (entry.state !== "entered") return entry.code;
  }
  return null;
}
