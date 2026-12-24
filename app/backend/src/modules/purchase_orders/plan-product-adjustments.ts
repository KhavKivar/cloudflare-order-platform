export type PlanLine = { lineId: number; productId: number; quantity: number };

export type PlanOrder = {
  orderId: number;
  clientId: number;
  createdAt: string;
  lines: PlanLine[];
};

export type ProductTarget = { productId: number; quantity: number };

export type LineQuantity = { lineId: number; quantity: number };

export type ProductAdjustmentPlan = {
  lineUpdates: LineQuantity[];
  lineDeletes: number[];
  cancelOrderIds: number[];
  surplusAdds: ProductTarget[];
};

// Lleva el total de cada producto de la orden de compra a `targets`, partiendo
// de lo que se eligió para cada cliente en `lines` (si no, de lo que pidió).
// Lo que sobra va al pedido de `surplusClientId` (la distribuidora); lo que
// falta se quita primero de ese pedido y después de los pedidos más nuevos.
// Un pedido que se queda sin productos se cancela con sus líneas intactas, para
// que conserve lo que el cliente pidió.
export function planProductAdjustments(
  orders: PlanOrder[],
  targets: (ProductTarget & { lines?: LineQuantity[] })[],
  surplusClientId: number,
): ProductAdjustmentPlan {
  const newQuantity = new Map<number, number>();
  for (const order of orders) {
    for (const line of order.lines) newQuantity.set(line.lineId, line.quantity);
  }

  const surplus = orders.find((order) => order.clientId === surplusClientId);
  const others = orders
    .filter((order) => order !== surplus)
    .sort(
      (a, b) =>
        b.createdAt.localeCompare(a.createdAt) || b.orderId - a.orderId,
    );
  const removalOrder = surplus ? [surplus, ...others] : others;

  const surplusAdds: ProductTarget[] = [];
  for (const target of targets) {
    const lines = removalOrder.flatMap((order) =>
      order.lines.filter((line) => line.productId === target.productId),
    );
    for (const line of lines) {
      const chosen = target.lines?.find(({ lineId }) => lineId === line.lineId);
      if (chosen) newQuantity.set(line.lineId, chosen.quantity);
    }
    const current = lines.reduce(
      (sum, line) => sum + newQuantity.get(line.lineId)!,
      0,
    );
    let missing = current - target.quantity;

    if (missing < 0) {
      const surplusLine = surplus?.lines.find(
        (line) => line.productId === target.productId,
      );
      if (surplusLine) {
        newQuantity.set(
          surplusLine.lineId,
          newQuantity.get(surplusLine.lineId)! - missing,
        );
      } else {
        surplusAdds.push({ productId: target.productId, quantity: -missing });
      }
      continue;
    }

    for (const line of lines) {
      if (missing === 0) break;
      const quantity = newQuantity.get(line.lineId)!;
      const taken = Math.min(quantity, missing);
      newQuantity.set(line.lineId, quantity - taken);
      missing -= taken;
    }
  }

  const plan: ProductAdjustmentPlan = {
    lineUpdates: [],
    lineDeletes: [],
    cancelOrderIds: [],
    surplusAdds,
  };
  const addedToSurplus = surplusAdds.reduce((sum, add) => sum + add.quantity, 0);

  for (const order of orders) {
    const remaining =
      order.lines.reduce((sum, line) => sum + newQuantity.get(line.lineId)!, 0) +
      (order === surplus ? addedToSurplus : 0);
    if (remaining === 0) {
      plan.cancelOrderIds.push(order.orderId);
      continue;
    }
    for (const line of order.lines) {
      const quantity = newQuantity.get(line.lineId)!;
      if (quantity === line.quantity) continue;
      if (quantity === 0) plan.lineDeletes.push(line.lineId);
      else plan.lineUpdates.push({ lineId: line.lineId, quantity });
    }
  }

  return plan;
}
