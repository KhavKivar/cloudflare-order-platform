import type { ProductType } from "@/features/products/api/product.schema";

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  whisky: "Whisky",
  ron: "Ron",
  gin: "Gin",
  tequila: "Tequila",
  vodka: "Vodka",
  licor: "Licor",
  aguardiente: "Aguardiente",
  energy_drink: "Energética",
  otro: "Otro",
};

export const productTypeLabel = (type: string) =>
  (PRODUCT_TYPE_LABELS as Record<string, string>)[type] ?? type;

export const groupByType = <T extends { type: string }>(products: T[]) => {
  const byType = new Map<string, T[]>();
  for (const product of products) {
    byType.set(product.type, [...(byType.get(product.type) ?? []), product]);
  }
  return [...byType]
    .map(([type, items]) => ({ type, label: productTypeLabel(type), items }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
};
