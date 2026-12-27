import type { OrderListItem } from "@/features/orders/api/get-orders";

export const ORDER_FILTERS = [
  { value: "pending", label: "Pendientes", matches: (o: OrderListItem) => o.status === "pending" },
  // "Sin OC" es un estado: la venta no necesita orden de compra. No es lo mismo que un pedido
  // pendiente que todavía no se agrega a una.
  { value: "no_oc", label: "Sin OC", matches: (o: OrderListItem) => o.status === "paid" },
  { value: "all", label: "Todos", matches: () => true },
  { value: "cancelled", label: "Cancelados", matches: (o: OrderListItem) => o.status === "cancelled" },
] as const;

export type OrderFilter = (typeof ORDER_FILTERS)[number]["value"];

export const orderFilterFrom = (value: string | null): OrderFilter =>
  ORDER_FILTERS.find((filter) => filter.value === value)?.value ?? "pending";

export const matchesOrderFilter = (order: OrderListItem, filter: OrderFilter) =>
  ORDER_FILTERS.find((f) => f.value === filter)!.matches(order);
