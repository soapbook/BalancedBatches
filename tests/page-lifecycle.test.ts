import { test } from "node:test";
import assert from "node:assert/strict";
import { registerPageLifecycle } from "../site/page-lifecycle.ts";

test("optional integration stops on pagehide and restarts after a cached restore", () => {
  const target = new EventTarget();
  const signals: AbortSignal[] = [];
  registerPageLifecycle(target as unknown as Window, (signal) => signals.push(signal));
  target.dispatchEvent(new Event("pageshow"));
  assert.equal(signals.length, 1);
  target.dispatchEvent(new Event("pagehide"));
  assert.equal(signals[0].aborted, true);
  const restored = new Event("pageshow");
  Object.defineProperty(restored, "persisted", { value: true });
  target.dispatchEvent(restored);
  assert.equal(signals.length, 2);
  assert.equal(signals[1].aborted, false);
  target.dispatchEvent(new Event("pagehide"));
  assert.equal(signals[1].aborted, true);
});
