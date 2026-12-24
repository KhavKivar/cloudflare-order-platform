import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";

import { BottomBar } from "@/components/bottom-bar";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { queryKeys } from "@/features/orders/config/constants";
import { productCount } from "@/features/orders/lib/order-status";
import { getProducts } from "@/features/products/api/get-products";
import { ProductCatalog } from "@/features/products/components/product-catalog";
import { purchaseOrderFns, purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { SURPLUS_CLIENT_NAME } from "@/features/purchase-orders/lib/order-changes";
import {
  addedToSurplus,
  buildProductRows,
  quantityStep,
  surplusQuantity,
  withSurplusQuantity,
} from "@/features/purchase-orders/lib/product-rows";
import { supplierTotal } from "@/features/purchase-orders/lib/supplier-list";
import { NO_DRAFTS, useProductDraftsStore } from "@/features/purchase-orders/state/use-product-drafts";
import { formatChileanPeso } from "@/utils/format-currency";

export default function PurchaseOrderSelectProductPage() {
  const navigate = useNavigate();
  const purchaseOrderId = Number(useParams().id);
  const drafts = useProductDraftsStore((state) => state.drafts[purchaseOrderId]) ?? NO_DRAFTS;
  const { setProduct } = useProductDraftsStore.getState();

  useEffect(
    () => () => useProductDraftsStore.getState().dropEmptyProducts(purchaseOrderId),
    [purchaseOrderId],
  );

  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: getProducts });
  const orderQuery = useQuery({
    queryKey: purchaseOrderKeys.detail(purchaseOrderId),
    queryFn: purchaseOrderFns.detail(purchaseOrderId),
  });

  if (!productsQuery.data || !orderQuery.data) {
    return (
      <PageStatus
        errorMessage={(productsQuery.error || orderQuery.error) && "No se pudo cargar"}
        onRetry={() => {
          productsQuery.refetch();
          orderQuery.refetch();
        }}
      />
    );
  }

  const catalog = productsQuery.data.products;
  const rows = buildProductRows(orderQuery.data.orders, drafts, catalog);
  const rowOf = (id: number) => rows.find(({ productId }) => productId === id);
  const added = rows
    .map((row) => ({ ...row, quantity: addedToSurplus(row) }))
    .filter((row) => row.quantity > 0);

  return (
    // Solo se desliza la lista: el buscador y el botón quedan fijos aunque se abra el teclado.
    <div className="mx-auto -mb-18 flex h-[calc(100dvh-65px)] max-w-lg flex-col md:h-[calc(100dvh-73px)]">
      <ProductCatalog
        intro={
          <>
            Toca <b className="text-foreground">+</b> en lo que quieras comprar de más y escribe cuántos, o
            súmale con los botones de arriba. Queda en el pedido de{" "}
            <b className="text-foreground">{SURPLUS_CLIENT_NAME}</b>.
          </>
        }
        items={catalog.map((product) => {
          const row = rowOf(product.id);
          const quantity = row && surplusQuantity(row);
          const price = formatChileanPeso(row?.buyPriceSupplier ?? product.buyPriceSupplier);
          return {
            product,
            detail: row?.clients.length ? `${price} · En la orden: ${row.quantity}` : price,
            quantity: quantity || drafts.has(product.id) ? quantity : undefined,
            step: quantityStep(product),
          };
        })}
        onChange={(product, quantity) => {
          const row = rowOf(product.id);
          setProduct(
            purchaseOrderId,
            product.id,
            row ? withSurplusQuantity(row, quantity) : { lines: [], extra: quantity },
          );
        }}
      />
      <BottomBar
        label={added.length === 0 ? "Nada agregado" : `Agregas ${productCount(added.length)}`}
        total={supplierTotal(added)}
      >
        <Button onClick={() => navigate(-1)} className="h-12 min-w-36 rounded-xl px-6 text-base font-bold">
          Listo
        </Button>
      </BottomBar>
    </div>
  );
}
