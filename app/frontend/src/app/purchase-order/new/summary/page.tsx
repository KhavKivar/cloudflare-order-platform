import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PurchaseOrdersResponse } from "@/features/purchase-orders/api/get-purchase-orders";
import { Loader2 } from "lucide-react";
import { useMemo } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import {
  cleanSelectedPurchaseOrder,
  selectedPurchaseOrder,
} from "@/app/purchaseOrderSlice";
import { BottomBar, BottomBarTotal } from "@/components/bottom-bar";
import { LineRow } from "@/components/line-row";
import { Button } from "@/components/ui/button";
import { queryKeys } from "@/features/orders/config/constants";
import { orderTotal } from "@/features/orders/lib/order-amounts";
import { createPurchaseOrder } from "@/features/purchase-orders/api/create-purchase-orders";
import { SupplierSummaryCard } from "@/features/purchase-orders/components/supplier-summary-card";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { useAppSelector } from "@/hooks/redux.hooks";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

type PurchaseItem = {
  productId: number;
  name: string;
  quantity: number;
  pricePerUnit: number;
};

export default function PurchaseOrderSummaryPage() {
  const navigate = useNavigate();
  const { isOffline } = useOfflineStatus();
  const dispatch = useDispatch();
  const selectedOrders = useAppSelector(selectedPurchaseOrder);

  const queryClient = useQueryClient();

  const purchaseOrderMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: (created) => {
      const optimisticOrder = {
        purchaseOrderId: created.purchaseOrder.id,
        createdAt: created.purchaseOrder.createdAt,
        status: created.purchaseOrder.status,
        lines: purchaseItems.map((item) => ({
          productId: item.productId,
          productName: item.name,
          quantity: item.quantity,
          buyPriceSupplier: item.pricePerUnit,
          sellPriceClient: 0,
        })),
      };

      queryClient.setQueryData<PurchaseOrdersResponse>(purchaseOrderKeys.all, (old) => ({
        orders: [optimisticOrder, ...(old?.orders ?? [])],
        nextCursor: old?.nextCursor ?? null,
      }));
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });

      dispatch(cleanSelectedPurchaseOrder());
      navigate("/purchase-order", { replace: true });
      toast.success("Orden de compra creada correctamente");
    },
    onError: () => {
      toast.error("No se pudo crear la orden de compra");
    },
  });

  const purchaseItems = useMemo<PurchaseItem[]>(() => {
    const merged = new Map<number, PurchaseItem>();
    selectedOrders.forEach((order) => {
      order.lines.forEach((line) => {
        const existing = merged.get(line.productId);
        if (existing) {
          existing.quantity += line.quantity;
          return;
        }
        merged.set(line.productId, {
          productId: line.productId,
          name: line.productName ?? "Producto",
          quantity: line.quantity,
          pricePerUnit:
            (line as { buyPriceSupplier?: number }).buyPriceSupplier ??
            line.pricePerUnit,
        });
      });
    });
    return Array.from(merged.values());
  }, [selectedOrders]);

  const total = useMemo(
    () =>
      purchaseItems.reduce(
        (sum, item) => sum + item.pricePerUnit * item.quantity,
        0,
      ),
    [purchaseItems],
  );

  const handleCreatePurchaseOrder = () => {
    if (isOffline) {
      toast.error("Esta acción requiere conexión a internet");
      return;
    }
    if (purchaseItems.length === 0 || purchaseOrderMutation.isPending) return;
    purchaseOrderMutation.mutate({
      orderListIds: selectedOrders.map((order) => order.orderId),
    });
  };

  return (
    <div className="flex flex-col gap-4 pt-5 pb-16">
      <div className="px-1">
        <h1 className="text-xl font-black leading-snug">Confirmar orden</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Revisa el consolidado de los pedidos antes de generarla.
        </p>
      </div>

      <SupplierSummaryCard
        lines={purchaseItems.map((item) => ({
          productId: item.productId,
          productName: item.name,
          quantity: item.quantity,
          buyPriceSupplier: item.pricePerUnit,
        }))}
        total={total}
      />

      <section>
        <h2 className="mb-2 px-1 text-sm font-bold text-muted-foreground">
          Pedidos seleccionados ({selectedOrders.length})
        </h2>
        <div className="flex flex-col gap-3">
          {selectedOrders.map((order) => (
            <article key={order.orderId} className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-base font-black leading-snug">
                    {order.localName || "Cliente"}
                  </h3>
                  <p className="text-sm text-muted-foreground">Pedido #{order.orderId}</p>
                </div>
                <span className="shrink-0 text-base font-black tabular-nums">
                  {formatChileanPeso(orderTotal(order.lines))}
                </span>
              </div>
              <ul className="mt-3 divide-y divide-border/40 border-t border-border/40">
                {order.lines.map((line) => (
                  <LineRow
                    key={line.lineId}
                    name={line.productName ?? "Producto"}
                    detail={`${line.quantity} un × ${formatChileanPeso(line.pricePerUnit)}`}
                    amount={formatChileanPeso(line.pricePerUnit * line.quantity)}
                  />
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <BottomBar>
        <BottomBarTotal label="Total estimado" value={formatChileanPeso(total)} />
        <Button
          onClick={handleCreatePurchaseOrder}
          disabled={isOffline || purchaseItems.length === 0 || purchaseOrderMutation.isPending}
          className="h-14 w-full rounded-2xl text-base font-bold"
        >
          {purchaseOrderMutation.isPending && <Loader2 className="animate-spin" />}
          {purchaseOrderMutation.isPending ? "Generando…" : "Generar orden"}
        </Button>
      </BottomBar>
    </div>
  );
}
