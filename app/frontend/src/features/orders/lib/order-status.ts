import type { OrderLine, OrderListItem } from "@/features/orders/api/get-orders";

type OrderStatus = OrderListItem["status"];

export const ORDER_STATUS: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "Pendiente", className: "bg-amber-500/20 text-amber-700 dark:text-amber-400" },
  delivered: { label: "Entregado", className: "bg-blue-500/15 text-blue-700 dark:text-blue-400" },
  delivered_paid: {
    label: "Completado",
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  },
  paid: { label: "Sin OC", className: "bg-muted text-foreground" },
  cancelled: { label: "Cancelado", className: "bg-destructive/10 text-destructive" },
};

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "delivered",
  "delivered_paid",
  "paid",
  "cancelled",
];

export const isAwaitingPurchase = (order: OrderListItem) =>
  order.purchaseOrderId === null && order.status !== "cancelled" && order.status !== "paid";

export const orderTotal = (order: { lines: Pick<OrderLine, "pricePerUnit" | "quantity">[] }) =>
  order.lines.reduce((sum, line) => sum + line.pricePerUnit * line.quantity, 0);

export const orderProfit = (order: Pick<OrderListItem, "lines">) =>
  order.lines.reduce(
    (sum, line) => sum + (line.pricePerUnit - line.buyPriceSupplier) * line.quantity,
    0,
  );

export const productCount = (count: number) => `${count} ${count === 1 ? "producto" : "productos"}`;

export const shortDate = (date: string) =>
  new Date(date).toLocaleDateString("es-CL", { day: "numeric", month: "short" });
