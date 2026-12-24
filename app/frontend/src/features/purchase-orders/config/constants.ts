import { getPurchaseOrder } from "@/features/purchase-orders/api/get-purchase-order";
import { getPurchaseOrders } from "@/features/purchase-orders/api/get-purchase-orders";

export const purchaseOrderKeys = {
  all: ["purchase-orders"] as const,
  list: () => ["purchase-orders", "list"] as const,
  detail: (id: number) => ["purchase-order", id] as const,
  changes: (id: number) => ["purchase-order", id, "changes"] as const,
};

export const purchaseOrderFns = {
  all: getPurchaseOrders,
  detail: (id: number) => () => getPurchaseOrder(id),
};
