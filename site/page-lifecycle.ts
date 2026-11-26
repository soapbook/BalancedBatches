/** Restart optional integrations after a page is restored from the back-forward cache. */
export function registerPageLifecycle(
  target: Pick<Window, "addEventListener">,
  start: (signal: AbortSignal) => void,
) {
  let lifecycle = new AbortController();
  start(lifecycle.signal);
  target.addEventListener("pagehide", () => lifecycle.abort());
  target.addEventListener("pageshow", (event) => {
    if (!(event as PageTransitionEvent).persisted) return;
    lifecycle.abort();
    lifecycle = new AbortController();
    start(lifecycle.signal);
  });
}
