import { useQuery } from "@tanstack/react-query";
import { BarChart3, ClipboardList, Package, Plus, TrendingUp } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

import { Skeleton } from "@/components/ui/skeleton";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { orderProfit, orderTotal } from "@/features/orders/lib/order-amounts";
import { matchesOrderFilter } from "@/features/orders/lib/order-filters";
import { ORDER_STATUS_DOTS, ORDER_STATUS_LABELS } from "@/features/orders/lib/order-status";
import { dailyRevenueFromOrders } from "@/features/revenue/lib/daily-revenue";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";
import { dayLabel, localDayKey } from "@/utils/local-day";

const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const RECENT_ORDERS = 5;

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.state && typeof location.state === "object" && "toast" in location.state) {
      const message = (location.state as { toast: string }).toast;
      setTimeout(() => toast.success(message), 100);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const { data, isPending } = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });
  const orders = data?.orders ?? [];

  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const revenue = dailyRevenueFromOrders(orders);
  // "2026-12" es prefijo de todos los días de diciembre de 2026.
  const monthRevenue = (month: Date) => {
    const prefix = localDayKey(month).slice(0, 7);
    return revenue.filter((r) => r.day.startsWith(prefix)).reduce((sum, r) => sum + r.revenue, 0);
  };

  const todayKey = localDayKey(now);
  const todayOrders = orders.filter(
    (order) => order.status !== "cancelled" && localDayKey(new Date(order.createdAt)) === todayKey,
  );
  const pendingOrders = orders.filter((order) => matchesOrderFilter(order, "pending"));
  const withoutPurchaseOrder = orders.filter((order) => matchesOrderFilter(order, "no_oc"));

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pt-4 pb-8">
        <button
          type="button"
          onClick={() => navigate("/stats")}
          className="rounded-3xl bg-foreground p-5 text-left text-background shadow-lg transition active:scale-[0.99] touch-manipulation"
        >
          <span className="flex items-center gap-1.5 text-sm font-semibold opacity-70">
            <TrendingUp className="h-4 w-4" />
            Ganancia de {MONTH_NAMES[now.getMonth()]}
          </span>
          {isPending ? (
            <Skeleton className="mt-2 h-10 w-48 bg-background/20" />
          ) : (
            <p className="mt-1 text-4xl font-black tracking-tight tabular-nums">
              {formatChileanPeso(monthRevenue(now))}
            </p>
          )}
          <div className="mt-4 flex gap-6 border-t border-background/15 pt-3 text-sm">
            <div>
              <p className="opacity-60">Hoy</p>
              <p className="font-bold tabular-nums">
                {todayOrders.length} {todayOrders.length === 1 ? "pedido" : "pedidos"} · +
                {formatChileanPeso(todayOrders.reduce((sum, o) => sum + orderProfit(o.lines), 0))}
              </p>
            </div>
            <div>
              <p className="opacity-60 first-letter:uppercase">{MONTH_NAMES[lastMonth.getMonth()]}</p>
              <p className="font-bold tabular-nums">{formatChileanPeso(monthRevenue(lastMonth))}</p>
            </div>
          </div>
          <span className="mt-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-background/15 text-sm font-bold">
            <BarChart3 className="h-4 w-4" />
            Ver estadísticas
          </span>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate("/order/new")}
            className="flex h-16 items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-primary-foreground shadow-md shadow-primary/25 transition active:scale-[0.98] touch-manipulation"
          >
            <Plus className="h-5 w-5" />
            Nuevo pedido
          </button>
          <button
            type="button"
            onClick={() => navigate("/purchase-order/new")}
            className="flex h-16 items-center justify-center gap-2 rounded-2xl border border-border/60 bg-card text-base font-bold text-foreground transition active:scale-[0.98] touch-manipulation"
          >
            <Package className="h-5 w-5" />
            Nueva compra
          </button>
        </div>

        <section>
          <h2 className="mb-2 px-1 text-sm font-bold text-muted-foreground">Por atender</h2>
          <div className="grid grid-cols-2 gap-3">
            <SummaryTile
              label="Pendientes"
              count={pendingOrders.length}
              detail={`${formatChileanPeso(pendingOrders.reduce((sum, o) => sum + orderTotal(o.lines), 0))} en pedidos`}
              dotClass={ORDER_STATUS_DOTS.pending}
              isLoading={isPending}
              onClick={() => navigate("/order?estado=pending")}
            />
            <SummaryTile
              label="Sin OC"
              count={withoutPurchaseOrder.length}
              detail="Sin orden de compra"
              dotClass={ORDER_STATUS_DOTS.paid}
              isLoading={isPending}
              onClick={() => navigate("/order?estado=no_oc")}
            />
          </div>
        </section>

        <section>
          <div className="mb-1 flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-muted-foreground">Últimos pedidos</h2>
            <button
              type="button"
              onClick={() => navigate("/order?estado=all")}
              className="-mr-2 h-10 px-2 text-sm font-bold text-primary"
            >
              Ver todos
            </button>
          </div>
          <div className="divide-y divide-border/40 overflow-hidden rounded-2xl border border-border/60 bg-card">
            {isPending &&
              [0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between p-4">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            {!isPending && orders.length === 0 && (
              <p className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                <ClipboardList className="h-4 w-4" />
                Todavía no hay pedidos
              </p>
            )}
            {orders.slice(0, RECENT_ORDERS).map((order) => (
              <button
                key={order.orderId}
                type="button"
                onClick={() => navigate(`/order/${order.orderId}/edit`)}
                className="flex w-full items-center gap-3 p-4 text-left active:bg-muted/50 touch-manipulation"
              >
                <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", ORDER_STATUS_DOTS[order.status])} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-semibold leading-snug">
                    {order.localName ?? "Cliente"}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    #{order.orderId} · {dayLabel(new Date(order.createdAt), now)} ·{" "}
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </span>
                <span className="shrink-0 font-bold tabular-nums">
                  {formatChileanPeso(orderTotal(order.lines))}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function SummaryTile({
  label,
  count,
  detail,
  dotClass,
  isLoading,
  onClick,
}: {
  label: string;
  count: number;
  detail: string;
  dotClass: string;
  isLoading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col rounded-2xl border border-border/60 bg-card p-4 text-left transition active:scale-[0.98] active:bg-muted/40 touch-manipulation"
    >
      <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        <span className={cn("h-2 w-2 rounded-full", dotClass)} />
        {label}
      </span>
      {isLoading ? (
        <Skeleton className="mt-2 h-8 w-12" />
      ) : (
        <span className="mt-1 text-3xl font-black tabular-nums">{count}</span>
      )}
      <span className="mt-0.5 text-xs text-muted-foreground">{detail}</span>
    </button>
  );
}
