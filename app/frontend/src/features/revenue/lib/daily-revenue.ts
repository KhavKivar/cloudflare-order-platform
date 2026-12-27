import type { OrderListItem } from "@/features/orders/api/get-orders";
import { orderProfit } from "@/features/orders/lib/order-amounts";
import type { Revenue } from "@/features/revenue/api/revenue-schema";
import { localDayKey } from "@/utils/local-day";

// Ganancia por día calculada con la hora local del dispositivo (Chile). /revenue agrupa por día
// UTC, y lo vendido después de las 21:00 aparecía en el día siguiente.
export const dailyRevenueFromOrders = (orders: OrderListItem[]): Revenue[] => {
  const byDay = new Map<string, number>();
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    const day = localDayKey(new Date(order.createdAt));
    byDay.set(day, (byDay.get(day) ?? 0) + orderProfit(order.lines));
  }
  return [...byDay].map(([day, revenue]) => ({ day, revenue }));
};
