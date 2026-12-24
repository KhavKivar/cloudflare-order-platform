import { Copy, Pencil } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { CardActions } from "@/components/card-actions";
import { StatusBadge, StatusToggle } from "@/components/status-picker";
import { productCount, shortDate } from "@/features/orders/lib/order-status";
import type { PurchaseOrderListItem } from "@/features/purchase-orders/api/get-purchase-orders";
import { DeletePurchaseOrderButton } from "@/features/purchase-orders/components/delete-purchase-order-button";
import { PurchaseOrderStatusStrip } from "@/features/purchase-orders/components/purchase-order-status-strip";
import { SupplierLines } from "@/features/purchase-orders/components/supplier-lines";
import { PURCHASE_ORDER_STATUS } from "@/features/purchase-orders/config/status";
import {
  copySupplierList,
  mergeSupplierLines,
  supplierTotal,
} from "@/features/purchase-orders/lib/supplier-list";
import { usePurchaseOrderStatus } from "@/features/purchase-orders/state/use-purchase-order-status";
import { formatChileanPeso } from "@/utils/format-currency";

const PREVIEW_LINES = 5;

export function PurchaseOrderCard({ order }: { order: PurchaseOrderListItem }) {
  const navigate = useNavigate();
  const [isPicking, setIsPicking] = useState(false);
  const { mutate, isPending } = usePurchaseOrderStatus(order.purchaseOrderId);
  const lines = mergeSupplierLines(order.lines);
  const status = PURCHASE_ORDER_STATUS[order.status];
  const open = () => navigate(`/purchase-order/${order.purchaseOrderId}`);

  return (
    <article className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      <div className="relative">
        <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
          <div>
            <button
              type="button"
              onClick={open}
              className="text-left text-lg font-black leading-snug touch-manipulation after:absolute after:inset-0"
            >
              Orden #{order.purchaseOrderId}
            </button>
            <p className="text-sm text-muted-foreground">
              {shortDate(order.createdAt)} · {productCount(lines.length)}
            </p>
          </div>
          {order.status === "cancelled" ? (
            <StatusBadge {...status} />
          ) : (
            <StatusToggle
              status={status}
              isOpen={isPicking}
              isUpdating={isPending}
              onToggle={() => setIsPicking(!isPicking)}
            />
          )}
        </div>
        {isPicking && (
          <div className="relative px-4 pb-3">
            <PurchaseOrderStatusStrip
              current={order.status}
              isPending={isPending}
              onSelect={(next) => mutate(next, { onSuccess: () => setIsPicking(false) })}
            />
          </div>
        )}
        <SupplierLines lines={lines.slice(0, PREVIEW_LINES)} />
        {lines.length > PREVIEW_LINES && (
          <p className="px-4 py-2 text-sm font-bold text-muted-foreground">
            + {productCount(lines.length - PREVIEW_LINES)} más
          </p>
        )}
        <div className="flex items-baseline justify-between border-t border-border/40 px-4 py-3">
          <span className="text-sm text-muted-foreground">Total al proveedor</span>
          <span className="text-xl font-black">{formatChileanPeso(supplierTotal(lines))}</span>
        </div>
      </div>
      <CardActions
        actions={[
          { label: "Copiar", icon: Copy, onClick: () => copySupplierList(order, lines) },
          { label: "Ajustar", icon: Pencil, onClick: open },
        ]}
      >
        <DeletePurchaseOrderButton purchaseOrderId={order.purchaseOrderId} label="Eliminar" inCard />
      </CardActions>
    </article>
  );
}
