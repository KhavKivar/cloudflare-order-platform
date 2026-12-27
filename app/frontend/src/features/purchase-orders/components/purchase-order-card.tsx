import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Pencil } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { CardAction } from "@/components/card-action";
import { StatusOptions } from "@/components/status-picker";
import type {
  PurchaseOrderLine,
  PurchaseOrderListItem,
} from "@/features/purchase-orders/api/get-purchase-orders";
import {
  type PurchaseOrderStatus,
  updatePurchaseOrderStatus,
} from "@/features/purchase-orders/api/update-purchase-order-status";
import { DeletePurchaseOrderButton } from "@/features/purchase-orders/components/delete-purchase-order-button";
import { PurchaseOrderStatusControl } from "@/features/purchase-orders/components/purchase-order-status-control";
import { SupplierLineRow } from "@/features/purchase-orders/components/supplier-line-row";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import {
  PURCHASE_ORDER_STATUS_LABELS,
  PURCHASE_ORDER_STATUS_STYLES,
  SELECTABLE_PURCHASE_ORDER_STATUSES,
} from "@/features/purchase-orders/lib/purchase-order-status";
import { formatCopyLine } from "@/features/purchase-orders/lib/quantity-format";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

const lineKey = (line: PurchaseOrderLine) => `${line.productId}-${line.buyPriceSupplier}`;

// Junta las líneas del mismo producto y precio.
const mergeLines = (lines: PurchaseOrderLine[]) => {
  const merged = new Map<string, PurchaseOrderLine>();
  for (const line of lines) {
    const existing = merged.get(lineKey(line));
    if (existing) existing.quantity += line.quantity;
    else merged.set(lineKey(line), { ...line });
  }
  return [...merged.values()];
};

export function PurchaseOrderCard({ order }: { order: PurchaseOrderListItem }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const [isPicking, setIsPicking] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: (status: PurchaseOrderStatus) =>
      updatePurchaseOrderStatus(order.purchaseOrderId, status),
    onSuccess: (_, status) => {
      setIsPicking(false);
      toast.success(`Orden #${order.purchaseOrderId}: ${PURCHASE_ORDER_STATUS_LABELS[status]}`);
      return queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
    },
    onError: () => toast.error("No se pudo cambiar el estado"),
  });

  const lines = mergeLines(order.lines);
  const total = lines.reduce((sum, line) => sum + line.buyPriceSupplier * line.quantity, 0);
  const createdAt = new Date(order.createdAt);

  const handleCopy = async () => {
    const text = [
      `📦 Orden de Compra #${order.purchaseOrderId}`,
      `🗓️ Fecha: ${createdAt.toLocaleDateString("es-CL")}`,
      "",
      ...lines.map((line) => formatCopyLine({ ...line, productName: line.productName ?? "Producto" })),
      "",
      `💰 Total: ${formatChileanPeso(total)}`,
      "Total a pedir al proveedor",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Orden copiada");
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-black leading-snug">Orden #{order.purchaseOrderId}</h3>
            <p className="text-sm text-muted-foreground">
              {createdAt.toLocaleDateString("es-CL", { day: "numeric", month: "short" })} ·{" "}
              {lines.length} {lines.length === 1 ? "producto" : "productos"}
            </p>
          </div>
          <PurchaseOrderStatusControl
            status={order.status}
            isOpen={isPicking}
            isUpdating={isPending}
            onToggle={() => setIsPicking(!isPicking)}
          />
        </div>

        {isPicking && (
          <div className="mt-3">
            <StatusOptions
              statuses={SELECTABLE_PURCHASE_ORDER_STATUSES}
              labels={PURCHASE_ORDER_STATUS_LABELS}
              styles={PURCHASE_ORDER_STATUS_STYLES}
              current={order.status}
              disabled={isOffline || isPending}
              onSelect={mutate}
            />
          </div>
        )}

        <ul className="mt-3 divide-y divide-border/40 border-y border-border/40">
          {lines.map((line) => (
            <SupplierLineRow key={lineKey(line)} line={line} />
          ))}
        </ul>

        <div className="mt-3 flex items-baseline justify-between gap-3">
          <span className="text-sm text-muted-foreground">Total orden</span>
          <span className="text-xl font-black tabular-nums">{formatChileanPeso(total)}</span>
        </div>
      </div>

      <div className="flex divide-x divide-border/60 border-t border-border/60">
        <CardAction icon={Copy} label="Copiar" onClick={handleCopy} />
        <CardAction
          icon={Pencil}
          label="Gestionar"
          onClick={() => navigate(`/purchase-order/${order.purchaseOrderId}`)}
        />
        <DeletePurchaseOrderButton purchaseOrderId={order.purchaseOrderId} />
      </div>
    </article>
  );
}
