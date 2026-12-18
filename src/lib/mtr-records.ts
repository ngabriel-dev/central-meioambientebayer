import type { AnalysisRow } from "./analytics";
const text = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLocaleLowerCase("pt-BR");
export function mtrNumber(r: AnalysisRow) {
  return String(r.raw["mtr"] ?? "").trim();
}
export function movementKey(r: AnalysisRow) {
  return JSON.stringify([
    r.date,
    text(r.raw["mtr"]),
    text(r.raw["residuo"] ?? r.category),
    text(r.raw["descricao"]),
    text(r.destination),
    r.weight,
    r.volume,
    r.raw["unidades"] ?? (r.raw["unidade"] === "un" ? r.raw["quantidade"] : null) ?? null,
  ]);
}
export function uniqueMovements(rows: AnalysisRow[]) {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const key = movementKey(r);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function validMTRs(rows: AnalysisRow[]) {
  return uniqueMovements(rows.filter((r) => r.status === "Recebido" && !!mtrNumber(r) && !!r.date));
}
export function effectiveRecords(rows: AnalysisRow[]) {
  return rows.filter((r) => {
    if (r.status === "Cancelado") return false;
    if (mtrNumber(r)) return r.status === "Recebido" && !!r.date;
    return r.status === "Salvo (não emitido)" || r.status === "Recebido";
  });
}
export function mtrCount(rows: AnalysisRow[]) {
  return new Set(rows.map(mtrNumber).filter(Boolean)).size;
}
export function monthlyGroups(rows: AnalysisRow[]) {
  const groups = new Map<string, AnalysisRow[]>();
  for (const r of rows) {
    const key = r.date ? r.date.slice(0, 7) : "Sem data";
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, items]) => ({
      month,
      rows: items.sort(
        (a, b) => a.date.localeCompare(b.date) || mtrNumber(a).localeCompare(mtrNumber(b)),
      ),
      weight: items.reduce((s, r) => s + r.weight, 0),
      mtrs: mtrCount(items),
    }));
}
export function filterMovements(
  rows: AnalysisRow[],
  month: string,
  year: string,
  query: string,
  destination = "todos",
) {
  return rows.filter(
    (r) =>
      (!month || r.date.slice(5, 7) === month) &&
      (!year || r.date.slice(0, 4) === year) &&
      (destination === "todos" || r.destination === destination) &&
      [
        r.date.slice(0, 7),
        r.raw["mtr"],
        r.raw["fer"],
        r.category,
        r.raw["residuo"],
        r.raw["descricao"],
        r.destination,
      ]
        .join(" ")
        .toLocaleLowerCase("pt-BR")
        .includes(query.toLocaleLowerCase("pt-BR")),
  );
}
