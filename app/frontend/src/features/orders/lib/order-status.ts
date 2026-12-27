import type { OrderStatus } from "@/features/orders/api/update-order-status";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  paid: "Sin OC",
  delivered: "Entregado",
  delivered_paid: "Completado",
  cancelled: "Cancelado",
};

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-warning/15 text-amber-700 dark:text-warning",
  paid: "bg-slate-200 text-slate-600 dark:bg-slate-500/20 dark:text-slate-300",
  delivered: "bg-emerald/10 text-emerald",
  delivered_paid: "bg-primary/10 text-primary",
  cancelled: "bg-destructive/10 text-destructive",
};

export const ORDER_STATUS_DOTS: Record<OrderStatus, string> = {
  pending: "bg-warning",
  paid: "bg-slate-400",
  delivered: "bg-emerald",
  delivered_paid: "bg-primary",
  cancelled: "bg-destructive/60",
};

// "Entregado" no se elige a mano.
export const SELECTABLE_ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "delivered_paid",
  "cancelled",
];
