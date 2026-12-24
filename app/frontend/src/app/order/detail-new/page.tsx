import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Copy, Pencil } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { PageStatus } from "@/components/page-status";
import { StatusStrip, StatusToggle } from "@/components/status-picker";
import { Button } from "@/components/ui/button";
import { deleteOrder } from "@/features/orders/api/delete-order";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { copyOrder } from "@/features/orders/lib/copy-order";
import { ORDER_STATUS, ORDER_STATUSES, orderProfit, orderTotal } from "@/features/orders/lib/order-status";
import { useOrderStatus } from "@/features/orders/state/use-order-status";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

export default function OrderDetailNewPage() {
  const navigate = useNavigate();
  const orderId = Number(useParams().id);
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  const [isPicking, setIsPicking] = useState(false);
  const statusMutation = useOrderStatus(orderId);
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

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4">
      <header className="flex flex-col gap-3 px-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-black leading-tight tracking-tight break-words">
              {order.localName ?? "Cliente"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Pedido #{order.orderId} ·{" "}
              {new Date(order.createdAt).toLocaleDateString("es-CL", { day: "numeric", month: "long" })}
            </p>
          </div>
          <StatusToggle
            status={ORDER_STATUS[order.status]}
            isOpen={isPicking}
            isUpdating={statusMutation.isPending}
            onToggle={() => setIsPicking(!isPicking)}
          />
        </div>
        {isPicking && (
          <StatusStrip
            statuses={ORDER_STATUSES}
            config={ORDER_STATUS}
            current={order.status}
            disabled={isOffline || statusMutation.isPending}
            onSelect={(status) => statusMutation.mutate(status, { onSuccess: () => setIsPicking(false) })}
          />
        )}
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
          <span className="text-sm text-muted-foreground">Ganas {formatChileanPeso(orderProfit(order))}</span>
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
