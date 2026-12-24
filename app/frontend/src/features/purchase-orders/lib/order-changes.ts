import type { PurchaseOrderDetailOrder } from "@/features/purchase-orders/api/get-purchase-order";
import type { ProductAdjustmentPlan } from "@/features/purchase-orders/api/update-purchase-order-products";
import { formatChileanPeso } from "@/utils/format-currency";

export const SURPLUS_CLIENT_NAME = "Distribuidora Viviana";

export const isSurplusOrder = (order: { localName: string | null }) =>
  order.localName?.trim() === SURPLUS_CLIENT_NAME;

type LineChange = { productId: number; productName: string; before: number; after: number };

export type OrderChange = {
  orderId: number | null;
  localName: string;
  cancelled: boolean;
  lines: LineChange[];
  newTotal: number;
};

export const buildOrderChanges = (
  orders: PurchaseOrderDetailOrder[],
  plan: ProductAdjustmentPlan,
  productName: (productId: number) => string,
): OrderChange[] => {
  const quantityAfter = new Map(plan.lineUpdates.map((u) => [u.lineId, u.quantity]));
  for (const lineId of plan.lineDeletes) quantityAfter.set(lineId, 0);

  const changes = orders.map((order): OrderChange => {
    const cancelled = plan.cancelOrderIds.includes(order.orderId);
    const after = (line: { lineId: number; quantity: number }) =>
      cancelled ? 0 : (quantityAfter.get(line.lineId) ?? line.quantity);
    return {
      orderId: order.orderId,
      localName: order.localName ?? "Cliente",
      cancelled,
      lines: order.lines
        .filter((line) => after(line) !== line.quantity)
        .map((line) => ({
          productId: line.productId,
          productName: line.productName ?? "Producto",
          before: line.quantity,
          after: after(line),
        })),
      newTotal: order.lines.reduce((sum, line) => sum + line.pricePerUnit * after(line), 0),
    };
  });

  if (plan.surplusAdds.length > 0) {
    const added = plan.surplusAdds.map((add) => ({
      productId: add.productId,
      productName: productName(add.productId),
      before: 0,
      after: add.quantity,
    }));
    const surplus = changes.find(isSurplusOrder);
    if (surplus) surplus.lines.push(...added);
    else {
      changes.push({
        orderId: null,
        localName: SURPLUS_CLIENT_NAME,
        cancelled: false,
        lines: added,
        newTotal: 0,
      });
    }
  }

  return changes.filter((change) => change.lines.length > 0);
};

export const clientNotice = (change: OrderChange) =>
  change.cancelled
    ? `Hola ${change.localName}, no llegó ninguno de los productos de tu pedido #${change.orderId}, así que quedó cancelado.`
    : [
        `Hola ${change.localName}, hay cambios en tu pedido #${change.orderId}:`,
        ...change.lines.map((line) =>
          line.after === 0
            ? `• ${line.productName}: no llegó`
            : line.after > line.before
              ? `• ${line.productName}: ahora son ${line.after}`
              : `• ${line.productName}: quedan ${line.after} de ${line.before}`,
        ),
        "",
        `Nuevo total: ${formatChileanPeso(change.newTotal)}`,
      ].join("\n");
