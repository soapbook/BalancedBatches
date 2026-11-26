import { test } from "node:test";
import assert from "node:assert/strict";
import type { FormulaNote } from "../site/types.ts";
import {
  type Notebook,
  newNotebookNote,
  openNotebookNote,
  finishNoteSave,
  recoverNotebookNote,
  restoreNotebooks,
} from "../site/notebook-model.ts";
import { decodeDraft, encodeDraft } from "../site/draft-state.ts";
import { same } from "../site/library-model.ts";

const notebook = (): Notebook => ({ active: "", drafts: new Map() });
const savedNote = (): FormulaNote => ({
  id: "note-saved",
  date: "2026-10-20",
  versionId: "version-1",
  recordId: "batch-1",
  studyId: null,
  text: "Spread checked after 24 hours.",
});

test("new notes and saved-note selection preserve independent unfinished work", () => {
  const book = notebook();
  const first = newNotebookNote(book, "version-1");
  assert.equal(newNotebookNote(book, "version-1"), first);
  first.note.text = "Question for the next batch";
  first.note.date = "2026-10-19";
  const second = newNotebookNote(book, null);
  second.note.text = "Method still being written";
  const saved = openNotebookNote(book, savedNote());
  saved.note.text = "Unfinished revision to the saved note";
  assert.equal(openNotebookNote(book, savedNote()), saved);
  assert.equal(book.drafts.get(first.note.id)?.note.text, "Question for the next batch");
  assert.equal(book.drafts.get(first.note.id)?.note.date, "2026-10-19");
  assert.equal(book.drafts.get(second.note.id)?.note.text, "Method still being written");
  assert.equal(book.drafts.size, 3);
});

test("completing a pending save keeps later edits and a different active note", () => {
  const book = notebook();
  const submitted = newNotebookNote(book, "version-1");
  submitted.note.text = "Submitted observation";
  const snapshot = structuredClone(submitted.note);
  submitted.note.text = "Later observation, still unsaved";
  const newer = newNotebookNote(book, "version-1");
  newer.note.text = "A different unfinished note";
  finishNoteSave(book, submitted, snapshot);
  assert.equal(book.active, newer.note.id);
  assert.equal(newer.note.text, "A different unfinished note");
  assert.equal(submitted.note.text, "Later observation, still unsaved");
  assert.deepEqual(submitted.known, snapshot);
  assert.equal(same(submitted.note, submitted.known), false);
});

test("conflict recovery retains the full draft separately from the latest saved note", () => {
  const book = notebook();
  const original = openNotebookNote(book, savedNote());
  original.note.text = "Local text";
  original.note.studyId = "study-1";
  const snapshot = structuredClone(original.note);
  const latest = { ...savedNote(), text: "Another tab's text" };
  const copy = recoverNotebookNote(book, original, latest);
  assert.deepEqual(copy.note, { ...snapshot, id: copy.note.id });
  assert.notEqual(copy.note.id, original.note.id);
  assert.equal(copy.known, null);
  assert.equal(book.active, latest.id);
  assert.deepEqual(book.drafts.get(latest.id), { note: latest, known: latest });
  // A save finishing against the earlier editor cannot alter either recovered entry.
  finishNoteSave(book, original, snapshot);
  assert.deepEqual(book.drafts.get(latest.id)?.known, latest);
  assert.equal(copy.note.text, "Local text");
});

test("a removed saved note can be retained under a new identity", () => {
  const book = notebook();
  const original = openNotebookNote(book, savedNote());
  const copy = recoverNotebookNote(book, original);
  assert.equal(book.active, copy.note.id);
  assert.equal(book.drafts.has(original.note.id), false);
  assert.deepEqual(copy.note, { ...original.note, id: copy.note.id });
  assert.equal(copy.known, null);
});

test("refresh retains all notes, active editors, and conflict baselines across formulas", () => {
  const a = notebook(),
    b = notebook();
  const first = newNotebookNote(a, null);
  first.note.text = "A first note";
  const second = openNotebookNote(a, savedNote());
  second.note.text = "A saved note being edited";
  newNotebookNote(b, "version-2").note.text = "B's independent draft";
  const books = new Map([
    ["formula-a", a],
    ["formula-b", b],
  ]);
  assert.deepEqual(restoreNotebooks(decodeDraft(encodeDraft(books)), undefined), books);
});

test("older drafts migrate with their baseline, while malformed books cannot replace them", () => {
  const old = { note: { ...savedNote(), text: "Older unfinished edit" }, known: savedNote() };
  const legacy = new Map([["formula-a", old]]);
  const migrated = restoreNotebooks(undefined, legacy);
  assert.equal(migrated.get("formula-a")?.active, old.note.id);
  assert.deepEqual(migrated.get("formula-a")?.drafts.get(old.note.id), old);
  const broken = new Map([
    ["formula-a", { active: "missing", drafts: new Map([[old.note.id, old]]) }],
  ]);
  assert.deepEqual(restoreNotebooks(broken, legacy), migrated);
  assert.equal(restoreNotebooks(new Map([["bad", { active: 12 }]]), null).size, 0);
});
