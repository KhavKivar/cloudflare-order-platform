import { useInfiniteQuery } from "@tanstack/react-query";
import { Copy, Pencil } from "lucide-react";
import { useNavigate } from "react-router";

import { CardActions } from "@/components/card-actions";
import { FloatingAction } from "@/components/floating-action";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { productCount, shortDate } from "@/features/orders/lib/order-status";
import { SupplierLines } from "@/features/purchase-orders/components/supplier-lines";
import { purchaseOrderListQuery } from "@/features/purchase-orders/config/list-query";
import { PURCHASE_ORDER_STATUS } from "@/features/purchase-orders/config/status";
import {
  copySupplierList,
  mergeSupplierLines,
  supplierTotal,
} from "@/features/purchase-orders/lib/supplier-list";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

const PREVIEW_LINES = 5;

export default function PurchaseOrderListNewPage() {
  const navigate = useNavigate();
  const { data, error, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteQuery(purchaseOrderListQuery);

  if (!data) {
    return <PageStatus errorMessage={error && "No se pudieron cargar las órdenes"} onRetry={refetch} />;
  }
  const orders = data.pages.flatMap((page) => page.orders);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-20">
      {orders.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">Todavía no hay órdenes de compra</p>
      ) : (
        orders.map((order) => {
          const lines = mergeSupplierLines(order.lines);
          const status = PURCHASE_ORDER_STATUS[order.status];
          const open = () => navigate(`/purchase-order/${order.purchaseOrderId}`);
          return (
            <article
              key={order.purchaseOrderId}
              className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm"
            >
              <button type="button" onClick={open} className="w-full text-left touch-manipulation active:bg-muted/60">
                <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
                  <div>
                    <p className="text-lg font-black leading-snug">Orden #{order.purchaseOrderId}</p>
                    <p className="text-sm text-muted-foreground">
                      {shortDate(order.createdAt)} · {productCount(lines.length)}
                    </p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", status.className)}>
                    {status.label}
                  </span>
                </div>
                <SupplierLines lines={lines.slice(0, PREVIEW_LINES)} />
                {lines.length > PREVIEW_LINES && (
                  <p className="px-4 py-2 text-sm font-bold text-muted-foreground">
                    + {productCount(lines.length - PREVIEW_LINES)} más
                  </p>
                )}
                <div className="flex items-baseline justify-between border-t border-border/40 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Total al proveedor</span>
                  <span className="text-xl font-black">{formatChileanPeso(supplierTotal(lines))}</span>
                </div>
              </button>
              <CardActions
                actions={[
                  { label: "Copiar", icon: Copy, onClick: () => copySupplierList(order, lines) },
                  { label: "Abrir y ajustar", icon: Pencil, onClick: open },
                ]}
              />
            </article>
          );
        })
      )}
      {hasNextPage && (
        <Button
          variant="outline"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
          className="h-12 w-full rounded-xl text-base font-bold"
        >
          {isFetchingNextPage ? "Cargando..." : "Ver más antiguas"}
        </Button>
      )}
      <FloatingAction label="Nueva orden" onClick={() => navigate("/purchase-order/new")} />
    </div>
  );
}
