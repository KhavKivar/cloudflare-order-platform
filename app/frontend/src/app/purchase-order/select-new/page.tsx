import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { OrderSummaryCard } from "@/features/orders/components/order-summary-card";
import { isAwaitingPurchase } from "@/features/orders/lib/order-status";
import { createPurchaseOrder } from "@/features/purchase-orders/api/create-purchase-orders";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { SupplierLines } from "@/features/purchase-orders/components/supplier-lines";
import { mergeSupplierLines, supplierTotal } from "@/features/purchase-orders/lib/supplier-list";
import { useOfflineStatus } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

export default function PurchaseOrderSelectNewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  // Parten todos marcados: lo normal es comprar todo lo pendiente.
  const [excludedIds, setExcludedIds] = useState<ReadonlySet<number>>(new Set());
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  const createMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: ({ purchaseOrder }) => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      navigate(`/purchase-order/${purchaseOrder.id}`, { replace: true });
    },
    onError: () => toast.error("No se pudo crear la orden de compra"),
  });

  if (!data) {
    return <PageStatus errorMessage={error && "No se pudieron cargar los pedidos"} onRetry={refetch} />;
  }
  const orders = data.orders.filter(isAwaitingPurchase);
  const selected = orders.filter((order) => !excludedIds.has(order.orderId));
  const lines = mergeSupplierLines(selected.flatMap((order) => order.lines));

  const toggle = (orderId: number) => {
    const next = new Set(excludedIds);
    if (!next.delete(orderId)) next.add(orderId);
    setExcludedIds(next);
  };

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-20 text-center">
        <p className="text-muted-foreground">
          No hay pedidos por comprar. Primero crea el pedido de un cliente.
        </p>
        <Button onClick={() => navigate("/order/new")} className="h-12 rounded-xl px-6 text-base font-bold">
          Nuevo pedido
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-4 pt-4 pb-32">
      <div className="px-1">
        <h1 className="text-xl font-black leading-snug">Pedidos que vas a comprar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Toca un pedido si quieres dejarlo fuera.</p>
      </div>
      {orders.map((order) => {
        const isSelected = !excludedIds.has(order.orderId);
        const Icon = isSelected ? CheckCircle2 : Circle;
        return (
          <OrderSummaryCard
            key={order.orderId}
            order={order}
            pressed={isSelected}
            leading={<Icon className={cn("size-7 shrink-0", isSelected ? "text-primary" : "text-muted-foreground/40")} />}
            onClick={() => toggle(order.orderId)}
          />
        );
      })}
      {orders.length > 1 && (
        <Button
          variant="ghost"
          onClick={() =>
            setExcludedIds(new Set(selected.length === 0 ? [] : orders.map((order) => order.orderId)))
          }
          className="h-11 w-full rounded-xl font-bold text-primary"
        >
          {selected.length === 0 ? "Marcar todos" : "Desmarcar todos"}
        </Button>
      )}

      {lines.length > 0 && (
        <section className="rounded-2xl border border-border/60 bg-card shadow-sm">
          <h2 className="border-b border-border/40 px-4 py-3 text-lg font-black">
            Lista para el proveedor ({lines.length})
          </h2>
          <SupplierLines lines={lines} />
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-lg flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              {selected.length} {selected.length === 1 ? "pedido" : "pedidos"} · total al proveedor
            </span>
            <span className="text-xl font-black">{formatChileanPeso(supplierTotal(lines))}</span>
          </div>
          <Button
            disabled={selected.length === 0 || isOffline || createMutation.isPending}
            onClick={() => createMutation.mutate({ orderListIds: selected.map((order) => order.orderId) })}
            className="h-12 w-full gap-2 rounded-xl text-base font-bold"
          >
            {createMutation.isPending && <Loader2 className="size-5 animate-spin" />}
            {isOffline ? "Sin conexión" : "Crear orden de compra"}
          </Button>
        </div>
      </div>
    </div>
  );
}
