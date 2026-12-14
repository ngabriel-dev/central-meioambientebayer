import { useState } from "react";
import type { AnalysisRow } from "@/lib/analytics";
import type { Treatment } from "@/lib/destination-import";
import { supabase } from "@/integrations/supabase/client";
import { spreadsheetNumber } from "@/lib/destination-import";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { BISelect } from "./BIControls";
import { toast } from "sonner";
const fields = [
  ["data", "Data do registro"],
  ["fer", "FER interno"],
  ["mtr", "MTR oficial"],
  ["residuo", "Tipo de resíduo"],
  ["descricao", "Descrição do material"],
  ["destino", "Destinação"],
  ["peso_kg", "Peso (kg)"],
  ["unidades", "Quantidade de unidades"],
] as const;
export function DestinationForm({
  treatment,
  row,
  onSaved,
}: {
  treatment: Treatment;
  row?: AnalysisRow;
  onSaved: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map(([k]) => [k, String(row?.raw[k] ?? "")])),
  );
  const [status, setStatus] = useState(row?.status ?? "Salvo (não emitido)");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Entre novamente.");
      const weight = spreadsheetNumber(values["peso_kg"]);
      const units = values["unidades"] ? spreadsheetNumber(values["unidades"]) : null;
      if (
        !Number.isFinite(weight) ||
        weight < 0 ||
        (units !== null && (!Number.isFinite(units) || units < 0))
      )
        throw new Error("Peso ou unidades inválidos.");
      if (status === "Recebido" && (!values["mtr"]?.trim() || !values["data"]))
        throw new Error("Informe MTR oficial e data para contabilizar a saída.");
      const payload = {
        tratamento: treatment,
        data: values["data"] || null,
        fer: values["fer"]?.trim() || null,
        mtr: values["mtr"]?.trim() || null,
        residuo: values["residuo"]?.trim() || "",
        descricao: values["descricao"]?.trim() || null,
        destino: values["destino"]?.trim() || null,
        peso_kg: weight,
        unidades: units,
        situacao: status,
      };
      const result = row
        ? await supabase.from("destinacao_registros").update(payload).eq("id", row.id)
        : await supabase
            .from("destinacao_registros")
            .insert({ ...payload, user_id: u.user.id, chave: "" })
            .select("id")
            .single();
      if (result.error) throw result.error;
      toast.success("Registro salvo.");
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
      <p className="sm:col-span-2 text-sm text-muted-foreground">
        FERs internos são preservados sem MTR. Só marque Recebido quando houver manifesto oficial e
        data de saída válida.
      </p>
      {fields.map(([k, label]) => (
        <div key={k}>
          <Label htmlFor={`dest-${k}`}>{label}</Label>
          <Input
            id={`dest-${k}`}
            type={k === "data" ? "date" : "text"}
            inputMode={k === "peso_kg" || k === "unidades" ? "decimal" : "text"}
            required={["residuo", "peso_kg"].includes(k)}
            value={values[k]}
            onChange={(e) => setValues({ ...values, [k]: e.target.value })}
          />
        </div>
      ))}
      <BISelect
        label="Situação do manifesto"
        value={status}
        onChange={setStatus}
        options={["Salvo (não emitido)", "Recebido", "Cancelado"].map((v) => ({
          value: v,
          label: v,
        }))}
      />
      <Button type="submit" disabled={busy} className="sm:col-span-2">
        {busy ? "Salvando…" : "Salvar registro"}
      </Button>
    </form>
  );
}
