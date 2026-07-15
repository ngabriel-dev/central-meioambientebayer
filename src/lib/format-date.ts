// Formata uma string ISO de data (YYYY-MM-DD) para o padrão brasileiro
// SEM aplicar deslocamento de fuso — evita que "2026-07-14" apareça como 13/07.
export function formatDateBR(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const s = String(dateStr).slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return s;
  return `${m[3]}/${m[2]}/${m[1]}`;
}