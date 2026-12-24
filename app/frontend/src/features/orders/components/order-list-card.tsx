import { ClipboardList, Copy, Pencil } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { CardActions } from "@/components/card-actions";
import { StatusStrip, StatusToggle } from "@/components/status-picker";
import type { OrderListItem } from "@/features/orders/api/get-orders";
import { DeleteOrderButton } from "@/features/orders/components/delete-order-button";
import { OrderSummaryCard } from "@/features/orders/components/order-summary-card";
import { copyOrder } from "@/features/orders/lib/copy-order";
import { ORDER_STATUS, ORDER_STATUSES } from "@/features/orders/lib/order-status";
import { useOrderStatus } from "@/features/orders/state/use-order-status";
import { useOfflineStatus } from "@/hooks/use-offline";

export function OrderListCard({ order }: { order: OrderListItem }) {
  const navigate = useNavigate();
  const { isOffline } = useOfflineStatus();
  const [isPicking, setIsPicking] = useState(false);
  const { mutate, isPending } = useOrderStatus(order.orderId);

  return (
    <OrderSummaryCard
      order={order}
      onClick={() => navigate(`/order/${order.orderId}`)}
      statusControl={
        <StatusToggle
          status={ORDER_STATUS[order.status]}
          isOpen={isPicking}
          isUpdating={isPending}
          onToggle={() => setIsPicking(!isPicking)}
        />
      }
      statusStrip={
        isPicking && (
          <StatusStrip
            statuses={ORDER_STATUSES}
            config={ORDER_STATUS}
            current={order.status}
            disabled={isOffline || isPending}
            onSelect={(status) => mutate(status, { onSuccess: () => setIsPicking(false) })}
          />
        )
      }
      actions={
        <CardActions
          actions={[
            { label: "Copiar", icon: Copy, onClick: () => copyOrder(order) },
            { label: "Editar", icon: Pencil, onClick: () => navigate(`/order/${order.orderId}/edit`) },
            ...(order.purchaseOrderId
              ? [
                  {
                    label: `Orden #${order.purchaseOrderId}`,
                    icon: ClipboardList,
                    onClick: () => navigate(`/purchase-order/${order.purchaseOrderId}`),
                  },
                ]
              : []),
          ]}
        >
          {!order.purchaseOrderId && <DeleteOrderButton orderId={order.orderId} label="Eliminar" inCard />}
        </CardActions>
      }
    />
  );
}
