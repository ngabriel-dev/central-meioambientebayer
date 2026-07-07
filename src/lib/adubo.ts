// Conversão de lixo orgânico (coleta do restaurante) em adubo.
// Referência do usuário: 50 kg de lixo orgânico geram 27,2 kg de adubo.
export const ADUBO_RATIO = 27.2 / 50; // 0.544 (54,4%)

export function isOrganico(itemName: string): boolean {
  const n = (itemName || "").toLowerCase();
  return n.includes("restaurante") || n.includes("orgânic") || n.includes("organic");
}

export function computeAdubo(itemName: string, weightKg: number): number {
  if (!isOrganico(itemName)) return 0;
  return Number(weightKg) * ADUBO_RATIO;
}