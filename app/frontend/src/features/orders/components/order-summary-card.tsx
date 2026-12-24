import type { ReactNode } from "react";

import type { OrderListItem } from "@/features/orders/api/get-orders";
import { ORDER_STATUS, orderProfit, orderTotal, shortDate } from "@/features/orders/lib/order-status";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  order: OrderListItem;
  onClick: () => void;
  leading?: ReactNode;
  pressed?: boolean;
  actions?: ReactNode;
};

export function OrderSummaryCard({ order, onClick, leading, pressed, actions }: Props) {
  const status = ORDER_STATUS[order.status];
  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border bg-card shadow-sm",
        pressed ? "border-primary" : "border-border/60",
      )}
    >
      <button
        type="button"
        aria-pressed={pressed}
        onClick={onClick}
        className={cn("w-full p-4 text-left touch-manipulation active:bg-muted/60", pressed && "bg-primary/5")}
      >
        <span className="flex items-start gap-3">
          {leading}
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-black leading-snug break-words">
              {order.localName ?? "Cliente"}
            </span>
            <span className="block text-sm text-muted-foreground">
              Pedido #{order.orderId} · {shortDate(order.createdAt)}
              {order.purchaseOrderId && ` · Orden #${order.purchaseOrderId}`}
            </span>
          </span>
          <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", status.className)}>
            {status.label}
          </span>
        </span>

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
      </button>
      {actions}
    </article>
  );
}
