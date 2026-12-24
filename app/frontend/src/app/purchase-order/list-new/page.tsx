import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";

import { FloatingAction } from "@/components/floating-action";
import { ListCard, ListRow } from "@/components/list-row";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { productCount, shortDate } from "@/features/orders/lib/order-status";
import { purchaseOrderListQuery } from "@/features/purchase-orders/config/list-query";
import { PURCHASE_ORDER_STATUS } from "@/features/purchase-orders/config/status";
import { formatChileanPeso } from "@/utils/format-currency";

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
        <ListCard>
          {orders.map((order) => (
            <ListRow
              key={order.purchaseOrderId}
              title={`Orden #${order.purchaseOrderId}`}
              detail={`${shortDate(order.createdAt)} · ${productCount(new Set(order.lines.map((line) => line.productId)).size)}`}
              amount={formatChileanPeso(
                order.lines.reduce((sum, line) => sum + line.buyPriceSupplier * line.quantity, 0),
              )}
              badge={PURCHASE_ORDER_STATUS[order.status]}
              onClick={() => navigate(`/purchase-order/${order.purchaseOrderId}`)}
            />
          ))}
        </ListCard>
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
