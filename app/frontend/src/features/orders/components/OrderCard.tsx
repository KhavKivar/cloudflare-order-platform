import { Calendar, ClipboardCheck, TrendingUp } from "lucide-react";

import type { OrderStatus } from "@/features/orders/api/update-order-status";
import { orderProfit, orderTotal } from "@/features/orders/lib/order-amounts";
import { ORDER_STATUS_LABELS, ORDER_STATUS_STYLES } from "@/features/orders/lib/order-status";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type OrderLine = {
  name: string;
  quantity: number;
  pricePerUnit: number;
  buyPriceSupplier: number;
};

type OrderCardProps = {
  id: number;
  localName: string;
  status: OrderStatus;
  createdAt: string;
  items: OrderLine[];
  purchaseOrderId?: number | null;
  onClick?: () => void;
  isSelected: boolean;
};

// Tarjeta para elegir pedidos al armar o editar una orden de compra.
export default function OrderCard({
  id,
  localName,
  status,
  createdAt,
  items,
  purchaseOrderId,
  onClick,
  isSelected,
}: OrderCardProps) {
  return (
    <article
      onClick={onClick}
      className={cn(
        "flex cursor-pointer flex-col rounded-2xl border p-3.5 text-left transition-all duration-200 active:scale-[0.985]",
        isSelected
          ? "border-primary/60 bg-primary/12 shadow-lg shadow-primary/15 ring-2 ring-primary/25"
          : "border-border/60 bg-card shadow-sm",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-semibold text-muted-foreground">Pedido #{id}</p>
            {purchaseOrderId && (
              <span className="flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">
                <ClipboardCheck className="h-3 w-3 shrink-0" />
                OC
              </span>
            )}
          </div>
          <h3 className="break-words text-lg font-black leading-snug tracking-tight text-foreground">
            {localName}
          </h3>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", ORDER_STATUS_STYLES[status])}>
            {ORDER_STATUS_LABELS[status]}
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-emerald">
            <TrendingUp className="h-3 w-3 shrink-0" />+{formatChileanPeso(orderProfit(items))}
          </span>
        </div>
      </div>

      <div className="mt-3 divide-y divide-border/20">
        {items.map((item, i) => (
          <div key={i} className="flex items-center justify-between py-2">
            <div className="min-w-0 flex-1 pr-3">
              <p className="text-sm font-semibold leading-snug text-foreground/90">{item.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {item.quantity} unidades × {formatChileanPeso(item.pricePerUnit)}
              </p>
            </div>
            <p className="shrink-0 text-sm font-bold text-foreground">
              {formatChileanPeso(item.pricePerUnit * item.quantity)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-border/40 pt-2.5">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {new Date(createdAt).toLocaleDateString("es-CL", { day: "2-digit", month: "short" })}
        </span>
        <p className="text-lg font-black tracking-tight text-foreground">
          {formatChileanPeso(orderTotal(items))}
        </p>
      </div>
    </article>
  );
}
