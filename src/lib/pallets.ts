import type { AnalysisRow } from "./analytics";

function details(row: AnalysisRow) {
  const value = row.raw["detalhes"];
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function palletNumber(row: AnalysisRow) {
  const raw = details(row)["pallet"] ?? row.raw["pallet"];
  const match = String(raw ?? "").match(/\d+/);
  if (!match) return null;
  const number = Number(match[0]);
  return Number.isInteger(number) && number > 0 ? number : null;
}

export function nextPalletNumber(rows: AnalysisRow[]) {
  return Math.max(0, ...rows.map((row) => palletNumber(row) ?? 0)) + 1;
}

export function palletGroups(rows: AnalysisRow[]) {
  const groups = new Map<string, AnalysisRow[]>();
  for (const row of rows) {
    const number = palletNumber(row);
    const key = number === null ? "sem-palete" : String(number);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups]
    .map(([key, items]) => {
      const number = key === "sem-palete" ? null : Number(key);
      return {
        key,
        number,
        label: number === null ? "Sem palete identificado" : `Palete ${number}`,
        rows: items,
        weight: items.reduce((sum, row) => sum + row.weight, 0),
      };
    })
    .sort((a, b) => {
      if (a.number === null) return 1;
      if (b.number === null) return -1;
      return a.number - b.number;
    });
}
