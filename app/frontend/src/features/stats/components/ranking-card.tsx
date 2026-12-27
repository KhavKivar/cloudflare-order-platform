import { useState } from "react";

import type { RankingItem } from "@/features/stats/lib/stats";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  rankings: { label: string; items: RankingItem[]; detail: "orders" | "units" }[];
  profit: number;
};

const COLLAPSED = 5;

export function RankingCard({ rankings, profit }: Props) {
  const [tab, setTab] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const { items, detail } = rankings[tab]!;
  const visible = isExpanded ? items : items.slice(0, COLLAPSED);
  const max = Math.max(items[0]?.profit ?? 0, 1);

  return (
    <section className="rounded-2xl border border-border/60 bg-card shadow-sm">
      <div className="p-4">
        <h2 className="text-lg font-black">Quién y qué deja más</h2>
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
          {rankings.map((ranking, index) => (
            <button
              key={ranking.label}
              type="button"
              aria-pressed={tab === index}
              onClick={() => {
                setTab(index);
                setIsExpanded(false);
              }}
              className={cn(
                "h-11 rounded-xl text-sm font-bold touch-manipulation",
                tab === index ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              {ranking.label}
            </button>
          ))}
        </div>

        <ol className="mt-4 flex flex-col gap-4">
          {visible.map((item) => (
            <li key={item.name}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 break-words font-semibold leading-snug">{item.name}</span>
                <span className="shrink-0 font-bold tabular-nums">
                  {formatChileanPeso(item.profit)}
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-r-[4px] bg-muted">
                <div
                  className="h-full rounded-r-[4px] bg-primary"
                  style={{ width: `${(Math.max(item.profit, 0) / max) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {detail === "orders"
                  ? `${item.orders} ${item.orders === 1 ? "pedido" : "pedidos"}`
                  : `${item.units.toLocaleString("es-CL")} unidades`}
                {profit > 0 && ` · ${Math.round((item.profit / profit) * 100)}% de la ganancia`}
              </p>
            </li>
          ))}
        </ol>
      </div>
      {items.length > COLLAPSED && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-12 w-full border-t border-border/60 text-sm font-bold text-primary touch-manipulation active:bg-muted"
        >
          {isExpanded ? "Ver menos" : `Ver los ${items.length}`}
        </button>
      )}
    </section>
  );
}
