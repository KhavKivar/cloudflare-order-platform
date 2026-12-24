import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router";

import { ListCard, ListRow } from "@/components/list-row";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { isAwaitingPurchase, orderTotal, shortDate } from "@/features/orders/lib/order-status";
import { PURCHASE_ORDER_STATUS } from "@/features/purchase-orders/config/status";
import { purchaseOrderListQuery } from "@/features/purchase-orders/config/list-query";
import { dailyRevenueFromOrders } from "@/features/revenue/lib/daily-revenue";
import { formatChileanPeso } from "@/utils/format-currency";

const countLabel = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export default function HomeNewPage() {
  const navigate = useNavigate();
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });
  const { data: purchaseOrders } = useInfiniteQuery(purchaseOrderListQuery);

  if (!data) {
    return <PageStatus errorMessage={error && "No se pudieron cargar los pedidos"} onRetry={refetch} />;
  }

  const awaiting = data.orders.filter(isAwaitingPurchase);
  const delivered = data.orders.filter((order) => order.status === "delivered");
  const openPurchases = (purchaseOrders?.pages.flatMap((page) => page.orders) ?? []).filter(
    (order) => order.status === "pending",
  );
  const revenue = dailyRevenueFromOrders(data.orders);
  const now = new Date();
  const months = [now, new Date(now.getFullYear(), now.getMonth() - 1, 1)].map((date) => {
    const prefix = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      name: date.toLocaleDateString("es-CL", { month: "long" }),
      profit: revenue
        .filter(({ day }) => day.startsWith(prefix))
        .reduce((sum, item) => sum + item.revenue, 0),
    };
  });

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-4">
      <section className="flex flex-col gap-4 rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
        <div>
          <p className="text-2xl font-black tracking-tight">
            {awaiting.length === 0
              ? "No hay pedidos por comprar"
              : countLabel(awaiting.length, "pedido por comprar", "pedidos por comprar")}
          </p>
          {awaiting.length > 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              Suman {formatChileanPeso(awaiting.reduce((sum, order) => sum + orderTotal(order), 0))}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {awaiting.length > 0 && (
            <Button
              onClick={() => navigate("/purchase-order/new")}
              className="h-12 w-full rounded-xl text-base font-bold"
            >
              Crear orden de compra
            </Button>
          )}
          <Button
            variant={awaiting.length > 0 ? "outline" : "default"}
            onClick={() => navigate("/order/new")}
            className="h-12 w-full gap-2 rounded-xl text-base font-bold"
          >
            <Plus className="size-5" />
            Nuevo pedido
          </Button>
        </div>
      </section>

      {(openPurchases.length > 0 || delivered.length > 0) && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-lg font-black">En curso</h2>
          <ListCard>
            {openPurchases.map((order) => (
              <ListRow
                key={order.purchaseOrderId}
                title={`Orden #${order.purchaseOrderId}`}
                detail={shortDate(order.createdAt)}
                badge={PURCHASE_ORDER_STATUS[order.status]}
                onClick={() => navigate(`/purchase-order/${order.purchaseOrderId}`)}
              />
            ))}
            {delivered.length > 0 && (
              <ListRow
                title={countLabel(delivered.length, "pedido por cobrar", "pedidos por cobrar")}
                detail="Entregados y sin pagar"
                amount={formatChileanPeso(delivered.reduce((sum, order) => sum + orderTotal(order), 0))}
                onClick={() => navigate("/order?ver=delivered")}
              />
            )}
          </ListCard>
        </section>
      )}

      <ListCard>
        {months.map(({ name, profit }, index) => (
          <ListRow
            key={name}
            title={`Ganancia de ${name}`}
            detail={index === 0 ? "Este mes" : "Mes anterior"}
            amount={formatChileanPeso(profit)}
            onClick={() => navigate("/stats")}
          />
        ))}
      </ListCard>
    </div>
  );
}
