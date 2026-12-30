import { useQuery } from "@tanstack/react-query";
import { useOutletContext } from "react-router";

import type { EditOrderForm } from "@/app/order/edit/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderClientStep } from "@/features/orders/components/order-client-step";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { recentClientsFrom } from "@/features/orders/lib/client-history";
import { useGoBack } from "@/hooks/use-go-back";

export default function OrderEditClientPage() {
  const { order, changeClient } = useOutletContext<EditOrderForm>();
  const goBack = useGoBack(`/order/${order.orderId}/edit`);
  const clientsQuery = useQuery({ queryKey: queryKeys.clients, queryFn: queryFns.clients });
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });

  if (clientsQuery.isPending) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 pt-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (!clientsQuery.data) {
    return (
      <p className="mt-10 px-6 text-center text-muted-foreground">
        No se pudieron cargar los clientes. Revisa la conexión.
      </p>
    );
  }

  const { clients } = clientsQuery.data;
  return (
    <OrderClientStep
      clients={clients}
      recentClients={recentClientsFrom(ordersQuery.data?.orders ?? [], clients)}
      onSelect={(client) => {
        changeClient(client);
        goBack();
      }}
    />
  );
}
