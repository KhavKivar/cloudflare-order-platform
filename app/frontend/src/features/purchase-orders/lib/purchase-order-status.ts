import type { PurchaseOrderStatus } from "@/features/purchase-orders/api/update-purchase-order-status";

export const PURCHASE_ORDER_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  pending: "Pendiente",
  received: "Recibido",
  paid: "Pagado",
  cancelled: "Cancelado",
};

export const PURCHASE_ORDER_STATUS_STYLES: Record<PurchaseOrderStatus, string> = {
  pending: "bg-warning/15 text-amber-700 dark:text-warning",
  received: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  cancelled: "bg-destructive/10 text-destructive",
};

// "Cancelado" no se elige a mano, y una orden cancelada ya no cambia de estado.
export const SELECTABLE_PURCHASE_ORDER_STATUSES: PurchaseOrderStatus[] = ["pending", "received", "paid"];
