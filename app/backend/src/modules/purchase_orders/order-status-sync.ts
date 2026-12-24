const PROGRESS = ["pending", "delivered", "delivered_paid"] as const;
type OrderProgress = (typeof PROGRESS)[number];

const ORDER_STATUS: Record<string, OrderProgress | undefined> = {
  pending: "pending",
  // "delivered" no se usa por ahora: al recibir la orden, sus pedidos siguen pendientes.
  received: "pending",
  paid: "delivered_paid",
};

export const orderStatusFor = (purchaseOrderStatus: string): OrderProgress =>
  ORDER_STATUS[purchaseOrderStatus] ?? "pending";

// Al avanzar, un pedido que ya iba más adelante no retrocede; al devolver la
// orden a un estado anterior (un toque por error), sus pedidos vuelven con ella.
export function orderStatusesToSync(current: string, next: string): OrderProgress[] {
  if (!ORDER_STATUS[next]) return [];
  const from = PROGRESS.indexOf(orderStatusFor(current));
  const to = PROGRESS.indexOf(orderStatusFor(next));
  return to < from ? PROGRESS.slice(to + 1) : PROGRESS.slice(0, to);
}
