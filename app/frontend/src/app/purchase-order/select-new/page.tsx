import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { ListCard, ListRow } from "@/components/list-row";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import {
  isAwaitingPurchase,
  orderTotal,
  productCount,
  shortDate,
} from "@/features/orders/lib/order-status";
import { createPurchaseOrder } from "@/features/purchase-orders/api/create-purchase-orders";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

export default function PurchaseOrderSelectNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const [chosenIds, setChosenIds] = useState<ReadonlySet<number>>(new Set());
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  const createMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: ({ purchaseOrder }) => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      navigate(`/purchase-order/${purchaseOrder.id}`, { replace: true });
    },
    onError: () => toast.error("No se pudo crear la orden de compra"),
  });

  if (!data) {
    return <PageStatus errorMessage={error && "No se pudieron cargar los pedidos"} onRetry={refetch} />;
  }
  const orders = data.orders.filter(isAwaitingPurchase);
  const selected = orders.filter((order) => chosenIds.has(order.orderId));
  const allSelected = selected.length === orders.length;

  const toggle = (orderId: number) => {
    const next = new Set(chosenIds);
    if (!next.delete(orderId)) next.add(orderId);
    setChosenIds(next);
  };

  if (orders.length === 0) {
    return (
      <p className="px-4 py-20 text-center text-muted-foreground">
        No hay pedidos por comprar: todos ya están en una orden.
      </p>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-4 pt-4 pb-24">
      <div className="flex items-center justify-between gap-3">
        <h1 className="px-1 text-lg font-black">¿Qué pedidos vas a comprar?</h1>
        <Button
          variant="ghost"
          onClick={() => setChosenIds(new Set(allSelected ? [] : orders.map((order) => order.orderId)))}
          className="h-11 shrink-0 rounded-xl px-3 font-bold text-primary"
        >
          {allSelected ? "Ninguno" : "Todos"}
        </Button>
      </div>
      <ListCard>
        {orders.map((order) => {
          const isSelected = chosenIds.has(order.orderId);
          const Icon = isSelected ? CheckCircle2 : Circle;
          return (
            <ListRow
              key={order.orderId}
              title={order.localName ?? "Cliente"}
              detail={`#${order.orderId} · ${shortDate(order.createdAt)} · ${productCount(order.lines.length)}`}
              amount={formatChileanPeso(orderTotal(order))}
              pressed={isSelected}
              leading={
                <Icon
                  className={isSelected ? "size-7 shrink-0 text-primary" : "size-7 shrink-0 text-muted-foreground/40"}
                />
              }
              onClick={() => toggle(order.orderId)}
            />
          );
        })}
      </ListCard>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          disabled={selected.length === 0 || isOffline || createMutation.isPending}
          onClick={() => createMutation.mutate({ orderListIds: selected.map((order) => order.orderId) })}
          className="mx-auto flex h-12 w-full max-w-lg gap-2 rounded-xl text-base font-bold"
        >
          {createMutation.isPending && <Loader2 className="size-5 animate-spin" />}
          {isOffline
            ? "Sin conexión"
            : selected.length === 0
              ? "Elige al menos un pedido"
              : `Crear orden con ${selected.length} ${selected.length === 1 ? "pedido" : "pedidos"}`}
        </Button>
      </div>
    </div>
  );
}
