import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { uploadPhotos, type Period } from "@/lib/collections";
import { ITEM_CATEGORIES } from "@/lib/item-categories";
import { Camera, Plus } from "lucide-react";

export function CollectionForm({ onCreated }: { onCreated: () => void }) {
  const [itemName, setItemName] = useState<string>(ITEM_CATEGORIES[0]);
  const [customItem, setCustomItem] = useState("");
  const isOther = itemName === "__other__";
  const [weight, setWeight] = useState("");
  const [period, setPeriod] = useState<Period>("daily");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Não autenticado");
      const finalItem = isOther ? customItem.trim() : itemName;
      if (!finalItem) throw new Error("Informe o item");
      const photo_urls = files.length ? await uploadPhotos(u.user.id, files) : [];
      const { error } = await supabase.from("collections").insert({
        user_id: u.user.id,
        item_name: finalItem,
        weight_kg: parseFloat(weight) || 0,
        period,
        collection_date: date,
        notes: notes || null,
        photo_urls,
      });
      if (error) throw error;
      toast.success("Registro adicionado!");
      setItemName(ITEM_CATEGORIES[0]); setCustomItem(""); setWeight(""); setNotes(""); setFiles([]);
      onCreated();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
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
                <SelectItem key={c} value={c}>{c}</SelectItem>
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
          <Label>Peso (kg)</Label>
          <Input type="number" step="0.001" min="0" value={weight} onChange={(e) => setWeight(e.target.value)} required />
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
        <div>
          <Label className="flex items-center gap-2"><Camera className="w-4 h-4" /> Fotos</Label>
          <Input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} />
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