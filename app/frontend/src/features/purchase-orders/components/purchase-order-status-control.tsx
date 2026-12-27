import { StatusToggle } from "@/components/status-picker";
import type { PurchaseOrderStatus } from "@/features/purchase-orders/api/update-purchase-order-status";
import {
  PURCHASE_ORDER_STATUS_LABELS,
  PURCHASE_ORDER_STATUS_STYLES,
} from "@/features/purchase-orders/lib/purchase-order-status";
import { cn } from "@/lib/utils";

type Props = {
  status: PurchaseOrderStatus;
  isOpen: boolean;
  isUpdating: boolean;
  onToggle: () => void;
};

export function PurchaseOrderStatusControl({ status, ...toggle }: Props) {
  const label = PURCHASE_ORDER_STATUS_LABELS[status];
  const className = PURCHASE_ORDER_STATUS_STYLES[status];
  if (status === "cancelled") {
    return <span className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-bold", className)}>{label}</span>;
  }
  return <StatusToggle label={label} className={className} {...toggle} />;
}
