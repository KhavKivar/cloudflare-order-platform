import type { ReactNode } from "react";

import type { OrderListItem } from "@/features/orders/api/get-orders";
import { OrderLines } from "@/features/orders/components/order-lines";
import { shortDate } from "@/features/orders/lib/order-status";

type Props = {
  order: OrderListItem;
  onClick: () => void;
  statusControl: ReactNode;
  statusStrip?: ReactNode;
  actions?: ReactNode;
};

export function OrderSummaryCard({ order, onClick, statusControl, statusStrip, actions }: Props) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      <div className="relative p-4">
        <span className="flex items-start gap-3">
          <span className="min-w-0 flex-1">
            {/* Su área cubre toda la tarjeta, menos el control de estado. */}
            <button
              type="button"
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
          {statusControl}
        </span>
        {statusStrip && <div className="relative mt-3">{statusStrip}</div>}

        <div className="mt-3">
          <OrderLines order={order} />
        </div>
      </div>
      {actions}
    </article>
  );
}
