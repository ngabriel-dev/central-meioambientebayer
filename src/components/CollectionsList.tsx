import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Image as ImageIcon } from "lucide-react";
import { type Collection, deleteCollection, getSignedUrl } from "@/lib/collections";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { formatWeight } from "@/lib/format-weight";
import { formatDateBR } from "@/lib/format-date";
import { itemEmoji } from "@/lib/item-categories";
import { computeAdubo, isOrganico, useAduboRatio } from "@/lib/adubo";

const periodLabel = { daily: "Diário", weekly: "Semanal", monthly: "Mensal" } as const;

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
            <img src={u} alt={`Foto ${i + 1}`} className="w-16 h-16 object-cover rounded border cursor-pointer" />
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

export function CollectionsList({ items, onChange, canDelete = true }: { items: Collection[]; onChange: () => void; canDelete?: boolean }) {
  const { ratio } = useAduboRatio();
  async function handleDelete(c: Collection) {
    if (!confirm("Excluir este registro?")) return;
    try {
      await deleteCollection(c.id, c.photo_urls);
      toast.success("Excluído");
      onChange();
    } catch (e: any) { toast.error(e.message); }
  }

  if (!items.length) {
    return (
      <Card className="p-8 text-center text-muted-foreground">
        Nenhum registro ainda. Adicione o primeiro acima.
      </Card>
    );
  }

  return (
    <div className="grid gap-3">
      {items.map((c) => (
        <Card key={c.id} className="p-4 flex justify-between items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-semibold">{itemEmoji(c.item_name)} {c.item_name}</h4>
              <Badge variant="secondary">{periodLabel[c.period]}</Badge>
              <span className="text-sm text-muted-foreground">
                {formatDateBR(c.collection_date)}
              </span>
            </div>
            <p className="text-2xl font-bold text-primary mt-1">{formatWeight(Number(c.weight_kg))}</p>
            {isOrganico(c.item_name) && (
              <p className="text-xs mt-0.5" style={{ color: "#7B4A2D" }}>
                🌱 Adubo estimado: <span className="font-semibold">{formatWeight(computeAdubo(c.item_name, Number(c.weight_kg), ratio))}</span>
              </p>
            )}
            {c.notes && <p className="text-sm text-muted-foreground mt-1">{c.notes}</p>}
            {c.photo_urls.length > 0 && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                <ImageIcon className="w-3 h-3" /> {c.photo_urls.length} foto(s)
              </div>
            )}
            <PhotoThumbs paths={c.photo_urls} />
          </div>
          {canDelete && (
            <Button variant="ghost" size="icon" onClick={() => handleDelete(c)}>
              <Trash2 className="w-4 h-4 text-destructive" />
            </Button>
          )}
        </Card>
      ))}
    </div>
  );
}