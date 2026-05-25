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
  "Lixo comum",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];