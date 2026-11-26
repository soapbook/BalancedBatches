import { test } from "node:test";
import assert from "node:assert/strict";
import { referenceFormulas } from "../site/production-data.ts";
import { encodeDraft, decodeDraft } from "../site/draft-state.ts";
import {
  restoreWorkbenchBook,
  newWorkbenchDraft,
  openWorkbenchDraft,
  closeWorkbenchDraft,
  reopenWorkbenchDraft,
  type WorkbenchDraft,
} from "../site/workbench-model.ts";

function state(): WorkbenchDraft {
  const formula = referenceFormulas().find((formula) => formula.key === "balm-wax4")!;
  return structuredClone({
    starting: formula,
    draft: formula,
    balanceId: "oil",
    batch: 30,
    serial: 2,
    fields: {
      "workbench-name": "First variation",
      "workbench-batch": "30",
      "workbench-method": "Observe after 24 h",
    },
  });
}

test("switching workbench drafts preserves partial inputs and independent ingredient edits", () => {
  const first = state(),
    book = restoreWorkbenchBook(null, first),
    firstId = book.active;
  first.fields["workbench-name"] = "";
  first.fields["workbench-batch"] = "";
  first.draft.items[1].percent = NaN;
  const second = state();
  second.fields["workbench-name"] = "Second variation";
  second.draft.items[1].percent = 12;
  newWorkbenchDraft(book, first, second);
  const secondId = book.active;
  const restoredFirst = openWorkbenchDraft(book, firstId, second)!;
  assert.deepEqual(restoredFirst, first);
  restoredFirst.fields["workbench-method"] = "Still writing\nSupplier grade pending";
  const restoredSecond = openWorkbenchDraft(book, secondId, restoredFirst)!;
  assert.deepEqual(restoredSecond, second);
  assert.equal(
    book.drafts.get(firstId)!.fields["workbench-method"],
    restoredFirst.fields["workbench-method"],
  );
  restoredSecond.draft.items[1].percent = 8;
  assert.equal(book.drafts.get(secondId)!.draft.items[1].percent, 12);
});

test("workbench refresh retains all drafts and a closed draft that can be reopened", () => {
  const first = state(),
    book = restoreWorkbenchBook(null, first),
    firstId = book.active;
  const second = state();
  second.fields["workbench-name"] = "Close this unfinished draft";
  second.draft.items[1].percent = NaN;
  newWorkbenchDraft(book, first, second);
  const secondId = book.active;
  const remaining = closeWorkbenchDraft(book, second)!;
  assert.equal(book.active, firstId);
  const reloaded = restoreWorkbenchBook(decodeDraft(encodeDraft(book)), remaining);
  const reopened = reopenWorkbenchDraft(reloaded, remaining);
  assert.deepEqual(reopened, second);
  assert.equal(reloaded.active, secondId);
  assert.equal(reloaded.closed, null);
  assert.equal(reloaded.drafts.size, 2);
  closeWorkbenchDraft(reloaded, second);
  assert.equal(closeWorkbenchDraft(reloaded, remaining), null);
  assert.equal(reloaded.drafts.size, 1);
});

test("older workbench drafts migrate and damaged optional entries leave current work intact", () => {
  const current = state();
  const legacy = restoreWorkbenchBook(undefined, current);
  assert.equal(legacy.drafts.size, 1);
  assert.deepEqual(legacy.drafts.get(legacy.active), current);
  const retained = state();
  retained.fields["workbench-name"] = "Another intact draft";
  const malformed = {
    active: "missing",
    drafts: new Map<string, unknown>([
      ["valid", retained],
      ["broken", {}],
      ["no-items", { ...retained, draft: { ...retained.draft, items: [] } }],
      ["bad-fields", { ...retained, fields: { "workbench-name": 3 } }],
    ]),
    closed: { id: "broken", draft: null },
  };
  const restored = restoreWorkbenchBook(malformed, current);
  assert.equal(restored.drafts.size, 2);
  assert.deepEqual(restored.drafts.get("valid"), retained);
  assert.deepEqual(restored.drafts.get(restored.active), current);
  assert.equal(restored.closed, null);
  const root = { ...current, book: restored };
  const again = restoreWorkbenchBook(restored, root);
  assert.deepEqual(again.drafts.get(again.active), current);
  assert.equal(Object.hasOwn(again.drafts.get(again.active)!, "book"), false);
});
