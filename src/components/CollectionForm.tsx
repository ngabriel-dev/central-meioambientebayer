import { useState, useMemo, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { uploadPhotos, type Period } from "@/lib/collections";
import { ITEM_CATEGORIES, itemEmoji } from "@/lib/item-categories";
import { Camera, Plus, X } from "lucide-react";

export function CollectionForm({ onCreated }: { onCreated: () => void }) {
  const [itemName, setItemName] = useState<string>(ITEM_CATEGORIES[0]);
  const [customItem, setCustomItem] = useState("");
  const isOther = itemName === "__other__";
  const [weight, setWeight] = useState("");
  const [unit, setUnit] = useState<"kg" | "g">("kg");
  const [period, setPeriod] = useState<Period>("daily");
  // Local date (America/Sao_Paulo etc.), avoids UTC shifting the day at night
  const [date, setDate] = useState(() => {
    const d = new Date();
    const off = d.getTimezoneOffset();
    return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  // Create object URLs once per file, revoke on unmount/change — avoids re-creating
  // (and leaking) blob URLs on every keystroke, which causes input lag with photos attached.
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => { previews.forEach((u) => URL.revokeObjectURL(u)); }, [previews]);

  function addFiles(newOnes: File[]) {
    setFiles((prev) => {
      const map = new Map(prev.map((f) => [`${f.name}-${f.size}`, f]));
      newOnes.forEach((f) => map.set(`${f.name}-${f.size}`, f));
      return Array.from(map.values());
    });
  }
  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Não autenticado");
      const finalItem = isOther ? customItem.trim() : itemName;
      if (!finalItem) throw new Error("Informe o item");
      const rawWeight = parseFloat(String(weight).replace(",", ".")) || 0;
      const weightKg = unit === "g" ? rawWeight / 1000 : rawWeight;
      const pendingFiles = files;
      // Reset form immediately so the user can keep registering without waiting on upload
      setItemName(ITEM_CATEGORIES[0]); setCustomItem(""); setWeight(""); setNotes(""); setFiles([]);
      setLoading(false);
      const tId = toast.loading(pendingFiles.length ? "Enviando fotos..." : "Salvando...");
      try {
        const photo_urls = pendingFiles.length ? await uploadPhotos(u.user.id, pendingFiles) : [];
        const { error } = await supabase.from("collections").insert({
          user_id: u.user.id,
          item_name: finalItem,
          weight_kg: Number(weightKg.toFixed(3)),
          period,
          collection_date: date,
          notes: notes || null,
          photo_urls,
        });
        if (error) throw error;
        toast.success("Registro adicionado!", { id: tId });
        onCreated();
      } catch (err: any) {
        toast.error(err.message, { id: tId });
      }
      return;
    } catch (err: any) {
      toast.error(err.message);
      setLoading(false);
    }
  }

  return (
    <Card className="p-6" style={{ boxShadow: "var(--shadow-soft)" }}>
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <Plus className="w-5 h-5 text-primary" /> Novo registro
      </h3>
      <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <Label>Item coletado</Label>
          <Select value={itemName} onValueChange={setItemName}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ITEM_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>{itemEmoji(c)} {c}</SelectItem>
              ))}
              <SelectItem value="__other__">Outro...</SelectItem>
            </SelectContent>
          </Select>
          {isOther && (
            <Input
              className="mt-2"
              value={customItem}
              onChange={(e) => setCustomItem(e.target.value)}
              placeholder="Digite o nome do item"
              required
            />
          )}
        </div>
        <div>
          <Label>Peso</Label>
          <div className="flex gap-2">
            <Input
              type="number"
              step={unit === "kg" ? "0.001" : "1"}
              min="0"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              required
              className="flex-1"
              placeholder={unit === "kg" ? "Ex: 1.250" : "Ex: 1250"}
            />
            <Select value={unit} onValueChange={(v) => setUnit(v as "kg" | "g")}>
              <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="kg">kg</SelectItem>
                <SelectItem value="g">g</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {weight && unit === "g" && (
            <p className="text-xs text-muted-foreground mt-1">
              = {((parseFloat(String(weight).replace(",", ".")) || 0) / 1000).toFixed(3)} kg
            </p>
          )}
        </div>
        <div>
          <Label>Período</Label>
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Diário</SelectItem>
              <SelectItem value="weekly">Semanal</SelectItem>
              <SelectItem value="monthly">Mensal</SelectItem>
            </SelectContent>
          </Select>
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
            onChange={(e) => {
              addFiles(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
          <p className="text-xs text-muted-foreground mt-1">Você pode adicionar várias fotos. Selecione novamente para acrescentar mais.</p>
          {files.length > 0 && (
            <div className="grid grid-cols-4 md:grid-cols-6 gap-2 mt-2">
              {files.map((f, i) => (
                <div key={i} className="relative group">
                  <img src={previews[i]} alt={f.name} loading="lazy" decoding="async" className="w-full aspect-square object-cover rounded border" />
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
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
          <Button type="submit" disabled={loading} className="w-full md:w-auto">
            {loading ? "Salvando..." : "Adicionar registro"}
          </Button>
        </div>
      </form>
    </Card>
  );
}