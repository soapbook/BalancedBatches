import type { Formula } from "./types.ts";
import { draftDictionary, draftMatches } from "./draft-state.ts";
import { formulaDraftShape } from "./draft-shapes.ts";
import { newId } from "./library-model.ts";

export interface WorkbenchDraft {
  starting: Formula;
  draft: Formula;
  balanceId: string;
  batch: number;
  serial: number;
  fields: Record<string, string>;
}
export interface WorkbenchBook {
  active: string;
  drafts: Map<string, WorkbenchDraft>;
  closed: { id: string; draft: WorkbenchDraft } | null;
}

export const workbenchDraftShape = {
  starting: formulaDraftShape,
  draft: formulaDraftShape,
  balanceId: "",
  batch: 0,
  serial: 0,
  fields: draftDictionary(""),
};
const copyDraft = ({
  starting,
  draft,
  balanceId,
  batch,
  serial,
  fields,
}: WorkbenchDraft): WorkbenchDraft =>
  structuredClone({ starting, draft, balanceId, batch, serial, fields });
function isDraft(value: unknown): value is WorkbenchDraft {
  if (!draftMatches(value, workbenchDraftShape)) return false;
  const state = value as WorkbenchDraft;
  return [state.starting, state.draft].every(
    (formula) =>
      formula.items.length > 0 && ["deodorant", "lotion", "balm"].includes(formula.category),
  );
}

/** Restore older single-draft snapshots without making optional history a requirement. */
export function restoreWorkbenchBook(value: unknown, current: WorkbenchDraft): WorkbenchBook {
  const stored = value as WorkbenchBook | null;
  const book: WorkbenchBook = { active: "", drafts: new Map(), closed: null };
  if (stored?.drafts instanceof Map)
    for (const [id, draft] of stored.drafts)
      if (typeof id === "string" && id && isDraft(draft)) book.drafts.set(id, copyDraft(draft));
  book.active =
    typeof stored?.active === "string" && book.drafts.has(stored.active)
      ? stored.active
      : newId("working");
  // The root snapshot is the most recent active editor, including partial raw fields.
  book.drafts.set(book.active, copyDraft(current));
  if (
    stored?.closed &&
    typeof stored.closed.id === "string" &&
    stored.closed.id &&
    !book.drafts.has(stored.closed.id) &&
    isDraft(stored.closed.draft)
  )
    book.closed = { id: stored.closed.id, draft: copyDraft(stored.closed.draft) };
  return book;
}

export function newWorkbenchDraft(book: WorkbenchBook, current: WorkbenchDraft, next = current) {
  book.drafts.set(book.active, copyDraft(current));
  book.active = newId("working");
  book.drafts.set(book.active, copyDraft(next));
}

export function openWorkbenchDraft(book: WorkbenchBook, id: string, current: WorkbenchDraft) {
  if (!book.drafts.has(id)) return null;
  book.drafts.set(book.active, copyDraft(current));
  book.active = id;
  return copyDraft(book.drafts.get(id)!);
}

export function closeWorkbenchDraft(book: WorkbenchBook, current: WorkbenchDraft) {
  if (book.drafts.size <= 1) return null;
  book.closed = { id: book.active, draft: copyDraft(current) };
  book.drafts.delete(book.active);
  book.active = [...book.drafts.keys()].at(-1)!;
  return copyDraft(book.drafts.get(book.active)!);
}

export function reopenWorkbenchDraft(book: WorkbenchBook, current: WorkbenchDraft) {
  if (!book.closed) return null;
  const { id, draft } = book.closed;
  book.closed = null;
  book.drafts.set(id, copyDraft(draft));
  return openWorkbenchDraft(book, id, current);
}
