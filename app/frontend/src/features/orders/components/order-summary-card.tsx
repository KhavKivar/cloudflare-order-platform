import type { ReactNode } from "react";

import { StatusBadge } from "@/components/status-picker";
import type { OrderListItem } from "@/features/orders/api/get-orders";
import { ORDER_STATUS, orderProfit, orderTotal, shortDate } from "@/features/orders/lib/order-status";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  order: OrderListItem;
  onClick: () => void;
  leading?: ReactNode;
  pressed?: boolean;
  // Sin esto se muestra solo la etiqueta del estado.
  statusControl?: ReactNode;
  statusStrip?: ReactNode;
  actions?: ReactNode;
};

export function OrderSummaryCard({ order, onClick, leading, pressed, statusControl, statusStrip, actions }: Props) {
  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border bg-card shadow-sm",
        pressed ? "border-primary" : "border-border/60",
      )}
    >
      <div className={cn("relative p-4", pressed && "bg-primary/5")}>
        <span className="flex items-start gap-3">
          {leading}
          <span className="min-w-0 flex-1">
            {/* Su área cubre toda la tarjeta, menos el control de estado. */}
            <button
              type="button"
              aria-pressed={pressed}
              onClick={onClick}
              className="block w-full text-left text-lg font-black leading-snug break-words touch-manipulation after:absolute after:inset-0"
            >
              {order.localName ?? "Cliente"}
            </button>
            <span className="block text-sm text-muted-foreground">
              Pedido #{order.orderId} · {shortDate(order.createdAt)}
              {order.purchaseOrderId && ` · Orden #${order.purchaseOrderId}`}
            </span>
          </span>
          {statusControl ?? <StatusBadge {...ORDER_STATUS[order.status]} />}
        </span>
        {statusStrip && <div className="relative mt-3">{statusStrip}</div>}

        <span className="mt-3 block divide-y divide-border/40 border-y border-border/40">
          {order.lines.map((line) => (
            <span key={line.lineId} className="flex items-start justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="block text-base font-semibold leading-snug break-words">
                  {line.productName ?? "Producto"}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {line.quantity} un × {formatChileanPeso(line.pricePerUnit)}
                </span>
              </span>
              <span className="shrink-0 text-base font-bold">
                {formatChileanPeso(line.pricePerUnit * line.quantity)}
              </span>
            </span>
          ))}
        </span>

        <span className="mt-3 flex items-end justify-between gap-3">
          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
            Ganas {formatChileanPeso(orderProfit(order))}
          </span>
          <span className="text-right">
            <span className="block text-sm text-muted-foreground">Total a cobrar</span>
            <span className="block text-xl font-black leading-tight">{formatChileanPeso(orderTotal(order))}</span>
          </span>
        </span>
      </div>
      {actions}
    </article>
  );
}
