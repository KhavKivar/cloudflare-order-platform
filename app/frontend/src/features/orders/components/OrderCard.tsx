import { Check } from "lucide-react";

import { LineRow } from "@/components/line-row";
import type { OrderListItem } from "@/features/orders/api/get-orders";
import { orderProfit, orderTotal } from "@/features/orders/lib/order-amounts";
import { ORDER_STATUS_LABELS, ORDER_STATUS_STYLES } from "@/features/orders/lib/order-status";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = { order: OrderListItem; isSelected: boolean; onToggle: () => void };

// Tarjeta para elegir pedidos al armar o editar una orden de compra.
export default function OrderCard({ order, isSelected, onToggle }: Props) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onToggle}
      className={cn(
        "block w-full rounded-2xl border p-4 text-left shadow-sm transition-colors touch-manipulation",
        isSelected ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border/60 bg-card",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2",
            isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
          )}
        >
          {isSelected && <Check className="size-4" strokeWidth={3} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-lg font-black leading-snug">{order.localName ?? "Cliente"}</h3>
          <p className="text-sm text-muted-foreground">
            Pedido #{order.orderId} ·{" "}
            {new Date(order.createdAt).toLocaleDateString("es-CL", { day: "numeric", month: "short" })}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-3 py-1.5 text-xs font-bold",
            ORDER_STATUS_STYLES[order.status],
          )}
        >
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      <ul className="mt-3 divide-y divide-border/40 border-y border-border/40">
        {order.lines.map((line) => (
          <LineRow
            key={line.lineId}
            name={line.productName ?? "Producto"}
            detail={`${line.quantity} un × ${formatChileanPeso(line.pricePerUnit)}`}
            amount={formatChileanPeso(line.pricePerUnit * line.quantity)}
          />
        ))}
      </ul>

      <div className="mt-3 flex items-baseline justify-between gap-3 tabular-nums">
        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
          Ganas {formatChileanPeso(orderProfit(order.lines))}
        </span>
        <span className="text-xl font-black">{formatChileanPeso(orderTotal(order.lines))}</span>
      </div>
    </button>
  );
}
