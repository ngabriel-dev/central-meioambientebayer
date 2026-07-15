import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { LayoutDashboard, Image as ImageIcon, Download } from "lucide-react";
import { type Collection, getSignedUrl } from "@/lib/collections";
import { ITEM_CATEGORIES, itemEmoji } from "@/lib/item-categories";
import { formatWeight } from "@/lib/format-weight";
import { formatDateBR } from "@/lib/format-date";
import { isOrganico, useAduboRatio } from "@/lib/adubo";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import * as XLSX from "xlsx";
import { toast } from "sonner";

function groupByKey<T>(arr: T[], keyFn: (x: T) => string) {
  const m = new Map<string, number>();
  arr.forEach((x: any) => m.set(keyFn(x), (m.get(keyFn(x)) || 0) + Number(x.weight_kg)));
  return Array.from(m.entries()).map(([k, v]) => ({ key: k, kg: Number(v.toFixed(3)) }));
}

function isoWeek(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  const target = new Date(d.valueOf());
  const day = (d.getDay() + 6) % 7;
  target.setDate(target.getDate() - day + 3);
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const week = 1 + Math.round(((target.getTime() - firstThursday.getTime()) / 86400000 - 3) / 7);
  return `${target.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

function PhotoGallery({ paths }: { paths: string[] }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    Promise.all(paths.map(getSignedUrl)).then(setUrls).catch(() => {});
  }, [paths.join("|")]);
  if (!paths.length) {
    return <p className="text-sm text-muted-foreground">Nenhuma foto registrada para este item.</p>;
  }
  return (
    <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
      {urls.map((u, i) => (
        <Dialog key={i}>
          <DialogTrigger asChild>
            <img src={u} alt={`Foto ${i + 1}`} className="w-full aspect-square object-cover rounded border cursor-pointer hover:opacity-80 transition" />
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogTitle className="sr-only">Foto {i + 1}</DialogTitle>
            <img src={u} alt={`Foto ${i + 1}`} className="w-full rounded" />
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}

export function Dashboards({ items }: { items: Collection[] }) {
  const { ratio: ADUBO_RATIO } = useAduboRatio();
  const availableItems = useMemo(() => {
    const set = new Set<string>(ITEM_CATEGORIES);
    items.forEach((c) => set.add(c.item_name));
    return Array.from(set).sort();
  }, [items]);

  const [selected, setSelected] = useState<string>(availableItems[0] || ITEM_CATEGORIES[0]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const itemData = useMemo(
    () => items.filter((c) => {
      if (c.item_name !== selected) return false;
      if (from && c.collection_date < from) return false;
      if (to && c.collection_date > to) return false;
      return true;
    }),
    [items, selected, from, to]
  );

  const total = itemData.reduce((s, c) => s + Number(c.weight_kg), 0);
  const records = itemData.length;
  const avg = records ? total / records : 0;
  // itemData vem de "items" ordenado por data desc → primeiro = mais recente.
  const lastEntry = itemData[0];
  const biggestEntry = useMemo(
    () => itemData.reduce<Collection | undefined>(
      (best, c) => (!best || Number(c.weight_kg) > Number(best.weight_kg) ? c : best),
      undefined,
    ),
    [itemData]
  );
  const showAdubo = isOrganico(selected);
  const totalAdubo = total * ADUBO_RATIO;
  const avgAdubo = avg * ADUBO_RATIO;

  const daily = useMemo(
    () => groupByKey(itemData, (c) => c.collection_date).sort((a, b) => a.key.localeCompare(b.key)).map((r) => ({ ...r, key: r.key.slice(5) })),
    [itemData]
  );
  const weekly = useMemo(
    () => groupByKey(itemData, (c) => isoWeek(c.collection_date)).sort((a, b) => a.key.localeCompare(b.key)),
    [itemData]
  );
  const monthly = useMemo(
    () => groupByKey(itemData, (c) => c.collection_date.slice(0, 7)).sort((a, b) => a.key.localeCompare(b.key)),
    [itemData]
  );

  const allPhotos = useMemo(() => itemData.flatMap((c) => c.photo_urls || []), [itemData]);

  function downloadReport() {
    if (!itemData.length) {
      toast.error("Nenhum registro no período selecionado.");
      return;
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemData.map((c) => ({
      Data: c.collection_date,
      Item: c.item_name,
      "Peso (kg)": Number(c.weight_kg),
      Periodo: c.period,
      Observacoes: c.notes || "",
      Fotos: (c.photo_urls || []).length,
    }))), "Registros");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(daily.map((r) => ({ Dia: r.key, "Total (kg)": r.kg }))), "Diário");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(weekly.map((r) => ({ Semana: r.key, "Total (kg)": r.kg }))), "Semanal");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(monthly.map((r) => ({ Mes: r.key, "Total (kg)": r.kg }))), "Mensal");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{
      Item: selected,
      "Período de": from || itemData[itemData.length - 1]?.collection_date || "",
      "Período até": to || itemData[0]?.collection_date || "",
      Registros: records,
      "Peso total (kg)": Number(total.toFixed(3)),
      "Média por coleta (kg)": Number(avg.toFixed(3)),
      ...(showAdubo ? {
        "Adubo total estimado (kg)": Number(totalAdubo.toFixed(3)),
        "Adubo médio por coleta (kg)": Number(avgAdubo.toFixed(3)),
        "Fator de conversão": `${(ADUBO_RATIO * 100).toFixed(1)}% (50 kg → 27,2 kg)`,
      } : {}),
    }]), "Resumo");
    const safe = selected.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    XLSX.writeFile(wb, `dashboard-${safe}-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success("Relatório exportado.");
  }

  return (
    <div className="grid gap-4">
      <Card className="p-6" style={{ boxShadow: "var(--shadow-soft)" }}>
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <LayoutDashboard className="w-5 h-5 text-primary" /> Dashboard por item
        </h3>
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <Label>Item</Label>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {availableItems.map((n) => (
                  <SelectItem key={n} value={n}>{itemEmoji(n)} {n}</SelectItem>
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
            <Button onClick={downloadReport} className="w-full">
              <Download className="w-4 h-4 mr-2" /> Baixar relatório
            </Button>
          </div>
        </div>
        {(from || to) && (
          <p className="text-xs text-muted-foreground mt-2">
            Filtro ativo: {from || "início"} até {to || "hoje"} •{" "}
            <button className="underline" onClick={() => { setFrom(""); setTo(""); }}>limpar</button>
          </p>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Peso total</p>
          <p className="text-2xl font-bold text-primary">{formatWeight(total)}</p>
          {showAdubo && (
            <p className="text-xs mt-1" style={{ color: "#7B4A2D" }}>
              🌱 Adubo: <span className="font-semibold">{formatWeight(totalAdubo)}</span>
            </p>
          )}
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Registros</p>
          <p className="text-2xl font-bold">{records}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Média por coleta</p>
          <p className="text-2xl font-bold">{formatWeight(avg)}</p>
          {showAdubo && (
            <p className="text-xs mt-1" style={{ color: "#7B4A2D" }}>
              🌱 Adubo médio: <span className="font-semibold">{formatWeight(avgAdubo)}</span>
            </p>
          )}
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Última coleta</p>
          <p className="text-2xl font-bold">{formatDateBR(lastEntry?.collection_date)}</p>
        </Card>
      </div>

      {itemData.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">Média por coleta</p>
            <p className="text-xl font-bold text-primary">{formatWeight(avg)}</p>
            <p className="text-xs text-muted-foreground mt-1">{records} registro(s)</p>
          </Card>
          {lastEntry && (
            <Card className="p-4">
              <p className="text-sm text-muted-foreground">Última coleta</p>
              <p className="text-xl font-bold">{formatWeight(Number(lastEntry.weight_kg))}</p>
              <p className="text-xs text-muted-foreground">{formatDateBR(lastEntry.collection_date)}</p>
              {lastEntry.notes && <p className="text-xs mt-1 italic">"{lastEntry.notes}"</p>}
            </Card>
          )}
          {biggestEntry && (
            <Card className="p-4">
              <p className="text-sm text-muted-foreground">Maior coleta</p>
              <p className="text-xl font-bold text-accent-foreground">{formatWeight(Number(biggestEntry.weight_kg))}</p>
              <p className="text-xs text-muted-foreground">{formatDateBR(biggestEntry.collection_date)}</p>
              {biggestEntry.notes && <p className="text-xs mt-1 italic">"{biggestEntry.notes}"</p>}
            </Card>
          )}
        </div>
      )}

      <Card className="p-6">
        <h4 className="font-semibold mb-3">Diário (kg por dia)</h4>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="key" tick={{ fontSize: 11 }} />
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
          <h4 className="font-semibold mb-3">Semanal</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="key" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="kg" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-6">
          <h4 className="font-semibold mb-3">Mensal</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="key" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="kg" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h4 className="font-semibold mb-3 flex items-center gap-2">
          <ImageIcon className="w-4 h-4" /> Galeria de fotos
          <Badge variant="secondary">{allPhotos.length}</Badge>
        </h4>
        <PhotoGallery paths={allPhotos} />
      </Card>
    </div>
  );
}