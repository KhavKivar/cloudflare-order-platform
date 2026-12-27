import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Pencil } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { CardAction } from "@/components/card-action";
import { LineRow } from "@/components/line-row";
import { StatusOptions, StatusToggle } from "@/components/status-picker";
import type { OrderListItem } from "@/features/orders/api/get-orders";
import { type OrderStatus, updateOrderStatus } from "@/features/orders/api/update-order-status";
import { DeleteOrderButton } from "@/features/orders/components/delete-order-button";
import { queryKeys } from "@/features/orders/config/constants";
import { copyOrder } from "@/features/orders/lib/copy-order";
import { orderProfit, orderTotal } from "@/features/orders/lib/order-amounts";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  SELECTABLE_ORDER_STATUSES,
} from "@/features/orders/lib/order-status";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

export function OrderListCard({ order }: { order: OrderListItem }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const [isPicking, setIsPicking] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: (status: OrderStatus) => updateOrderStatus(order.orderId, status),
    onSuccess: (_, status) => {
      setIsPicking(false);
      toast.success(`Pedido #${order.orderId}: ${ORDER_STATUS_LABELS[status]}`);
      return queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: () => toast.error("No se pudo cambiar el estado"),
  });

  const time = new Date(order.createdAt).toLocaleTimeString("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <article className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-lg font-black leading-snug">{order.localName ?? "Cliente"}</h3>
            <p className="text-sm text-muted-foreground">
              Pedido #{order.orderId} · {time}
              {order.purchaseOrderId && ` · OC #${order.purchaseOrderId}`}
            </p>
          </div>
          <StatusToggle
            label={ORDER_STATUS_LABELS[order.status]}
            className={ORDER_STATUS_STYLES[order.status]}
            isOpen={isPicking}
            isUpdating={isPending}
            onToggle={() => setIsPicking(!isPicking)}
          />
        </div>

        {isPicking && (
          <div className="mt-3">
            <StatusOptions
              statuses={SELECTABLE_ORDER_STATUSES}
              labels={ORDER_STATUS_LABELS}
              styles={ORDER_STATUS_STYLES}
              current={order.status}
              disabled={isOffline || isPending}
              onSelect={mutate}
            />
          </div>
        )}

        <ul className="mt-3 divide-y divide-border/40 border-y border-border/40">
          {order.lines.map((line) => (
            <LineRow
              key={`${line.lineId}-${line.productId}`}
              name={line.productName ?? "Producto"}
              detail={`${line.quantity} un × ${formatChileanPeso(line.pricePerUnit)}`}
              amount={formatChileanPeso(line.pricePerUnit * line.quantity)}
            />
          ))}
        </ul>

        <div className="mt-3 flex items-end justify-between gap-3">
          <span className="text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {order.status !== "cancelled" && `Ganas ${formatChileanPeso(orderProfit(order.lines))}`}
          </span>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Total a cobrar</p>
            <p className="text-xl font-black leading-tight tabular-nums">
              {formatChileanPeso(orderTotal(order.lines))}
            </p>
          </div>
        </div>
      </div>

      <div className="flex divide-x divide-border/60 border-t border-border/60">
        <CardAction icon={Copy} label="Copiar" onClick={() => copyOrder(order)} />
        <CardAction
          icon={Pencil}
          label="Editar"
          onClick={() => navigate(`/order/${order.orderId}/edit`)}
        />
        {/* La API no deja borrar un pedido que ya está en una orden de compra. */}
        {!order.purchaseOrderId && <DeleteOrderButton orderId={order.orderId} />}
      </div>
    </article>
  );
}
