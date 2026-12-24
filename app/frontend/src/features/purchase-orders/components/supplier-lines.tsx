import { formatQuantityFor200ml } from "@/features/purchase-orders/lib/quantity-format";
import type { SupplierLine } from "@/features/purchase-orders/lib/supplier-list";
import { formatChileanPeso } from "@/utils/format-currency";

export function SupplierLines({ lines }: { lines: SupplierLine[] }) {
  return (
    <ul className="divide-y divide-border/40 px-4">
      {lines.map((line) => (
        <li key={`${line.productId}-${line.buyPriceSupplier}`} className="flex items-start justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="text-base font-bold leading-snug break-words">{line.productName}</p>
            <p className="text-sm text-muted-foreground">
              {formatQuantityFor200ml(line.quantity, line.batchSize, line.sizeMl, line.productName) ??
                `${line.quantity} un`}{" "}
              × {formatChileanPeso(line.buyPriceSupplier)}
            </p>
          </div>
          <span className="shrink-0 text-base font-bold">
            {formatChileanPeso(line.buyPriceSupplier * line.quantity)}
          </span>
        </li>
      ))}
    </ul>
  );
}
