import type { CsvCell, CsvRows } from "./types.ts";
// Text fields remain text on initial spreadsheet import. JSON retains the original values.
// Spreadsheet applications can change escaping when files are edited and resaved.
export function csvCell(value: CsvCell) {
  let text = String(value ?? "");
  if (typeof value === "string") {
    const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text.trim());
    if (/^[\t\r\n]/.test(text) || (!numeric && /^[\s]*[=+@\-＝＋＠－]/u.test(text)))
      text = "'" + text;
  }
  return '"' + text.replaceAll('"', '""') + '"';
}
export function encodeCsv(rows: CsvRows) {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
