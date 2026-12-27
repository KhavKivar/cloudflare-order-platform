import { ChevronRight } from "lucide-react";

import type { Product } from "@/features/products/api/product.schema";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  title?: string;
  products: Product[];
  // Lo que ya está en el pedido, para marcarlo.
  lines?: { productId: number; quantity: number }[];
  onSelect: (product: Product) => void;
};

export function ProductList({ title, products, lines = [], onSelect }: Props) {
  if (products.length === 0) return null;
  return (
    <section className="mt-4">
      {title && <h2 className="mb-2 px-1 text-sm font-bold text-muted-foreground">{title}</h2>}
      <div className="divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card">
        {products.map((product) => {
          const line = lines.find((l) => l.productId === product.id);
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => onSelect(product)}
              className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-muted/60 touch-manipulation"
            >
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold leading-snug">{product.name}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {formatChileanPeso(product.sellPriceClient)}
                </span>
              </span>
              {line && (
                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary tabular-nums">
                  {line.quantity} en el pedido
                </span>
              )}
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground/40" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
