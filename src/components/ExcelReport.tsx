import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileSpreadsheet, Download, BarChart3 } from "lucide-react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, PieChart, Pie, Cell } from "recharts";
import { toast } from "sonner";
import { formatWeight } from "@/lib/format-weight";

type Row = {
  collection_date: string;
  item_name: string;
  weight_kg: number;
  period: "daily" | "weekly" | "monthly";
  notes: string | null;
};

const COLORS = ["var(--primary)", "var(--accent)", "#60a5fa", "#34d399", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#ef4444", "#a3a3a3"];

function normPeriod(v: any): Row["period"] {
  const s = String(v || "").toLowerCase();
  if (s.startsWith("sem") || s.startsWith("week")) return "weekly";
  if (s.startsWith("mens") || s.startsWith("month")) return "monthly";
  return "daily";
}
function normDate(v: any): string {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  if (typeof v === "number") {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  return "";
}

export function ExcelReport() {
  const [fileName, setFileName] = useState<string>("");
  const [rows, setRows] = useState<Row[]>([]);
  const [itemFilter, setItemFilter] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const raw: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });
      const mapped: Row[] = raw.map((r) => {
        const lower: Record<string, any> = {};
        Object.keys(r).forEach((k) => (lower[k.toLowerCase().trim()] = r[k]));
        return {
          collection_date: normDate(lower["data"] ?? lower["date"]),
          item_name: String(lower["item"] ?? lower["item_name"] ?? lower["nome"] ?? "").trim(),
          weight_kg: parseFloat(String(lower["peso"] ?? lower["peso (kg)"] ?? lower["weight"] ?? 0).replace(",", ".")) || 0,
          period: normPeriod(lower["periodo"] ?? lower["período"] ?? lower["period"]),
          notes: String(lower["observacoes"] ?? lower["observações"] ?? lower["notes"] ?? "") || null,
        };
      }).filter((r) => r.item_name && r.collection_date);
      setRows(mapped);
      setFileName(file.name);
      setItemFilter("all"); setFrom(""); setTo("");
      toast.success(`${mapped.length} linhas carregadas de ${file.name}`);
    } catch (err: any) {
      toast.error("Erro ao ler planilha: " + err.message);
    }
  }

  const allItems = useMemo(() => Array.from(new Set(rows.map((r) => r.item_name))).sort(), [rows]);

  const filtered = useMemo(() => rows.filter((r) => {
    if (itemFilter !== "all" && r.item_name !== itemFilter) return false;
    if (from && r.collection_date < from) return false;
    if (to && r.collection_date > to) return false;
    return true;
  }), [rows, itemFilter, from, to]);

  const total = filtered.reduce((s, r) => s + r.weight_kg, 0);

  const byItem = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach((r) => m.set(r.item_name, (m.get(r.item_name) || 0) + r.weight_kg));
    return Array.from(m.entries())
      .map(([name, kg]) => ({ name, kg: Number(kg.toFixed(3)) }))
      .sort((a, b) => b.kg - a.kg);
  }, [filtered]);

  const byDate = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach((r) => m.set(r.collection_date, (m.get(r.collection_date) || 0) + r.weight_kg));
    return Array.from(m.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, kg]) => ({ date: date.slice(5), kg: Number(kg.toFixed(3)) }));
  }, [filtered]);

  const byMonth = useMemo(() => {
    const m = new Map<string, number>();
    filtered.forEach((r) => m.set(r.collection_date.slice(0, 7), (m.get(r.collection_date.slice(0, 7)) || 0) + r.weight_kg));
    return Array.from(m.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([month, kg]) => ({ month, kg: Number(kg.toFixed(3)) }));
  }, [filtered]);

  function exportReport() {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filtered.map((r) => ({
      Data: r.collection_date, Item: r.item_name, "Peso (kg)": r.weight_kg, Periodo: r.period, Observacoes: r.notes || "",
    }))), "Registros");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(byItem.map((r) => ({ Item: r.name, "Total (kg)": r.kg }))), "Total por item");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(byMonth.map((r) => ({ Mes: r.month, "Total (kg)": r.kg }))), "Total por mês");
    XLSX.writeFile(wb, `relatorio-${fileName.replace(/\.[^.]+$/, "")}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  return (
    <div className="grid gap-4">
      <Card className="p-6" style={{ boxShadow: "var(--shadow-soft)" }}>
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-primary" /> Relatório a partir de planilha Excel
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Envie um arquivo <code>.xlsx</code>/<code>.csv</code> com colunas <code>data</code>, <code>item</code>, <code>peso</code>, <code>periodo</code> e <code>observacoes</code>. A análise é feita localmente, sem salvar no sistema.
        </p>
        <Input type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} />
        {fileName && <p className="text-xs text-muted-foreground mt-2">Arquivo: <strong>{fileName}</strong> — {rows.length} linhas válidas</p>}
      </Card>

      {rows.length > 0 && (
        <>
          <Card className="p-6">
            <h4 className="font-semibold mb-3 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-primary" /> Filtros</h4>
            <div className="grid gap-3 md:grid-cols-4">
              <div>
                <Label>Item</Label>
                <Select value={itemFilter} onValueChange={setItemFilter}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {allItems.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>De</Label>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label>Até</Label>
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div className="flex items-end">
                <Button onClick={exportReport} className="w-full">
                  <Download className="w-4 h-4 mr-2" /> Exportar Excel
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-4">
              <p className="text-sm text-muted-foreground">Registros</p>
              <p className="text-3xl font-bold">{filtered.length}</p>
            </Card>
            <Card className="p-4">
              <p className="text-sm text-muted-foreground">Peso total</p>
              <p className="text-3xl font-bold text-primary">{formatWeight(total)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-sm text-muted-foreground">Itens diferentes</p>
              <p className="text-3xl font-bold">{byItem.length}</p>
            </Card>
          </div>

          <Card className="p-6">
            <h4 className="font-semibold mb-3">Evolução por data</h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={byDate}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="kg" stroke="var(--primary)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-6">
              <h4 className="font-semibold mb-3">Total por item</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byItem} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="kg" fill="var(--accent)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-6">
              <h4 className="font-semibold mb-3">Participação por item (%)</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byItem} dataKey="kg" nameKey="name" outerRadius={90} label={(e: any) => e.name}>
                      {byItem.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card className="p-6">
            <h4 className="font-semibold mb-3">Mensal</h4>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="kg" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}