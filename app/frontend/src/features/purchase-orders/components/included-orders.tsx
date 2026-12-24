import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getOrdersAvailable } from "@/features/orders/api/get-order-availables";
import { queryKeys } from "@/features/orders/config/constants";
import type { PurchaseOrderDetailOrder } from "@/features/purchase-orders/api/get-purchase-order";
import { updatePurchaseOrder } from "@/features/purchase-orders/api/update-purchase-order";
import { purchaseOrderKeys } from "@/features/purchase-orders/config/constants";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  purchaseOrderId: number;
  orders: PurchaseOrderDetailOrder[];
  // Cantidad por línea con los cambios sin guardar.
  quantities: ReadonlyMap<number, number>;
  disabled: boolean;
};

type OrderSummary = Pick<PurchaseOrderDetailOrder, "orderId" | "localName"> & {
  lines: { pricePerUnit: number; quantity: number }[];
};

const orderTotal = (order: OrderSummary) =>
  order.lines.reduce((sum, line) => sum + line.pricePerUnit * line.quantity, 0);

export function IncludedOrders({ purchaseOrderId, orders: savedOrders, quantities, disabled }: Props) {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<PurchaseOrderDetailOrder | null>(null);
  const orders = savedOrders.map((order) => ({
    ...order,
    lines: order.lines.map((line) => ({
      ...line,
      savedQuantity: line.quantity,
      quantity: quantities.get(line.lineId) ?? line.quantity,
    })),
  }));
  const includedIds = orders.map((order) => order.orderId);

  const { data, isPending, error } = useQuery({
    queryKey: ["orders-available", purchaseOrderId],
    queryFn: () => getOrdersAvailable(purchaseOrderId),
    enabled: isAdding,
  });
  const available = (data?.orders ?? []).filter((order) => !includedIds.includes(order.orderId));

  const mutation = useMutation({
    mutationFn: updatePurchaseOrder,
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: ["orders-available"] });
      await queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.detail(purchaseOrderId) });
      setRemoving(null);
    },
    onError: () => toast.error("No se pudieron actualizar los pedidos"),
  });
  const save = (orderListIds: number[]) => mutation.mutate({ id: purchaseOrderId, orderListIds });

  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-1 text-lg font-black text-foreground">Pedidos ({orders.length})</h2>

      {orders.map((order) => (
        <article key={order.orderId} className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-base font-bold leading-snug break-words">
                {order.localName || "Cliente"}
              </p>
              <p className="text-sm text-muted-foreground">Pedido #{order.orderId}</p>
            </div>
            <span className="shrink-0 text-base font-black">
              {formatChileanPeso(orderTotal(order))}
            </span>
          </div>
          <ul className="mt-3 flex flex-col gap-2 border-t border-border/40 pt-3">
            {order.lines.map((line) => (
              <li key={line.lineId} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">
                  {line.quantity !== line.savedQuantity && (
                    <s className="mr-1 text-muted-foreground">{line.savedQuantity}</s>
                  )}
                  <b className={cn(line.quantity !== line.savedQuantity && "text-primary")}>
                    {line.quantity}×
                  </b>{" "}
                  {line.productName}
                </span>
                <span className="shrink-0 text-right text-muted-foreground">
                  <span className="block">Compra {formatChileanPeso(line.buyPriceSupplier)}</span>
                  <span className="block font-bold text-foreground">
                    Venta {formatChileanPeso(line.pricePerUnit)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            disabled={disabled}
            onClick={() => setRemoving(order)}
            className="mt-2 h-11 w-full rounded-xl text-sm font-bold text-muted-foreground"
          >
            Sacar de esta orden
          </Button>
        </article>
      ))}

      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => setIsAdding(true)}
        className="h-12 w-full gap-2 rounded-xl border-dashed text-base font-bold"
      >
        <Plus className="size-5" />
        Agregar pedido
      </Button>

      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent className="rounded-2xl p-5">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle>¿Sacar el pedido #{removing?.orderId}?</DialogTitle>
            <DialogDescription>
              El pedido de {removing?.localName ?? "este cliente"} no se borra: queda pendiente para
              otra orden de compra.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)} className="h-12 rounded-xl font-bold">
              Volver
            </Button>
            <Button
              disabled={disabled || mutation.isPending}
              onClick={() => save(includedIds.filter((id) => id !== removing?.orderId))}
              className="h-12 rounded-xl font-bold"
            >
              {mutation.isPending ? <Loader2 className="size-5 animate-spin" /> : "Sacar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAdding} onOpenChange={setIsAdding}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] rounded-2xl p-4">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle>Agregar pedido</DialogTitle>
            <DialogDescription>Toca un pedido para sumarlo a esta orden.</DialogDescription>
          </DialogHeader>
          <div className="divide-y divide-border/40 overflow-y-auto">
            {isPending && <Loader2 className="mx-auto my-8 size-6 animate-spin text-muted-foreground" />}
            {(error || (data && available.length === 0)) && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {error ? "No se pudieron cargar los pedidos" : "No quedan pedidos sin orden de compra"}
              </p>
            )}
            {available.map((order) => (
              <button
                key={order.orderId}
                type="button"
                disabled={disabled || mutation.isPending}
                onClick={() => save([...includedIds, order.orderId])}
                className="flex min-h-14 w-full items-center justify-between gap-3 px-1 py-3 text-left active:bg-muted disabled:opacity-50"
              >
                <span className="min-w-0">
                  <span className="block text-base font-bold leading-snug break-words">
                    {order.localName ?? "Cliente"}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    #{order.orderId} · {formatChileanPeso(orderTotal(order))}
                  </span>
                </span>
                <Plus className="size-5 shrink-0 text-primary" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
