import type { PurchaseOrderChange } from "@/features/purchase-orders/api/get-purchase-order-changes";

// Las filas de un mismo guardado se insertan juntas, pero pueden caer en segundos distintos.
const SAME_SAVE_MS = 3000;

export type ChangeGroup = {
  id: number;
  createdAt: string;
  orders: { orderId: number; name: string; changes: PurchaseOrderChange[] }[];
};

export const groupChanges = (changes: PurchaseOrderChange[]): ChangeGroup[] => {
  const groups: ChangeGroup[] = [];
  let previousTime = 0;
  for (const change of changes) {
    const time = new Date(change.createdAt).getTime();
    let group = groups.at(-1);
    if (!group || Math.abs(previousTime - time) > SAME_SAVE_MS) {
      group = { id: change.id, createdAt: change.createdAt, orders: [] };
      groups.push(group);
    }
    previousTime = time;
    const order = group.orders.find(({ orderId }) => orderId === change.orderId);
    if (order) order.changes.push(change);
    else {
      group.orders.push({
        orderId: change.orderId,
        name: change.localName ?? "Cliente",
        changes: [change],
      });
    }
  }
  return groups;
};

export const describeChange = ({
  quantityBefore: before,
  quantityAfter: after,
}: Pick<PurchaseOrderChange, "quantityBefore" | "quantityAfter">) => {
  if (before === 0) return `Se agregó: ${after} un`;
  if (after === 0) return `Se quitó: tenía ${before} un`;
  return after < before ? `Bajó de ${before} a ${after} un` : `Subió de ${before} a ${after} un`;
};
