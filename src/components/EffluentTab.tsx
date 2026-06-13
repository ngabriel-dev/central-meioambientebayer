import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Camera, Droplets, Plus, Trash2, X, Image as ImageIcon } from "lucide-react";
import { uploadPhotos } from "@/lib/collections";
import {
  EFFLUENT_POINTS,
  type EffluentPoint,
  type EffluentReading,
  type EffluentTank,
  deleteEffluent,
  fetchEffluent,
} from "@/lib/effluent";
import { getSignedUrl } from "@/lib/collections";

const TANKS: EffluentTank[] = ["B5", "B6"];

function PhotoThumbs({ paths }: { paths: string[] }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    Promise.all(paths.map(getSignedUrl)).then(setUrls).catch(() => {});
  }, [paths]);
  if (!paths.length) return null;
  return (
    <div className="flex gap-2 flex-wrap mt-2">
      {urls.map((u, i) => (
        <Dialog key={i}>
          <DialogTrigger asChild>
            <img src={u} alt={`Foto ${i + 1}`} loading="lazy" decoding="async" className="w-14 h-14 object-cover rounded border cursor-pointer" />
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

function EffluentForm({ onCreated }: { onCreated: () => void }) {
  const [tank, setTank] = useState<EffluentTank>("B5");
  const [point, setPoint] = useState<EffluentPoint>(2);
  const [volume, setVolume] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => { previews.forEach((u) => URL.revokeObjectURL(u)); }, [previews]);

  function addFiles(newOnes: File[]) {
    setFiles((prev) => {
      const map = new Map(prev.map((f) => [`${f.name}-${f.size}`, f]));
      newOnes.forEach((f) => map.set(`${f.name}-${f.size}`, f));
      return Array.from(map.values());
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Não autenticado");
      const vol = parseFloat(String(volume).replace(",", ".")) || 0;
      const pendingFiles = files;
      const pendingTank = tank;
      const pendingPoint = point;
      // limpa o form pra próxima leitura — avança 2 em 2 dentro do tanque
      const nextIdx = EFFLUENT_POINTS.indexOf(point) + 1;
      if (nextIdx < EFFLUENT_POINTS.length) setPoint(EFFLUENT_POINTS[nextIdx]);
      setVolume(""); setNotes(""); setFiles([]);
      setLoading(false);
      const tId = toast.loading(pendingFiles.length ? "Enviando fotos..." : "Salvando...");
      try {
        const photo_urls = pendingFiles.length ? await uploadPhotos(u.user.id, pendingFiles) : [];
        const { error } = await supabase.from("effluent_readings").insert({
          user_id: u.user.id,
          tank: pendingTank,
          point_number: pendingPoint,
          volume_m3: Number(vol.toFixed(3)),
          reading_date: date,
          notes: notes || null,
          photo_urls,
        });
        if (error) throw error;
        toast.success(`Ponto ${pendingTank}-${pendingPoint} registrado!`, { id: tId });
        onCreated();
      } catch (err: any) {
        toast.error(err.message, { id: tId });
      }
    } catch (err: any) {
      toast.error(err.message);
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 border-l-4" style={{ borderLeftColor: "#7B4A2D", boxShadow: "var(--shadow-soft)" }}>
      <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
        <Droplets className="w-5 h-5" style={{ color: "#7B4A2D" }} /> Nova leitura — Efluente (linha marrom)
      </h3>
      <p className="text-xs text-muted-foreground mb-4">Tanques B5 e B6 · 16 pontos cada (2 em 2, até 32) · 32 pontos no total</p>
      <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>Tanque</Label>
          <Select value={tank} onValueChange={(v) => setTank(v as EffluentTank)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TANKS.map((t) => <SelectItem key={t} value={t}>Tanque {t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Ponto (nível)</Label>
          <Select value={String(point)} onValueChange={(v) => setPoint(Number(v) as EffluentPoint)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {EFFLUENT_POINTS.map((p) => <SelectItem key={p} value={String(p)}>Ponto {p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Volume (m³)</Label>
          <Input
            type="number"
            step="0.001"
            min="0"
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            required
            placeholder="Ex: 12.500"
          />
        </div>
        <div>
          <Label>Data</Label>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="md:col-span-2">
          <Label className="flex items-center gap-2"><Camera className="w-4 h-4" /> Fotos ({files.length})</Label>
          <Input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => { addFiles(Array.from(e.target.files || [])); e.target.value = ""; }}
          />
          {files.length > 0 && (
            <div className="grid grid-cols-4 md:grid-cols-6 gap-2 mt-2">
              {files.map((f, i) => (
                <div key={i} className="relative group">
                  <img src={previews[i]} alt={f.name} loading="lazy" decoding="async" className="w-full aspect-square object-cover rounded border" />
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                    className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-90"
                    aria-label="Remover"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="md:col-span-2">
          <Label>Observações</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" disabled={loading} className="w-full md:w-auto" style={{ backgroundColor: "#7B4A2D" }}>
            <Plus className="w-4 h-4 mr-2" />
            {loading ? "Salvando..." : "Adicionar leitura"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function EffluentList({
  items,
  onChange,
  canDelete,
}: {
  items: EffluentReading[];
  onChange: () => void;
  canDelete: boolean;
}) {
  async function handleDelete(r: EffluentReading) {
    if (!confirm("Excluir esta leitura?")) return;
    try {
      await deleteEffluent(r.id, r.photo_urls);
      toast.success("Excluída");
      onChange();
    } catch (e: any) { toast.error(e.message); }
  }

  // Agrupa por tanque > data
  const byTank = useMemo(() => {
    const m: Record<EffluentTank, EffluentReading[]> = { B5: [], B6: [] };
    items.forEach((r) => m[r.tank].push(r));
    return m;
  }, [items]);

  return (
    <Tabs defaultValue="B5">
      <TabsList>
        {TANKS.map((t) => (
          <TabsTrigger key={t} value={t}>Tanque {t} ({byTank[t].length})</TabsTrigger>
        ))}
      </TabsList>
      {TANKS.map((t) => (
        <TabsContent key={t} value={t} className="space-y-3 mt-3">
          {byTank[t].length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">Nenhuma leitura ainda no tanque {t}.</Card>
          ) : (
            byTank[t].map((r) => (
              <Card key={r.id} className="p-4 flex justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge style={{ backgroundColor: "#7B4A2D", color: "white" }}>{r.tank} · Ponto {r.point_number}</Badge>
                    <span className="text-sm text-muted-foreground">
                      {new Date(r.reading_date).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <p className="text-2xl font-bold mt-1" style={{ color: "#7B4A2D" }}>
                    {Number(r.volume_m3).toFixed(3)} m³
                  </p>
                  {r.notes && <p className="text-sm text-muted-foreground mt-1">{r.notes}</p>}
                  {r.photo_urls.length > 0 && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <ImageIcon className="w-3 h-3" /> {r.photo_urls.length} foto(s)
                    </div>
                  )}
                  <PhotoThumbs paths={r.photo_urls} />
                </div>
                {canDelete && (
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(r)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                )}
              </Card>
            ))
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function EffluentTab({ canEdit }: { canEdit: boolean }) {
  const [items, setItems] = useState<EffluentReading[]>([]);
  const reload = useCallback(async () => {
    try { setItems(await fetchEffluent()); } catch (e: any) { toast.error(e.message); }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  return (
    <div className="space-y-4">
      {canEdit && <EffluentForm onCreated={reload} />}
      <EffluentList items={items} onChange={reload} canDelete={canEdit} />
    </div>
  );
}