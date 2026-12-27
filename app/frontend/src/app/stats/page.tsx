import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { queryFns, queryKeys } from "@/features/orders/config/constants";
import { productTypeLabel } from "@/features/products/lib/product-type";
import { ColumnChart } from "@/features/stats/components/column-chart";
import { ProfitCard } from "@/features/stats/components/profit-card";
import { RankingCard } from "@/features/stats/components/ranking-card";
import { StatsCard } from "@/features/stats/components/stats-card";
import { PERIODS, type Period, previousRangeOf, rangeOf } from "@/features/stats/lib/period";
import {
  inRange,
  monthColumns,
  periodColumns,
  quietClients,
  rankClients,
  rankProducts,
  rankTypes,
  summarize,
  weekdayColumns,
} from "@/features/stats/lib/stats";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

const COLUMN_UNITS = { this_month: "día", last_month: "día", "3_months": "semana", all: "mes" } as const;
const QUIET_CLIENTS_SHOWN = 5;

const perOrder = ({ profit, count }: { profit: number; count: number }) =>
  count > 0 ? Math.round(profit / count) : 0;

const marginText = ({ profit, sales }: { profit: number; sales: number }) =>
  sales > 0
    ? `${((profit / sales) * 100).toLocaleString("es-CL", { maximumFractionDigits: 1 })}%`
    : "–";

export default function StatsPage() {
  const [period, setPeriod] = useState<Period>("this_month");
  const ordersQuery = useQuery({ queryKey: queryKeys.orders, queryFn: queryFns.orders });
  const productsQuery = useQuery({ queryKey: queryKeys.products, queryFn: queryFns.products });

  if (ordersQuery.isPending) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 pt-3">
        {["h-11", "h-80", "h-48", "h-96"].map((height) => (
          <Skeleton key={height} className={cn("w-full rounded-2xl", height)} />
        ))}
      </div>
    );
  }
  if (!ordersQuery.data) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-4">
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
          <p className="font-bold text-destructive">No se pudieron cargar las estadísticas</p>
          <p className="mt-1 text-sm text-destructive/70">Revisa la conexión e intenta de nuevo.</p>
        </div>
      </div>
    );
  }

  const now = new Date();
  // Vienen del más nuevo al más viejo.
  const allOrders = ordersQuery.data.orders.filter((order) => order.status !== "cancelled");
  const oldest = allOrders.at(-1);
  const firstOrder = oldest ? new Date(oldest.createdAt) : now;

  const range = rangeOf(period, now, firstOrder);
  const orders = inRange(allOrders, range);
  const summary = summarize(orders);

  const previousRange = previousRangeOf(period, now);
  const previous = previousRange && summarize(inRange(allOrders, previousRange));
  const before = (text: string) => (previous && previous.count > 0 ? `Antes ${text}` : undefined);

  const productTypes = new Map(productsQuery.data?.products.map((p) => [p.id, p.type]));
  const typeOf = (productId: number) => productTypeLabel(productTypes.get(productId) ?? "otro");

  const lastYear = {
    start: new Date(
      Math.max(
        new Date(now.getFullYear(), now.getMonth() - 11, 1).getTime(),
        new Date(firstOrder.getFullYear(), firstOrder.getMonth(), 1).getTime(),
      ),
    ),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
  };
  const quiet = quietClients(allOrders, now).slice(0, QUIET_CLIENTS_SHOWN);

  return (
    <div>
      <div className="sticky top-16 z-30 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-2">
          {PERIODS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={period === option.value}
              onClick={() => setPeriod(option.value)}
              className={cn(
                "h-11 rounded-full border text-sm font-bold touch-manipulation",
                period === option.value
                  ? "border-foreground bg-foreground text-background"
                  : "border-border/60 bg-card text-foreground/70",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 pt-3 pb-8">
        <ProfitCard
          key={period}
          profit={summary.profit}
          previous={previousRange && previous && { profit: previous.profit, label: previousRange.label }}
          unit={COLUMN_UNITS[period]}
          columns={periodColumns(orders, period, range)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Tile
            label="Vendido"
            value={formatChileanPeso(summary.sales)}
            detail={before(formatChileanPeso(previous?.sales ?? 0))}
          />
          <Tile label="Pedidos" value={String(summary.count)} detail={before(String(previous?.count))} />
          <Tile
            label="Ganas por pedido"
            value={formatChileanPeso(perOrder(summary))}
            detail={before(formatChileanPeso(previous ? perOrder(previous) : 0))}
          />
          <Tile
            label="Margen"
            value={marginText(summary)}
            detail={before(previous ? marginText(previous) : "")}
          />
        </div>

        {orders.length > 0 && (
          <RankingCard
            rankings={[
              { label: "Clientes", items: rankClients(orders), detail: "orders" },
              { label: "Productos", items: rankProducts(orders), detail: "units" },
              { label: "Tipos", items: rankTypes(orders, typeOf), detail: "units" },
            ]}
            profit={summary.profit}
          />
        )}

        {/* En "Todo", el gráfico de arriba ya es mes a mes. */}
        {period !== "all" && allOrders.length > 0 && (
          <StatsCard title="Mes a mes" hint="Ganancia de los últimos 12 meses">
            <ColumnChart
              label="Ganancia por mes"
              bestLabel="Mejor mes"
              columns={monthColumns(allOrders, lastYear)}
            />
          </StatsCard>
        )}

        {orders.length > 0 && (
          <StatsCard title="Qué día se vende más" hint="Ganancia del período por día de la semana">
            <ColumnChart
              label="Ganancia por día de la semana"
              bestLabel="Mejor día"
              columns={weekdayColumns(orders)}
            />
          </StatsCard>
        )}

        {quiet.length > 0 && (
          <StatsCard
            title="Hace tiempo no compran"
            hint="Clientes con 3 pedidos o más que llevan más de un mes sin pedir"
          >
            <ul className="divide-y divide-border/40">
              {quiet.map((client) => (
                <li key={client.name} className="flex items-baseline justify-between gap-3 py-3">
                  <span className="min-w-0">
                    <span className="block break-words font-semibold leading-snug">{client.name}</span>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {client.orders} pedidos · dejó {formatChileanPeso(client.profit)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums">hace {client.days} días</span>
                </li>
              ))}
            </ul>
          </StatsCard>
        )}

        <p className="px-1 text-center text-sm text-muted-foreground">
          Cuenta todos los pedidos menos los cancelados.
        </p>
      </div>
    </div>
  );
}

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-black tracking-tight tabular-nums">{value}</p>
      {detail && <p className="text-sm text-muted-foreground tabular-nums">{detail}</p>}
    </div>
  );
}
