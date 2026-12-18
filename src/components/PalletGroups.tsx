import type { AnalysisRow } from "@/lib/analytics";
import { palletGroups } from "@/lib/pallets";
import { formatDateBR } from "@/lib/format-date";
import { num } from "./BIControls";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

export function PalletGroups({
  rows,
  canEdit,
  onEdit,
}: {
  rows: AnalysisRow[];
  canEdit: boolean;
  onEdit: (row: AnalysisRow) => void;
}) {
  const groups = palletGroups(rows);
  const identified = groups.filter((group) => group.number !== null);
  return (
    <section className="space-y-3" aria-label="Paletes da destinação">
      <div>
        <h4 className="font-semibold">Paletes e resíduos</h4>
        <p className="text-sm text-muted-foreground">
          {identified.length} paletes identificados · {num(rows.reduce((sum, row) => sum + row.weight, 0))} kg no grupo filtrado
        </p>
      </div>
      {!groups.length && <Card className="p-6 text-muted-foreground">Nenhum palete para os filtros selecionados.</Card>}
      {groups.map((group) => (
        <details key={group.key} className="rounded-lg border bg-card" open={groups.length === 1}>
          <summary className="cursor-pointer p-4 text-sm font-medium">
            {group.label}
            <span className="ml-3 text-muted-foreground">
              {group.rows.length} resíduos · {num(group.weight)} kg
            </span>
          </summary>
          <div className="overflow-x-auto px-4 pb-4">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  {["Data", "FER", "Resíduo", "Descrição", "Peso (kg)", ""].map((heading) => (
                    <th className="p-3" key={heading}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row) => (
                  <tr className="border-b" key={row.id}>
                    <td className="p-3 whitespace-nowrap">{formatDateBR(row.date)}</td>
                    <td className="p-3">{String(row.raw["fer"] ?? "—")}</td>
                    <td className="p-3">{String(row.raw["residuo"] ?? row.category)}</td>
                    <td className="p-3">{String(row.raw["descricao"] ?? "—")}</td>
                    <td className="p-3 whitespace-nowrap">{num(row.weight)}</td>
                    <td className="p-3 text-right">
                      {canEdit && (
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Editar resíduo ${row.id} do ${group.label}`}
                          onClick={() => onEdit(row)}
                        >
                          Editar
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ))}
    </section>
  );
}
