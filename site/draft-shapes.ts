import type { BatchRecord, Study } from "./types.ts";
import { draftNullable, draftDictionary } from "./draft-state.ts";

// Only required fields belong in these templates. Optional ingredient metadata
// and dictionaries differ between recipes and must not invalidate another draft.
export const formulaDraftShape = {
  key: "",
  name: "",
  category: "",
  source: "",
  method: "",
  replacement: "",
  libraryRef: draftNullable({ formulaId: "", versionId: "" }),
  items: [{ id: "", name: "", role: "", phase: "", percent: 0, catalogId: draftNullable("") }],
};
export const recordDraftShape = (record: BatchRecord) => ({
  ...record,
  formula: formulaDraftShape,
  settings: {
    ...record.settings,
    minimumWeight: draftNullable(0),
    pHValue: draftNullable(0),
    preservativeTemperature: draftNullable(0),
  },
  materials: draftDictionary({ lot: "", actual: draftNullable(0), price: draftNullable(0) }),
  notes: draftDictionary(""),
  oils: [{ id: "", name: "", share: 0, limit: draftNullable(0), docCategory: "", document: "" }],
  constituents: [
    {
      name: "",
      limit: draftNullable(0),
      docCategory: "",
      document: "",
      fractions: draftDictionary(draftNullable(0)),
    },
  ],
  fills: [{ tare: draftNullable(0), gross: draftNullable(0) }],
});
export const responseDraftShape = draftDictionary({
  value: draftNullable(0),
  preparation: "",
  note: "",
});
export const studyDraftShape = (study: Study) => ({
  ...study,
  formula: formulaDraftShape,
  responses: responseDraftShape,
});
