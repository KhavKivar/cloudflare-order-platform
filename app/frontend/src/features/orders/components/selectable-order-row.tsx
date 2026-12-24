import { CheckCircle2, ChevronDown, Circle } from "lucide-react";
import { useState } from "react";

import type { OrderListItem } from "@/features/orders/api/get-orders";
import { OrderLines } from "@/features/orders/components/order-lines";
import { orderTotal, productCount, shortDate } from "@/features/orders/lib/order-status";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = { order: OrderListItem; isSelected: boolean; onToggle: () => void };

export function SelectableOrderRow({ order, isSelected, onToggle }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const name = order.localName ?? "Cliente";
  const Icon = isSelected ? CheckCircle2 : Circle;
  return (
    <div className={cn(!isSelected && "bg-muted/40")}>
      <div className="flex items-stretch">
        <button
          type="button"
          aria-pressed={isSelected}
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left touch-manipulation active:bg-muted"
        >
          <Icon className={cn("size-7 shrink-0", isSelected ? "text-primary" : "text-muted-foreground/40")} />
          <span className={cn("min-w-0 flex-1", !isSelected && "opacity-60")}>
            <span className="block text-base font-black leading-snug break-words">{name}</span>
            <span className="block text-sm text-muted-foreground">
              #{order.orderId} · {shortDate(order.createdAt)} · {productCount(order.lines.length)}
            </span>
          </span>
          <span className={cn("shrink-0 text-base font-black", !isSelected && "opacity-60")}>
            {formatChileanPeso(orderTotal(order))}
          </span>
        </button>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`Ver productos de ${name}`}
          onClick={() => setIsOpen(!isOpen)}
          className="flex w-12 shrink-0 items-center justify-center text-muted-foreground touch-manipulation active:bg-muted"
        >
          <ChevronDown className={cn("size-5 transition-transform", isOpen && "rotate-180")} />
        </button>
      </div>
      {isOpen && (
        <div className="px-4 pb-4">
          <OrderLines order={order} />
        </div>
      )}
    </div>
  );
}
