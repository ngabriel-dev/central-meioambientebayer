export function formatWeight(kg: number): string {
  const n = Number(kg) || 0;
  if (n === 0) return "0 g";
  if (Math.abs(n) < 1) return `${Math.round(n * 1000)} g`;
  return `${n.toFixed(3)} kg`;
}