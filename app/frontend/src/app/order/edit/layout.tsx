import { useQuery } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { useState } from "react";
import { Outlet, useNavigate, useParams } from "react-router";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Client } from "@/features/client/api/client.schema";
import type { OrderDetail } from "@/features/orders/api/get-order";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import type { OrderForm } from "@/features/orders/state/order-form-context";
import { type NewOrderLine, withLine, withoutLine } from "@/features/orders/state/use-new-order";

export type EditOrderForm = OrderForm & {
  order: OrderDetail;
  localName: string;
  // null mientras el pedido sigue con su cliente.
  changedClient: Client | null;
  changeClient: (client: Client) => void;
};

export default function EditOrderLayout() {
  const navigate = useNavigate();
  const orderId = Number(useParams().id);
  const { data: order, error } = useQuery({
    queryKey: queryKeys.order(orderId),
    queryFn: queryFns.order(orderId),
    enabled: orderId > 0,
  });

  if (!(orderId > 0) || (error && !order)) {
    return (
      <div className="mx-auto mt-16 max-w-md px-6 text-center">
        <AlertCircle className="mx-auto mb-3 h-10 w-10 text-destructive/60" />
        <p className="text-lg font-bold">No se pudo cargar el pedido</p>
        <Button onClick={() => navigate("/order")} className="mt-6 h-12 rounded-2xl px-8 font-bold">
          Volver a Ventas
        </Button>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-3">
        <Skeleton className="h-17 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }
  return <EditOrderOutlet key={orderId} order={order} />;
}

// Los cambios viven aquí mientras se pasa por el catálogo, y se pierden al salir de editar.
function EditOrderOutlet({ order }: { order: OrderDetail }) {
  const [changedLines, setChangedLines] = useState<NewOrderLine[] | null>(null);
  const [changedClient, changeClient] = useState<Client | null>(null);
  const lines =
    changedLines ??
    order.lines.map(({ productId, quantity, pricePerUnit }) => ({ productId, quantity, pricePerUnit }));

  return (
    <Outlet
      context={
        {
          order,
          orderId: order.orderId,
          localName: changedClient?.localName ?? order.localName ?? "Cliente",
          changedClient,
          changeClient,
          lines,
          saveLine: (line) => setChangedLines(withLine(lines, line)),
          removeLine: (productId) => setChangedLines(withoutLine(lines, productId)),
        } satisfies EditOrderForm
      }
    />
  );
}
