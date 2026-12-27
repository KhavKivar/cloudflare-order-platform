import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";

import { SearchField } from "@/components/search-field/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { frequentProductIdsFor } from "@/features/orders/lib/client-history";
import { useNewOrderStore } from "@/features/orders/state/use-new-order";
import type { Product } from "@/features/products/api/product.schema";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

export default function NewOrderProductPage() {
  const navigate = useNavigate();
  const client = useNewOrderStore((state) => state.client);
  const [search, setSearch] = useState("");

  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  if (!client) return <Navigate to="/order/new" replace />;

  const products = productsQuery.data?.products ?? [];
  const isSearching = search.trim() !== "";
  const matches = products
    .filter((product) => matchesSearch(search, product.name))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  const frequent = frequentProductIdsFor(client, ordersQuery.data?.orders ?? [])
    .map((id) => products.find((product) => product.id === id))
    .filter((product) => product !== undefined);

  const openProduct = (product: Product) =>
    navigate(`/order/new/product/${product.id}`, { state: { fromCatalog: true } });

  return (
    <div>
      <div className="sticky top-16 z-30 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl">
          <SearchField value={search} onChange={setSearch} placeholder="Buscar producto…" />
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-8">
        {productsQuery.isPending &&
          [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="mt-3 h-16 w-full rounded-2xl" />)}
        {productsQuery.error && (
          <p className="mt-10 text-center text-muted-foreground">
            No se pudieron cargar los productos. Revisa la conexión.
          </p>
        )}
        {!isSearching && (
          <ProductList
            title={`${client.localName} pide seguido`}
            products={frequent}
            onSelect={openProduct}
          />
        )}
        <ProductList
          title={isSearching ? undefined : "Todos los productos"}
          products={matches}
          onSelect={openProduct}
        />
        {isSearching && matches.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">Nada coincide con "{search}"</p>
        )}
      </div>
    </div>
  );
}

function ProductList({
  title,
  products,
  onSelect,
}: {
  title?: string;
  products: Product[];
  onSelect: (product: Product) => void;
}) {
  const lines = useNewOrderStore((state) => state.lines);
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
