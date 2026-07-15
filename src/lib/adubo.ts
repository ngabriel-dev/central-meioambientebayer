// Conversão de lixo orgânico (coleta do restaurante) em adubo.
// Referência do usuário: 50 kg de lixo orgânico geram 27,2 kg de adubo.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const DEFAULT_ADUBO_RATIO = 27.2 / 50; // 0.544 (54,4%)

export function isOrganico(itemName: string): boolean {
  const n = (itemName || "").toLowerCase();
  // "Coleta Restaurante" NÃO converte para adubo — apenas itens explicitamente orgânicos.
  return n.includes("orgânic") || n.includes("organic");
}

export function computeAdubo(itemName: string, weightKg: number, ratio: number): number {
  if (!isOrganico(itemName)) return 0;
  return Number(weightKg) * ratio;
}

// Cache em memória para leitura síncrona no formulário/lista.
let cachedRatio: number = DEFAULT_ADUBO_RATIO;
const listeners = new Set<(r: number) => void>();

function setCachedRatio(r: number) {
  cachedRatio = r;
  listeners.forEach((l) => l(r));
}

export function getAduboRatio(): number {
  return cachedRatio;
}

export async function loadAduboRatio(): Promise<number> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "adubo_ratio")
    .maybeSingle();
  if (error) return cachedRatio;
  const v = data?.value;
  const n = typeof v === "number" ? v : parseFloat(String(v));
  if (!Number.isFinite(n) || n <= 0) return cachedRatio;
  setCachedRatio(n);
  return n;
}

export async function saveAduboRatio(ratio: number): Promise<void> {
  if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("Percentual inválido");
  const { data: u } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key: "adubo_ratio", value: ratio as any, updated_by: u.user?.id ?? null }, { onConflict: "key" });
  if (error) throw error;
  setCachedRatio(ratio);
}

export function useAduboRatio(): { ratio: number; loading: boolean; reload: () => Promise<void> } {
  const [ratio, setRatio] = useState<number>(cachedRatio);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    loadAduboRatio()
      .then((r) => { if (active) setRatio(r); })
      .finally(() => { if (active) setLoading(false); });
    const l = (r: number) => setRatio(r);
    listeners.add(l);
    return () => { active = false; listeners.delete(l); };
  }, []);
  return {
    ratio,
    loading,
    reload: async () => { await loadAduboRatio(); },
  };
}