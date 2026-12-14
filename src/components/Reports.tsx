import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, BarChart3 } from "lucide-react";
import { type Collection } from "@/lib/collections";
import { formatWeight } from "@/lib/format-weight";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useBIParam } from "@/lib/bi-search";
import { BISelect } from "./BIControls";
import { MovementReports } from "./MovementReports";

type Period = "daily" | "weekly" | "monthly" | "all";

export function Reports({ items }: { items: Collection[] }) {
  const [source, setSource] = useBIParam("reportSource", "coletas");
  const current = ["saidas", "incineracao", "coprocessamento"].includes(source) ? source : "coletas";
  return <div className="space-y-4">
    <Card className="p-6">
      <h2 className="text-xl font-semibold mb-3">Gerador de relatórios</h2>
      <BISelect label="Fonte do relatório" value={current} onChange={setSource} options={[
        {value:"coletas",label:"Coleta Bayeco"},
        {value:"saidas",label:"Saídas MTR"},
        {value:"incineracao",label:"Incineração — químicos e materiais"},
        {value:"coprocessamento",label:"Coprocessamento — químicos e materiais"},
      ]}/>
    </Card>
    {current === "coletas" ? <CollectionReports items={items}/> : <MovementReports key={current} source={current === "saidas" ? "saidas" : current === "incineracao" ? "incineracao" : "coprocessamento"}/>}
  </div>;
}

function CollectionReports({ items }: { items: Collection[] }) {
  const [period, setPeriod] = useState<Period>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [itemFilter, setItemFilter] = useState<string>("all");

  const allItems = useMemo(
    () => Array.from(new Set(items.map((c) => c.item_name))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((c) => {
      if (period !== "all" && c.period !== period) return false;
      if (from && c.collection_date < from) return false;
      if (to && c.collection_date > to) return false;
      if (itemFilter !== "all" && c.item_name !== itemFilter) return false;
      return true;
    });
  }, [items, period, from, to, itemFilter]);

  const total = filtered.reduce((s, c) => s + Number(c.weight_kg), 0);

  const byItem = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => map.set(c.item_name, (map.get(c.item_name) || 0) + Number(c.weight_kg)));
    return Array.from(map.entries())
      .map(([name, kg]) => ({ name, kg: Number(kg.toFixed(3)) }))
      .sort((a, b) => b.kg - a.kg)
      .slice(0, 10);
  }, [filtered]);

  const byDate = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => map.set(c.collection_date, (map.get(c.collection_date) || 0) + Number(c.weight_kg)));
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, kg]) => ({ date: date.slice(5), kg: Number(kg.toFixed(3)) }));
  }, [filtered]);

  function exportExcel() {
    const rows = filtered.map((c) => ({
      Data: c.collection_date,
      Item: c.item_name,
      "Peso (kg)": Number(c.weight_kg),
      Periodo: c.period,
      Observacoes: c.notes || "",
    }));
    const summary = byItem.map((r) => ({ Item: r.name, "Total (kg)": r.kg }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Registros");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Resumo por item");
    XLSX.writeFile(wb, `relatorio-coletas-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  return (
    <div className="grid gap-4">
      <Card className="p-6" style={{ boxShadow: "var(--shadow-soft)" }}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" /> Filtros do relatório
        </h3>
        <div className="grid gap-3 md:grid-cols-5">
          <div>
            <Label>Período</Label>
            <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="daily">Diário</SelectItem>
                <SelectItem value="weekly">Semanal</SelectItem>
                <SelectItem value="monthly">Mensal</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Item</Label>
            <Select value={itemFilter} onValueChange={setItemFilter}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {allItems.map((n) => (
                  <SelectItem key={n} value={n}>{n}</SelectItem>
                ))}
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
            <Button onClick={exportExcel} className="w-full">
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
        <h4 className="font-semibold mb-3">Peso por data</h4>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byDate}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="kg" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-6">
        <h4 className="font-semibold mb-3">Top itens (kg)</h4>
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
    </div>
  );
}