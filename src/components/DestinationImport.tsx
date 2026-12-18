import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { readSheets, autoMapping, previewImport, importFields } from "@/lib/destination-import";
import type { ImportSheet, ImportRow, Mapping, Treatment } from "@/lib/destination-import";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { BISelect, num } from "./BIControls";
import { toast } from "sonner";
export function DestinationImport({
  treatment,
  existing,
  onSaved,
}: {
  treatment: Treatment;
  existing: Record<Treatment, ImportRow[]>;
  onSaved: () => void;
}) {
  const [sheets, setSheets] = useState<ImportSheet[]>([]);
  const [sheetName, setSheetName] = useState("");
  const [mapping, setMapping] = useState<Mapping>({});
  const [filename, setFilename] = useState("");
  const [target, setTarget] = useState<Treatment>(treatment);
  const [replace, setReplace] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const sheet = sheets.find((s) => s.name === sheetName);
  const preview = useMemo(
    () => (sheet ? previewImport(sheet, mapping, filename, replace ? [] : existing[target]) : null),
    [sheet, mapping, filename, existing, replace, target],
  );
  async function load(file: File) {
    setError("");
    setResult("");
    setConfirmed(false);
    try {
      if (!/\.(xlsx|xls|csv)$/i.test(file.name)) throw new Error("Selecione um arquivo .xlsx, .xls ou .csv.");
      const list = readSheets(await file.arrayBuffer());
      setSheets(list);
      setFilename(file.name);
      setSheetName(list[0]?.name ?? "");
      setMapping(list[0] ? autoMapping(list[0]) : {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível ler a planilha.");
    }
  }
  async function save() {
    if (!preview || !confirmed) return;
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase.rpc("import_destinacao", {
        p_tratamento: target,
        p_rows: preview.accepted.map((a) => a.row) as unknown as Json,
        p_substituir: replace,
        p_confirmacao: confirmed,
        p_nome_arquivo: filename,
        p_erros: preview.errors.length,
      });
      if (error) throw error;
      const r = data as { importados: number; atualizados: number; ignorados: number; backup_id: string | null };
      setResult(
        `${r.importados} incluídos · ${r.atualizados} atualizados · ${r.ignorados + preview.ignored} ignorados · ${preview.errors.length} com erro${r.backup_id ? " · Backup salvo e histórico arquivado" : ""}`,
      );
      toast.success("Sincronização concluída.");
      onSaved();
      setConfirmed(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível importar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        FER é um registro interno. Sem MTR oficial, os pesos aparecem nesta destinação, mas não nos
        indicadores de Saídas MTR. Subtotais e tara não são importados. Para atualizar uma linha,
        exporte a planilha atualizada e mantenha a coluna ID do registro; sem ID, linhas idênticas são ignoradas.
      </p>
      <Label htmlFor="dest-file">Planilha Excel ou CSV (.xlsx, .xls ou .csv)</Label>
      <Input
        id="dest-file"
        type="file"
        accept=".xlsx,.xls,.csv,text/csv"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void load(f);
        }}
      />
      <BISelect
        label="Destinação da importação"
        value={target}
        onChange={(v) => {
          setTarget(v as Treatment);
          setReplace(false);
          setConfirmed(false);
        }}
        options={[
          { value: "incineracao", label: "Incineração" },
          { value: "coprocessamento", label: "Coprocessamento" },
        ]}
      />
      {sheet && (
        <>
          <BISelect
            label="Aba da planilha"
            value={sheetName}
            onChange={(v) => {
              setSheetName(v);
              const selected = sheets.find((s) => s.name === v);
              setMapping(selected ? autoMapping(selected) : {});
              setConfirmed(false);
            }}
            options={sheets.map((s) => ({ value: s.name, label: s.name }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {importFields.map(([field, label]) => (
              <BISelect
                key={field}
                label={label}
                value={mapping[field] ?? "-1"}
                onChange={(v) => {
                  setMapping({ ...mapping, [field]: v });
                  setConfirmed(false);
                }}
                options={[
                  { value: "-1", label: "Não disponível" },
                  ...sheet.headers.map((h, i) => ({ value: String(i), label: `${h} (${i + 1})` })),
                ]}
              />
            ))}
          </div>
        </>
      )}
      {preview && (
        <>
          <p className="font-medium">
            Prévia: {preview.accepted.length} para importar · {preview.ignored} ignorados ·{" "}
            {preview.errors.length} com erro
          </p>
          <p className="text-sm">
            Peso das linhas válidas: {num(preview.accepted.reduce((s, a) => s + a.row.peso_kg, 0))}{" "}
            kg
          </p>
          <div className="max-h-72 overflow-auto border rounded-lg">
            <table className="text-xs w-full min-w-[650px]">
              <thead className="bg-muted text-left">
                <tr>
                  {["Linha", "Data", "FER", "MTR", "Resíduo", "Peso kg", "Conferência"].map((h) => (
                    <th className="p-2" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.accepted.map((a) => (
                  <tr className="border-b" key={a.line}>
                    <td className="p-2">{a.line}</td>
                    <td>{a.row.data ?? "—"}</td>
                    <td>{a.row.fer ?? "—"}</td>
                    <td>{a.row.mtr ?? "—"}</td>
                    <td>{a.row.residuo}</td>
                    <td>{num(a.row.peso_kg)}</td>
                    <td>{a.warnings.join("; ") || "Válido"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.errors.length > 0 && (
            <div role="alert" className="text-sm text-destructive">
              {preview.errors.map((e) => (
                <p key={e.line}>
                  Linha {e.line}: {e.error}
                </p>
              ))}
            </div>
          )}
          {target === "incineracao" && (
            <label className="flex gap-2 items-start text-sm">
              <input
                type="checkbox"
                checked={replace}
                onChange={(e) => {
                  setReplace(e.target.checked);
                  setConfirmed(false);
                }}
              />
              Substituir a visão atual da incineração (backup automático; dados antigos arquivados,
              nunca apagados)
            </label>
          )}
          {replace && (
            <p className="text-sm font-medium">
              Ao confirmar, uma cópia completa dos registros atuais e dos dez pallets será guardada
              antes da substituição. Outras áreas não serão alteradas. Corrija os erros antes de
              substituir.
            </p>
          )}
          <label className="flex gap-2 items-start text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            {replace
              ? "Conferi a prévia e autorizo o backup e o arquivamento da incineração atual."
              : "Conferi a prévia e confirmo adicionar as linhas válidas, preservando o histórico."}
          </label>
          <Button
            disabled={
              busy ||
              !confirmed ||
              !preview.accepted.length ||
              (replace && preview.errors.length > 0) ||
              !!result
            }
            onClick={save}
          >
            {busy ? "Sincronizando…" : "Confirmar sincronização"}
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {result && (
        <p role="status" className="text-sm font-medium">
          {result}
        </p>
      )}
    </div>
  );
}
