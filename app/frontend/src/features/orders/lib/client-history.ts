import type { Client } from "@/features/client/api/client.schema";
import type { OrderListItem } from "@/features/orders/api/get-orders";

// Los pedidos vienen del más nuevo al más viejo, y traen el nombre del local, no el id del cliente.

const RECENT_CLIENTS = 6;
const FREQUENT_PRODUCTS = 8;

const ordersOf = (client: Client, orders: OrderListItem[]) =>
  orders.filter((order) => order.localName === client.localName && order.status !== "cancelled");

export const recentClientsFrom = (orders: OrderListItem[], clients: Client[]) =>
  [...new Set(orders.map((order) => order.localName))]
    .slice(0, RECENT_CLIENTS)
    .map((name) => clients.find((client) => client.localName === name))
    .filter((client) => client !== undefined);

export const frequentProductIdsFor = (client: Client, orders: OrderListItem[]) => {
  const counts = new Map<number, number>();
  for (const line of ordersOf(client, orders).flatMap((order) => order.lines)) {
    counts.set(line.productId, (counts.get(line.productId) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, FREQUENT_PRODUCTS)
    .map(([productId]) => productId);
};

export const lastPurchaseOf = (productId: number, client: Client, orders: OrderListItem[]) =>
  ordersOf(client, orders)
    .flatMap((order) => order.lines)
    .find((line) => line.productId === productId);
