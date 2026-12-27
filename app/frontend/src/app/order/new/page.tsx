import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import { createOrder } from "@/features/orders/api/create-order";
import type { OrderListItem, OrdersResponse } from "@/features/orders/api/get-orders";
import { NewOrderClientStep } from "@/features/orders/components/new-order-client-step";
import { OrderFormScreen } from "@/features/orders/components/order-form-screen";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { recentClientsFrom } from "@/features/orders/lib/client-history";
import { useNewOrderStore } from "@/features/orders/state/use-new-order";

export default function OrderCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { client, lines, setClient, reset } = useNewOrderStore();

  const clientsQuery = useQuery({ queryKey: queryKeys.clients, queryFn: queryFns.clients });
  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  const clients = clientsQuery.data?.clients ?? [];
  const products = productsQuery.data?.products ?? [];
  const orders = ordersQuery.data?.orders ?? [];

  const mutation = useMutation({
    mutationFn: createOrder,
    onSuccess: (created) => {
      const newOrder: OrderListItem = {
        orderId: created.id,
        purchaseOrderId: created.purchaseOrderId,
        createdAt: created.createdAt,
        status: created.status,
        localName: client?.localName ?? null,
        phone: client?.phone ?? null,
        address: client?.address ?? null,
        lines: lines.map((line) => {
          const product = products.find((p) => p.id === line.productId);
          return {
            ...line,
            lineId: 0,
            lineTotal: line.pricePerUnit * line.quantity,
            productName: product?.name ?? null,
            buyPriceSupplier: product?.buyPriceSupplier ?? 0,
          };
        }),
      };
      queryClient.setQueryData<OrdersResponse>(queryKeys.orders, (old) => ({
        orders: [newOrder, ...(old?.orders ?? [])],
      }));
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      reset();
      toast.success(`Pedido #${created.id} creado`);
      navigate("/order?estado=pending", { replace: true });
    },
    onError: () => toast.error("No se pudo crear el pedido"),
  });

  const discard = () => {
    if (!window.confirm("¿Descartar este pedido?")) return;
    reset();
    navigate("/order");
  };

  if (clientsQuery.isPending || productsQuery.isPending) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 pt-4">
        <Skeleton className="h-12 w-full rounded-2xl" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (clientsQuery.error || productsQuery.error) {
    return (
      <div className="mx-auto mt-16 max-w-md px-6 text-center">
        <AlertCircle className="mx-auto mb-3 h-10 w-10 text-destructive/60" />
        <p className="text-lg font-bold">No se pudieron cargar clientes o productos</p>
        <p className="mt-1 text-sm text-muted-foreground">Revisa la conexión y vuelve a intentar.</p>
      </div>
    );
  }

  if (!client) {
    return (
      <NewOrderClientStep
        clients={clients}
        recentClients={recentClientsFrom(orders, clients)}
        onSelect={(selected) => {
          setClient(selected);
          if (lines.length === 0) navigate("/order/new/product");
        }}
      />
    );
  }

  return (
    <OrderFormScreen
      orderId={null}
      localName={client.localName}
      onChangeClient={() => setClient(null)}
      products={products}
      lines={lines}
      confirmLabel="Confirmar pedido"
      onConfirm={() => mutation.mutate({ clientId: Number(client.id), items: lines })}
      isSaving={mutation.isPending}
      discardLabel="Descartar pedido"
      onDiscard={discard}
    />
  );
}
