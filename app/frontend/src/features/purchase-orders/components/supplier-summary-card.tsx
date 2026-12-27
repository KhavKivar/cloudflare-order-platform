import type { ComponentProps } from "react";

import { SupplierLineRow } from "@/features/purchase-orders/components/supplier-line-row";
import { formatChileanPeso } from "@/utils/format-currency";

type Line = ComponentProps<typeof SupplierLineRow>["line"] & { productId: number };

// Todo lo que se le pide al proveedor, sumando los pedidos de la orden.
export function SupplierSummaryCard({ lines, total }: { lines: Line[]; total: number }) {
  return (
    <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-black">Consolidado</h2>
        <span className="text-sm text-muted-foreground">
          {lines.length} {lines.length === 1 ? "producto" : "productos"}
        </span>
      </div>
      {lines.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Sin productos</p>
      ) : (
        <ul className="mt-2 divide-y divide-border/40 border-y border-border/40">
          {lines.map((line) => (
            <SupplierLineRow key={line.productId} line={line} />
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <span className="text-sm text-muted-foreground">Total a pedir al proveedor</span>
        <span className="text-2xl font-black tabular-nums">{formatChileanPeso(total)}</span>
      </div>
    </section>
  );
}
