import { LineRow } from "@/components/line-row";
import { formatQuantityFor200ml } from "@/features/purchase-orders/lib/quantity-format";
import { formatChileanPeso } from "@/utils/format-currency";

type SupplierLine = {
  productName: string | null;
  quantity: number;
  buyPriceSupplier: number;
  sizeMl?: number | null;
  batchSize?: number | null;
};

export function SupplierLineRow({ line }: { line: SupplierLine }) {
  const quantity =
    formatQuantityFor200ml(line.quantity, line.batchSize, line.sizeMl, line.productName) ??
    `${line.quantity} un`;
  return (
    <LineRow
      name={line.productName ?? "Producto"}
      detail={`${quantity} × ${formatChileanPeso(line.buyPriceSupplier)}`}
      amount={formatChileanPeso(line.buyPriceSupplier * line.quantity)}
    />
  );
}
