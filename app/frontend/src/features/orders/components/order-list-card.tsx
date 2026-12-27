import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Copy, Loader2, Pencil } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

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
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

const ACTION_CLASS =
  "flex h-12 flex-1 items-center justify-center gap-2 text-sm font-bold text-primary touch-manipulation active:bg-muted";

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
          <button
            type="button"
            aria-expanded={isPicking}
            aria-label={`Estado: ${ORDER_STATUS_LABELS[order.status]}. Cambiar`}
            disabled={isPending}
            onClick={() => setIsPicking(!isPicking)}
            className={cn(
              "flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold touch-manipulation active:opacity-70",
              ORDER_STATUS_STYLES[order.status],
            )}
          >
            {ORDER_STATUS_LABELS[order.status]}
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ChevronDown className={cn("size-4 transition-transform", isPicking && "rotate-180")} />
            )}
          </button>
        </div>

        {isPicking && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {SELECTABLE_ORDER_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={status === order.status}
                disabled={isOffline || isPending || status === order.status}
                onClick={() => mutate(status)}
                className={cn(
                  "h-11 rounded-xl border text-sm font-bold touch-manipulation",
                  status === order.status
                    ? cn("border-transparent", ORDER_STATUS_STYLES[status])
                    : "border-border bg-card active:bg-muted disabled:opacity-50",
                )}
              >
                {ORDER_STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        )}

        <ul className="mt-3 divide-y divide-border/40 border-y border-border/40">
          {order.lines.map((line) => (
            <li
              key={`${line.lineId}-${line.productId}`}
              className="flex items-start justify-between gap-3 py-2"
            >
              <div className="min-w-0">
                <p className="break-words text-base font-semibold leading-snug">
                  {line.productName ?? "Producto"}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {line.quantity} un × {formatChileanPeso(line.pricePerUnit)}
                </p>
              </div>
              <span className="shrink-0 text-base font-bold tabular-nums">
                {formatChileanPeso(line.pricePerUnit * line.quantity)}
              </span>
            </li>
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
        <button type="button" onClick={() => copyOrder(order)} className={ACTION_CLASS}>
          <Copy className="size-4" />
          Copiar
        </button>
        <button
          type="button"
          onClick={() => navigate(`/order/${order.orderId}/edit`)}
          className={ACTION_CLASS}
        >
          <Pencil className="size-4" />
          Editar
        </button>
        {/* La API no deja borrar un pedido que ya está en una orden de compra. */}
        {!order.purchaseOrderId && <DeleteOrderButton orderId={order.orderId} />}
      </div>
    </article>
  );
}
