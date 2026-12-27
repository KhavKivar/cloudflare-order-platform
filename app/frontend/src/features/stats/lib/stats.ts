import type { OrderListItem } from "@/features/orders/api/get-orders";
import { orderProfit, orderTotal } from "@/features/orders/lib/order-amounts";
import { monthName, type Period, type Range } from "@/features/stats/lib/period";

// Todas estas cuentas reciben pedidos sin los cancelados.

export const inRange = (orders: OrderListItem[], { start, end }: Range) =>
  orders.filter((order) => {
    const date = new Date(order.createdAt);
    return date >= start && date < end;
  });

export const summarize = (orders: OrderListItem[]) => ({
  count: orders.length,
  sales: orders.reduce((sum, order) => sum + orderTotal(order.lines), 0),
  profit: orders.reduce((sum, order) => sum + orderProfit(order.lines), 0),
});

export type Column = {
  key: string;
  // Texto bajo la columna; vacío si no cabe.
  axis: string;
  title: string;
  profit: number;
  count: number;
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const toColumn = (orders: OrderListItem[], range: Range, axis: string, title: string): Column => {
  const { profit, count } = summarize(inRange(orders, range));
  return { key: range.start.toISOString(), axis, title: capitalize(title), profit, count };
};

// "sept." no cabe bajo una columna: todos los meses con tres letras.
const shortMonth = (date: Date) => date.toLocaleDateString("es-CL", { month: "short" }).slice(0, 3);

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const dayColumns = (orders: OrderListItem[], range: Range) => {
  const columns: Column[] = [];
  for (let day = range.start; day < range.end; day = addDays(day, 1)) {
    const title = day.toLocaleDateString("es-CL", { weekday: "long", day: "numeric" });
    const axis = day.getDate() % 7 === 1 ? String(day.getDate()) : "";
    columns.push(toColumn(orders, { start: day, end: addDays(day, 1) }, axis, title));
  }
  return columns;
};

const weekColumns = (orders: OrderListItem[], range: Range) => {
  const columns: Column[] = [];
  let lastMonth = -1;
  for (let start = range.start; start < range.end; ) {
    // Semanas de lunes a domingo, cortadas en los bordes del período.
    const nextMonday = addDays(start, 7 - ((start.getDay() + 6) % 7));
    const end = nextMonday < range.end ? nextMonday : range.end;
    const lastDay = addDays(end, -1);
    const from =
      start.getMonth() === lastDay.getMonth()
        ? start.getDate()
        : `${start.getDate()} ${shortMonth(start)}`;
    const axis = start.getMonth() === lastMonth ? "" : shortMonth(start);
    lastMonth = start.getMonth();
    const title = `${from} al ${lastDay.getDate()} ${shortMonth(lastDay)}`;
    columns.push(toColumn(orders, { start, end }, axis, title));
    start = end;
  }
  return columns;
};

const MONTH_LABELS = 12;

export const monthColumns = (orders: OrderListItem[], range: Range) => {
  const months: Date[] = [];
  for (
    let month = range.start;
    month < range.end;
    month = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  ) {
    months.push(month);
  }
  const labelEvery = Math.ceil(months.length / MONTH_LABELS);
  return months.map((start, index) =>
    toColumn(
      orders,
      { start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1) },
      index % labelEvery === 0 ? shortMonth(start) : "",
      `${monthName(start)} ${start.getFullYear()}`,
    ),
  );
};

export const periodColumns = (orders: OrderListItem[], period: Period, range: Range) => {
  if (period === "all") return monthColumns(orders, range);
  if (period === "3_months") return weekColumns(orders, range);
  return dayColumns(orders, range);
};

const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export const weekdayColumns = (orders: OrderListItem[]): Column[] =>
  WEEKDAYS.map((title, index) => {
    const { profit, count } = summarize(
      orders.filter((order) => (new Date(order.createdAt).getDay() + 6) % 7 === index),
    );
    return { key: title, axis: title.slice(0, 3).toLowerCase(), title, profit, count };
  });

export type RankingItem = { name: string; profit: number; units: number; orders: number };

const rank = (entries: { name: string; profit: number; units: number; orderId: number }[]) => {
  const byName = new Map<string, RankingItem & { ids: Set<number> }>();
  for (const { name, profit, units, orderId } of entries) {
    const item = byName.get(name) ?? { name, profit: 0, units: 0, orders: 0, ids: new Set() };
    item.profit += profit;
    item.units += units;
    item.ids.add(orderId);
    item.orders = item.ids.size;
    byName.set(name, item);
  }
  return [...byName.values()].sort((a, b) => b.profit - a.profit);
};

const rankLines = (
  orders: OrderListItem[],
  nameOf: (order: OrderListItem, line: OrderListItem["lines"][number]) => string,
): RankingItem[] =>
  rank(
    orders.flatMap((order) =>
      order.lines.map((line) => ({
        name: nameOf(order, line),
        profit: orderProfit([line]),
        units: line.quantity,
        orderId: order.orderId,
      })),
    ),
  );

export const rankClients = (orders: OrderListItem[]) =>
  rankLines(orders, (order) => order.localName ?? "Sin nombre");

export const rankProducts = (orders: OrderListItem[]) =>
  rankLines(orders, (_, line) => line.productName ?? "Sin nombre");

export const rankTypes = (orders: OrderListItem[], typeOf: (productId: number) => string) =>
  rankLines(orders, (_, line) => typeOf(line.productId));

const USUAL_CLIENT_ORDERS = 3;
const QUIET_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

// Clientes habituales que llevan más de un mes sin pedir, primero los que más dejaban.
export const quietClients = (orders: OrderListItem[], now: Date) => {
  const lastOrder = new Map<string, number>();
  for (const order of orders) {
    const name = order.localName ?? "Sin nombre";
    lastOrder.set(name, Math.max(lastOrder.get(name) ?? 0, new Date(order.createdAt).getTime()));
  }
  return rankClients(orders)
    .filter((client) => client.orders >= USUAL_CLIENT_ORDERS)
    .map((client) => ({
      ...client,
      days: Math.floor((now.getTime() - lastOrder.get(client.name)!) / DAY_MS),
    }))
    .filter((client) => client.days > QUIET_DAYS);
};
