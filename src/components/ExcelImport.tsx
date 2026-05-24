import { useState } from "react";
import * as XLSX from "xlsx";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { FileSpreadsheet } from "lucide-react";

/**
 * Importa planilha com colunas (qualquer ordem, case-insensitive):
 *  - data (YYYY-MM-DD ou DD/MM/YYYY)
 *  - item
 *  - peso (kg)
 *  - periodo (diario|semanal|mensal)  [opcional, padrão diario]
 *  - observacoes [opcional]
 */
export function ExcelImport({ onImported }: { onImported: () => void }) {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<any[]>([]);
  const [rows, setRows] = useState<any[]>([]);

  function normPeriod(v: any): "daily" | "weekly" | "monthly" {
    const s = String(v || "").toLowerCase();
    if (s.startsWith("sem") || s.startsWith("week")) return "weekly";
    if (s.startsWith("mens") || s.startsWith("month")) return "monthly";
    return "daily";
  }

  function normDate(v: any): string {
    if (!v) return new Date().toISOString().slice(0, 10);
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    const s = String(v);
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    // Excel serial number
    if (typeof v === "number") {
      const d = XLSX.SSF.parse_date_code(v);
      if (d) return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
    }
    return new Date().toISOString().slice(0, 10);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const raw: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    const mapped = raw.map((r) => {
      const lower: Record<string, any> = {};
      Object.keys(r).forEach((k) => (lower[k.toLowerCase().trim()] = r[k]));
      return {
        collection_date: normDate(lower["data"] ?? lower["date"]),
        item_name: String(lower["item"] ?? lower["item_name"] ?? lower["nome"] ?? "").trim(),
        weight_kg: parseFloat(String(lower["peso"] ?? lower["peso (kg)"] ?? lower["weight"] ?? 0).replace(",", ".")) || 0,
        period: normPeriod(lower["periodo"] ?? lower["período"] ?? lower["period"]),
        notes: String(lower["observacoes"] ?? lower["observações"] ?? lower["notes"] ?? "") || null,
      };
    }).filter((r) => r.item_name);
    setRows(mapped);
    setPreview(mapped.slice(0, 5));
  }

  async function handleImport() {
    if (!rows.length) return;
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Não autenticado");
      const payload = rows.map((r) => ({ ...r, user_id: u.user!.id, photo_urls: [] }));
      const { error } = await supabase.from("collections").insert(payload);
      if (error) throw error;
      toast.success(`${rows.length} registros importados!`);
      setRows([]); setPreview([]);
      onImported();
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }

  return (
    <Card className="p-6" style={{ boxShadow: "var(--shadow-soft)" }}>
      <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
        <FileSpreadsheet className="w-5 h-5 text-primary" /> Importar planilha Excel
      </h3>
      <p className="text-sm text-muted-foreground mb-4">
        Colunas aceitas: <code>data</code>, <code>item</code>, <code>peso</code>, <code>periodo</code> (diario/semanal/mensal), <code>observacoes</code>.
      </p>
      <Input type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} />
      {preview.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-medium mb-2">Pré-visualização ({rows.length} linhas):</p>
          <div className="overflow-x-auto border rounded">
            <table className="text-sm w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="p-2 text-left">Data</th>
                  <th className="p-2 text-left">Item</th>
                  <th className="p-2 text-left">Peso (kg)</th>
                  <th className="p-2 text-left">Período</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((r, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2">{r.collection_date}</td>
                    <td className="p-2">{r.item_name}</td>
                    <td className="p-2">{r.weight_kg}</td>
                    <td className="p-2">{r.period}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button onClick={handleImport} disabled={loading} className="mt-3">
            {loading ? "Importando..." : `Importar ${rows.length} registros`}
          </Button>
        </div>
      )}
    </Card>
  );
}