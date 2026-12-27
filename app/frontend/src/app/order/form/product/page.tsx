import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";

import { SearchField } from "@/components/search-field/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductList } from "@/features/orders/components/product-list";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { frequentProductIdsFor } from "@/features/orders/lib/client-history";
import { orderFormPath, useOrderForm } from "@/features/orders/state/order-form-context";
import type { Product } from "@/features/products/api/product.schema";
import { matchesSearch } from "@/utils/search";

export default function OrderProductPage() {
  const navigate = useNavigate();
  const { orderId, localName, lines } = useOrderForm();
  const [search, setSearch] = useState("");

  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  if (localName === null) return <Navigate to={orderFormPath(orderId)} replace />;

  const products = productsQuery.data?.products ?? [];
  const isSearching = search.trim() !== "";
  const matches = products
    .filter((product) => matchesSearch(search, product.name))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  const frequent = frequentProductIdsFor(localName, ordersQuery.data?.orders ?? [])
    .map((id) => products.find((product) => product.id === id))
    .filter((product) => product !== undefined);

  const openProduct = (product: Product) =>
    navigate(`${orderFormPath(orderId)}/product/${product.id}`, { state: { fromCatalog: true } });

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
            title={`${localName} pide seguido`}
            products={frequent}
            lines={lines}
            onSelect={openProduct}
          />
        )}
        <ProductList
          title={isSearching ? undefined : "Todos los productos"}
          products={matches}
          lines={lines}
          onSelect={openProduct}
        />
        {isSearching && matches.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">Nada coincide con "{search}"</p>
        )}
      </div>
    </div>
  );
}
