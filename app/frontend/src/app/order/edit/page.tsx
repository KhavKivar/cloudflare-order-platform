import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useOutletContext } from "react-router";
import { toast } from "sonner";

import type { EditOrderForm } from "@/app/order/edit/layout";
import { Skeleton } from "@/components/ui/skeleton";
import type { OrderDetail } from "@/features/orders/api/get-order";
import type { OrdersResponse } from "@/features/orders/api/get-orders";
import { updateOrder } from "@/features/orders/api/update-order";
import { OrderFormScreen } from "@/features/orders/components/order-form-screen";
import { queryFns, queryKeys } from "@/features/orders/config/constants";

export default function OrderEditPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { order, lines } = useOutletContext<EditOrderForm>();
  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });

  const products = productsQuery.data?.products ?? [];

  const mutation = useMutation({
    mutationFn: () => updateOrder(order.orderId, { clientId: order.clientId, items: lines }),
    onSuccess: () => {
      // Se escriben en la caché para que Ventas no muestre un instante el pedido anterior.
      const savedLines = lines.map((line) => {
        const product = products.find((p) => p.id === line.productId);
        return {
          ...line,
          lineId: 0,
          lineTotal: line.pricePerUnit * line.quantity,
          productName: product?.name ?? null,
          buyPriceSupplier: product?.buyPriceSupplier ?? 0,
        };
      });
      queryClient.setQueryData<OrdersResponse>(
        queryKeys.orders,
        (old) =>
          old && {
            orders: old.orders.map((o) => (o.orderId === order.orderId ? { ...o, lines: savedLines } : o)),
          },
      );
      queryClient.setQueryData<OrderDetail>(
        queryKeys.order(order.orderId),
        (old) => old && { ...old, lines: savedLines },
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      toast.success(`Pedido #${order.orderId} actualizado`);
      navigate("/order", { replace: true });
    },
    onError: () => toast.error("No se pudo actualizar el pedido"),
  });

  if (productsQuery.isPending) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-3">
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <OrderFormScreen
      orderId={order.orderId}
      localName={order.localName ?? "Cliente"}
      products={products}
      lines={lines}
      confirmLabel="Actualizar pedido"
      onConfirm={() => mutation.mutate()}
      isSaving={mutation.isPending}
      discardLabel="Descartar cambios"
      onDiscard={() => navigate("/order")}
    />
  );
}
