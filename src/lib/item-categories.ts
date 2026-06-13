export const ITEM_CATEGORIES = [
  "Pilha",
  "Medicamentos",
  "Bulas e Caixas",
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