export function formatWeight(kg: number): string {
  const n = Number(kg) || 0;
  if (n === 0) return "0 g";
  if (Math.abs(n) < 1) {
    const g = Math.round(n * 1000);
    return `${g.toLocaleString("pt-BR")} g`;
  }
  // Brazilian format: comma as decimal, up to 2 decimals, no trailing zeros
  const formatted = n.toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${formatted} kg`;
}