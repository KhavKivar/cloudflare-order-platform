import { toast } from "sonner";

import { formatCopyLine } from "@/features/purchase-orders/lib/quantity-format";
import { formatChileanPeso } from "@/utils/format-currency";

export type SupplierLine = {
  productId: number;
  productName: string;
  quantity: number;
  buyPriceSupplier: number;
  sizeMl?: number | null;
  batchSize?: number | null;
};

// Junta las líneas del mismo producto y precio: es lo que se le pide al proveedor.
export const mergeSupplierLines = (
  lines: (Omit<SupplierLine, "productName"> & { productName: string | null })[],
): SupplierLine[] => {
  const merged = new Map<string, SupplierLine>();
  for (const line of lines) {
    const key = `${line.productId}-${line.buyPriceSupplier}`;
    const quantity = (merged.get(key)?.quantity ?? 0) + line.quantity;
    merged.set(key, { ...line, productName: line.productName ?? "Producto", quantity });
  }
  return [...merged.values()];
};

export const supplierTotal = (lines: Pick<SupplierLine, "buyPriceSupplier" | "quantity">[]) =>
  lines.reduce((sum, line) => sum + line.buyPriceSupplier * line.quantity, 0);

export const copySupplierList = async (
  order: { purchaseOrderId: number; createdAt: string },
  lines: SupplierLine[],
) => {
  const text = [
    `📦 Orden de Compra #${order.purchaseOrderId}`,
    `🗓️ Fecha: ${new Date(order.createdAt).toLocaleDateString("es-CL")}`,
    "",
    ...lines.map(formatCopyLine),
    "",
    `💰 Total: ${formatChileanPeso(supplierTotal(lines))}`,
    "Total a pedir al proveedor",
  ].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Lista copiada");
  } catch {
    toast.error("Error al copiar");
  }
};
