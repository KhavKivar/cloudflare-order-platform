import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Loader2, Pencil, Plus, Store } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { createOrder } from "@/features/orders/api/create-order";
import type { OrderListItem, OrdersResponse } from "@/features/orders/api/get-orders";
import { NewOrderClientStep } from "@/features/orders/components/new-order-client-step";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { recentClientsFrom } from "@/features/orders/lib/client-history";
import { orderTotal } from "@/features/orders/lib/order-amounts";
import { useNewOrderStore } from "@/features/orders/state/use-new-order";
import { useOfflineStatus } from "@/hooks/use-offline";
import { formatChileanPeso } from "@/utils/format-currency";

export default function OrderCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isOffline } = useOfflineStatus();
  const { client, lines, setClient, reset } = useNewOrderStore();

  const clientsQuery = useQuery({ queryKey: queryKeys.clients, queryFn: queryFns.clients });
  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  const clients = clientsQuery.data?.clients ?? [];
  const products = productsQuery.data?.products ?? [];
  const orders = ordersQuery.data?.orders ?? [];

  const orderLines = lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    return {
      ...line,
      name: product?.name ?? "Producto",
      buyPriceSupplier: product?.buyPriceSupplier ?? 0,
    };
  });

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
        lines: orderLines.map((line) => ({
          lineId: 0,
          productId: line.productId,
          quantity: line.quantity,
          pricePerUnit: line.pricePerUnit,
          lineTotal: line.pricePerUnit * line.quantity,
          productName: line.name,
          buyPriceSupplier: line.buyPriceSupplier,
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
    <div className="mx-auto max-w-2xl px-4 pt-3 pb-36">
      <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-3 pl-4">
        <Store className="h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Pedido para</p>
          <p className="break-words font-bold leading-snug">{client.localName}</p>
        </div>
        <button
          type="button"
          onClick={() => setClient(null)}
          className="h-11 shrink-0 rounded-xl px-3 text-sm font-bold text-primary active:bg-primary/10"
        >
          Cambiar
        </button>
      </div>

      {orderLines.length > 0 && (
        <div className="mt-4 divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card">
          {orderLines.map((line) => (
            <button
              key={line.productId}
              type="button"
              onClick={() => navigate(`/order/new/product/${line.productId}`)}
              className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-muted/60 touch-manipulation"
            >
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold leading-snug">{line.name}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {line.quantity} × {formatChileanPeso(line.pricePerUnit)}
                </span>
              </span>
              <span className="shrink-0 font-bold tabular-nums">
                {formatChileanPeso(line.quantity * line.pricePerUnit)}
              </span>
              <Pencil className="h-4 w-4 shrink-0 text-muted-foreground/50" />
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate("/order/new/product")}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-primary/5 text-base font-bold text-primary transition active:scale-[0.98] touch-manipulation"
      >
        <Plus className="h-5 w-5" />
        {orderLines.length === 0 ? "Agregar producto" : "Agregar otro producto"}
      </button>

      <button
        type="button"
        onClick={discard}
        disabled={mutation.isPending}
        className="mt-2 h-11 w-full text-sm font-semibold text-muted-foreground active:text-destructive"
      >
        Descartar pedido
      </button>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/50 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="mx-auto max-w-2xl">
          <div className="mb-3 flex items-baseline justify-between px-1">
            <span className="font-semibold text-muted-foreground">Total</span>
            <span className="text-3xl font-black tracking-tight tabular-nums">
              {formatChileanPeso(orderTotal(lines))}
            </span>
          </div>
          {isOffline && (
            <p className="mb-2 px-1 text-sm font-semibold text-destructive">
              Sin conexión: no se puede guardar.
            </p>
          )}
          <Button
            onClick={() => mutation.mutate({ clientId: Number(client.id), items: lines })}
            disabled={mutation.isPending || isOffline || lines.length === 0}
            className="h-14 w-full rounded-2xl text-base font-bold"
          >
            {mutation.isPending && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
            {mutation.isPending ? "Guardando…" : "Confirmar pedido"}
          </Button>
        </div>
      </div>
    </div>
  );
}
