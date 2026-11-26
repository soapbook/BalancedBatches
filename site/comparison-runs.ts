import type { TrialResponse, TrialRun } from "./types.ts";
import { revealScreen } from "./navigation.ts";
import { readTabState, writeTabState, tabStorage, tabStateKey } from "./tab-state.ts";
import { runEntries, nextUnrecordedRun } from "./comparison-runs-model.ts";

export function initComparisonRuns(
  root: HTMLElement,
  sheet: HTMLElement,
  responses: () => Record<string, TrialResponse>,
) {
  const storage = tabStorage(),
    key = tabStateKey("comparison-run-view");
  let focused = readTabState(storage, key, true, (value) =>
    typeof value === "boolean" ? value : null,
  );
  let runs: readonly TrialRun[] = [],
    selected = "",
    context = "";
  root.innerHTML = `<div class="comparison-run-heading"><div class="comparison-run-views" role="group" aria-label="Run sheet view"><button type="button" class="button" data-run-view="one">One run</button><button type="button" class="button" data-run-view="all">All runs</button></div><button type="button" class="button" data-run-missing>Next unrecorded result</button></div><p class="caption" data-run-progress-label role="status"></p><div class="comparison-run-progress" role="progressbar" aria-label="Measured results entered" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"><span></span></div><div class="comparison-run-codes" role="group" aria-label="Samples in preparation order"></div><div class="comparison-run-step"><button type="button" class="button" data-run-previous aria-label="Previous run">← Previous</button><p data-run-current></p><button type="button" class="button" data-run-next aria-label="Next run">Next →</button></div><p class="caption comparison-run-help">Progress counts entered results, not preparation or review. In a result field, Enter moves to the next run; Shift+Enter moves back.</p>`;
  const codes = root.querySelector<HTMLElement>(".comparison-run-codes")!;
  const previous = root.querySelector<HTMLButtonElement>("[data-run-previous]")!;
  const next = root.querySelector<HTMLButtonElement>("[data-run-next]")!;
  const missing = root.querySelector<HTMLButtonElement>("[data-run-missing]")!;
  const stateLabels = {
    empty: "No result",
    entered: "Result entered",
    invalid: "Needs correction",
  };

  function sync() {
    const entries = runEntries(runs, responses());
    const entered = entries.filter((entry) => entry.state === "entered").length;
    const invalid = entries.filter((entry) => entry.state === "invalid").length;
    const message = `${entered} of ${runs.length} results entered${invalid ? ` · ${invalid} ${invalid === 1 ? "needs" : "need"} correction` : ""}`;
    const label = root.querySelector("[data-run-progress-label]")!;
    if (label.textContent !== message) label.textContent = message;
    const progress = root.querySelector<HTMLElement>("[role=progressbar]")!;
    progress.setAttribute("aria-valuemax", String(runs.length));
    progress.setAttribute("aria-valuenow", String(entered));
    progress.setAttribute("aria-valuetext", message);
    progress.style.setProperty(
      "--run-progress",
      `${runs.length ? (entered / runs.length) * 100 : 0}%`,
    );
    const index = runs.findIndex((run) => run.code === selected);
    previous.disabled = index <= 0;
    next.disabled = index < 0 || index === runs.length - 1;
    missing.disabled = entered === runs.length;
    missing.textContent = missing.disabled ? "All results entered" : "Next unrecorded result";
    root.querySelector("[data-run-current]")!.textContent =
      index < 0 ? "" : `Run ${index + 1} of ${runs.length} · ${selected}`;
    for (const button of codes.querySelectorAll<HTMLButtonElement>("[data-run-code]")) {
      const entry = entries.find((entry) => entry.code === button.dataset.runCode)!;
      button.dataset.state = entry.state;
      button.setAttribute("aria-pressed", String(entry.code === selected));
      button.setAttribute(
        "aria-label",
        `Run ${runs.findIndex((run) => run.code === entry.code) + 1}, ${entry.code}: ${stateLabels[entry.state]}`,
      );
      button.querySelector("small")!.textContent = stateLabels[entry.state];
    }
    for (const button of root.querySelectorAll<HTMLButtonElement>("[data-run-view]"))
      button.setAttribute("aria-pressed", String((button.dataset.runView === "one") === focused));
    sheet.classList.toggle("comparison-run-focused", focused);
    sheet.querySelector("table")?.setAttribute("role", focused ? "presentation" : "table");
    for (const row of sheet.querySelectorAll<HTMLElement>("[data-run-row]")) {
      const active = row.dataset.runRow === selected;
      row.hidden = focused && !active;
      row.classList.toggle("comparison-run-current", active);
    }
    revealSelection();
  }

  function revealSelection() {
    const current = codes.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (current) {
      const tile = current.getBoundingClientRect(),
        bounds = codes.getBoundingClientRect();
      if (tile.top < bounds.top) codes.scrollTop += tile.top - bounds.top;
      else if (tile.bottom > bounds.bottom) codes.scrollTop += tile.bottom - bounds.bottom;
    }
  }
  const resize = new ResizeObserver(revealSelection);
  resize.observe(codes);

  function focus(code: string) {
    if (!runs.some((run) => run.code === code)) return;
    selected = code;
    sync();
    const input = sheet.querySelector<HTMLInputElement>(
      `[data-response="${code}"][data-key="value"]`,
    )!;
    revealScreen(input);
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  codes.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-run-code]");
    if (button) focus(button.dataset.runCode!);
  });
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-run-view]"))
    button.addEventListener("click", () => {
      focused = button.dataset.runView === "one";
      writeTabState(storage, key, focused);
      sync();
    });
  function move(direction: number) {
    const run = runs[runs.findIndex((run) => run.code === selected) + direction];
    if (run) focus(run.code);
  }
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  missing.addEventListener("click", () => {
    const code = nextUnrecordedRun(runEntries(runs, responses()), selected);
    if (code) focus(code);
  });
  sheet.addEventListener("focusin", (event) => {
    const field = (event.target as HTMLElement).closest<HTMLElement>("[data-response]");
    if (field && field.dataset.response !== selected) {
      selected = field.dataset.response!;
      sync();
    }
  });
  sheet.addEventListener("keydown", (event) => {
    if (
      event.key !== "Enter" ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const field = event.target as HTMLElement;
    if (field.dataset.key !== "value") return;
    event.preventDefault();
    move(event.shiftKey ? -1 : 1);
  });
  return {
    destroy: () => resize.disconnect(),
    sync,
    focus,
    setRuns(nextRuns: readonly TrialRun[], nextContext: string) {
      runs = nextRuns;
      if (context !== nextContext || !runs.some((run) => run.code === selected)) {
        selected =
          runEntries(runs, responses()).find((entry) => entry.state !== "entered")?.code ??
          runs[0]?.code ??
          "";
        context = nextContext;
      }
      codes.replaceChildren(
        ...runs.map((run) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "comparison-run-code";
          button.dataset.runCode = run.code;
          button.setAttribute("aria-controls", `comparison-run-${run.code}`);
          const order = document.createElement("span"),
            code = document.createElement("strong"),
            state = document.createElement("small");
          order.textContent = String(run.order).padStart(2, "0");
          code.textContent = run.code;
          button.append(order, code, state);
          return button;
        }),
      );
      sync();
    },
  };
}
