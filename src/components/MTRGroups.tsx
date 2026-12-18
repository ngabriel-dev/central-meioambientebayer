import type { AnalysisRow } from "@/lib/analytics";
import { monthlyGroups } from "@/lib/mtr-records";
import { formatDateBR } from "@/lib/format-date";
import { num } from "./BIControls";
import { palletNumber } from "@/lib/pallets";
import { Button } from "./ui/button";
import * as XLSX from "xlsx";
export function exportMTRRows(rows: AnalysisRow[], name = "saidas-mtr") {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      rows.map((r) => ({
        "ID do registro": r.id,
        Data: r.date,
        MTR: r.raw["mtr"] ?? "",
        FER: r.raw["fer"] ?? "",
        Palete: palletNumber(r) ?? "",
        "Tipo de resíduo": r.raw["residuo"] ?? r.category,
        "Descrição do material": r.raw["descricao"] ?? "",
        Destinação: r.destination,
        "Peso (kg)": r.weight,
        "Quantidade de unidades":
          r.raw["unidades"] ?? (r.raw["unidade"] === "un" ? r.raw["quantidade"] : "") ?? "",
        Situação: r.status,
      })),
    ),
    "Registros",
  );
  XLSX.writeFile(wb, `${name}.xlsx`);
}
export function MTRGroups({ rows }: { rows: AnalysisRow[] }) {
  const groups = monthlyGroups(rows);
  return (
    <div className="space-y-3">
      <h4 className="font-semibold">Grupos mensais — registros utilizados</h4>
      {!groups.length && <p className="text-muted-foreground py-6">Nenhum registro no período.</p>}
      {groups.map((g) => (
        <details key={g.month} className="rounded-lg border bg-card">
          <summary className="cursor-pointer p-4 text-sm font-medium">
            <span>{g.month}</span>
            <span className="ml-4 text-muted-foreground">
              {num(g.weight)} kg · {g.mtrs} MTRs · {g.rows.length} registros
            </span>
          </summary>
          <div className="p-4 pt-0 space-y-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportMTRRows(g.rows, `registros-${g.month}`)}
            >
              Exportar grupo {g.month}
            </Button>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead className="text-left bg-muted">
                  <tr>
                    {[
                      "Data",
                      "MTR",
                      "FER",
                      "Tipo de resíduo",
                      "Descrição do material",
                      "Destinação",
                      "Peso (kg)",
                      "Unidades",
                    ].map((h) => (
                      <th key={h} className="p-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map((r) => (
                    <tr key={r.id} className="border-b">
                      <td className="p-3 whitespace-nowrap">{formatDateBR(r.date)}</td>
                      <td className="p-3">{String(r.raw["mtr"] ?? "—")}</td>
                      <td className="p-3">{String(r.raw["fer"] ?? "—")}</td>
                      <td className="p-3">{String(r.raw["residuo"] ?? r.category)}</td>
                      <td className="p-3">{String(r.raw["descricao"] ?? "—")}</td>
                      <td className="p-3">{r.destination}</td>
                      <td className="p-3 whitespace-nowrap">{num(r.weight)}</td>
                      <td className="p-3">
                        {String(
                          r.raw["unidades"] ??
                            (r.raw["unidade"] === "un" ? r.raw["quantidade"] : "—") ??
                            "—",
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
