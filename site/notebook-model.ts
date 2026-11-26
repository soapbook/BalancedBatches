import type { FormulaNote } from "./types.ts";
import { localDate, newId, same } from "./library-model.ts";
import { draftMatches, draftNullable } from "./draft-state.ts";

export interface NoteDraft {
  note: FormulaNote;
  known: FormulaNote | null;
}
export interface Notebook {
  active: string;
  drafts: Map<string, NoteDraft>;
}

const noteShape = {
  id: "",
  date: "",
  versionId: draftNullable(""),
  recordId: draftNullable(""),
  studyId: draftNullable(""),
  text: "",
};
const draftShape = { note: noteShape, known: draftNullable(noteShape) };

/** Accept older one-note-per-formula drafts without discarding their saved baseline. */
export function restoreNotebooks(value: unknown, legacy: unknown): Map<string, Notebook> {
  const books = new Map<string, Notebook>();
  if (value instanceof Map)
    for (const [id, book] of value)
      if (
        typeof id === "string" &&
        draftMatches(book, { active: "", drafts: new Map([["note", draftShape]]) })
      ) {
        const candidate = book as Notebook;
        if (
          candidate.drafts.has(candidate.active) &&
          [...candidate.drafts].every(([key, draft]) => key === draft.note.id)
        )
          books.set(id, candidate);
      }
  if (legacy instanceof Map)
    for (const [id, draft] of legacy)
      if (typeof id === "string" && !books.has(id) && draftMatches(draft, draftShape)) {
        const entry = draft as NoteDraft;
        books.set(id, { active: entry.note.id, drafts: new Map([[entry.note.id, entry]]) });
      }
  return books;
}

export function newNotebookNote(book: Notebook, versionId: string | null): NoteDraft {
  const active = book.drafts.get(book.active);
  // Repeated New note clicks should not accumulate untouched blank editors.
  if (
    active &&
    !active.known &&
    active.note.text === "" &&
    active.note.date === localDate() &&
    active.note.versionId === versionId &&
    !active.note.recordId &&
    !active.note.studyId
  )
    return active;
  const draft: NoteDraft = {
    known: null,
    note: {
      id: newId("note"),
      date: localDate(),
      versionId,
      recordId: null,
      studyId: null,
      text: "",
    },
  };
  book.drafts.set(draft.note.id, draft);
  book.active = draft.note.id;
  return draft;
}

export function openNotebookNote(book: Notebook, note: FormulaNote): NoteDraft {
  let draft = book.drafts.get(note.id);
  if (!draft || same(draft.note, draft.known)) {
    draft = { note: structuredClone(note), known: structuredClone(note) };
    book.drafts.set(note.id, draft);
  }
  book.active = note.id;
  return draft;
}

export function finishNoteSave(book: Notebook, submitted: NoteDraft, saved: FormulaNote) {
  if (book.drafts.get(saved.id) === submitted) submitted.known = structuredClone(saved);
}

/** Preserve conflicting text under a new identity before opening the latest saved note. */
export function recoverNotebookNote(book: Notebook, draft: NoteDraft, saved?: FormulaNote) {
  const copy: NoteDraft = { note: structuredClone(draft.note), known: null };
  copy.note.id = newId("note");
  book.drafts.delete(draft.note.id);
  book.drafts.set(copy.note.id, copy);
  if (saved) openNotebookNote(book, saved);
  else book.active = copy.note.id;
  return copy;
}

export function notebookNoteLabel(draft: NoteDraft): string {
  const state = same(draft.note, draft.known) ? "Saved" : "Unsaved";
  const preview = draft.note.text.trim().replace(/\s+/g, " ");
  return `${preview ? preview.slice(0, 70) + (preview.length > 70 ? "…" : "") : "New note"} · ${state} · ${draft.note.date || "Undated"}`;
}
