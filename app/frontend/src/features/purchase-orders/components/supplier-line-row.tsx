import { LineRow } from "@/components/line-row";
import { formatQuantity } from "@/features/purchase-orders/lib/quantity-format";
import { formatChileanPeso } from "@/utils/format-currency";

type SupplierLine = {
  productName: string | null;
  quantity: number;
  buyPriceSupplier: number;
  sizeMl?: number | null;
  batchSize?: number | null;
};

export function SupplierLineRow({ line }: { line: SupplierLine }) {
  return (
    <LineRow
      name={line.productName ?? "Producto"}
      detail={`${formatQuantity(line)} × ${formatChileanPeso(line.buyPriceSupplier)}`}
      amount={formatChileanPeso(line.buyPriceSupplier * line.quantity)}
    />
  );
}
