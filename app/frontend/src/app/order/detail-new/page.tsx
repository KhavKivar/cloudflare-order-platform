import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Copy, Pencil } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { PageStatus } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { deleteOrder } from "@/features/orders/api/delete-order";
import type { OrderListItem } from "@/features/orders/api/get-orders";
import { updateOrderStatus, type OrderStatus } from "@/features/orders/api/update-order-status";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { ORDER_STATUS, orderTotal } from "@/features/orders/lib/order-status";
import { useOfflineStatus } from "@/hooks/use-offline";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

const STATUSES: OrderStatus[] = ["pending", "delivered", "delivered_paid", "paid", "cancelled"];

const copyOrder = async (order: OrderListItem) => {
  const text = [
    `📦 Local: ${order.localName ?? "Cliente"}`,
    `🗓️ Fecha: ${new Date(order.createdAt).toLocaleDateString("es-CL")}`,
    "",
    ...order.lines.map(
      (line) =>
        `• ${line.productName ?? "Producto"}: ${line.quantity} x ${formatChileanPeso(line.pricePerUnit)} = ${formatChileanPeso(line.pricePerUnit * line.quantity)}`,
    ),
    "",
    `💰 Total: ${formatChileanPeso(orderTotal(order))}`,
  ].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Pedido copiado");
  } catch {
    toast.error("Error al copiar");
  }
};

export default function OrderDetailNewPage() {
  const navigate = useNavigate();
  const orderId = Number(useParams().id);
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  const statusMutation = useMutation({
    mutationFn: (status: OrderStatus) => updateOrderStatus(orderId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
    onError: () => toast.error("No se pudo cambiar el estado"),
  });
  const deleteMutation = useMutation({
    mutationFn: () => deleteOrder(orderId),
    onSuccess: () => {
      toast.success("Pedido eliminado");
      navigate("/order", { replace: true });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    },
    onError: () => toast.error("No se pudo eliminar el pedido"),
  });

  const order = data?.orders.find((item) => item.orderId === orderId);
  if (!order) {
    const message = data ? "Este pedido ya no existe" : error && "No se pudo cargar el pedido";
    return <PageStatus errorMessage={message} onRetry={refetch} />;
  }
  const profit = order.lines.reduce(
    (sum, line) => sum + (line.pricePerUnit - line.buyPriceSupplier) * line.quantity,
    0,
  );

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4">
      <header className="px-1">
        <h1 className="text-2xl font-black leading-tight tracking-tight break-words">
          {order.localName ?? "Cliente"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pedido #{order.orderId} ·{" "}
          {new Date(order.createdAt).toLocaleDateString("es-CL", { day: "numeric", month: "long" })}
        </p>
      </header>

      <section className="rounded-2xl border border-border/60 bg-card shadow-sm">
        <ul className="divide-y divide-border/40 px-4">
          {order.lines.map((line) => (
            <li key={line.lineId} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-base font-bold leading-snug break-words">{line.productName ?? "Producto"}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {line.quantity} × {formatChileanPeso(line.pricePerUnit)}
                </p>
              </div>
              <span className="shrink-0 text-base font-bold">
                {formatChileanPeso(line.pricePerUnit * line.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-end justify-between border-t border-border/60 p-4">
          <span className="text-sm text-muted-foreground">Ganas {formatChileanPeso(profit)}</span>
          <span className="text-2xl font-black">{formatChileanPeso(orderTotal(order))}</span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => copyOrder(order)} className="h-12 gap-2 rounded-xl text-base font-bold">
          <Copy className="size-5" />
          Copiar
        </Button>
        <Button
          variant="outline"
          onClick={() => navigate(`/order/${orderId}/edit`)}
          className="h-12 gap-2 rounded-xl text-base font-bold"
        >
          <Pencil className="size-5" />
          Editar
        </Button>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-lg font-black">Estado</h2>
        <div className="grid grid-cols-2 gap-2">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={order.status === status}
              disabled={isOffline || statusMutation.isPending || order.status === status}
              onClick={() => statusMutation.mutate(status)}
              className={cn(
                "h-12 rounded-xl border text-sm font-bold touch-manipulation",
                order.status === status
                  ? cn("border-transparent", ORDER_STATUS[status].className)
                  : "border-border bg-card text-muted-foreground disabled:opacity-50",
              )}
            >
              {ORDER_STATUS[status].label}
            </button>
          ))}
        </div>
      </section>

      {order.purchaseOrderId ? (
        <Button
          variant="outline"
          onClick={() => navigate(`/purchase-order/${order.purchaseOrderId}`)}
          className="h-12 justify-between rounded-xl text-base font-bold"
        >
          Está en la orden #{order.purchaseOrderId}
          <ChevronRight className="size-5" />
        </Button>
      ) : (
        <ConfirmDeleteButton
          label="Eliminar pedido"
          title={`¿Eliminar el pedido #${orderId}?`}
          description="Se borra para siempre. Si solo se cayó la venta, puedes marcarlo como Cancelado."
          disabled={isOffline}
          isDeleting={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate()}
        />
      )}
    </div>
  );
}
