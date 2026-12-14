import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { biQuery } from "@/lib/bi-data";
import type { AnalysisRow } from "@/lib/analytics";
import { aggregate } from "@/lib/analytics";
import { filterMovements, mtrCount } from "@/lib/mtr-records";
import type { Treatment, ImportRow } from "@/lib/destination-import";
import { supabase } from "@/integrations/supabase/client";
import { useBIParam } from "@/lib/bi-search";
import { MTRFilters, useMovementFilters } from "./MTRFilters";
import { MTRGroups, exportMTRRows } from "./MTRGroups";
import { DestinationImport } from "./DestinationImport";
import { DestinationForm } from "./DestinationForm";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card } from "./ui/card";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { num } from "./BIControls";
import { formatDateBR } from "@/lib/format-date";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { toast } from "sonner";
import * as XLSX from "xlsx";
export function DestinationTab({ treatment, canEdit }: { treatment: Treatment; canEdit: boolean }) {
  const query = useQuery(biQuery);
  const qc = useQueryClient();
  const filters = useMovementFilters("treatment");
  const [search, setSearch] = useBIParam("treatmentQ");
  const [importOpen, setImportOpen] = useState(false);
  const [form, setForm] = useState<AnalysisRow | "new" | null>(null);
  const [backupsOpen, setBackupsOpen] = useState(false);
  const title = treatment === "incineracao" ? "Incineração" : "Coprocessamento";
  const all = query.data?.sources[treatment] ?? [];
  const rows = filterMovements(all, filters.month, filters.year, search, filters.destination);
  const charts = aggregate(rows, "mes", "peso");
  const refresh = () => qc.invalidateQueries({ queryKey: ["bi-data"] });
  const existing = {
    incineracao: (query.data?.sources.incineracao ?? []).map((r) => r.raw as unknown as ImportRow),
    coprocessamento: (query.data?.sources.coprocessamento ?? []).map(
      (r) => r.raw as unknown as ImportRow,
    ),
  };
  const backups = useQuery({
    queryKey: ["destinacao-backups", treatment],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("destinacao_backups")
        .select("*")
        .eq("tratamento", treatment)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: canEdit && backupsOpen,
  });
  function downloadBackup(record: NonNullable<typeof backups.data>[number]) {
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(record.registros as Record<string, unknown>[]),
        "Registros",
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(record.pallets as Record<string, unknown>[]),
        "Pallets históricos",
      );
      XLSX.writeFile(wb, `backup-${record.tratamento}-${record.id}.xlsx`);
    } catch {
      toast.error("Não foi possível exportar o backup.");
    }
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!rows.length}
            onClick={() => exportMTRRows(rows, treatment)}
          >
            Excel da destinação
          </Button>
          {canEdit && (
            <>
              <Button variant="outline" onClick={() => setImportOpen(true)}>
                Importar planilha
              </Button>
              <Button onClick={() => setForm("new")}>Novo registro</Button>
              {treatment === "incineracao" && (
                <Button variant="outline" onClick={() => setBackupsOpen(true)}>
                  Backups da incineração
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        FERs internos e MTRs oficiais são consultados separadamente. Os pesos abaixo são dos
        registros desta destinação; só MTRs recebidos entram nas saídas gerais.
      </p>
      <MTRFilters rows={all} filters={filters} />
      <div>
        <Label htmlFor="treatment-search">Buscar FER, MTR, resíduo ou período (AAAA-MM)</Label>
        <Input id="treatment-search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Peso dos registros</p>
          <p className="text-2xl font-semibold">{num(rows.reduce((s, r) => s + r.weight, 0))} kg</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Quantidade de MTRs oficiais</p>
          <p className="text-2xl font-semibold">{mtrCount(rows)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Registros internos / saídas</p>
          <p className="text-2xl font-semibold">{rows.length}</p>
        </Card>
      </div>
      <div className="h-64 min-w-0">
        {rows.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip formatter={(v) => `${num(Number(v))} kg`} />
              <Bar dataKey="value" name="Peso (kg)" fill="var(--primary)" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-16 text-center text-muted-foreground">
            Nenhum registro para os filtros selecionados.
          </p>
        )}
      </div>
      <MTRGroups rows={rows} />
      {canEdit && rows.length > 0 && (
        <details className="border rounded-lg p-4">
          <summary className="cursor-pointer font-medium">
            Editar registros e informar MTR oficial
          </summary>
          <div className="space-y-2 mt-3">
            {rows.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 border-b py-2 text-sm"
              >
                <span>
                  FER {String(r.raw["fer"] ?? "—")} · MTR {String(r.raw["mtr"] ?? "—")} ·{" "}
                  {formatDateBR(r.date)} · {num(r.weight)} kg
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setForm(r)}
                  aria-label={`Editar FER ${String(r.raw["fer"] ?? r.id)}`}
                >
                  Editar
                </Button>
              </div>
            ))}
          </div>
        </details>
      )}
      {treatment === "incineracao" && (
        <details className="rounded-lg border p-4">
          <summary className="cursor-pointer font-medium">
            Pallets históricos preservados ({query.data?.legacyIncineracao.length ?? 0})
          </summary>
          <p className="text-sm text-muted-foreground my-3">
            Backup preservado. Estes pallets não têm MTR ou data e não são somados aos novos FERs
            nem às saídas gerais.
            {query.data?.legacyActive === false
              ? " A visão anterior foi arquivada com autorização."
              : " A substituição ainda não foi autorizada."}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(
                wb,
                XLSX.utils.json_to_sheet((query.data?.legacyIncineracao ?? []).map((r) => r.raw)),
                "Pallets",
              );
              XLSX.writeFile(wb, "pallets-historicos-incineracao.xlsx");
            }}
          >
            Exportar pallets históricos
          </Button>
          <div className="overflow-auto mt-3">
            <table className="w-full text-sm">
              <thead className="text-left">
                <tr>
                  <th>Pallet</th>
                  <th>Peso líquido (kg)</th>
                  <th>Peso total (kg)</th>
                </tr>
              </thead>
              <tbody>
                {query.data?.legacyIncineracao.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2">{r.category}</td>
                    <td>{num(r.weight)}</td>
                    <td>{num(Number(r.raw["total_kg"]))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[85dvh] overflow-y-auto">
          <DialogTitle>Importar {title}</DialogTitle>
          <DialogDescription>
            Mapeie as colunas e confira os registros antes de salvar.
          </DialogDescription>
          <DestinationImport
            key={treatment}
            treatment={treatment}
            existing={existing}
            onSaved={() => {
              void refresh();
              void qc.invalidateQueries({ queryKey: ["destinacao-backups"] });
            }}
          />
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!form}
        onOpenChange={(o) => {
          if (!o) setForm(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[85dvh] overflow-y-auto">
          <DialogTitle>
            {form === "new" ? "Novo registro" : "Editar registro"} de {title}
          </DialogTitle>
          <DialogDescription>
            Informe os dados reais. Não é necessário inventar um MTR para um FER interno.
          </DialogDescription>
          {form && (
            <DestinationForm
              treatment={treatment}
              {...(form === "new" ? {} : { row: form })}
              onSaved={() => {
                setForm(null);
                void refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={backupsOpen} onOpenChange={setBackupsOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogTitle>Backups da incineração</DialogTitle>
          <DialogDescription>
            Cópias dos registros anteriores, disponíveis somente ao administrador.
          </DialogDescription>
          {backups.isPending ? (
            <p>Carregando backups…</p>
          ) : backups.isError ? (
            <p role="alert">Não foi possível consultar os backups.</p>
          ) : (
            backups.data?.map((b) => (
              <div className="border-b py-3 space-y-2" key={b.id}>
                <p className="text-sm">
                  {b.motivo} · {formatDateBR(b.created_at)}
                </p>
                <Button size="sm" variant="outline" onClick={() => downloadBackup(b)}>
                  Baixar backup {formatDateBR(b.created_at)}
                </Button>
              </div>
            ))
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
