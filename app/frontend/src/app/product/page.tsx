import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { FloatingAction } from "@/components/floating-action";
import { SearchField } from "@/components/search-field/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/features/orders/config/constants";
import { getProducts } from "@/features/products/api/get-products";
import type { Product } from "@/features/products/api/product.schema";
import { CopyProductsDialog } from "@/features/products/components/copy-products-dialog";
import { groupByType, productTypeLabel } from "@/features/products/lib/product-type";
import { formatChileanPeso } from "@/utils/format-currency";
import { matchesSearch } from "@/utils/search";

export default function ProductListPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");

  const { data, isPending, error } = useQuery({
    queryKey: queryKeys.products,
    queryFn: getProducts,
  });
  const products = data?.products ?? [];
  const groups = groupByType(
    products.filter((p) => matchesSearch(search, p.name, productTypeLabel(p.type))),
  );

  const openProduct = (product: Product) => {
    // La búsqueda queda en la URL para encontrarla igual al volver.
    setParams(search ? { q: search } : {}, { replace: true });
    navigate(`/product/${product.id}/edit`);
  };

  return (
    <div>
      <div className="sticky top-16 z-30 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl gap-2">
          <div className="min-w-0 flex-1">
            <SearchField value={search} onChange={setSearch} placeholder="Nombre o tipo…" />
          </div>
          {products.length > 0 && <CopyProductsDialog products={products} />}
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 pb-24">
        {isPending && (
          <div className="mt-4 flex flex-col gap-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {error && !data && (
          <div className="mt-4 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
            <p className="font-bold text-destructive">No se pudieron cargar los productos</p>
            <p className="mt-1 text-sm text-destructive/70">Revisa la conexión e intenta de nuevo.</p>
          </div>
        )}

        {data && groups.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">
            {search ? `Nada coincide con "${search}"` : "Todavía no hay productos"}
          </p>
        )}

        {groups.map((group) => (
          <section key={group.type} className="mt-4">
            <h2 className="mb-2 flex justify-between px-1 text-sm font-bold text-muted-foreground">
              {group.label}
              <span className="font-normal tabular-nums">{group.items.length}</span>
            </h2>
            <div className="divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card">
              {group.items.map((product) => (
                <ProductRow key={product.id} product={product} onClick={() => openProduct(product)} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <FloatingAction label="Nuevo producto" onClick={() => navigate("/product/new")} />
    </div>
  );
}

function ProductRow({ product, onClick }: { product: Product; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-muted/60 touch-manipulation"
    >
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold leading-snug">{product.name}</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {product.sizeMl && `${product.sizeMl} ml · `}caja de {product.batchSize}
        </span>
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block font-bold">{formatChileanPeso(product.sellPriceClient)}</span>
        <span className="text-sm text-muted-foreground">
          costo {formatChileanPeso(product.buyPriceSupplier)}
        </span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground/40" />
    </button>
  );
}
