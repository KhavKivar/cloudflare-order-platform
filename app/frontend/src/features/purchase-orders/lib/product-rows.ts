import type { Product } from "@/features/products/api/product.schema";
import type { PurchaseOrderDetailOrder } from "@/features/purchase-orders/api/get-purchase-order";
import { isSurplusOrder } from "@/features/purchase-orders/lib/order-changes";
import { is200mlProduct } from "@/features/purchase-orders/lib/quantity-format";
import type { ProductDraft, ProductDrafts } from "@/features/purchase-orders/state/use-product-drafts";

export type ProductRowClient = {
  lineId: number;
  orderId: number;
  name: string;
  isSurplus: boolean;
  originalQuantity: number;
  quantity: number;
};

export type ProductRow = {
  productId: number;
  productName: string;
  quantity: number;
  buyPriceSupplier: number;
  buyPrices: number[];
  sizeMl?: number | null;
  batchSize?: number | null;
  clients: ProductRowClient[];
  // Lo que se pide para la distribuidora cuando todavía no tiene este producto en su pedido.
  extra: number;
};

const sumQuantities = (clients: { quantity: number }[]) =>
  clients.reduce((sum, client) => sum + client.quantity, 0);

export const buildProductRows = (
  orders: PurchaseOrderDetailOrder[],
  drafts: ProductDrafts,
  products: Product[],
): ProductRow[] => {
  const rows = new Map<number, ProductRow>();
  // Las líneas agregadas después tienen id mayor: así quedan siempre al final.
  const lines = orders
    .flatMap((order) => order.lines.map((line) => ({ order, line })))
    .sort((a, b) => a.line.lineId - b.line.lineId);
  for (const { order, line } of lines) {
    const draft = drafts.get(line.productId);
    const row = rows.get(line.productId) ?? {
      productId: line.productId,
      productName: line.productName ?? "Producto",
      quantity: 0,
      buyPriceSupplier: line.buyPriceSupplier,
      buyPrices: [],
      sizeMl: line.sizeMl,
      batchSize: line.batchSize,
      clients: [],
      extra: draft?.extra ?? 0,
    };
    if (!row.buyPrices.includes(line.buyPriceSupplier)) row.buyPrices.push(line.buyPriceSupplier);
    row.clients.push({
      lineId: line.lineId,
      orderId: order.orderId,
      name: order.localName ?? "Cliente",
      isSurplus: isSurplusOrder(order),
      originalQuantity: line.quantity,
      quantity: draft?.lines.find(({ lineId }) => lineId === line.lineId)?.quantity ?? line.quantity,
    });
    rows.set(line.productId, row);
  }
  for (const [productId, draft] of drafts) {
    const product = products.find(({ id }) => id === productId);
    if (rows.has(productId) || !product) continue;
    rows.set(productId, {
      productId,
      productName: product.name,
      quantity: 0,
      buyPriceSupplier: product.buyPriceSupplier,
      buyPrices: [],
      sizeMl: product.sizeMl,
      batchSize: product.batchSize,
      clients: [],
      extra: draft.extra,
    });
  }
  return [...rows.values()].map((row) => ({ ...row, quantity: sumQuantities(row.clients) + row.extra }));
};

export const isRowChanged = (row: ProductRow) =>
  row.extra > 0 || row.clients.some((client) => client.quantity !== client.originalQuantity);

export const orderedQuantity = (row: ProductRow) =>
  row.clients.reduce((sum, client) => sum + client.originalQuantity, 0);

// Solo los de 200 ml se piden por caja; el resto se pide por unidad.
export const quantityStep = (product: {
  name: string;
  sizeMl?: number | null;
  batchSize?: number | null;
}) => (is200mlProduct(product.sizeMl, product.name) ? product.batchSize || 48 : 1);

export const rowDraft = (row: ProductRow): ProductDraft => ({
  lines: row.clients.map(({ lineId, quantity }) => ({ lineId, quantity })),
  extra: row.extra,
});

export const withClientQuantity = (row: ProductRow, lineId: number, quantity: number): ProductDraft => ({
  lines: rowDraft(row).lines.map((line) => (line.lineId === lineId ? { lineId, quantity } : line)),
  extra: row.extra,
});

const surplusClient = (row: ProductRow) => row.clients.find((client) => client.isSurplus);

export const surplusQuantity = (row: ProductRow) => surplusClient(row)?.quantity ?? row.extra;

export const addedToSurplus = (row: ProductRow) =>
  surplusQuantity(row) - (surplusClient(row)?.originalQuantity ?? 0);

export const withSurplusQuantity = (row: ProductRow, quantity: number): ProductDraft => {
  const client = surplusClient(row);
  return client
    ? withClientQuantity(row, client.lineId, quantity)
    : { ...rowDraft(row), extra: quantity };
};
