import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon, Save } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_ADUBO_RATIO, loadAduboRatio, saveAduboRatio } from "@/lib/adubo";

export function Settings() {
  const [percent, setPercent] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadAduboRatio()
      .then((r) => setPercent((r * 100).toFixed(2).replace(".", ",")))
      .finally(() => setLoading(false));
  }, []);

  const parsed = parseFloat(percent.replace(",", ".")) / 100;
  const valid = Number.isFinite(parsed) && parsed > 0 && parsed <= 5;
  const previewInput = 50;
  const previewOutput = valid ? previewInput * parsed : 0;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return toast.error("Informe um percentual válido (ex.: 54,4).");
    setSaving(true);
    try {
      await saveAduboRatio(parsed);
      toast.success("Percentual atualizado!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  function resetDefault() {
    setPercent((DEFAULT_ADUBO_RATIO * 100).toFixed(2).replace(".", ","));
  }

  return (
    <div className="grid gap-4">
      <Card className="p-6" style={{ boxShadow: "var(--shadow-soft)" }}>
        <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-primary" /> Conversão de lixo orgânico em adubo
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Ajuste o percentual usado para estimar quanto adubo é gerado a partir da coleta do restaurante.
          O valor é aplicado automaticamente em todos os novos registros e cálculos.
        </p>
        <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-1">
            <Label htmlFor="percent">Percentual de conversão (%)</Label>
            <Input
              id="percent"
              type="text"
              inputMode="decimal"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
              disabled={loading}
              placeholder="Ex: 54,4"
            />
            <p className="text-xs text-muted-foreground mt-1">Padrão: 54,4% (50 kg → 27,2 kg)</p>
          </div>
          <div className="md:col-span-2 flex items-end gap-3">
            <div className="flex-1 rounded-md border p-3 bg-muted/40">
              <p className="text-xs text-muted-foreground">Prévia</p>
              <p className="text-sm">
                <span className="font-semibold">{previewInput} kg</span> de lixo orgânico →{" "}
                <span className="font-semibold" style={{ color: "#7B4A2D" }}>
                  {previewOutput.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg
                </span>{" "}
                de adubo
              </p>
            </div>
          </div>
          <div className="md:col-span-3 flex flex-wrap gap-2">
            <Button type="submit" disabled={!valid || saving || loading}>
              <Save className="w-4 h-4 mr-2" /> {saving ? "Salvando..." : "Salvar"}
            </Button>
            <Button type="button" variant="outline" onClick={resetDefault} disabled={loading}>
              Restaurar padrão (54,4%)
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}