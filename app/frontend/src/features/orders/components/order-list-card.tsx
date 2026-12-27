import { ClipboardCheck, MoreHorizontal } from "lucide-react";

import type { OrderListItem } from "@/features/orders/api/get-orders";
import { orderProfit, orderTotal } from "@/features/orders/lib/order-amounts";
import {
  ORDER_STATUS_DOTS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from "@/features/orders/lib/order-status";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  order: OrderListItem;
  onOpen: () => void;
};

export function OrderListCard({ order, onOpen }: Props) {
  const isCancelled = order.status === "cancelled";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => event.key === "Enter" && onOpen()}
      className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm transition active:scale-[0.99] active:bg-muted/40 touch-manipulation"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "break-words text-base font-bold leading-snug text-foreground",
              isCancelled && "text-muted-foreground line-through",
            )}
          >
            {order.localName ?? "Cliente"}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            <span>#{order.orderId}</span>
            <span aria-hidden>·</span>
            <span>
              {new Date(order.createdAt).toLocaleTimeString("es-CL", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            {order.purchaseOrderId && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                <ClipboardCheck className="h-3 w-3" />
                OC #{order.purchaseOrderId}
              </span>
            )}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-base font-black tabular-nums text-foreground">
            {formatChileanPeso(orderTotal(order.lines))}
          </p>
          {!isCancelled && (
            <p className="text-xs font-semibold tabular-nums text-emerald">
              +{formatChileanPeso(orderProfit(order.lines))}
            </p>
          )}
        </div>
      </div>

      <ul className="mt-3 space-y-1.5 border-t border-border/40 pt-3">
        {order.lines.map((line) => (
          <li key={`${line.lineId}-${line.productId}`} className="flex gap-2 text-sm">
            <span className="w-10 shrink-0 font-bold tabular-nums text-foreground">
              {line.quantity}×
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-foreground/80">
                {line.productName ?? "Producto"}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {formatChileanPeso(line.pricePerUnit)} c/u
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-foreground">
              {formatChileanPeso(line.pricePerUnit * line.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center justify-between">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
            ORDER_STATUS_STYLES[order.status],
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", ORDER_STATUS_DOTS[order.status])} />
          {ORDER_STATUS_LABELS[order.status]}
        </span>
        <MoreHorizontal className="h-5 w-5 text-muted-foreground/60" aria-hidden />
      </div>
    </div>
  );
}
