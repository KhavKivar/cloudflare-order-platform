import type { PurchaseOrderListItem } from "@/features/purchase-orders/api/get-purchase-orders";

export const PURCHASE_ORDER_STATUS: Record<
  PurchaseOrderListItem["status"],
  { label: string; className: string }
> = {
  pending: { label: "Pendiente", className: "bg-amber-500/20 text-amber-700 dark:text-amber-400" },
  received: { label: "Recibido", className: "bg-blue-500/15 text-blue-700 dark:text-blue-400" },
  paid: { label: "Pagado", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  cancelled: { label: "Cancelado", className: "bg-destructive/10 text-destructive" },
};
