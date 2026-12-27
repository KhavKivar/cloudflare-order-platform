import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import type { Client } from "@/features/client/api/client.schema";
import { createOrder } from "@/features/orders/api/create-order";
import type { OrderListItem, OrdersResponse } from "@/features/orders/api/get-orders";
import { NewOrderClientStep } from "@/features/orders/components/new-order-client-step";
import { NewOrderProductsStep } from "@/features/orders/components/new-order-products-step";
import { NewOrderReviewSheet } from "@/features/orders/components/new-order-review-sheet";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { orderTotal } from "@/features/orders/lib/order-amounts";
import { useNewOrderStore } from "@/features/orders/state/use-new-order";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

const RECENT_CLIENTS = 6;
const FREQUENT_PRODUCTS = 8;

// Los pedidos traen el nombre del local, no el id del cliente.
const recentClientsFrom = (orders: OrderListItem[], clients: Client[]) => {
  const names = [...new Set(orders.map((order) => order.localName))].slice(0, RECENT_CLIENTS);
  return names
    .map((name) => clients.find((client) => client.localName === name))
    .filter((client) => client !== undefined);
};

const frequentProductIdsFor = (client: Client, orders: OrderListItem[]) => {
  const counts = new Map<number, number>();
  for (const order of orders) {
    if (order.localName !== client.localName) continue;
    for (const line of order.lines) counts.set(line.productId, (counts.get(line.productId) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, FREQUENT_PRODUCTS)
    .map(([productId]) => productId);
};

export default function OrderCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const { client, lines, setClient, setQuantity, setPrice, reset } = useNewOrderStore();
  const [reviewOpen, setReviewOpen] = useState(false);

  const clientsQuery = useQuery({ queryKey: queryKeys.clients, queryFn: queryFns.clients });
  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  const clients = clientsQuery.data?.clients ?? [];
  const products = productsQuery.data?.products ?? [];
  const orders = ordersQuery.data?.orders ?? [];

  const reviewLines = lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    return { ...line, name: product?.name ?? "Producto", sellPriceClient: product?.sellPriceClient ?? 0 };
  });
  const total = orderTotal(lines);
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);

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
        lines: reviewLines.map((line) => ({
          lineId: 0,
          productId: line.productId,
          quantity: line.quantity,
          pricePerUnit: line.pricePerUnit,
          lineTotal: line.pricePerUnit * line.quantity,
          productName: line.name,
          buyPriceSupplier: products.find((p) => p.id === line.productId)?.buyPriceSupplier ?? 0,
        })),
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

  const confirm = () => {
    if (!client) return;
    mutation.mutate({
      clientId: Number(client.id),
      items: lines.map(({ productId, quantity, pricePerUnit }) => ({ productId, quantity, pricePerUnit })),
    });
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
        onSelect={setClient}
      />
    );
  }

  return (
    <div className="pb-24">
      <NewOrderProductsStep
        client={client}
        products={products}
        frequentProductIds={frequentProductIdsFor(client, orders)}
        lines={lines}
        onChangeClient={() => setClient(null)}
        onQuantityChange={(product, quantity) => setQuantity(product.id, quantity, product.sellPriceClient)}
      />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/50 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="mx-auto max-w-2xl">
          {lines.length === 0 ? (
            <p className="flex h-14 items-center justify-center gap-2 text-muted-foreground">
              <ShoppingBag className="h-5 w-5" />
              Toca + para agregar productos
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              className="flex h-14 w-full items-center gap-3 rounded-2xl bg-primary px-4 text-primary-foreground shadow-lg shadow-primary/25 transition active:scale-[0.98] touch-manipulation"
            >
              <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-primary-foreground/20 px-2 text-sm font-black tabular-nums">
                {units}
              </span>
              <span className="flex-1 text-left text-base font-bold">Revisar pedido</span>
              <span className="text-lg font-black tabular-nums">{formatChileanPeso(total)}</span>
            </button>
          )}
        </div>
      </div>

      <NewOrderReviewSheet
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        clientName={client.localName}
        lines={reviewLines}
        onQuantityChange={(productId, quantity) => {
          if (quantity <= 0 && lines.length === 1) setReviewOpen(false);
          setQuantity(productId, quantity, 0);
        }}
        onPriceChange={setPrice}
        onConfirm={confirm}
        onDiscard={() => {
          if (!window.confirm("¿Descartar este pedido?")) return;
          setReviewOpen(false);
          reset();
        }}
        isSaving={mutation.isPending}
        isOffline={isOffline}
      />
    </div>
  );
}
