import { formatChileanPeso } from "@/utils/format-currency";

const is200mlProduct = (sizeMl?: number | null, productName?: string | null): boolean => {
  if (sizeMl === 200) return true;
  if (productName && /200\s*ml/i.test(productName)) return true;
  return false;
};

export const formatQuantityFor200ml = (
  quantity: number,
  batchSize?: number | null,
  sizeMl?: number | null,
  productName?: string | null,
): string | null => {
  if (!is200mlProduct(sizeMl, productName)) return null;
  const batch = batchSize && batchSize > 0 ? batchSize : 48;
  const cajas = Math.floor(quantity / batch);
  if (cajas === 0) return null;
  const resto = quantity % batch;
  if (resto === 0) {
    return `${cajas} ${cajas === 1 ? "caja" : "cajas"} (${quantity} un)`;
  }
  return `${cajas} ${cajas === 1 ? "caja" : "cajas"} + ${resto} un (${quantity} un)`;
};

type QuantityLine = {
  productName: string | null;
  quantity: number;
  sizeMl?: number | null;
  batchSize?: number | null;
};

export const formatQuantity = (line: QuantityLine) =>
  formatQuantityFor200ml(line.quantity, line.batchSize, line.sizeMl, line.productName) ??
  `${line.quantity} un`;

export const formatCopyLineWithoutPrice = (line: QuantityLine & { productName: string }) =>
  `• ${line.productName.trim()}: ${formatQuantity(line)}`;

export const formatCopyLine = (
  line: { productName: string; quantity: number; buyPriceSupplier: number; sizeMl?: number | null; batchSize?: number | null },
): string => {
  const cajasText = formatQuantityFor200ml(line.quantity, line.batchSize, line.sizeMl, line.productName);
  if (cajasText) {
    return `• ${line.productName}: ${cajasText} x ${formatChileanPeso(line.buyPriceSupplier)} = ${formatChileanPeso(line.buyPriceSupplier * line.quantity)}`;
  }
  return `• ${line.productName}: ${line.quantity} x ${formatChileanPeso(line.buyPriceSupplier)} = ${formatChileanPeso(line.buyPriceSupplier * line.quantity)}`;
};
