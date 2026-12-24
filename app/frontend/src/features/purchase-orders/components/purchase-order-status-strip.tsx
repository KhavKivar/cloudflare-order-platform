import { StatusStrip } from "@/components/status-picker";
import type { PurchaseOrderStatus } from "@/features/purchase-orders/api/update-purchase-order-status";
import { PURCHASE_ORDER_STATUS } from "@/features/purchase-orders/config/status";
import { useOfflineStatus } from "@/hooks/use-offline";

const STATUSES: PurchaseOrderStatus[] = ["pending", "received", "paid"];

type Props = {
  current: string;
  isPending: boolean;
  onSelect: (status: PurchaseOrderStatus) => void;
};

export function PurchaseOrderStatusStrip({ current, isPending, onSelect }: Props) {
  const { isOffline } = useOfflineStatus();
  return (
    <div className="flex flex-col gap-2">
      <StatusStrip
        statuses={STATUSES}
        config={PURCHASE_ORDER_STATUS}
        current={current}
        disabled={isOffline || isPending}
        onSelect={onSelect}
      />
      <p className="text-sm text-muted-foreground">
        Al marcar Recibido, los pedidos quedan Entregados; al marcar Pagado, Completados.
      </p>
    </div>
  );
}
