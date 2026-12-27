import { ChevronDown, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";

import { ColumnChart } from "@/features/stats/components/column-chart";
import type { Column } from "@/features/stats/lib/stats";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = {
  profit: number;
  previous: { profit: number; label: string } | null;
  unit: "día" | "semana" | "mes";
  columns: Column[];
};

const BEST_LABELS = { día: "Mejor día", semana: "Mejor semana", mes: "Mejor mes" };

export function ProfitCard({ profit, previous, unit, columns }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const withOrders = columns.filter((column) => column.count > 0).reverse();

  return (
    <section className="rounded-2xl border border-border/60 bg-card shadow-sm">
      <div className="p-4">
        <h2 className="text-sm font-semibold text-muted-foreground">Ganancia</h2>
        <p className="text-4xl font-black tracking-tight tabular-nums">{formatChileanPeso(profit)}</p>
        {previous && previous.profit > 0 && <Change profit={profit} previous={previous} />}

        {withOrders.length > 0 ? (
          <div className="mt-5">
            <ColumnChart
              label={`Ganancia por ${unit}`}
              bestLabel={BEST_LABELS[unit]}
              columns={columns}
            />
          </div>
        ) : (
          <p className="mt-4 text-muted-foreground">Sin pedidos en este período.</p>
        )}
      </div>

      {withOrders.length > 0 && (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="flex h-12 w-full items-center justify-center gap-2 border-t border-border/60 text-sm font-bold text-primary touch-manipulation active:bg-muted"
        >
          {isOpen ? "Ocultar detalle" : `Ver detalle por ${unit}`}
          <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
        </button>
      )}
      {isOpen && (
        <ul className="divide-y divide-border/40 border-t border-border/60 px-4">
          {withOrders.map((column) => (
            <li key={column.key} className="flex items-baseline justify-between gap-3 py-3">
              <span>
                <span className="font-semibold">{column.title}</span>
                <span className="block text-sm text-muted-foreground">
                  {column.count} {column.count === 1 ? "pedido" : "pedidos"}
                </span>
              </span>
              <span className="font-bold tabular-nums">{formatChileanPeso(column.profit)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Change({ profit, previous }: { profit: number; previous: { profit: number; label: string } }) {
  const percent = Math.round((profit / previous.profit - 1) * 100);
  const isUp = percent >= 0;
  const Icon = isUp ? TrendingUp : TrendingDown;
  return (
    <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          isUp ? "text-emerald-700 dark:text-emerald-400" : "text-destructive",
        )}
      />
      <span className="tabular-nums">
        <span className="font-bold text-foreground">
          {Math.abs(percent)}% {isUp ? "más" : "menos"}
        </span>{" "}
        que {previous.label} ({formatChileanPeso(previous.profit)})
      </span>
    </p>
  );
}
