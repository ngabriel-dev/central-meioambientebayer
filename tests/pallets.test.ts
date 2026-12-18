import { expect, test } from "bun:test";
import type { AnalysisRow } from "../src/lib/analytics";
import { nextPalletNumber, palletGroups, palletNumber } from "../src/lib/pallets";

function row(id: string, pallet: string | null, weight: number): AnalysisRow {
  return {
    id,
    date: "2026-07-14",
    category: "Produto químico",
    destination: "Destino",
    status: "Salvo (não emitido)",
    weight,
    volume: 0,
    attributes: {},
    raw: { fer: `FER-${id}`, residuo: `Resíduo ${id}`, detalhes: { pallet } },
  };
}

test("pallet numbers grow independently from the highest existing group", () => {
  const rows = [row("1", "PALLET 1", 10), row("2", "PALLET 14 - INCINERAÇÃO", 20)];
  expect(nextPalletNumber(rows)).toBe(15);
  expect(nextPalletNumber([])).toBe(1);
});

test("pallet groups preserve residues and sum their real weights", () => {
  const groups = palletGroups([
    row("1", "PALLET 2", 7.5),
    row("2", "PALLET 1", 10),
    row("3", "PALLET 2", 2.5),
    row("4", null, 4),
  ]);
  expect(groups.map((group) => group.label)).toEqual(["Palete 1", "Palete 2", "Sem palete identificado"]);
  expect(groups[1]?.weight).toBe(10);
  expect(groups[1]?.rows.map((row) => row.id)).toEqual(["1", "3"]);
  expect(palletNumber(row("5", "PALLET 14 - INCINERAÇÃO", 1))).toBe(14);
});
