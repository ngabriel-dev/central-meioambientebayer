export const ITEM_CATEGORIES = [
  "Pilha",
  "Medicamentos",
  "Esponjas",
  "Aerosol",
  "Cápsulas de café",
  "Tampas de garrafas",
  "Eletrônicos",
  "Adubo",
  "Coleta Restaurante",
  "Lixo Orgânico",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

// Emoji visual por item. Usado em selects, listas e dashboards.
const EMOJI_MAP: Record<string, string> = {
  "pilha": "🔋",
  "medicamento": "💊",
  "esponja": "🧽",
  "aerosol": "🧴",
  "cápsula": "☕",
  "capsula": "☕",
  "café": "☕",
  "cafe": "☕",
  "tampa": "🧢",
  "eletrônico": "🔌",
  "eletronico": "🔌",
  "adubo": "🌱",
  "restaurante": "🍽️",
  "orgânico": "🍎",
  "organico": "🍎",
  "lixo": "🗑️",
};

export function itemEmoji(name: string): string {
  const n = (name || "").toLowerCase();
  for (const k of Object.keys(EMOJI_MAP)) {
    if (n.includes(k)) return EMOJI_MAP[k];
  }
  return "📦";
}

export function itemWithEmoji(name: string): string {
  return `${itemEmoji(name)} ${name}`;
}