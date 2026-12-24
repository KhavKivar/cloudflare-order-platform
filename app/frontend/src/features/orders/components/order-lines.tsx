import type { OrderListItem } from "@/features/orders/api/get-orders";
import { orderProfit, orderTotal } from "@/features/orders/lib/order-status";
import { formatChileanPeso } from "@/utils/format-currency";

export function OrderLines({ order }: { order: OrderListItem }) {
  return (
    <>
      <span className="block divide-y divide-border/40 border-y border-border/40">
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
    </>
  );
}
