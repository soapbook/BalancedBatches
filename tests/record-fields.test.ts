import { test } from "node:test";
import assert from "node:assert/strict";
import { processMasses, validateProductionDate } from "../site/record-fields.ts";
import { newRecord, validateRecord } from "../site/production-model.ts";
import { referenceFormulas } from "../site/production-data.ts";
import { batchExportRows } from "../site/record-export.ts";

test("Process masses distinguish unrecorded values from zero and accept decimal weights", () => {
  assert.deepEqual(processMasses({}), {
    bulkYield: null,
    waterBefore: null,
    waterAfter: null,
    waterAdded: null,
  });
  assert.deepEqual(
    processMasses({
      bulkYield: " 250.5 ",
      waterBefore: "3e2",
      waterAfter: "299.75",
      waterAdded: "0",
    }),
    { bulkYield: 250.5, waterBefore: 300, waterAfter: 299.75, waterAdded: 0 },
  );
  assert.equal(processMasses({ waterAdded: ".25" }).waterAdded, 0.25);
  assert.equal(processMasses({ bulkYield: "15000" }).bulkYield, 15000);
});

test("Invalid process masses cannot be saved, imported, or included in CSV and print rows", () => {
  const record = newRecord(referenceFormulas()[0]);
  for (const key of ["bulkYield", "waterBefore", "waterAfter", "waterAdded"])
    for (const value of ["-0.01", "15000.01", "Infinity", "1e999", "1e", "0x10", "1,25", "12 g"]) {
      const invalid = structuredClone(record);
      invalid.notes[key] = value;
      assert.throws(() => validateRecord(invalid), /enter a number from 0 to 15,000/);
      assert.throws(() => validateRecord(JSON.parse(JSON.stringify(invalid))));
      assert.throws(() => batchExportRows(invalid, () => undefined));
    }
  // An unexpected increase or imperfect top-up is still a recordable observation.
  record.notes = { waterBefore: "100", waterAfter: "101", waterAdded: "2" };
  validateRecord(record);
});

test("Production dates retain valid calendar dates and reject dates the date field cannot show", () => {
  for (const date of [undefined, "", "2024-02-29", "2026-10-08", "0001-01-01", "9999-12-31"])
    validateProductionDate(date);
  const record = newRecord(referenceFormulas()[0]);
  for (const date of [
    "2026-02-29",
    "2026-02-30",
    "2026-04-31",
    "2026-13-01",
    "0000-01-01",
    "10/08/2026",
    " 2026-10-08 ",
  ]) {
    record.notes.date = date;
    assert.throws(() => validateRecord(record), /Production date must be a valid date/);
  }
});
