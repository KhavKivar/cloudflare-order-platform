import { Store } from "lucide-react";
import { useState } from "react";

import { SearchField } from "@/components/search-field/search-field";
import type { Client } from "@/features/client/api/client.schema";
import { QuantityStepper } from "@/features/orders/components/quantity-stepper";
import type { NewOrderLine } from "@/features/orders/state/use-new-order";
import type { Product } from "@/features/products/api/product.schema";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

type Props = {
  client: Client;
  products: Product[];
  frequentProductIds: number[];
  lines: NewOrderLine[];
  onChangeClient: () => void;
  onQuantityChange: (product: Product, quantity: number) => void;
};

export function NewOrderProductsStep({
  client,
  products,
  frequentProductIds,
  lines,
  onChangeClient,
  onQuantityChange,
}: Props) {
  const [search, setSearch] = useState("");
  const isSearching = search.trim() !== "";
  const frequent = frequentProductIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product) => product !== undefined);
  const matches = products
    .filter((product) => matchesSearch(search, product.name))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  const renderList = (title: string | undefined, list: Product[]) =>
    list.length > 0 && (
      <ProductList title={title} products={list} lines={lines} onQuantityChange={onQuantityChange} />
    );

  return (
    <div>
      <div className="mx-auto max-w-2xl px-4 pt-3">
        <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-3 pl-4">
          <Store className="h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Pedido para</p>
            <p className="break-words font-bold leading-snug">{client.localName}</p>
          </div>
          <button
            type="button"
            onClick={onChangeClient}
            className="h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-primary active:bg-primary/10"
          >
            Cambiar
          </button>
        </div>
      </div>

      <div className="sticky top-16 z-30 mt-3 border-b border-border/40 bg-background/95 px-4 py-2 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl">
          <SearchField value={search} onChange={setSearch} placeholder="Buscar producto…" />
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-8">
        {!isSearching && renderList("Pide seguido", frequent)}
        {renderList(isSearching ? undefined : "Todos los productos", matches)}
        {matches.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">Nada coincide con "{search}"</p>
        )}
      </div>
    </div>
  );
}

function ProductList({
  title,
  products,
  lines,
  onQuantityChange,
}: {
  title?: string;
  products: Product[];
  lines: NewOrderLine[];
  onQuantityChange: (product: Product, quantity: number) => void;
}) {
  return (
    <section className="mt-4">
      {title && <h3 className="mb-2 px-1 text-sm font-bold text-muted-foreground">{title}</h3>}
      <div className="divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card">
        {products.map((product) => {
          const line = lines.find((l) => l.productId === product.id);
          return (
            <div
              key={product.id}
              className={cn("flex min-h-16 items-center gap-3 py-2.5 pr-2.5 pl-4", line && "bg-primary/5")}
            >
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold leading-snug">{product.name}</p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatChileanPeso(line?.pricePerUnit ?? product.sellPriceClient)}
                </p>
              </div>
              <QuantityStepper
                quantity={line?.quantity ?? 0}
                onChange={(quantity) => onQuantityChange(product, quantity)}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
