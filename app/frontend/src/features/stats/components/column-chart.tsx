import { type KeyboardEvent, type PointerEvent, useState } from "react";

import type { Column } from "@/features/stats/lib/stats";
import { cn } from "@/lib/utils";
import { formatChileanPeso } from "@/utils/format-currency";

type Props = { label: string; bestLabel: string; columns: Column[] };

const ordersText = (count: number) => `${count} ${count === 1 ? "pedido" : "pedidos"}`;

// Ganancia por columna. Se toca o se desliza el dedo para leer cada una; sin elegir, dice la mejor.
export function ColumnChart({ label, bestLabel, columns }: Props) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const best = columns.reduce((a, b) => (b.profit > a.profit ? b : a));
  const selected = columns.find((column) => column.key === selectedKey);
  const shown = selected ?? best;
  const max = Math.max(best.profit, 1);

  const selectAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * columns.length);
    setSelectedKey(columns[Math.min(Math.max(index, 0), columns.length - 1)]!.key);
  };
  const handleKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = columns[columns.indexOf(shown) + step];
    if (next) setSelectedKey(next.key);
  };

  return (
    <div>
      <div className="flex justify-between gap-3">
        <p className="min-w-0">
          <span className="block truncate font-bold">{shown.title}</span>
          <span className="block h-5 text-sm text-muted-foreground">{!selected && bestLabel}</span>
        </p>
        <p className="shrink-0 text-right tabular-nums">
          <span className="block font-bold">{formatChileanPeso(shown.profit)}</span>
          <span className="block text-sm text-muted-foreground">{ordersText(shown.count)}</span>
        </p>
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={columns.length - 1}
        aria-valuenow={columns.indexOf(shown)}
        aria-valuetext={`${shown.title}: ${formatChileanPeso(shown.profit)}, ${ordersText(shown.count)}`}
        onPointerDown={selectAt}
        onPointerMove={selectAt}
        onKeyDown={handleKey}
        className="mt-3 flex h-36 cursor-pointer touch-pan-y items-end border-b border-border outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {columns.map((column) => (
          <div key={column.key} className="flex h-full flex-1 items-end justify-center px-px">
            <div
              className={cn(
                "w-full max-w-6 rounded-t-[4px] transition-colors",
                selected && column !== selected ? "bg-primary/35" : "bg-primary",
              )}
              style={{
                height: `${(Math.max(column.profit, 0) / max) * 100}%`,
                minHeight: column.profit > 0 ? 2 : 0,
              }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex h-4 text-[11px] text-muted-foreground">
        {columns.map((column) => (
          <span key={column.key} className="flex w-0 flex-1 justify-center whitespace-nowrap">
            {column.axis}
          </span>
        ))}
      </div>
    </div>
  );
}
