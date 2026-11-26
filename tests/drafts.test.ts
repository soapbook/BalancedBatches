import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeDraft, encodeDraft, readDraft, writeDraft } from "../site/draft-state.ts";
import { recordDraftShape, formulaDraftShape } from "../site/draft-shapes.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { newRecord } from "../site/production-model.ts";
import { readWorkspace } from "../site/library-model.ts";
import { saveArchive } from "../site/storage.ts";

const storage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
};
const balm = referenceFormulas().find((f) => f.key === "balm-wax4")!;
const lotion = referenceFormulas().find((f) => f.key === "lotion-nf")!;

test("Reload retains partial numbers, notes, and multiple comparison contexts", () => {
  const before = {
    batch: NaN,
    name: "",
    note: "Pending\nmeasurement",
    contexts: new Map([
      ["low", { value: null, note: "Not measured" }],
      ["high", { value: 0, note: "Measured zero" }],
    ]),
  };
  const store = storage();
  writeDraft(store, "draft", before);
  const after = readDraft(store, "draft", { ...before, batch: 30, contexts: new Map() });
  assert.deepEqual(after, before);
  assert.ok(Number.isNaN(after.batch));
  assert.equal(after.contexts.get("high")?.value, 0);
  assert.equal(after.contexts.get("low")?.value, null);
});

test("Different tab stores retain independent working copies at the same key", () => {
  const tabA = storage(),
    tabB = storage();
  writeDraft(tabA, "working", { note: "A" });
  writeDraft(tabB, "working", { note: "B" });
  writeDraft(tabA, "working", { note: "A revised" });
  assert.deepEqual(readDraft(tabB, "working", { note: "" }), { note: "B" });
  assert.deepEqual(readDraft(tabA, "working", { note: "" }), { note: "A revised" });
});

test("Recipe changes and custom note keys do not invalidate older tab drafts", () => {
  const store = storage();
  const old = newRecord(balm),
    latest = newRecord(lotion);
  old.settings.fill = NaN;
  old.notes.custom = "Keep this unfinished record";
  latest.notes.fromAnotherTab = "Different keys and recipe";
  latest.settings.minimumWeight = 0.2;
  latest.settings.pHValue = 5.2;
  latest.oils[0].limit = 0.1;
  latest.fills.push({ tare: 12, gross: 42 });
  old.fills.push({ tare: null, gross: NaN });
  writeDraft(store, "batch", { record: old, savedVersion: null });
  const restored = readDraft(
    store,
    "batch",
    { record: latest, savedVersion: latest },
    {
      record: recordDraftShape(latest),
      savedVersion: null,
    },
  );
  assert.deepEqual(restored.record, old);
  assert.equal(restored.savedVersion, null);
  assert.deepEqual(
    readDraft({ getItem: () => encodeDraft(balm) }, "formula", lotion, formulaDraftShape),
    balm,
  );
});

test("Restored saved baseline merges unrelated saves and rejects same-record changes", () => {
  const shared = storage(),
    tabA = storage();
  const original = newRecord(balm),
    other = newRecord(lotion);
  saveArchive(shared, "workspace", original, null);
  const edited = structuredClone(original);
  edited.notes.observations = "Unfinished tab A work";
  writeDraft(tabA, "draft", { record: edited, savedVersion: original });
  saveArchive(shared, "workspace", other, null);
  const restored = readDraft(tabA, "draft", { record: original, savedVersion: original });
  saveArchive(shared, "workspace", restored.record, restored.savedVersion);
  assert.equal(readWorkspace(shared.getItem("workspace")).records.length, 2);
  const newer = structuredClone(edited);
  newer.notes.observations = "Tab B updated the same entry";
  saveArchive(shared, "workspace", newer, edited);
  const bytes = shared.getItem("workspace");
  assert.throws(
    () => saveArchive(shared, "workspace", restored.record, restored.savedVersion),
    /another tab/,
  );
  assert.equal(shared.getItem("workspace"), bytes);
  assert.equal(restored.record.notes.observations, "Unfinished tab A work");
});

test("Malformed, unavailable, or incompatible session data falls back without touching saved bytes", () => {
  const fallback = { note: "", count: 2, drafts: new Map<string, string>() };
  for (const raw of [
    "{",
    '{"note":3}',
    encodeDraft({ ...fallback, drafts: [] }),
    '{"$cosmeticsDraft":"unknown"}',
  ]) {
    assert.equal(readDraft({ getItem: () => raw }, "draft", fallback), fallback);
  }
  assert.equal(readDraft(null, "draft", fallback), fallback);
  assert.equal(
    readDraft(
      {
        getItem: () => {
          throw Error("Denied");
        },
      },
      "draft",
      fallback,
    ),
    fallback,
  );
  assert.throws(() => writeDraft(null, "draft", fallback), /unavailable/);
  const store = storage();
  writeDraft(store, "draft", fallback);
  const previous = store.getItem("draft");
  assert.throws(
    () =>
      writeDraft(
        {
          ...store,
          setItem: () => {
            throw Error("Quota");
          },
        },
        "draft",
        { note: "changed" },
      ),
    /Quota/,
  );
  assert.equal(store.getItem("draft"), previous);
  assert.deepEqual(decodeDraft(previous!), fallback);
});
