import type { OrderListItem } from "@/features/orders/api/get-orders";
import type { Revenue } from "@/features/revenue/api/revenue-schema";

const pad = (n: number) => String(n).padStart(2, "0");

// Ganancia por día calculada con la hora local del dispositivo (Chile). /revenue agrupa por día
// UTC, y lo vendido después de las 21:00 aparecía en el día siguiente.
export const dailyRevenueFromOrders = (orders: OrderListItem[]): Revenue[] => {
  const byDay = new Map<string, number>();
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    const date = new Date(order.createdAt);
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const profit = order.lines.reduce(
      (sum, line) => sum + (line.pricePerUnit - line.buyPriceSupplier) * line.quantity,
      0,
    );
    byDay.set(day, (byDay.get(day) ?? 0) + profit);
  }
  return [...byDay].map(([day, revenue]) => ({ day, revenue }));
};
